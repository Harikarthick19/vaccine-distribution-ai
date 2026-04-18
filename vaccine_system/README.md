# AI-Based Secure Vaccine Distribution System

A complete end-to-end AI-powered vaccine distribution platform for Tamil Nadu, featuring LSTM demand forecasting, PPO reinforcement learning optimization, AES-256 security, and a React analytics dashboard.

## Architecture

```
vaccine_system/
├── backend/          # Python FastAPI + ML models
└── frontend/         # React 18 + Vite dashboard
```

## Setup & Running

### Prerequisites
- Python 3.10+
- Node.js 18+

---

### Backend

```bash
cd vaccine_system/backend

# Install dependencies
pip install -r requirements.txt

# Generate data + train all models (first-time setup, ~10-15 min)
python train_all.py

# Start API server
uvicorn main:app --reload --port 8000
```

**Note:** `DEMO_MODE = True` is set in `main.py` by default. This means the API returns instant pre-baked results without needing trained models. Set to `False` after training to use live inference.

---

### Frontend

```bash
cd vaccine_system/frontend

# Install npm packages
npm install

# Start development server
npm run dev
```

---

### Access Points

| Service | URL |
|---|---|
| React Dashboard | http://localhost:5173 |
| FastAPI Docs (Swagger) | http://localhost:8000/docs |
| ReDoc API Docs | http://localhost:8000/redoc |
| Health Check | http://localhost:8000 |

---

## Features

### 🧠 AI Models
- **LSTM Demand Forecaster**: Predicts district-wise vaccine demand for next 1-6 months using 7-feature sequences (births, disease incidence, coverage %, seasonal encoding, district encoding, population density)
- **PPO RL Optimizer**: Gymnasium environment with 8 hubs × 38 districts dispatch optimization using reward shaping for coverage, wastage reduction, and expiry prevention

### 🔐 Security
- **AES-128-CBC Encryption**: Fernet-based patient record encryption
- **SHA-256 Hash Chain**: Tamper-proof append-only audit ledger for logistics events
- **RBAC**: Role-based access control (admin, doctor, logistics_officer, viewer)

### 📊 Dashboard
- **KPI Cards**: Districts covered, avg coverage %, expiry risk, RL cost savings
- **Demand Heatmap**: Leaflet.js map with color-coded district risk markers
- **Forecast Chart**: Recharts line chart with ±10% confidence bands
- **Dispatch Table**: Sortable RL dispatch plan with priority badges
- **Inventory Chart**: Hub stock levels vs capacity bar chart
- **Security Panel**: Live encrypt/decrypt demo + audit log viewer
- **Alert Banner**: Real-time scrolling alert feed
- **WebSocket Feed**: Live temperature and stock sensor updates every 5 seconds

### 📁 Data
6 synthetic CSVs generated for Tamil Nadu's 38 districts:
- `birth_rate.csv` — 5 years of monthly birth data
- `disease_incidence.csv` — 6 disease types with outbreak spikes
- `immunization_coverage.csv` — 6 vaccine types, correlated with development index
- `storage_hubs.csv` — 8 cold chain hub locations
- `vaccine_supply.csv` — Batch-level stock with expiry tracking
- `patient_records.csv` — 500 sample patient immunization records

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/dashboard/kpis` | System KPI metrics |
| GET | `/api/dashboard/district-map` | District demand map data |
| GET | `/api/forecast/demand` | LSTM demand predictions |
| GET | `/api/forecast/risk-zones` | High-risk districts |
| GET | `/api/distribution/dispatch-plan` | RL dispatch plan |
| GET | `/api/distribution/hub-inventory` | Hub stock levels |
| GET | `/api/distribution/alerts` | Active system alerts |
| POST | `/api/distribution/confirm` | Confirm dispatch + log to chain |
| POST | `/api/security/encrypt-record` | Encrypt patient record |
| POST | `/api/security/decrypt-record` | Decrypt with RBAC |
| GET | `/api/security/audit-log` | Hash chain events |
| GET | `/api/security/verify-chain` | Chain integrity check |
| WS | `/ws/live-updates` | Live sensor stream |
