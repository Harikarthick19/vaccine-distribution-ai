"""
Enhanced Security Module — AES (Fernet) + RSA + Zero Trust RBAC.
Provides symmetric encryption for patient records, RSA for inter-service
communication, and a Zero Trust validator that checks role + resource + time.
"""

import json
import datetime
import base64
from pathlib import Path
from typing import Dict, Tuple, Optional
from cryptography.fernet import Fernet

SECURITY_DIR = Path(__file__).parent
KEY_FILE = SECURITY_DIR / "secret.key"
RSA_PRIVATE_KEY_FILE = SECURITY_DIR / "rsa_private.pem"
RSA_PUBLIC_KEY_FILE = SECURITY_DIR / "rsa_public.pem"

# ---------------------------------------------------------------------------
# Role-Based Access Control matrix + Zero Trust session policy
# ---------------------------------------------------------------------------

RBAC = {
    "admin": {
        "patient_records": ["read", "write", "delete"],
        "supply":           ["read", "write", "delete"],
        "distribution":     ["read", "write", "delete"],
        "audit":            ["read", "verify"],
        "analytics":        ["read", "write"],
        "security":         ["read", "write", "manage_users"]
    },
    "doctor": {
        "patient_records": ["read", "write"],
        "supply":           ["read"],
        "distribution":     [],
        "audit":            ["read"],
        "analytics":        ["read"],
        "security":         []
    },
    "logistics_officer": {
        "patient_records": [],
        "supply":           ["read", "write"],
        "distribution":     ["read", "write"],
        "audit":            ["read"],
        "analytics":        ["read"],
        "security":         []
    },
    "viewer": {
        "patient_records": [],
        "supply":           ["read"],
        "distribution":     ["read"],
        "audit":            ["read"],
        "analytics":        ["read"],
        "security":         []
    }
}

# Zero Trust: restricted hours per role (UTC, 24h format)
ZERO_TRUST_HOURS = {
    "admin":            (0, 24),   # Full access
    "doctor":           (5, 23),   # 05:00–23:00 UTC (Medical shifts)
    "logistics_officer":(6, 22),   # 06:00–22:00 UTC (Logistics window)
    "viewer":           (8, 20),   # 08:00–20:00 UTC (Business hours)
}


# ---------------------------------------------------------------------------
# AES Fernet (symmetric) encryption
# ---------------------------------------------------------------------------

def generate_key() -> bytes:
    """Generate and persist Fernet key."""
    key = Fernet.generate_key()
    KEY_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(KEY_FILE, "wb") as f:
        f.write(key)
    return key


def _load_key() -> bytes:
    if not KEY_FILE.exists():
        return generate_key()
    with open(KEY_FILE, "rb") as f:
        return f.read()


def encrypt_record(patient_dict: Dict) -> Tuple[str, str]:
    """
    Encrypt a patient record using AES (Fernet/AES-128-CBC + HMAC-SHA256).

    Args:
        patient_dict: Patient record dict.

    Returns:
        (encrypted_hex, record_id)
    """
    key = _load_key()
    f = Fernet(key)
    record_id = patient_dict.get("patient_id", f"REC_{id(patient_dict)}")
    plaintext = json.dumps(patient_dict).encode("utf-8")
    encrypted = f.encrypt(plaintext)
    return encrypted.hex(), record_id


def decrypt_record(encrypted_hex: str) -> Optional[Dict]:
    """Decrypt a Fernet-encrypted patient record."""
    try:
        key = _load_key()
        f = Fernet(key)
        decrypted = f.decrypt(bytes.fromhex(encrypted_hex))
        return json.loads(decrypted.decode("utf-8"))
    except Exception:
        return None


def encrypt_csv(input_path: str, output_path: str) -> bool:
    """Encrypt an entire CSV file with Fernet."""
    key = _load_key()
    f = Fernet(key)
    with open(input_path, "rb") as file:
        data = file.read()
    with open(output_path, "wb") as file:
        file.write(f.encrypt(data))
    return True


def decrypt_csv(encrypted_path: str):
    """Decrypt an encrypted CSV and return as DataFrame."""
    import io
    import pandas as pd
    key = _load_key()
    f = Fernet(key)
    with open(encrypted_path, "rb") as file:
        encrypted_data = file.read()
    decrypted = f.decrypt(encrypted_data)
    return pd.read_csv(io.StringIO(decrypted.decode("utf-8")))


# ---------------------------------------------------------------------------
# RSA Asymmetric Encryption (2048-bit) for inter-service messaging
# ---------------------------------------------------------------------------

