"""
Synthetic Data Generator for AI-Based Secure Vaccine Distribution System.
Generates realistic CSV data for Tamil Nadu's 38 districts over 5 years (2019-2023).
"""

import sys
import random
import numpy as np
import pandas as pd
from pathlib import Path
from datetime import datetime, timedelta, date

# Ensure UTF-8 output so emoji characters don't crash on Windows cp1252
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

random.seed(42)
np.random.seed(42)

DATA_DIR = Path(__file__).parent

DISTRICTS = [
    "Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem",
    "Tirunelveli", "Tiruppur", "Vellore", "Erode", "Thoothukudi",
    "Dindigul", "Thanjavur", "Ranipet", "Sivaganga", "Kanchipuram",
    "Namakkal", "Cuddalore", "Kanyakumari", "Dharmapuri", "Krishnagiri",
    "Nagapattinam", "Nilgiris", "Perambalur", "Pudukkottai", "Ramanathapuram",
    "Ariyalur", "Chengalpattu", "Kallakurichi", "Karur", "Mayiladuthurai",
    "Tenkasi", "Tirupattur", "Tiruvannamalai", "Tiruvarur", "Villupuram",
    "Virudhunagar", "Theni", "Tiruvallur"
]

DISTRICT_POPULATIONS = {
    "Chennai": 7088000, "Coimbatore": 3458000, "Madurai": 3038000,
    "Tiruchirappalli": 2722000, "Salem": 3482000, "Tirunelveli": 3077000,
    "Tiruppur": 2479000, "Vellore": 3936000, "Erode": 2251000,
    "Thoothukudi": 1921000, "Dindigul": 2159000, "Thanjavur": 2405000,
    "Ranipet": 1210000, "Sivaganga": 1339000, "Kanchipuram": 1166000,
    "Namakkal": 1726000, "Cuddalore": 2605000, "Kanyakumari": 1870000,
    "Dharmapuri": 1506000, "Krishnagiri": 1883000, "Nagapattinam": 1616000,
    "Nilgiris": 735000, "Perambalur": 565000, "Pudukkottai": 1618000,
    "Ramanathapuram": 1353000, "Ariyalur": 754000, "Chengalpattu": 2556000,
    "Kallakurichi": 1370000, "Karur": 1065000, "Mayiladuthurai": 917000,
    "Tenkasi": 1407000, "Tirupattur": 1111000, "Tiruvannamalai": 2464000,
    "Tiruvarur": 1264000, "Villupuram": 2094000, "Virudhunagar": 1942000,
    "Theni": 1245000, "Tiruvallur": 3728000
}

DISTRICT_DEV_INDEX = {d: round(random.uniform(0.5, 0.95), 2) for d in DISTRICTS}
DISTRICT_DEV_INDEX["Chennai"] = 0.95
DISTRICT_DEV_INDEX["Coimbatore"] = 0.90
DISTRICT_DEV_INDEX["Ariyalur"] = 0.55
DISTRICT_DEV_INDEX["Perambalur"] = 0.52

YEARS = list(range(2019, 2024))
MONTHS = list(range(1, 13))
DISEASES = ['Measles', 'Polio', 'Hepatitis_B', 'Diphtheria', 'Pertussis', 'Tetanus']
VACCINES = ['BCG', 'OPV', 'DPT', 'Hepatitis_B', 'Measles', 'MR']


def generate_birth_rate():
    """Generate birth_rate.csv with seasonal variation."""
    print("  📊 Generating birth_rate.csv...")
    records = []
    for district in DISTRICTS:
        pop = DISTRICT_POPULATIONS[district]
        for year in YEARS:
            for month in MONTHS:
                base_bpr = round(random.uniform(14.0, 22.0), 2)
                seasonal = 1.0 + 0.08 * np.sin((month - 3) * np.pi / 6)
                bpr = round(base_bpr * seasonal, 2)
                total_births = int((bpr / 1000) * pop / 12 * (1 + random.uniform(-0.05, 0.05)))
                records.append({
                    "district": district,
                    "state": "Tamil Nadu",
                    "year": year,
                    "month": month,
                    "births_per_1000": bpr,
                    "total_births": max(total_births, 10)
                })
    df = pd.DataFrame(records)
    df.to_csv(DATA_DIR / "birth_rate.csv", index=False)
    print(f"    ✅ {len(df)} rows written to birth_rate.csv")
    return df


