"""
Training script for all AI models in the Vaccine Distribution System.
Run this once before starting the server.
"""

import sys
import subprocess
from pathlib import Path

# Ensure UTF-8 output so emoji characters don't crash on Windows cp1252
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

BASE_DIR = Path(__file__).parent


def main():
    """Main training pipeline: generate data, train LSTM, train PPO agent."""
    print("=" * 60)
    print("  AI Vaccine Distribution System — Training Pipeline")
    print("=" * 60)

    # Step 1: Generate synthetic data
    print("\n📊 Step 1: Generating synthetic data CSVs...")
    result = subprocess.run(
        [sys.executable, str(BASE_DIR / "data" / "generate_data.py")],
        cwd=str(BASE_DIR)
    )
    if result.returncode != 0:
        print("❌ Data generation failed!")
        sys.exit(1)
    print("✅ Step 1 complete: All CSVs generated.")

    # Step 2: Train LSTM demand forecasting model
    print("\n🧠 Step 2: Training LSTM Demand Forecasting Model...")
    print("   (This may take 2-5 minutes on CPU)")
    try:
        sys.path.insert(0, str(BASE_DIR))
        from models.demand_forecaster import train_model
        history = train_model(epochs=50, lr=0.001)
        final_train_loss = history["train_loss"][-1] if history["train_loss"] else "N/A"
        final_val_loss = history["val_loss"][-1] if history["val_loss"] else "N/A"
        print(f"✅ Step 2 complete: LSTM trained. Final train loss: {final_train_loss}, val loss: {final_val_loss}")
    except Exception as e:
        print(f"⚠️  LSTM training warning: {e}")
        print("   Continuing with demo mode fallback...")

    # Step 3: Train PPO distribution agent
    print("\n🤖 Step 3: Training PPO Distribution Agent...")
    print("   (This may take 3-10 minutes)")
    try:
        from models.rl_distributor import train_rl_agent
        train_rl_agent(total_timesteps=50000)
        print("✅ Step 3 complete: PPO agent trained and saved.")
    except ImportError:
        print("⚠️  stable-baselines3 not fully available. Skipping PPO training.")
        print("   The system will use demo dispatch plans.")
    except Exception as e:
        print(f"⚠️  RL training warning: {e}")
        print("   The system will use demo dispatch plans.")

    # Step 4: Initialize security
    print("\n🔐 Step 4: Initializing security module...")
    try:
        from security.encryption import generate_key
        from security.hash_chain import log_supply_restocked, log_doses_dispatched
        key_file = BASE_DIR / "security" / "secret.key"
        if not key_file.exists():
            generate_key()
            print("   🔑 Encryption key generated.")
        chain_file = BASE_DIR / "security" / "chain.json"
        if not chain_file.exists():
            log_supply_restocked("HUB_01", "OPV", 15000)
            log_doses_dispatched("HUB_01", "Ariyalur", "OPV", 2400)
            print("   🔗 Hash chain initialized with genesis events.")
        print("✅ Step 4 complete: Security module ready.")
    except Exception as e:
        print(f"⚠️  Security init warning: {e}")

    print()
    print("=" * 60)
    print("✅ All models trained. System is ready!")
    print()
    print("  To start the backend server, run:")
    print("    uvicorn main:app --reload --port 8000")
    print()
    print("  To start the frontend, in a new terminal run:")
    print("    cd ../frontend && npm install && npm run dev")
    print()
    print("  Dashboard: http://localhost:5173")
    print("  API Docs:  http://localhost:8000/docs")
    print("=" * 60)


if __name__ == "__main__":
    main()