def generate_rsa_keys() -> Dict:
    """
    Generate RSA-2048 key pair and persist to PEM files.

    Returns:
        dict with public_key_pem and key_size.
    """
    try:
        from cryptography.hazmat.primitives.asymmetric import rsa
        from cryptography.hazmat.primitives import serialization

        private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        public_key = private_key.public_key()

        private_pem = private_key.private_bytes(
            serialization.Encoding.PEM,
            serialization.PrivateFormat.PKCS8,
            serialization.NoEncryption()
        )
        public_pem = public_key.public_bytes(
            serialization.Encoding.PEM,
            serialization.PublicFormat.SubjectPublicKeyInfo
        )

        with open(RSA_PRIVATE_KEY_FILE, "wb") as f:
            f.write(private_pem)
        with open(RSA_PUBLIC_KEY_FILE, "wb") as f:
            f.write(public_pem)

        return {
            "status": "generated",
            "public_key_pem": public_pem.decode(),
            "key_size": 2048,
            "algorithm": "RSA-OAEP with SHA-256"
        }
    except ImportError:
        return {"status": "error", "message": "cryptography hazmat not available"}


def rsa_encrypt(plaintext: str) -> Optional[str]:
    """
    Encrypt a message using RSA public key (OAEP + SHA-256).

    Args:
        plaintext: String message to encrypt.

    Returns:
        Base64-encoded ciphertext, or None on failure.
    """
    try:
        from cryptography.hazmat.primitives import serialization, hashes
        from cryptography.hazmat.primitives.asymmetric import padding

        if not RSA_PUBLIC_KEY_FILE.exists():
            generate_rsa_keys()

        with open(RSA_PUBLIC_KEY_FILE, "rb") as f:
            public_key = serialization.load_pem_public_key(f.read())

        ciphertext = public_key.encrypt(
            plaintext.encode("utf-8"),
            padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None)
        )
        return base64.b64encode(ciphertext).decode("utf-8")
    except Exception:
        return None


def rsa_decrypt(ciphertext_b64: str) -> Optional[str]:
    """
    Decrypt a message using RSA private key.

    Args:
        ciphertext_b64: Base64-encoded ciphertext.

    Returns:
        Decrypted plaintext string, or None on failure.
    """
    try:
        from cryptography.hazmat.primitives import serialization, hashes
        from cryptography.hazmat.primitives.asymmetric import padding

        if not RSA_PRIVATE_KEY_FILE.exists():
            return None

        with open(RSA_PRIVATE_KEY_FILE, "rb") as f:
            private_key = serialization.load_pem_private_key(f.read(), password=None)

        ciphertext = base64.b64decode(ciphertext_b64)
        plaintext = private_key.decrypt(
            ciphertext,
            padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None)
        )
        return plaintext.decode("utf-8")
    except Exception:
        return None


# ---------------------------------------------------------------------------
# RBAC + Zero Trust validator
# ---------------------------------------------------------------------------

def role_check(role: str, resource: str, action: str) -> bool:
    """
    Enforce Role-Based Access Control.

    Args:
        role: User role string.
        resource: Resource type.
        action: Action to check.

    Returns:
        bool: True if permitted.
    """
    if role not in RBAC:
        return False
    return action in RBAC[role].get(resource, [])


def zero_trust_validate(role: str, resource: str, action: str,
                         request_hour_utc: Optional[int] = None) -> Dict:
    """
    Zero Trust validator — checks role permissions AND time-of-day policy.
    Implements: never trust, always verify principle.

    Args:
        role: User role.
        resource: Resource being accessed.
        action: Action being performed.
        request_hour_utc: Hour of request (0-23 UTC). Defaults to current hour.

    Returns:
        dict with allowed bool, reason, trust_score, and session_policy.
    """
    if request_hour_utc is None:
        request_hour_utc = datetime.datetime.utcnow().hour

    rbac_ok = role_check(role, resource, action)
    hour_min, hour_max = ZERO_TRUST_HOURS.get(role, (0, 24))
    time_ok = hour_min <= request_hour_utc < hour_max

    trust_score = 0
    reasons = []

    if rbac_ok:
        trust_score += 60
    else:
        reasons.append(f"Role '{role}' not permitted to {action} on {resource}")

    if time_ok:
        trust_score += 40
    else:
        reasons.append(f"Access outside permitted hours ({hour_min}:00–{hour_max}:00 UTC)")

    # Contextual trust factors
    if role == "admin":
        trust_score = min(trust_score + 10, 100)
    if action == "delete":
        trust_score = max(trust_score - 20, 0)
        reasons.append("Delete operations require elevated verification")

    allowed = rbac_ok and time_ok

    return {
        "allowed": allowed,
        "role": role,
        "resource": resource,
        "action": action,
        "trust_score": trust_score,
        "rbac_check": rbac_ok,
        "time_of_day_check": time_ok,
        "request_hour_utc": request_hour_utc,
        "permitted_hours": f"{hour_min:02d}:00 – {hour_max:02d}:00 UTC",
        "reasons": reasons if reasons else ["All Zero Trust checks passed"],
        "policy": "Zero Trust Architecture — continuous authentication enforced"
    }


def get_rbac_matrix() -> Dict:
    """Return the full RBAC permission matrix for display."""
    return {
        "roles": list(RBAC.keys()),
        "resources": ["patient_records", "supply", "distribution", "audit", "analytics", "security"],
        "matrix": RBAC,
        "zero_trust_hours": ZERO_TRUST_HOURS
    }
