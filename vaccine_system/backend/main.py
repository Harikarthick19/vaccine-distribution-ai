"""
FastAPI main application entry point for the AI-Based Secure Vaccine Distribution System.
Initializes the app, mounts all route files, and handles startup tasks.
"""

import asyncio
import datetime
import json
import random
import sys
from pathlib import Path
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

# --- DEMO MODE FLAG ---------------------------------------------------------
DEMO_MODE = True  # Set to False to use live ML models after running train_all.py
# ----------------------------------------------------------------------------

BASE_DIR = Path(__file__).parent
DATA_DIR = BASE_DIR / "data"
MODELS_DIR = BASE_DIR / "models" / "saved"


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan context manager (replaces deprecated @app.on_event).
    Generates data CSVs if missing, initialises security, and optionally trains models.
    """
    print("[VaxAI] Starting AI Vaccine Distribution System...")

    # Generate data if CSVs are missing
    csv_files = [
        "birth_rate.csv", "disease_incidence.csv", "immunization_coverage.csv",
        "storage_hubs.csv", "vaccine_supply.csv", "patient_records.csv"
    ]
    missing_csvs = [f for f in csv_files if not (DATA_DIR / f).exists()]
    if missing_csvs:
        print(f"[VaxAI] Generating synthetic data CSVs: {missing_csvs}")
        import subprocess
        subprocess.run([sys.executable, str(DATA_DIR / "generate_data.py")], check=True)

    # Generate encryption key if missing
    key_file = BASE_DIR / "security" / "secret.key"
    if not key_file.exists():
        print("[VaxAI] Generating encryption key...")
        from security.encryption import generate_key
        generate_key()

    # Seed initial hash chain events if chain is empty
    chain_file = BASE_DIR / "security" / "chain.json"
    if not chain_file.exists():
        print("[VaxAI] Initialising hash chain audit log...")
        from security.hash_chain import log_supply_restocked, log_doses_dispatched
        log_supply_restocked("HUB_01", "OPV", 15000)
        log_supply_restocked("HUB_03", "Measles", 8000)
        log_doses_dispatched("HUB_01", "Ariyalur", "OPV", 2400)
        log_doses_dispatched("HUB_03", "Ramanathapuram", "Measles", 1800)

    if not DEMO_MODE:
        if not (MODELS_DIR / "lstm_demand.pt").exists():
            print("[VaxAI] Scheduling background LSTM training...")
            asyncio.create_task(_train_models_background())
    else:
        print("[VaxAI] DEMO_MODE=True -- instant pre-baked API responses active")

    print("[VaxAI] Ready! Docs: http://localhost:8000/docs")
    yield
    print("[VaxAI] Shutdown complete.")


# Create app AFTER lifespan is defined so it can be passed in
app = FastAPI(
    title="AI Vaccine Distribution System",
    description=(
        "AI-powered secure vaccine distribution platform using LSTM forecasting, "
        "PPO-RL optimisation, and AES-256 encryption."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API routers
# Mount API routers
from api.routes_forecast import router as forecast_router
from api.routes_distribution import router as distribution_router
from api.routes_security import router as security_router
from api.routes_dashboard import router as dashboard_router
from api.routes_analytics import router as analytics_router
from api.routes_auth import router as auth_router
from api.routes_users import router as users_router

app.include_router(auth_router, prefix="/api/auth", tags=["Auth"])
app.include_router(users_router, prefix="/api/users", tags=["Users"])
app.include_router(forecast_router, prefix="/api/forecast", tags=["Forecast"])
app.include_router(distribution_router, prefix="/api/distribution", tags=["Distribution"])
app.include_router(security_router, prefix="/api/security", tags=["Security"])
app.include_router(dashboard_router, prefix="/api/dashboard", tags=["Dashboard"])
app.include_router(analytics_router, prefix="/api/analytics", tags=["Analytics"])


# ---------------------------------------------------------------------------
# Background training helper
# ---------------------------------------------------------------------------

async def _train_models_background():
    """Train LSTM and RL models asynchronously on first startup."""
    loop = asyncio.get_event_loop()
    try:
        from models.demand_forecaster import train_model
        await loop.run_in_executor(None, lambda: train_model(epochs=50))
        print("[VaxAI] LSTM training complete.")
    except Exception as exc:
        print(f"[VaxAI] LSTM training error: {exc}")


# ---------------------------------------------------------------------------
# Health-check endpoint
# ---------------------------------------------------------------------------

@app.get("/", summary="Health check endpoint")
async def root():
    """Health check endpoint returning system status."""
    return {
        "system": "AI Vaccine Distribution System",
        "status": "operational",
        "demo_mode": DEMO_MODE,
        "version": "1.0.0",
        "timestamp": datetime.datetime.utcnow().isoformat() + "Z",
        "endpoints": {
            "docs": "/docs",
            "forecast": "/api/forecast/demand",
            "distribution": "/api/distribution/dispatch-plan",
            "security": "/api/security/verify-chain",
            "dashboard": "/api/dashboard/kpis",
        },
    }


# ---------------------------------------------------------------------------
# WebSocket — live sensor updates
# ---------------------------------------------------------------------------

DEMO_SCRIPT = [
    {
        "event": "sensor_update", "hub_id": "HUB_01",
        "hub_name": "Chennai Central Hub",
        "temperature": 4.2, "stock_change": -450,
        "message": "Normal operations",
    },
    {
        "event": "sensor_update", "hub_id": "HUB_02",
        "hub_name": "Coimbatore Regional Hub",
        "temperature": 6.1, "stock_change": -200,
        "message": "Normal operations",
    },
    {
        "event": "anomaly", "hub_id": "HUB_02",
        "hub_name": "Coimbatore Regional Hub",
        "severity": "HIGH",
        "anomaly_score": 0.72,
        "detected_by": "Isolation Forest",
        "message": "⚠ Anomaly detected at HUB_02: Unusual stock pattern for OPV (score: 0.72)",
    },
    {
        "event": "sensor_update", "hub_id": "HUB_03",
        "hub_name": "Madurai South Hub",
        "temperature": 5.5, "stock_change": -180,
        "message": "Dispatch in progress",
    },
    {
        "event": "sensor_update", "hub_id": "HUB_04",
        "hub_name": "Trichy Central Hub",
        "temperature": 3.8, "stock_change": 0,
        "message": "Restocking scheduled today",
    },
    {
        "event": "alert", "hub_id": "HUB_02",
        "hub_name": "Coimbatore Regional Hub",
        "temperature": 9.2, "severity": "CRITICAL",
        "message": "ALERT: Temperature breach at HUB_02! 9.2°C exceeds cold chain limit (8°C)!",
    },
    {
        "event": "patient_reminder", "hub_id": "HUB_01",
        "hub_name": "Chennai Central Hub",
        "severity": "MEDIUM",
        "patient_count": 14,
        "message": "📋 14 patients in Chennai overdue for DPT_2 — reminder SMS dispatched",
    },
    {
        "event": "sensor_update", "hub_id": "HUB_05",
        "hub_name": "Salem North Hub",
        "temperature": 4.5, "stock_change": -120,
        "message": "Normal operations",
    },
    {
        "event": "fefo_alert", "hub_id": "HUB_03",
        "hub_name": "Madurai South Hub",
        "severity": "HIGH",
        "days_to_expiry": 8,
        "doses": 3200,
        "vaccine_type": "Measles",
        "message": "🗓 FEFO Alert: 3,200 Measles doses at HUB_03 expire in 8 days — dispatch now!",
    },
    {
        "event": "sensor_update", "hub_id": "HUB_06",
        "hub_name": "Vellore East Hub",
        "temperature": 5.0, "stock_change": -95,
        "message": "Normal operations",
    },
    {
        "event": "alert", "hub_id": "HUB_07",
        "hub_name": "Tirunelveli South Hub",
        "temperature": 7.8, "severity": "HIGH",
        "message": "WARNING: HUB_07 approaching temperature limit: 7.8°C — Monitoring closely",
    },
    {
        "event": "route_optimized", "hub_id": "HUB_08",
        "hub_name": "Thanjavur Delta Hub",
        "severity": "LOW",
        "distance_km": 142.5,
        "cost_saved_inr": 3800,
        "message": "🗺 Route optimized: HUB_08 → Nagapattinam — 142.5 km, ₹3,800 saved vs baseline",
    },
]

active_connections: list = []


@app.websocket("/ws/live-updates")
async def websocket_live_updates(websocket: WebSocket):
    """
    WebSocket endpoint for real-time sensor data and alert streaming.
    Pushes hub temperature readings, stock changes, and alert events every 5 seconds.
    """
    await websocket.accept()
    active_connections.append(websocket)
    script_idx = 0
    try:
        while True:
            if DEMO_MODE:
                event = DEMO_SCRIPT[script_idx % len(DEMO_SCRIPT)].copy()
                script_idx += 1
            else:
                event = {
                    "event": "sensor_update",
                    "hub_id": f"HUB_{random.randint(1, 8):02d}",
                    "temperature": round(random.uniform(2.5, 8.5), 1),
                    "stock_change": -random.randint(50, 500),
                    "message": "Live sensor data",
                }

            event["timestamp"] = datetime.datetime.utcnow().isoformat() + "Z"
            await websocket.send_text(json.dumps(event))
            await asyncio.sleep(5)
    except WebSocketDisconnect:
        if websocket in active_connections:
            active_connections.remove(websocket)
    except Exception:
        if websocket in active_connections:
            active_connections.remove(websocket)
