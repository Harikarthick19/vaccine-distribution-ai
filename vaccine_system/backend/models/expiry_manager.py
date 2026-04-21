"""
Expiry & Wastage Management Module for VaxAI.
Implements FEFO (First Expiry First Out) strategy, cross-hub redistribution
simulation, and wastage forecasting.
"""

import numpy as np
import pandas as pd
import datetime
from pathlib import Path
from typing import Dict, List

DATA_DIR = Path(__file__).parent.parent / "data"

DISTRICT_HUB_MAP = {
    "Chennai": "HUB_01", "Chengalpattu": "HUB_01", "Kanchipuram": "HUB_01",
    "Tiruvallur": "HUB_01", "Villupuram": "HUB_01", "Cuddalore": "HUB_01",
    "Coimbatore": "HUB_02", "Tiruppur": "HUB_02", "Erode": "HUB_02",
    "Nilgiris": "HUB_02", "Dharmapuri": "HUB_02",
    "Madurai": "HUB_03", "Dindigul": "HUB_03", "Theni": "HUB_03",
    "Virudhunagar": "HUB_03", "Sivaganga": "HUB_03", "Ramanathapuram": "HUB_03",
    "Tiruchirappalli": "HUB_04", "Karur": "HUB_04", "Perambalur": "HUB_04",
    "Ariyalur": "HUB_04", "Pudukkottai": "HUB_04",
    "Salem": "HUB_05", "Namakkal": "HUB_05", "Krishnagiri": "HUB_05",
    "Tirupattur": "HUB_05", "Kallakurichi": "HUB_05",
    "Vellore": "HUB_06", "Ranipet": "HUB_06", "Tiruvannamalai": "HUB_06",
    "Tirunelveli": "HUB_07", "Thoothukudi": "HUB_07", "Kanyakumari": "HUB_07",
    "Tenkasi": "HUB_07",
    "Thanjavur": "HUB_08", "Nagapattinam": "HUB_08", "Tiruvarur": "HUB_08",
    "Mayiladuthurai": "HUB_08",
}


def get_fefo_dispatch_queue() -> Dict:
    """
    Generate FEFO-ordered dispatch queue — oldest expiry first.

    Returns:
        dict with ordered dispatch queue, wastage risk items, and summary stats.
    """
    try:
        supply = pd.read_csv(DATA_DIR / "vaccine_supply.csv")
        hubs = pd.read_csv(DATA_DIR / "storage_hubs.csv")

        supply["expiry_date"] = pd.to_datetime(supply["expiry_date"])
        today = pd.Timestamp.now()
        supply["days_to_expiry"] = (supply["expiry_date"] - today).dt.days.clip(lower=0)
        supply = supply.merge(hubs[["hub_id", "hub_name"]], on="hub_id", how="left")

        # FEFO sort: ascending expiry date, descending doses (use most stock first if same date)
        fefo = supply.sort_values(["days_to_expiry", "doses_available"], ascending=[True, False])

        queue = []
        for _, row in fefo.iterrows():
            days = int(row["days_to_expiry"])
            urgency = "CRITICAL" if days <= 7 else ("HIGH" if days <= 14 else ("MEDIUM" if days <= 30 else "LOW"))
            if urgency == "LOW":
                continue  # Only include items needing FEFO attention

            queue.append({
                "supply_id": row["supply_id"],
                "hub_id": row["hub_id"],
                "hub_name": row.get("hub_name", row["hub_id"]),
                "vaccine_type": row["vaccine_type"],
                "doses_available": int(row["doses_available"]),
                "expiry_date": row["expiry_date"].strftime("%Y-%m-%d"),
                "days_to_expiry": days,
                "urgency": urgency,
                "fefo_rank": len(queue) + 1,
                "action": (
                    "Dispatch IMMEDIATELY — critical expiry risk" if days <= 7
                    else "Dispatch within 48 hours" if days <= 14
                    else "Schedule dispatch this week"
                ),
                "recommended_districts": _get_recommended_districts(row["hub_id"], int(row["doses_available"]))
            })

        # Wastage risk summary
        total_at_risk = int(fefo[fefo["days_to_expiry"] <= 30]["doses_available"].sum())
        will_expire = int(fefo[fefo["days_to_expiry"] <= 7]["doses_available"].sum())
        total_supply = int(supply["doses_available"].sum())
        wastage_pct = round(will_expire / max(total_supply, 1) * 100, 2)

        return {
            "status": "success",
            "strategy": "FEFO — First Expiry First Out",
            "total_queue_items": len(queue),
            "total_doses_at_risk": total_at_risk,
            "doses_critical_expiry": will_expire,
            "total_supply": total_supply,
            "projected_wastage_pct": wastage_pct,
            "fefo_queue": queue
        }
    except Exception:
        return _demo_fefo_queue()


