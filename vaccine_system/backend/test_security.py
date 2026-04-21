import sys
sys.path.append("/Users/harikarthick/VaxD/vaccine_system/backend")
from security.encryption import encrypt_record, decrypt_record, role_check

patient_dict = {
    "patient_id": "P_001",
    "name": "Test",
    "age": 30,
    "district": "Chennai",
    "vaccine_received": "OPV",
    "dose_number": 1
}

encrypted_hex, record_id = encrypt_record(patient_dict)
print("Encrypted:", encrypted_hex)
decrypted = decrypt_record(encrypted_hex)
print("Decrypted:", decrypted)

print("Role Check:", role_check("doctor", "patient_records", "read"))

