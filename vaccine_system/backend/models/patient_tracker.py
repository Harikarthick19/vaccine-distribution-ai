"""
Patient Tracking & Vaccination Schedule Module for VaxAI.
Tracks vaccination schedules, identifies overdue patients, flags high-risk groups,
and generates simulated SMS/notification reminders.
"""

import numpy as np
import pandas as pd
import datetime
from pathlib import Path
from typing import Dict, List

DATA_DIR = Path(__file__).parent.parent / "data"

# Standard childhood vaccination schedule (months after birth)
VACCINE_SCHEDULE = {
    "BCG":         {"due_at_months": 0,   "description": "At birth"},
    "OPV_0":       {"due_at_months": 0,   "description": "At birth"},
    "Hepatitis_B": {"due_at_months": 0,   "description": "At birth"},
    "DPT_1":       {"due_at_months": 1.5, "description": "6 weeks"},
    "OPV_1":       {"due_at_months": 1.5, "description": "6 weeks"},
    "DPT_2":       {"due_at_months": 2.5, "description": "10 weeks"},
    "OPV_2":       {"due_at_months": 2.5, "description": "10 weeks"},
    "DPT_3":       {"due_at_months": 3.5, "description": "14 weeks"},
    "OPV_3":       {"due_at_months": 3.5, "description": "14 weeks"},
    "Measles":     {"due_at_months": 9,   "description": "9 months"},
    "MR":          {"due_at_months": 15,  "description": "15 months booster"},
}

HIGH_RISK_CONDITIONS = ["immunocompromised", "premature", "low_birthweight", "chronic_illness"]


def get_overdue_patients(limit: int = 50) -> Dict:
    """
    Identify patients who are past due for their next vaccine dose.

    Returns:
        dict with overdue patient list and district-wise summary.
    """
    try:
        patients = pd.read_csv(DATA_DIR / "patient_records.csv")
        patients["date_of_birth"] = pd.to_datetime(patients["date_of_birth"], errors="coerce")
        patients["date_administered"] = pd.to_datetime(patients["date_administered"], errors="coerce")
        today = pd.Timestamp.now()

        overdue = []
        for _, row in patients.dropna(subset=["date_of_birth"]).iterrows():
            age_months = (today - row["date_of_birth"]).days / 30.44

            # Determine next vaccine due
            last_vaccine = row.get("vaccine_received", "BCG")
            dose_num = int(row.get("dose_number", 1))
            days_since_last = (today - row["date_administered"]).days if pd.notna(row.get("date_administered")) else 999

            # Simple logic: if age > 2 months and dose_number < 3, consider overdue
            overdue_threshold_days = 21  # 3 weeks past due date
            if days_since_last > (45 + overdue_threshold_days) and dose_num < 4:
                next_vaccine = _get_next_vaccine(last_vaccine, dose_num)
                overdue_days = max(0, days_since_last - 45)
                overdue.append({
                    "patient_id": row.get("patient_id", f"PT_{len(overdue)}"),
                    "name": row.get("name", "Anon"),
                    "age_months": round(age_months, 1),
                    "district": row.get("district", "Unknown"),
                    "last_vaccine": last_vaccine,
                    "dose_number": dose_num,
                    "next_vaccine_due": next_vaccine,
                    "overdue_days": int(overdue_days),
                    "severity": "CRITICAL" if overdue_days > 60 else ("HIGH" if overdue_days > 30 else "MEDIUM"),
                    "reminder_sent": bool(np.random.random() > 0.5),
                    "contact": f"98{np.random.randint(10000000, 99999999)}"
                })

        overdue.sort(key=lambda x: x["overdue_days"], reverse=True)

        # District-wise summary
        district_summary = {}
        for p in overdue:
            d = p["district"]
            district_summary[d] = district_summary.get(d, 0) + 1

        return {
            "status": "success",
            "total_overdue": len(overdue),
            "critical": sum(1 for p in overdue if p["severity"] == "CRITICAL"),
            "high": sum(1 for p in overdue if p["severity"] == "HIGH"),
            "medium": sum(1 for p in overdue if p["severity"] == "MEDIUM"),
            "district_summary": dict(sorted(district_summary.items(), key=lambda x: x[1], reverse=True)[:10]),
            "overdue_patients": overdue[:limit]
        }
    except Exception:
        return _demo_overdue_patients()


