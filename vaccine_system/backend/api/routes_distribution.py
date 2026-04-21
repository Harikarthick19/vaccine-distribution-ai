"""
Distribution API routes for RL dispatch planning and hub inventory.
"""

import datetime
from pathlib import Path
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from security.auth import get_current_user, PermissionChecker

router = APIRouter()
DATA_DIR = Path(__file__).parent.parent / "data"


class DispatchConfirmation(BaseModel):
    """Schema for confirming a dispatch order."""
    hub_id: str
    destination_district: str
    vaccine_type: str
    doses: int
    confirmed_by: str = "logistics_officer"


@router.get("/dispatch-plan", summary="Get RL-optimized vaccine dispatch plan")
async def get_dispatch_plan(current_user: dict = Depends(get_current_user)):
    """
    Return the RL-agent-generated vaccine distribution plan.

    The PPO agent analyzes current hub inventories and district demand
    forecasts to produce an optimized dispatch schedule.

    Returns:
        JSON list of dispatch orders with priority and reasoning.
    """
    try:
        from models.rl_distributor import get_dispatch_plan
        plan = get_dispatch_plan()
        return {
            "status": "success",
            "generated_at": datetime.datetime.utcnow().isoformat() + "Z",
            "total_orders": len(plan),
            "dispatch_plan": plan
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Dispatch plan error: {str(e)}")


@router.get("/hub-inventory", summary="Get current stock levels for all hubs")
async def get_hub_inventory(current_user: dict = Depends(get_current_user)):
    """
    Return live inventory state for all 8 storage hubs.

    Returns:
        JSON with per-hub stock levels, capacity, and near-expiry doses.
    """
    try:
        import pandas as pd
        hubs = pd.read_csv(DATA_DIR / "storage_hubs.csv")
        supply = pd.read_csv(DATA_DIR / "vaccine_supply.csv")

        supply_agg = supply.groupby("hub_id").agg(
            total_doses=("doses_available", "sum"),
            near_expiry_doses=("doses_available", lambda x: supply.loc[x.index][supply.loc[x.index, "near_expiry"]]["doses_available"].sum())
        ).reset_index()

        merged = hubs.merge(supply_agg, on="hub_id", how="left").fillna(0)
        merged["stock_pct"] = (merged["current_stock"] / merged["capacity_doses"] * 100).round(1)

        result = merged.to_dict(orient="records")
        return {
            "status": "success",
            "hubs": result,
            "total_doses_available": int(merged["total_doses"].sum()),
            "total_near_expiry": int(merged["near_expiry_doses"].sum())
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inventory error: {str(e)}")


@router.get("/alerts", summary="Get active near-expiry and stockout alerts")
async def get_alerts(current_user: dict = Depends(get_current_user)):
    """
    Return list of active alerts for near-expiry stock and potential stockouts.

    Returns:
        JSON list of alert objects with severity and recommended actions.
    """
    try:
        import pandas as pd
        import datetime as dt

        supply = pd.read_csv(DATA_DIR / "vaccine_supply.csv")
        hubs = pd.read_csv(DATA_DIR / "storage_hubs.csv")
        today = dt.date.today()

        alerts = []

        # Near-expiry alerts
        supply["expiry_date"] = pd.to_datetime(supply["expiry_date"])
        supply["days_to_expiry"] = (supply["expiry_date"] - pd.Timestamp(today)).dt.days

        near_expiry = supply[supply["days_to_expiry"] <= 30].merge(
            hubs[["hub_id", "hub_name"]], on="hub_id", how="left"
        )

        for _, row in near_expiry.iterrows():
            alerts.append({
                "alert_id": f"EXP_{row['supply_id']}",
                "type": "EXPIRY",
                "severity": "HIGH" if row["days_to_expiry"] <= 10 else "MEDIUM",
                "hub_id": row["hub_id"],
                "hub_name": row.get("hub_name", row["hub_id"]),
                "message": f"⚠ {row.get('hub_name', row['hub_id'])}: {int(row['doses_available'])} doses of {row['vaccine_type']} expire in {int(row['days_to_expiry'])} days",
                "doses_affected": int(row["doses_available"]),
                "vaccine_type": row["vaccine_type"],
                "recommended_action": "Dispatch immediately to high-demand districts",
                "timestamp": dt.datetime.utcnow().isoformat() + "Z"
            })

        # Stockout risk alerts (hubs below 20% capacity)
        hub_supply = supply.groupby("hub_id")["doses_available"].sum().reset_index()
        hub_supply = hubs.merge(hub_supply, on="hub_id", how="left").fillna(0)
        hub_supply["stock_pct"] = hub_supply["doses_available"] / hub_supply["capacity_doses"]

        for _, row in hub_supply[hub_supply["stock_pct"] < 0.20].iterrows():
            alerts.append({
                "alert_id": f"STOCK_{row['hub_id']}",
                "type": "STOCKOUT",
                "severity": "HIGH",
                "hub_id": row["hub_id"],
                "hub_name": row["hub_name"],
                "message": f"🔴 {row['hub_name']}: Stock critically low at {row['stock_pct']*100:.1f}% capacity",
                "doses_affected": int(row["doses_available"]),
                "recommended_action": "Emergency resupply required within 48 hours",
                "timestamp": dt.datetime.utcnow().isoformat() + "Z"
            })

        # Temperature alerts
        for _, hub in hubs.iterrows():
            if hub["temperature_celsius"] > 8.0:
                alerts.append({
                    "alert_id": f"TEMP_{hub['hub_id']}",
                    "type": "TEMPERATURE",
                    "severity": "CRITICAL",
                    "hub_id": hub["hub_id"],
                    "hub_name": hub["hub_name"],
                    "message": f"🌡️ {hub['hub_name']}: Temperature {hub['temperature_celsius']}°C exceeds cold chain limit (8°C)",
                    "recommended_action": "Check refrigeration unit immediately",
                    "timestamp": dt.datetime.utcnow().isoformat() + "Z"
                })

        return {
            "status": "success",
            "total_alerts": len(alerts),
            "critical": sum(1 for a in alerts if a["severity"] == "CRITICAL"),
            "high": sum(1 for a in alerts if a["severity"] == "HIGH"),
            "medium": sum(1 for a in alerts if a["severity"] == "MEDIUM"),
            "alerts": sorted(alerts, key=lambda x: {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2}.get(x["severity"], 3))
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Alerts error: {str(e)}")


@router.post("/confirm", summary="Confirm a dispatch order and log to audit trail")
async def confirm_dispatch(order: DispatchConfirmation, current_user: dict = Depends(PermissionChecker("distribution:write"))):
    """
    Confirm a vaccine dispatch order and log it to the tamper-proof hash chain.

    Args:
        order: Dispatch confirmation details.

    Returns:
        JSON with confirmation status and audit hash.
    """
    try:
        from security.hash_chain import log_doses_dispatched
        block = log_doses_dispatched(
            hub_id=order.hub_id,
            district=order.destination_district,
            vaccine_type=order.vaccine_type,
            doses=order.doses,
            user_id=current_user["email"],
            role=current_user["role"]
        )
        return {
            "status": "confirmed",
            "message": f"Dispatch of {order.doses} {order.vaccine_type} doses from {order.hub_id} to {order.destination_district} confirmed.",
            "audit_hash": block["hash"][:16] + "...",
            "block_index": block["index"],
            "timestamp": block["timestamp"]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Confirm dispatch error: {str(e)}")