def simulate_redistribution() -> Dict:
    """
    Simulate cross-hub stock redistribution to minimize wastage.
    Identifies hubs with excess near-expiry stock and recommends transfers
    to hubs/districts with high demand.

    Returns:
        dict with transfer recommendations and projected savings.
    """
    try:
        supply = pd.read_csv(DATA_DIR / "vaccine_supply.csv")
        hubs = pd.read_csv(DATA_DIR / "storage_hubs.csv")

        supply["expiry_date"] = pd.to_datetime(supply["expiry_date"])
        today = pd.Timestamp.now()
        supply["days_to_expiry"] = (supply["expiry_date"] - today).dt.days.clip(lower=0)

        # Hubs with near-expiry (source) vs hubs with capacity (target)
        hub_supply = supply.groupby("hub_id").agg(
            total_doses=("doses_available", "sum"),
            near_expiry_doses=("doses_available", lambda x: supply.loc[x.index][supply.loc[x.index, "days_to_expiry"] <= 14]["doses_available"].sum())
        ).reset_index()
        hub_supply = hub_supply.merge(hubs[["hub_id", "hub_name", "capacity_doses", "current_stock"]], on="hub_id", how="left")
        hub_supply["utilization"] = hub_supply["current_stock"] / hub_supply["capacity_doses"].clip(lower=1)

        transfers = []
        for _, row in hub_supply.iterrows():
            if row["near_expiry_doses"] > 500:
                # Find best target hub (lowest utilization)
                target = hub_supply[hub_supply["hub_id"] != row["hub_id"]].sort_values("utilization").iloc[0]
                transfers.append({
                    "from_hub": row["hub_id"],
                    "from_hub_name": row.get("hub_name", row["hub_id"]),
                    "to_hub": target["hub_id"],
                    "to_hub_name": target.get("hub_name", target["hub_id"]),
                    "doses_to_transfer": int(row["near_expiry_doses"]),
                    "estimated_savings_inr": int(row["near_expiry_doses"] * 8.5),
                    "wastage_prevented_pct": round(row["near_expiry_doses"] / max(row["total_doses"], 1) * 100, 1),
                    "action": "Cross-hub transfer recommended"
                })

        total_doses_saved = sum(t["doses_to_transfer"] for t in transfers)
        total_savings = sum(t["estimated_savings_inr"] for t in transfers)

        return {
            "status": "success",
            "total_transfers_recommended": len(transfers),
            "total_doses_to_save": total_doses_saved,
            "total_savings_inr": total_savings,
            "transfers": transfers
        }
    except Exception:
        return {
            "status": "demo",
            "total_transfers_recommended": 3,
            "total_doses_to_save": 14200,
            "total_savings_inr": 120700,
            "transfers": [
                {"from_hub": "HUB_02", "from_hub_name": "Coimbatore Regional Hub",
                 "to_hub": "HUB_03", "to_hub_name": "Madurai South Hub",
                 "doses_to_transfer": 6200, "estimated_savings_inr": 52700,
                 "wastage_prevented_pct": 18.4, "action": "Cross-hub transfer recommended"},
                {"from_hub": "HUB_07", "from_hub_name": "Tirunelveli South Hub",
                 "to_hub": "HUB_04", "to_hub_name": "Trichy Central Hub",
                 "doses_to_transfer": 4800, "estimated_savings_inr": 40800,
                 "wastage_prevented_pct": 11.2, "action": "Cross-hub transfer recommended"},
                {"from_hub": "HUB_01", "from_hub_name": "Chennai Central Hub",
                 "to_hub": "HUB_08", "to_hub_name": "Thanjavur Delta Hub",
                 "doses_to_transfer": 3200, "estimated_savings_inr": 27200,
                 "wastage_prevented_pct": 6.8, "action": "Cross-hub transfer recommended"},
            ]
        }