def generate_disease_incidence():
    """Generate disease_incidence.csv with outbreak spikes."""
    print("  📊 Generating disease_incidence.csv...")
    records = []
    outbreak_events = set()
    for _ in range(20):
        d = random.choice(DISTRICTS)
        dis = random.choice(DISEASES)
        y = random.choice(YEARS)
        m = random.choice(MONTHS)
        outbreak_events.add((d, dis, y, m))

    for district in DISTRICTS:
        pop = DISTRICT_POPULATIONS[district]
        for disease in DISEASES:
            for year in YEARS:
                for month in MONTHS:
                    base_cases = int(pop / 100000 * random.uniform(0.5, 3.0))
                    if (district, disease, year, month) in outbreak_events:
                        base_cases = int(base_cases * random.uniform(8, 20))
                    cases = max(base_cases, 0)
                    deaths = int(cases * random.uniform(0.001, 0.03))
                    incidence_rate = round(cases / pop * 100000, 4)
                    records.append({
                        "district": district,
                        "disease": disease,
                        "year": year,
                        "month": month,
                        "cases_reported": cases,
                        "deaths": deaths,
                        "incidence_rate_per_100k": incidence_rate
                    })
    df = pd.DataFrame(records)
    df.to_csv(DATA_DIR / "disease_incidence.csv", index=False)
    print(f"    ✅ {len(df)} rows written to disease_incidence.csv")
    return df


def generate_immunization_coverage():
    """Generate immunization_coverage.csv correlated with development index."""
    print("  📊 Generating immunization_coverage.csv...")
    records = []
    for district in DISTRICTS:
        dev_idx = DISTRICT_DEV_INDEX[district]
        pop = DISTRICT_POPULATIONS[district]
        for vaccine in VACCINES:
            for year in YEARS:
                for month in MONTHS:
                    target = int(pop / 12 * 0.02 * random.uniform(0.9, 1.1))
                    base_cov = dev_idx * 100 * random.uniform(0.75, 1.0)
                    coverage_pct = max(70.0, min(98.0, round(base_cov, 2)))
                    vaccinated = int(target * coverage_pct / 100)
                    dropout_rate = round(max(1.0, min(20.0, (100 - coverage_pct) * 0.4 + random.uniform(-2, 2))), 2)
                    records.append({
                        "district": district,
                        "vaccine": vaccine,
                        "year": year,
                        "month": month,
                        "target_children": target,
                        "vaccinated": vaccinated,
                        "coverage_pct": coverage_pct,
                        "dropout_rate": dropout_rate
                    })
    df = pd.DataFrame(records)
    df.to_csv(DATA_DIR / "immunization_coverage.csv", index=False)
    print(f"    ✅ {len(df)} rows written to immunization_coverage.csv")
    return df


def generate_storage_hubs():
    """Generate storage_hubs.csv with 8 Tamil Nadu hub locations."""
    print("  📊 Generating storage_hubs.csv...")
    hubs = [
        {"hub_id": "HUB_01", "hub_name": "Chennai Central Hub",       "district": "Chennai",         "latitude": 13.0827, "longitude": 80.2707, "capacity_doses": 50000},
        {"hub_id": "HUB_02", "hub_name": "Coimbatore Regional Hub",   "district": "Coimbatore",      "latitude": 11.0168, "longitude": 76.9558, "capacity_doses": 35000},
        {"hub_id": "HUB_03", "hub_name": "Madurai South Hub",         "district": "Madurai",         "latitude": 9.9252,  "longitude": 78.1198, "capacity_doses": 30000},
        {"hub_id": "HUB_04", "hub_name": "Trichy Central Hub",        "district": "Tiruchirappalli", "latitude": 10.7905, "longitude": 78.7047, "capacity_doses": 28000},
        {"hub_id": "HUB_05", "hub_name": "Salem North Hub",           "district": "Salem",           "latitude": 11.6643, "longitude": 78.1460, "capacity_doses": 25000},
        {"hub_id": "HUB_06", "hub_name": "Vellore East Hub",          "district": "Vellore",         "latitude": 12.9165, "longitude": 79.1325, "capacity_doses": 22000},
        {"hub_id": "HUB_07", "hub_name": "Tirunelveli South Hub",     "district": "Tirunelveli",     "latitude": 8.7139,  "longitude": 77.7567, "capacity_doses": 20000},
        {"hub_id": "HUB_08", "hub_name": "Thanjavur Delta Hub",       "district": "Thanjavur",       "latitude": 10.7870, "longitude": 79.1378, "capacity_doses": 18000},
    ]
    today = date.today()
    records = []
    for h in hubs:
        stock_pct = random.uniform(0.30, 0.90)
        temp = round(random.uniform(2.0, 8.0), 1)
        last_restocked = today - timedelta(days=random.randint(5, 45))
        records.append({
            **h,
            "current_stock": int(h["capacity_doses"] * stock_pct),
            "temperature_celsius": temp,
            "last_restocked_date": last_restocked.strftime("%Y-%m-%d")
        })
    df = pd.DataFrame(records)
    df.to_csv(DATA_DIR / "storage_hubs.csv", index=False)
    print(f"    ✅ {len(df)} rows written to storage_hubs.csv")
    return df


