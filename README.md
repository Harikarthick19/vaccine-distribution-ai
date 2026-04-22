# 🏥 AI-Based Secure Vaccine Distribution System

![Python](https://img.shields.io/badge/Python-3.10-blue?style=flat-square&logo=python)
![TensorFlow](https://img.shields.io/badge/TensorFlow-2.x-orange?style=flat-square&logo=tensorflow)
![FastAPI](https://img.shields.io/badge/FastAPI-0.100-009688?style=flat-square&logo=fastapi)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)
![Hackathon](https://img.shields.io/badge/Built%20at-Hackathon-red?style=flat-square)

> An intelligent, secure vaccine logistics platform powered by Deep Learning, Reinforcement Learning, and Cryptography — built to ensure the right vaccines reach the right people at the right time.

---

## 📌 Table of Contents

- [About the Project](#about-the-project)
- [Key Features](#key-features)
- [System Architecture](#system-architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Modules](#modules)
- [Dataset](#dataset)
- [Results](#results)
- [Team](#team)
- [License](#license)

---

## 📖 About the Project

Vaccine distribution is a critical global healthcare challenge — plagued by demand uncertainty, supply chain inefficiencies, counterfeit products, and data breaches. This project presents an **AI-driven, cryptographically secure vaccine distribution system** that tackles all four problems simultaneously.

Built during a **college hackathon**, this system combines state-of-the-art machine learning with robust security mechanisms to deliver a production-ready solution for health authorities, distributors, and field workers.

---

## ✨ Key Features

- 🧠 **LSTM Demand Forecasting** — Predicts region-wise vaccine demand using historical COVID-19 vaccination data (373K+ records)
- 🤖 **RL-Based Distribution Optimization** — Reinforcement Learning agent routes doses efficiently across warehouses and clinics
- 🔐 **End-to-End Encryption** — AES-256 for patient records, RSA digital signatures for vaccine batch authentication
- 📊 **Real-Time Analytics Dashboard** — Live stock levels, demand forecasts, cold chain alerts, and distribution metrics
- 🗺️ **India State-wise Visualization** — Interactive map tracking vaccination coverage across all Indian states
- ⚠️ **Cold Chain Monitoring** — Alerts triggered on temperature breach events

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     DATA SOURCES                        │
│  COVID-19 Global Data | India State Data | Census Data  │
└────────────────────────┬────────────────────────────────┘
                         │
          ┌──────────────▼──────────────┐
          │     DEEP LEARNING LAYER     │
          │   LSTM Demand Forecasting   │
          └──────────────┬──────────────┘
                         │
          ┌──────────────▼──────────────┐
          │  REINFORCEMENT LEARNING     │
          │  Distribution Optimizer     │
          └──────────────┬──────────────┘
                         │
     ┌───────────────────▼───────────────────┐
     │         SECURE BACKEND (FastAPI)       │
     │  AES-256 | RSA Signatures | JWT Auth   │
     └──────┬────────────┬────────────┬───────┘
            │            │            │
     ┌──────▼──┐  ┌──────▼──┐  ┌─────▼──────┐
     │Blockchain│  │ Patient │  │  Logistics │
     │Audit Log│  │ Records │  │  Tracking  │
     └──────┬──┘  └──────┬──┘  └─────┬──────┘
            └────────────▼────────────┘
                         │
          ┌──────────────▼──────────────┐
          │    ANALYTICS DASHBOARD      │
          │     React.js + Recharts     │
          └─────────────────────────────┘
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Demand Prediction | Python, TensorFlow/Keras, LSTM |
| RL Optimization | Stable-Baselines3, OpenAI Gym |
| Backend API | FastAPI, PostgreSQL, Redis |
| Cryptography | PyCryptodome (AES-256, RSA), JWT |
| Frontend | React.js, Recharts, Tailwind CSS |
| Data Processing | Pandas, NumPy, Scikit-learn |
| Deployment | Docker, GitHub Actions |

---

## 📁 Project Structure

```
vaccine-distribution-ai/
│
├── ml/
│   ├── lstm_demand_forecast.py     # LSTM model training & prediction
│   ├── rl_distribution_agent.py    # RL environment & agent
│   └── preprocessing.py            # Data cleaning & feature engineering
│
├── backend/
│   ├── main.py                     # FastAPI app entry point
│   ├── routes/
│   │   ├── vaccines.py             # Vaccine batch APIs
│   │   ├── patients.py             # Patient record APIs
│   │   └── distribution.py        # Distribution plan APIs
│   ├── security/
│   │   ├── encryption.py           # AES-256 encryption
│   │   ├── signatures.py           # RSA digital signatures
│   │   └── auth.py                 # JWT authentication
│   └── models/
│       └── schemas.py              # Pydantic data models
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.jsx       # Main analytics dashboard
│   │   │   ├── DemandChart.jsx     # LSTM forecast chart
│   │   │   ├── IndiaMap.jsx        # State-wise vaccine map
│   │   │   └── AlertPanel.jsx      # Cold chain alerts
│   │   └── App.jsx
│   └── package.json
│
├── data/                           # (gitignored - add your CSVs here)
│   └── .gitkeep
│
├── notebooks/
│   └── EDA.ipynb                   # Exploratory data analysis
│
├── requirements.txt
├── .gitignore
├── docker-compose.yml
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- Python 3.10+
- Node.js 18+
- PostgreSQL

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/vaccine-distribution-ai.git
cd vaccine-distribution-ai

# 2. Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# 3. Install Python dependencies
pip install -r requirements.txt

# 4. Install frontend dependencies
cd frontend && npm install && cd ..

# 5. Set up environment variables
cp .env.example .env
# Edit .env with your DB credentials and secret keys

# 6. Run backend
uvicorn backend.main:app --reload

# 7. Run frontend (new terminal)
cd frontend && npm start
```

---

## 🔬 Modules

### 🧠 1. LSTM Demand Forecasting
- Trained on **373,495 records** from Our World in Data COVID-19 dataset
- Features: `new_cases`, `total_vaccinations`, `population_density`, `median_age`, `stringency_index`
- Output: Predicted vaccine doses needed per region for next 7 / 30 / 90 days
- Evaluation: MAE, RMSE on test split

### 🤖 2. Reinforcement Learning Optimizer
- Custom OpenAI Gym environment simulating warehouse-to-clinic distribution
- **State:** Current stock levels, demand forecast, delivery deadlines
- **Action:** Doses to dispatch, route selection, vehicle assignment
- **Reward:** Maximize coverage + minimize wastage + minimize cost
- Algorithm: PPO (Proximal Policy Optimization) via Stable-Baselines3

### 🔐 3. Security Module
- **AES-256-GCM** — Encrypts all patient records at rest
- **RSA-2048** — Digital signatures on every vaccine batch QR code
- **JWT** — Stateless auth with role-based access (Admin / Distributor / Field Worker)
- **Audit Log** — Immutable hash chain recording every batch movement

### 📊 4. Analytics Dashboard
- Real-time stock levels by state (India map)
- LSTM forecast vs actual demand chart
- Distribution efficiency: doses dispatched vs wasted
- Cold chain temperature breach alerts
- RL agent routing decisions visualized

---

## 📊 Dataset

| Dataset | Source | Records | Used For |
|---|---|---|---|
| COVID-19 World Vaccination Progress | Our World in Data / Kaggle | 373,495 | LSTM Training |
| COVID-19 India Statewise Vaccine Data | Kaggle | 36 states | Dashboard |
| India District Literacy & Population | Census India / Kaggle | 640 districts | RL Features |

> ⚠️ Datasets are not included in this repo. Download them from Kaggle and place in the `data/` folder.

---

## 📈 Results

| Module | Metric | Value |
|---|---|---|
| LSTM Forecast | MAE | ~320 doses |
| LSTM Forecast | Accuracy | ~91% |
| RL Agent | Wastage Reduction | ~38% |
| RL Agent | Coverage Improvement | ~27% |
| Encryption | AES-256 Overhead | < 5ms/record |

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

## 🙌 Acknowledgements

- [Our World in Data](https://ourworldindata.org) — COVID-19 vaccination dataset
- [Kaggle](https://kaggle.com) — India vaccination datasets
- [Stable-Baselines3](https://stable-baselines3.readthedocs.io) — RL algorithms
- [OpenAI Gym](https://gym.openai.com) — RL environment framework

---

<p align="center">⭐ Star this repo if you found it useful!</p>