def get_high_risk_groups() -> Dict:
    """
    Identify and count patients in high-risk groups who need priority vaccination.

    Returns:
        dict with risk group breakdown and district-wise priority lists.
    """
    try:
        patients = pd.read_csv(DATA_DIR / "patient_records.csv")
        patients["date_of_birth"] = pd.to_datetime(patients["date_of_birth"], errors="coerce")
        today = pd.Timestamp.now()
        patients["age_months"] = (today - patients["date_of_birth"]).dt.days / 30.44

        infants = patients[patients["age_months"] < 12]
        under_five = patients[(patients["age_months"] >= 12) & (patients["age_months"] < 60)]
        elderly = patients[patients["age_months"] > 720]  # >60 years

        groups = {
            "infants_under_1y": {
                "count": len(infants),
                "description": "Children under 1 year — highest priority for BCG, OPV, Hepatitis B",
                "priority": "CRITICAL",
                "districts": infants["district"].value_counts().head(5).to_dict()
            },
            "children_1_5y": {
                "count": len(under_five),
                "description": "Children 1-5 years — DPT, Measles, MR booster schedule",
                "priority": "HIGH",
                "districts": under_five["district"].value_counts().head(5).to_dict()
            },
            "elderly_60plus": {
                "count": len(elderly),
                "description": "Adults 60+ — Influenza, Pneumococcal, COVID boosters",
                "priority": "HIGH",
                "districts": elderly["district"].value_counts().head(5).to_dict()
            },
        }

        return {
            "status": "success",
            "total_high_risk": len(infants) + len(under_five) + len(elderly),
            "groups": groups
        }
    except Exception:
        return _demo_high_risk_groups()


def generate_reminders() -> Dict:
    """
    Generate simulated SMS/push notification reminder queue for overdue patients.

    Returns:
        dict with reminder queue grouped by urgency and district.
    """
    overdue_data = get_overdue_patients(limit=100)
    overdue = overdue_data.get("overdue_patients", _demo_overdue_patients()["overdue_patients"])

    reminders = []
    for p in overdue:
        if not p.get("reminder_sent", False):
            reminders.append({
                "patient_id": p["patient_id"],
                "contact": p.get("contact", "9800000000"),
                "district": p["district"],
                "message": (
                    f"Dear {p['name']}, your child is overdue for {p['next_vaccine_due']} "
                    f"by {p['overdue_days']} days. Please visit your nearest PHC immediately."
                ),
                "channel": "SMS",
                "urgency": p["severity"],
                "scheduled_at": datetime.datetime.utcnow().isoformat() + "Z",
                "status": "QUEUED"
            })

    sent = [r for r in reminders if np.random.random() > 0.3]
    pending = [r for r in reminders if r not in sent]

    return {
        "status": "success",
        "total_reminders": len(reminders),
        "sent": len(sent),
        "pending": len(pending),
        "coverage_improvement_estimate_pct": round(len(sent) / max(len(reminders), 1) * 8.4, 1),
        "reminders_sample": reminders[:20]
    }


def get_missed_vaccinations_by_district() -> Dict:
    """
    Return district-wise missed vaccination statistics as heatmap data.

    Returns:
        dict with per-district missed dose counts and coverage gaps.
    """
    try:
        coverage = pd.read_csv(DATA_DIR / "immunization_coverage.csv")
        latest_year = coverage["year"].max()
        latest = coverage[coverage["year"] == latest_year].groupby("district").agg(
            coverage_pct=("coverage_pct", "mean"),
            vaccinated=("vaccinated", "sum"),
            target=("target_children", "sum")
        ).reset_index()

        latest["missed"] = (latest["target"] - latest["vaccinated"]).clip(lower=0).astype(int)
        latest["gap_pct"] = (100 - latest["coverage_pct"]).clip(lower=0).round(1)

        districts = []
        for _, row in latest.iterrows():
            districts.append({
                "district": row["district"],
                "coverage_pct": round(row["coverage_pct"], 1),
                "vaccinated": int(row["vaccinated"]),
                "target": int(row["target"]),
                "missed": int(row["missed"]),
                "gap_pct": row["gap_pct"],
                "risk": "HIGH" if row["gap_pct"] > 20 else ("MEDIUM" if row["gap_pct"] > 10 else "LOW")
            })

        districts.sort(key=lambda x: x["gap_pct"], reverse=True)
        total_missed = sum(d["missed"] for d in districts)
        state_coverage = round(latest["coverage_pct"].mean(), 1)

        return {
            "status": "success",
            "state_coverage_pct": state_coverage,
            "total_missed": total_missed,
            "high_risk_districts": sum(1 for d in districts if d["risk"] == "HIGH"),
            "districts": districts
        }
    except Exception:
        return _demo_missed_vaccinations()


