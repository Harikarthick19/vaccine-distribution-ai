import sys
import httpx
sys.path.append("/Users/harikarthick/VaxD/vaccine_system/backend")
from security.auth import create_access_token
import asyncio

async def main():
    token = create_access_token({"sub": "admin@vaxai.ai", "role": "admin"})
    async with httpx.AsyncClient() as client:
        res = await client.post("http://127.0.0.1:8000/api/security/encrypt-record", 
                            json={
                                "patient_id": "PAT_0042",
                                "name": "Priya",
                                "age": 2,
                                "district": "Chennai",
                                "vaccine_received": "OPV",
                                "dose_number": 2,
                                "date_administered": "2026-04-21"
                            },
                            headers={"Authorization": f"Bearer {token}"})
        data = res.json()
        print("Encrypt:", res.status_code, data)

        res2 = await client.post("http://127.0.0.1:8000/api/security/decrypt-record",
                            json={
                                "encrypted_hex": data["encrypted_hex"],
                                "record_id": data["record_id"]
                            },
                            headers={"Authorization": f"Bearer {token}"})
        print("Decrypt:", res2.status_code, res2.text)

asyncio.run(main())

