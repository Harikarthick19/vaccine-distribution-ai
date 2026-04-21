import sys
sys.path.append("/Users/harikarthick/VaxD/vaccine_system/backend")
from api.routes_security import PatientRecordIn

data = {
    "patient_id": "PAT_0042",
    "name": "Priya Kumar",
    "age": 2,
    "district": "Chennai",
    "vaccine_received": "OPV",
    "dose_number": 2,
    "date_administered": "2026-04-21",
    "healthcare_worker_id": "admin@vax.tn.gov.in",
    "notes": "No adverse reactions"
}
try:
    record = PatientRecordIn(**data)
    print(record.dict())
except Exception as e:
    print("Validation Error:", e)

