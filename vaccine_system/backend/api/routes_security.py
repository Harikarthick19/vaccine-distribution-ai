"""
Security API routes for encryption/decryption and audit log management.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional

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
    """Schema for decryption request with role check."""
    encrypted_hex: str
    record_id: str
    role: str = "viewer"


@router.post("/encrypt-record", summary="Encrypt a patient record using AES (Fernet)")
async def encrypt_patient_record(record: PatientRecordIn):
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
        log_record_accessed(record_id, "admin", "write")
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
async def decrypt_patient_record(request: DecryptRequest):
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

        if not role_check(request.role, "patient_records", "read"):
            log_record_accessed(request.record_id, request.role, "read_denied")
            return {
                "status": "access_denied",
                "message": f"Access Denied: Role '{request.role}' does not have read access to patient records.",
                "role": request.role,
                "record_id": request.record_id
            }

        decrypted = decrypt_record(request.encrypted_hex)
        if decrypted is None:
            raise HTTPException(status_code=400, detail="Decryption failed. Invalid ciphertext or key mismatch.")

        log_record_accessed(request.record_id, request.role, "read")
        return {
            "status": "success",
            "role": request.role,
            "record_id": request.record_id,
            "decrypted_record": decrypted
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Decryption error: {str(e)}")


@router.get("/audit-log", summary="Return all hash chain events")
async def get_audit_log():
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


@router.get("/verify-chain", summary="Verify hash chain integrity")
async def verify_chain_integrity():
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