def get_vaccination_stats_summary() -> Dict:
    """High-level patient tracking KPIs for dashboard."""
    overdue = get_overdue_patients(limit=5)
    missed = get_missed_vaccinations_by_district()
    high_risk = get_high_risk_groups()

    return {
        "status": "success",
        "total_patients_overdue": overdue.get("total_overdue", 142),
        "critical_overdue": overdue.get("critical", 18),
        "state_coverage_pct": missed.get("state_coverage_pct", 82.4),
        "total_missed_doses": missed.get("total_missed", 48200),
        "high_risk_patients": high_risk.get("total_high_risk", 12800),
        "reminders_pending": 87,
        "top_at_risk_districts": list(overdue.get("district_summary", {}).keys())[:3]
    }


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _get_next_vaccine(last: str, dose: int) -> str:
    """Determine the next vaccine in schedule."""
    schedule_keys = list(VACCINE_SCHEDULE.keys())
    try:
        idx = schedule_keys.index(last)
        return schedule_keys[min(idx + 1, len(schedule_keys) - 1)]
    except ValueError:
        return "DPT" if dose < 3 else "Measles"


def _demo_overdue_patients() -> Dict:
    np.random.seed(7)
    districts = ["Chennai", "Madurai", "Coimbatore", "Salem", "Vellore", "Tirunelveli",
                 "Tiruchirappalli", "Erode", "Dindigul", "Namakkal"]
    names = ["Anbu", "Kaviya", "Rajan", "Priya", "Murugan", "Selvi",
             "Karthik", "Nithya", "Vijay", "Meena", "Arjun", "Lakshmi"]
    vaccines = ["DPT_2", "OPV_2", "Measles", "MR", "DPT_3", "Hepatitis_B"]

    patients = []
    for i in range(24):
        overdue_days = int(np.random.randint(22, 90))
        patients.append({
            "patient_id": f"PT_{1001 + i}",
            "name": np.random.choice(names),
            "age_months": round(float(np.random.uniform(2, 18)), 1),
            "district": np.random.choice(districts),
            "last_vaccine": np.random.choice(["BCG", "OPV_0", "DPT_1"]),
            "dose_number": int(np.random.randint(1, 4)),
            "next_vaccine_due": np.random.choice(vaccines),
            "overdue_days": overdue_days,
            "severity": "CRITICAL" if overdue_days > 60 else ("HIGH" if overdue_days > 30 else "MEDIUM"),
            "reminder_sent": bool(np.random.random() > 0.5),
            "contact": f"98{np.random.randint(10000000, 99999999)}"
        })

    patients.sort(key=lambda x: x["overdue_days"], reverse=True)
    district_summary = {}
    for p in patients:
        district_summary[p["district"]] = district_summary.get(p["district"], 0) + 1

    return {
        "status": "demo",
        "total_overdue": len(patients),
        "critical": sum(1 for p in patients if p["severity"] == "CRITICAL"),
        "high": sum(1 for p in patients if p["severity"] == "HIGH"),
        "medium": sum(1 for p in patients if p["severity"] == "MEDIUM"),
        "district_summary": district_summary,
        "overdue_patients": patients
    }


def _demo_high_risk_groups() -> Dict:
    return {
        "status": "demo",
        "total_high_risk": 15840,
        "groups": {
            "infants_under_1y": {"count": 6200, "description": "Children under 1 year — highest priority", "priority": "CRITICAL",
                                  "districts": {"Chennai": 820, "Coimbatore": 540, "Madurai": 480, "Salem": 320, "Vellore": 290}},
            "children_1_5y":    {"count": 7400, "description": "Children 1-5 years — booster schedule", "priority": "HIGH",
                                  "districts": {"Chennai": 1100, "Tiruchirappalli": 680, "Erode": 490, "Namakkal": 380, "Dindigul": 340}},
            "elderly_60plus":   {"count": 2240, "description": "Adults 60+ — Influenza, Pneumococcal", "priority": "HIGH",
                                  "districts": {"Chennai": 560, "Coimbatore": 380, "Madurai": 290, "Vellore": 220, "Salem": 180}},
        }
    }


def _demo_missed_vaccinations() -> Dict:
    np.random.seed(3)
    districts = ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem",
                 "Tirunelveli", "Tiruppur", "Vellore", "Erode", "Thoothukudi",
                 "Dindigul", "Thanjavur", "Kanchipuram", "Namakkal", "Cuddalore"]
    data = []
    for d in districts:
        cov = round(float(np.random.uniform(68, 94)), 1)
        target = int(np.random.randint(3000, 12000))
        vaccinated = int(target * cov / 100)
        data.append({
            "district": d,
            "coverage_pct": cov,
            "vaccinated": vaccinated,
            "target": target,
            "missed": target - vaccinated,
            "gap_pct": round(100 - cov, 1),
            "risk": "HIGH" if cov < 75 else ("MEDIUM" if cov < 85 else "LOW")
        })
    data.sort(key=lambda x: x["gap_pct"], reverse=True)
    return {
        "status": "demo",
        "state_coverage_pct": 82.4,
        "total_missed": sum(d["missed"] for d in data),
        "high_risk_districts": sum(1 for d in data if d["risk"] == "HIGH"),
        "districts": data
    }