def predict_wastage_pct() -> Dict:
    """
    Forecast vaccine wastage percentage over the next 30 days using
    supply-demand gap analysis and expiry timeline.

    Returns:
        dict with projected wastage by week and vaccine type.
    """
    try:
        supply = pd.read_csv(DATA_DIR / "vaccine_supply.csv")
        supply["expiry_date"] = pd.to_datetime(supply["expiry_date"])
        today = pd.Timestamp.now()
        supply["days_to_expiry"] = (supply["expiry_date"] - today).dt.days.clip(lower=0)

        total = supply["doses_available"].sum()
        week_wastage = []
        for week in range(1, 5):
            at_risk = supply[(supply["days_to_expiry"] >= (week - 1) * 7) &
                             (supply["days_to_expiry"] < week * 7)]["doses_available"].sum()
            # Assume 60% of near-expiry can be dispatched in time
            actual_waste = at_risk * 0.40
            week_wastage.append({
                "week": f"Week {week}",
                "at_risk_doses": int(at_risk),
                "projected_waste": int(actual_waste),
                "salvage_potential": int(at_risk * 0.60),
                "wastage_pct": round(actual_waste / max(total, 1) * 100, 2)
            })

        total_wastage = sum(w["projected_waste"] for w in week_wastage)
        by_vaccine = supply.groupby("vaccine_type").apply(
            lambda g: round(g[g["days_to_expiry"] <= 30]["doses_available"].sum() / max(g["doses_available"].sum(), 1) * 100, 1)
        ).to_dict()

        return {
            "status": "success",
            "total_supply": int(total),
            "projected_total_wastage": total_wastage,
            "projected_wastage_pct": round(total_wastage / max(total, 1) * 100, 2),
            "baseline_wastage_pct": 12.5,
            "fefo_reduced_wastage_pct": round(total_wastage / max(total, 1) * 100 * 0.65, 2),
            "weekly_breakdown": week_wastage,
            "by_vaccine_type": by_vaccine
        }
    except Exception:
        return {
            "status": "demo",
            "total_supply": 284000,
            "projected_total_wastage": 18200,
            "projected_wastage_pct": 6.4,
            "baseline_wastage_pct": 12.5,
            "fefo_reduced_wastage_pct": 4.2,
            "weekly_breakdown": [
                {"week": "Week 1", "at_risk_doses": 12800, "projected_waste": 5120, "salvage_potential": 7680, "wastage_pct": 1.8},
                {"week": "Week 2", "at_risk_doses": 19400, "projected_waste": 7760, "salvage_potential": 11640, "wastage_pct": 2.7},
                {"week": "Week 3", "at_risk_doses": 10200, "projected_waste": 4080, "salvage_potential": 6120, "wastage_pct": 1.4},
                {"week": "Week 4", "at_risk_doses": 3200, "projected_waste": 1280, "salvage_potential": 1920, "wastage_pct": 0.5},
            ],
            "by_vaccine_type": {"BCG": 4.2, "OPV": 8.1, "DPT": 3.6, "Measles": 5.9, "Hepatitis_B": 2.1, "MR": 6.7}
        }


def _get_recommended_districts(hub_id: str, doses: int) -> List[str]:
    """Return districts with high demand served by the given hub."""
    hub_districts = [d for d, h in DISTRICT_HUB_MAP.items() if h == hub_id]
    n = max(1, min(3, doses // 500))
    return hub_districts[:n]


def _demo_fefo_queue() -> Dict:
    return {
        "status": "demo",
        "strategy": "FEFO — First Expiry First Out",
        "total_queue_items": 5,
        "total_doses_at_risk": 31200,
        "doses_critical_expiry": 12800,
        "total_supply": 284000,
        "projected_wastage_pct": 4.5,
        "fefo_queue": [
            {"supply_id": "SUP_003", "hub_id": "HUB_02", "hub_name": "Coimbatore Regional Hub",
             "vaccine_type": "OPV", "doses_available": 12800, "expiry_date": "2025-05-01",
             "days_to_expiry": 6, "urgency": "CRITICAL", "fefo_rank": 1,
             "action": "Dispatch IMMEDIATELY — critical expiry risk",
             "recommended_districts": ["Coimbatore", "Tiruppur", "Erode"]},
            {"supply_id": "SUP_024", "hub_id": "HUB_07", "hub_name": "Tirunelveli South Hub",
             "vaccine_type": "Measles", "doses_available": 8900, "expiry_date": "2025-05-05",
             "days_to_expiry": 11, "urgency": "HIGH", "fefo_rank": 2,
             "action": "Dispatch within 48 hours",
             "recommended_districts": ["Tirunelveli", "Thoothukudi", "Kanyakumari"]},
            {"supply_id": "SUP_011", "hub_id": "HUB_05", "hub_name": "Salem North Hub",
             "vaccine_type": "BCG", "doses_available": 4200, "expiry_date": "2025-05-08",
             "days_to_expiry": 14, "urgency": "HIGH", "fefo_rank": 3,
             "action": "Dispatch within 48 hours",
             "recommended_districts": ["Salem", "Namakkal"]},
            {"supply_id": "SUP_019", "hub_id": "HUB_01", "hub_name": "Chennai Central Hub",
             "vaccine_type": "DPT", "doses_available": 3100, "expiry_date": "2025-05-18",
             "days_to_expiry": 24, "urgency": "MEDIUM", "fefo_rank": 4,
             "action": "Schedule dispatch this week",
             "recommended_districts": ["Chennai", "Chengalpattu"]},
            {"supply_id": "SUP_031", "hub_id": "HUB_03", "hub_name": "Madurai South Hub",
             "vaccine_type": "Hepatitis_B", "doses_available": 2200, "expiry_date": "2025-05-22",
             "days_to_expiry": 28, "urgency": "MEDIUM", "fefo_rank": 5,
             "action": "Schedule dispatch this week",
             "recommended_districts": ["Madurai", "Dindigul"]},
        ]
    }
