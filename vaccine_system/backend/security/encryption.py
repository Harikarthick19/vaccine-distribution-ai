"""
AES Encryption/Decryption module using Fernet (AES-128-CBC + HMAC-SHA256).
Provides RBAC enforcement for patient data access.
"""

import json
import base64
from pathlib import Path
from typing import Dict, Tuple, Optional
from cryptography.fernet import Fernet

SECURITY_DIR = Path(__file__).parent
KEY_FILE = SECURITY_DIR / "secret.key"

# Role-based access control matrix
RBAC = {
    "admin": {
        "patient_records": ["read", "write", "delete"],
        "supply": ["read", "write", "delete"],
        "distribution": ["read", "write", "delete"],
        "audit": ["read"]
    },
    "doctor": {
        "patient_records": ["read", "write"],
        "supply": ["read"],
        "distribution": ["read"],
        "audit": ["read"]
    },
    "logistics_officer": {
        "patient_records": [],
        "supply": ["read", "write"],
        "distribution": ["read", "write"],
        "audit": ["read"]
    },
    "viewer": {
        "patient_records": ["read"],
        "supply": ["read"],
        "distribution": ["read"],
        "audit": ["read"]
    }
}


def generate_key() -> bytes:
    """
    Generate a new Fernet encryption key and save it to disk.

    Returns:
        bytes: The generated encryption key.
    """
    key = Fernet.generate_key()
    KEY_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(KEY_FILE, "wb") as f:
        f.write(key)
    return key


def _load_key() -> bytes:
    """Load encryption key from file, generating one if it doesn't exist."""
    if not KEY_FILE.exists():
        return generate_key()
    with open(KEY_FILE, "rb") as f:
        return f.read()


def encrypt_record(patient_dict: Dict) -> Tuple[str, str]:
    """
    Encrypt a patient record dictionary.

    Args:
        patient_dict: Dictionary containing patient data.

    Returns:
        tuple: (encrypted_hex string, record_id string)
    """
    key = _load_key()
    f = Fernet(key)
    record_id = patient_dict.get("patient_id", f"REC_{id(patient_dict)}")
    plaintext = json.dumps(patient_dict).encode("utf-8")
    encrypted = f.encrypt(plaintext)
    encrypted_hex = encrypted.hex()
    return encrypted_hex, record_id


def decrypt_record(encrypted_hex: str) -> Optional[Dict]:
    """
    Decrypt an encrypted patient record.

    Args:
        encrypted_hex: Hex string of encrypted data.

    Returns:
        dict: Decrypted patient record, or None on failure.
    """
    try:
        key = _load_key()
        f = Fernet(key)
        encrypted_bytes = bytes.fromhex(encrypted_hex)
        decrypted = f.decrypt(encrypted_bytes)
        return json.loads(decrypted.decode("utf-8"))
    except Exception as e:
        return None


def encrypt_csv(input_path: str, output_path: str) -> bool:
    """
    Encrypt an entire CSV file.

    Args:
        input_path: Path to source CSV file.
        output_path: Path to save encrypted output.

    Returns:
        bool: True on success.
    """
    key = _load_key()
    f = Fernet(key)
    with open(input_path, "rb") as file:
        data = file.read()
    encrypted = f.encrypt(data)
    with open(output_path, "wb") as file:
        file.write(encrypted)
    return True


def decrypt_csv(encrypted_path: str):
    """
    Decrypt an encrypted CSV file and return as DataFrame.

    Args:
        encrypted_path: Path to encrypted CSV file.

    Returns:
        pd.DataFrame: Decrypted data.
    """
    import io
    import pandas as pd
    key = _load_key()
    f = Fernet(key)
    with open(encrypted_path, "rb") as file:
        encrypted_data = file.read()
    decrypted = f.decrypt(encrypted_data)
    return pd.read_csv(io.StringIO(decrypted.decode("utf-8")))


def role_check(role: str, resource: str, action: str) -> bool:
    """
    Enforce Role-Based Access Control.

    Args:
        role: User role ('admin', 'doctor', 'logistics_officer', 'viewer').
        resource: Resource type ('patient_records', 'supply', 'distribution', 'audit').
        action: Action to check ('read', 'write', 'delete').

    Returns:
        bool: True if the role is permitted to perform the action.
    """
    if role not in RBAC:
        return False
    allowed_actions = RBAC[role].get(resource, [])
    return action in allowed_actions
