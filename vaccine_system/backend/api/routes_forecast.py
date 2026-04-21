"""
Forecast API routes for demand prediction and risk assessment.
"""

import pickle
from pathlib import Path
from fastapi import APIRouter, HTTPException, BackgroundTasks, Depends
from security.auth import get_current_user, PermissionChecker

router = APIRouter()
MODELS_DIR = Path(__file__).parent.parent / "models" / "saved"


@router.get("/demand", summary="Predict district-wise vaccine demand for next 6 months")
async def get_demand_forecast(months_ahead: int = 6, current_user: dict = Depends(get_current_user)):
    """
    Return predicted vaccine demand for each Tamil Nadu district.

    Args:
        months_ahead: Number of months to forecast (default 6).

    Returns:
        JSON with district-wise demand predictions and confidence score.
    """
    try:
        from models.demand_forecaster import predict_demand
        result = predict_demand(months_ahead=months_ahead)
        confidence = result.pop("confidence", 0.87)

        # ABAC: Filter by district if role is doctor
        if current_user["role"] == "doctor":
            dist = current_user.get("assigned_district")
            if not dist:
                raise HTTPException(status_code=403, detail="No district assigned to doctor account")
            result = {dist: result.get(dist, [0]*months_ahead)}

        months_labels = [f"Month+{i+1}" for i in range(months_ahead)]
        return {
            "status": "success",
            "months_ahead": months_ahead,
            "confidence": confidence,
            "months_labels": months_labels,
            "district_demand": result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Forecast error: {str(e)}")


@router.get("/risk-zones", summary="Get districts at high risk of vaccine shortage")
async def get_risk_zones(current_user: dict = Depends(get_current_user)):
    """
    Identify districts where predicted demand significantly exceeds current supply.

    Returns:
        JSON list of districts with risk levels (HIGH/MEDIUM/LOW).
    """
    try:
        from models.demand_forecaster import get_risk_zones
        zones = get_risk_zones()

        # ABAC: Filter by district if role is doctor
        if current_user["role"] == "doctor":
            dist = current_user.get("assigned_district")
            if dist:
                zones = [z for z in zones if z["district"] == dist]
            else:
                zones = []

        return {
            "status": "success",
            "total_zones": len(zones),
            "high_risk": sum(1 for z in zones if z["risk_level"] == "HIGH"),
            "medium_risk": sum(1 for z in zones if z["risk_level"] == "MEDIUM"),
            "low_risk": sum(1 for z in zones if z["risk_level"] == "LOW"),
            "risk_zones": zones
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Risk zone error: {str(e)}")


@router.get("/training-history", summary="Return LSTM training loss history")
async def get_training_history(current_user: dict = Depends(get_current_user)):
    """
    Return the saved LSTM training loss curves.

    Returns:
        JSON with train_loss and val_loss arrays per epoch.
    """
    try:
        history_path = MODELS_DIR / "lstm_history.pkl"
        if history_path.exists():
            with open(history_path, "rb") as f:
                history = pickle.load(f)
            return {
                "status": "success",
                "epochs": len(history.get("train_loss", [])),
                "train_loss": history.get("train_loss", []),
                "val_loss": history.get("val_loss", [])
            }
        else:
            # Demo history
            import numpy as np
            epochs = 50
            train_loss = [round(0.5 * np.exp(-0.08 * i) + np.random.uniform(0, 0.01), 4) for i in range(epochs)]
            val_loss = [round(0.55 * np.exp(-0.07 * i) + np.random.uniform(0, 0.015), 4) for i in range(epochs)]
            return {
                "status": "demo",
                "epochs": epochs,
                "train_loss": train_loss,
                "val_loss": val_loss
            }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"History error: {str(e)}")


@router.post("/retrain", summary="Retrain LSTM model on latest data")
async def retrain_model(background_tasks: BackgroundTasks, current_user: dict = Depends(PermissionChecker("admin"))):
    """
    Trigger retraining of the LSTM demand forecasting model.
    Runs in background to avoid blocking the API.

    Returns:
        JSON with training status message.
    """
    def _train():
        from models.demand_forecaster import train_model
        train_model(epochs=50, lr=0.001)

    background_tasks.add_task(_train)
    return {
        "status": "training_started",
        "message": "LSTM model retraining started in background. Check /forecast/training-history for progress."
    }
