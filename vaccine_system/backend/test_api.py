import urllib.request
import urllib.parse
import json

BASE_URL = "http://127.0.0.1:8000/api"

data = urllib.parse.urlencode({"username": "admin@vax.tn.gov.in", "password": "password123"}).encode("ascii")
req = urllib.request.Request(f"{BASE_URL}/auth/login", data=data)
try:
    with urllib.request.urlopen(req) as response:
        r_login = json.loads(response.read().decode())
except Exception as e:
    print("Login failed:", e)
    exit(1)

token = r_login["access_token"]
headers = {
    "Authorization": f"Bearer {token}",
    "Content-Type": "application/json"
}

payload = {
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

req_enc = urllib.request.Request(f"{BASE_URL}/security/encrypt-record", data=json.dumps(payload).encode("utf-8"), headers=headers)
try:
    with urllib.request.urlopen(req_enc) as response:
        print("Encrypt Status:", response.status)
        print("Encrypt Response:", response.read().decode())
except urllib.error.HTTPError as e:
    print("Encrypt Status:", e.code)
    print("Encrypt Response:", e.read().decode())
