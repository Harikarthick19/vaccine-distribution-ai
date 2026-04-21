"""
Security API routes for encryption/decryption and audit log management.
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, List
from security.auth import get_current_user, PermissionChecker

router = APIRouter()


class PatientRecordIn(BaseModel):
    """Schema for patient record to encrypt."""
    patient_id: str
    name: str
    age: int
    district: str
    vaccine_received: str
    dose_number: int
    date_administered: Optional[str] = None
    healthcare_worker_id: Optional[str] = None
    notes: Optional[str] = None


class DecryptRequest(BaseModel):
    """Schema for decryption request."""
    encrypted_hex: str
    record_id: str


@router.post("/encrypt-record", summary="Encrypt a patient record using AES (Fernet)")
async def encrypt_patient_record(record: PatientRecordIn, current_user: dict = Depends(get_current_user)):
    """
    Encrypt a patient record and return the ciphertext.

    Uses Fernet (AES-128-CBC + HMAC-SHA256) for authenticated encryption.
    Also logs the access event to the hash chain audit trail.

    Args:
        record: Patient record data to encrypt.

    Returns:
        JSON with encrypted_hex and record_id.
    """
    try:
        from security.encryption import encrypt_record
        from security.hash_chain import log_record_accessed
        patient_dict = record.dict()
        encrypted_hex, record_id = encrypt_record(patient_dict)
        log_record_accessed(record_id, current_user["role"], "write", user_id=current_user["email"])
        return {
            "status": "success",
            "record_id": record_id,
            "encrypted_hex": encrypted_hex,
            "hex_length": len(encrypted_hex),
            "message": "Record encrypted with AES-128-CBC (Fernet). Store the encrypted_hex securely."
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Encryption error: {str(e)}")


@router.post("/decrypt-record", summary="Decrypt a patient record with RBAC enforcement")
async def decrypt_patient_record(request: DecryptRequest, current_user: dict = Depends(get_current_user)):
    """
    Decrypt a patient record after verifying role-based access permissions.

    Roles and permissions:
    - admin: full access
    - doctor: read patient records
    - logistics_officer: no patient record access
    - viewer: read-only

    Args:
        request: Decryption request with hex data, record_id, and role.

    Returns:
        JSON with decrypted record or Access Denied message.
    """
    try:
        from security.encryption import decrypt_record, role_check
        from security.hash_chain import log_record_accessed
        
        role = current_user["role"]

        if not role_check(role, "patient_records", "read"):
            log_record_accessed(request.record_id, role, "read_denied", user_id=current_user["email"])
            return {
                "status": "access_denied",
                "message": f"Access Denied: Role '{role}' does not have read access to patient records.",
                "role": role,
                "record_id": request.record_id
            }

        decrypted = decrypt_record(request.encrypted_hex)
        if decrypted is None:
            raise HTTPException(status_code=400, detail="Decryption failed. Invalid ciphertext or key mismatch.")

        log_record_accessed(request.record_id, role, "read", user_id=current_user["email"])
        return {
            "status": "success",
            "role": role,
            "record_id": request.record_id,
            "decrypted_record": decrypted
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Decryption error: {str(e)}")


@router.get("/audit-log", summary="Return all hash chain events")
async def get_audit_log(current_user: dict = Depends(get_current_user)):
    """
    Return the complete tamper-proof audit log from the hash chain.

    Returns:
        JSON list of all logged events with timestamps and hash values.
    """
    try:
        from security.hash_chain import get_chain
        chain = get_chain()
        return {
            "status": "success",
            "total_events": len(chain),
            "events": chain
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Audit log error: {str(e)}")


@router.post("/generate-rsa-keys", summary="Generate RSA-2048 key pair")
async def generate_rsa_keys(current_user: dict = Depends(PermissionChecker("admin"))):
    """
    Generate a new RSA-2048 key pair for inter-service message encryption.
    Saves keys to PEM files in the security directory.

    Returns:
        JSON with public key PEM and key metadata.
    """
    try:
        from security.encryption import generate_rsa_keys
        result = generate_rsa_keys()
        return {"status": "success", **result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"RSA key generation error: {str(e)}")


class RSAEncryptRequest(BaseModel):
    """Schema for RSA encryption request."""
    plaintext: str


@router.post("/rsa-encrypt", summary="Encrypt a message using RSA public key")
async def rsa_encrypt_message(request: RSAEncryptRequest, current_user: dict = Depends(get_current_user)):
    """
    Encrypt a message using RSA-2048 OAEP (SHA-256 padding).
    Simulates secure inter-service communication.

    Returns:
        JSON with base64-encoded ciphertext.
    """
    try:
        from security.encryption import rsa_encrypt, rsa_decrypt
        ciphertext = rsa_encrypt(request.plaintext)
        if not ciphertext:
            raise HTTPException(status_code=400, detail="RSA encryption failed. Generate keys first.")
        decrypted = rsa_decrypt(ciphertext)
        return {
            "status": "success",
            "original_length": len(request.plaintext),
            "ciphertext_b64": ciphertext[:64] + "...",
            "ciphertext_length": len(ciphertext),
            "round_trip_verified": decrypted == request.plaintext,
            "algorithm": "RSA-2048 OAEP + SHA-256"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"RSA encrypt error: {str(e)}")


class ZeroTrustRequest(BaseModel):
    """Schema for Zero Trust validation request."""
    role: str
    resource: str
    action: str
    request_hour_utc: Optional[int] = None


@router.post("/zero-trust-validate", summary="Zero Trust access validation")
async def zero_trust_validate_endpoint(request: ZeroTrustRequest, current_user: dict = Depends(get_current_user)):
    """
    Validate access under Zero Trust Architecture:
    Never trust, always verify — checks role, resource, action, and time-of-day.

    Returns:
        JSON with allowed boolean, trust score, and policy details.
    """
    try:
        from security.encryption import zero_trust_validate
        result = zero_trust_validate(
            role=request.role,
            resource=request.resource,
            action=request.action,
            request_hour_utc=request.request_hour_utc
        )
        log_action = "read" if request.action == "read" else "write"
        from security.hash_chain import log_record_accessed
        log_record_accessed(f"ZT_{request.resource}", request.role, f"zero_trust_{log_action}")
        return {"status": "success", **result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Zero Trust error: {str(e)}")


@router.get("/rbac-matrix", summary="Return full RBAC permission matrix")
async def get_rbac_matrix():
    """
    Return the full Role-Based Access Control permission matrix
    and Zero Trust time-of-day policies for all roles.

    Returns:
        JSON with roles, resources, and permission matrix.
    """
    try:
        from security.encryption import get_rbac_matrix
        return {"status": "success", **get_rbac_matrix()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"RBAC matrix error: {str(e)}")


@router.get("/verify-chain", summary="Verify hash chain integrity")
async def verify_chain_integrity(current_user: dict = Depends(get_current_user)):
    """
    Verify the integrity of the complete audit log hash chain.

    Rehashes every block and checks for any tampering or corruption.

    Returns:
        JSON with is_valid boolean and verification details.
    """
    try:
        from security.hash_chain import verify_chain, get_chain
        is_valid = verify_chain()
        chain = get_chain()
        return {
            "status": "success",
            "is_valid": is_valid,
            "total_blocks": len(chain),
            "message": "✅ Chain integrity verified. No tampering detected." if is_valid
                       else "❌ Chain integrity FAILED. Possible data tampering detected!",
            "verification_algorithm": "SHA-256 sequential hash linking"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Verification error: {str(e)}")