def generate_vaccine_supply():
    """Generate vaccine_supply.csv with near-expiry flags."""
    print("  📊 Generating vaccine_supply.csv...")
    today = date.today()
    records = []
    supply_id = 1
    hub_ids = [f"HUB_{str(i).zfill(2)}" for i in range(1, 9)]
    vaccine_costs = {"BCG": 12, "OPV": 8, "DPT": 25, "Hepatitis_B": 45, "Measles": 30, "MR": 35}

    for hub_id in hub_ids:
        for vaccine_type in VACCINES:
            for batch_num in range(1, random.randint(2, 4)):
                days_to_expiry = random.randint(10, 540)
                expiry = today + timedelta(days=days_to_expiry)
                doses = random.randint(500, 8000)
                records.append({
                    "supply_id": f"SUP_{supply_id:04d}",
                    "hub_id": hub_id,
                    "vaccine_type": vaccine_type,
                    "doses_available": doses,
                    "expiry_date": expiry.strftime("%Y-%m-%d"),
                    "cost_per_dose": vaccine_costs[vaccine_type] + random.uniform(-2, 2),
                    "batch_number": f"BATCH_{hub_id}_{vaccine_type}_{batch_num:02d}",
                    "near_expiry": days_to_expiry <= 30
                })
                supply_id += 1
    df = pd.DataFrame(records)
    df["cost_per_dose"] = df["cost_per_dose"].round(2)
    df.to_csv(DATA_DIR / "vaccine_supply.csv", index=False)
    print(f"    ✅ {len(df)} rows written to vaccine_supply.csv")
    return df


def generate_patient_records():
    """Generate 500 sample patient_records.csv."""
    print("  📊 Generating patient_records.csv...")
    first_names = ["Arun", "Priya", "Karthik", "Deepa", "Suresh", "Meena", "Raj", "Lakshmi",
                   "Vijay", "Geetha", "Anand", "Kavitha", "Siva", "Radha", "Bala", "Uma",
                   "Kumar", "Nisha", "Ravi", "Saranya", "Mani", "Divya", "Ganesh", "Pooja"]
    last_names = ["Kumar", "Raj", "Devi", "Murugan", "Selvan", "Krishnan", "Pillai", "Nair",
                  "Rajan", "Subramanian", "Natarajan", "Annamalai", "Veeramani", "Srinivasan"]
    records = []
    start_date = datetime(2022, 1, 1)
    for i in range(1, 501):
        fname = random.choice(first_names)
        lname = random.choice(last_names)
        district = random.choice(DISTRICTS)
        vaccine = random.choice(VACCINES)
        dose_num = random.randint(1, 3)
        admin_date = start_date + timedelta(days=random.randint(0, 730))
        worker_id = f"HW_{random.randint(1000, 9999)}"
        records.append({
            "patient_id": f"PAT_{i:04d}",
            "name": f"{fname} {lname}",
            "age": random.randint(0, 5),
            "district": district,
            "vaccine_received": vaccine,
            "dose_number": dose_num,
            "date_administered": admin_date.strftime("%Y-%m-%d"),
            "healthcare_worker_id": worker_id,
            "notes": f"Routine immunization - dose {dose_num} of {vaccine}"
        })
    df = pd.DataFrame(records)
    df.to_csv(DATA_DIR / "patient_records.csv", index=False)
    print(f"    ✅ {len(df)} rows written to patient_records.csv")
    return df


if __name__ == "__main__":
    print("🚀 Starting synthetic data generation for Tamil Nadu Vaccine Distribution System...")
    print(f"   Output directory: {DATA_DIR}")
    print()
    generate_birth_rate()
    generate_disease_incidence()
    generate_immunization_coverage()
    generate_storage_hubs()
    generate_vaccine_supply()
    generate_patient_records()
    print()
    print("✅ All CSV files generated successfully!")
    print(f"   Files saved to: {DATA_DIR}")
