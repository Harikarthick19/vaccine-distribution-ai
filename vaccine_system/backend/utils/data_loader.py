"""
Data Loader Utility for the Vaccine Distribution System.
Handles loading, merging, and preprocessing of all CSV data sources.
"""

import pickle
import numpy as np
import pandas as pd
from pathlib import Path
from sklearn.preprocessing import MinMaxScaler, LabelEncoder

DATA_DIR = Path(__file__).parent.parent / "data"
MODELS_DIR = Path(__file__).parent.parent / "models" / "saved"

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

DISTRICT_AREAS_KM2 = {d: np.random.RandomState(i).randint(1000, 8000) for i, d in enumerate(DISTRICTS)}


class DataLoader:
    """
    Loads and preprocesses all CSV data for the vaccine distribution system.
    """

    def __init__(self):
        """Initialize DataLoader with path references and encoders."""
        self.data_dir = DATA_DIR
        self.scaler = MinMaxScaler()
        self.label_encoder = LabelEncoder()
        self.label_encoder.fit(DISTRICTS)
        self._master_df = None
        MODELS_DIR.mkdir(parents=True, exist_ok=True)

    def load_all(self) -> pd.DataFrame:
        """
        Load and merge all CSVs into a master dataframe.

        Returns:
            pd.DataFrame: Merged dataframe with no nulls.
        """
        birth = pd.read_csv(self.data_dir / "birth_rate.csv")
        disease = pd.read_csv(self.data_dir / "disease_incidence.csv")
        coverage = pd.read_csv(self.data_dir / "immunization_coverage.csv")

        # Aggregate disease cases per district/year/month
        disease_agg = disease.groupby(["district", "year", "month"])["cases_reported"].sum().reset_index()
        disease_agg.rename(columns={"cases_reported": "total_disease_cases"}, inplace=True)

        # Aggregate coverage per district/year/month
        coverage_agg = coverage.groupby(["district", "year", "month"]).agg(
            target_children=("target_children", "sum"),
            vaccinated=("vaccinated", "sum"),
            coverage_pct=("coverage_pct", "mean"),
            dropout_rate=("dropout_rate", "mean")
        ).reset_index()

        # Merge datasets
        master = birth.merge(disease_agg, on=["district", "year", "month"], how="left")
        master = master.merge(coverage_agg, on=["district", "year", "month"], how="left")

        # Add population density
        master["population"] = master["district"].map(DISTRICT_POPULATIONS)
        master["area_km2"] = master["district"].map(DISTRICT_AREAS_KM2)
        master["population_density"] = master["population"] / master["area_km2"]

        # Add cyclical month encoding
        master["month_sin"] = np.sin(2 * np.pi * master["month"] / 12)
        master["month_cos"] = np.cos(2 * np.pi * master["month"] / 12)

        # Add district encoding
        master["district_encoded"] = self.label_encoder.transform(master["district"])

        # Fill nulls with 0
        master.fillna(0, inplace=True)

        self._master_df = master
        return master

    def get_district_features(self, district: str, lookback_months: int = 12) -> pd.DataFrame:
        """
        Return feature matrix for a single district.

        Args:
            district: District name.
            lookback_months: Number of months of history to return.

        Returns:
            pd.DataFrame: Feature matrix for the district.
        """
        if self._master_df is None:
            self.load_all()
        df = self._master_df[self._master_df["district"] == district].copy()
        df = df.sort_values(["year", "month"]).tail(lookback_months)
        return df.fillna(0)

    def get_training_data(self, lookback: int = 12):
        """
        Return X, y arrays ready for LSTM training.

        Features (X): [births, disease_cases, prev_coverage, month_sin,
                        month_cos, district_encoded, population_density]
        Target (y): next month's required vaccine doses per district.

        Args:
            lookback: Sequence length for LSTM input.

        Returns:
            tuple: (X np.ndarray, y np.ndarray, scaler)
        """
        if self._master_df is None:
            self.load_all()

        feature_cols = [
            "total_births", "total_disease_cases", "coverage_pct",
            "month_sin", "month_cos", "district_encoded", "population_density"
        ]

        all_X, all_y = [], []

        for district in DISTRICTS:
            df = self._master_df[self._master_df["district"] == district].copy()
            df = df.sort_values(["year", "month"]).reset_index(drop=True)

            if len(df) < lookback + 1:
                continue

            features = df[feature_cols].values.astype(float)
            target = df["target_children"].values.astype(float)

            for i in range(lookback, len(df) - 1):
                seq = features[i - lookback:i]
                all_X.append(seq)
                all_y.append(target[i + 1])

        X = np.array(all_X, dtype=np.float32)
        y = np.array(all_y, dtype=np.float32)

        # Normalize features
        n_samples, seq_len, n_features = X.shape
        X_flat = X.reshape(-1, n_features)
        X_scaled = self.scaler.fit_transform(X_flat)
        X = X_scaled.reshape(n_samples, seq_len, n_features)

        # Normalize targets
        y_max = y.max() if y.max() > 0 else 1.0
        y = y / y_max

        # Save scaler
        with open(MODELS_DIR / "scaler.pkl", "wb") as f:
            pickle.dump({"scaler": self.scaler, "y_max": y_max}, f)

        return X.astype(np.float32), y.astype(np.float32)

    def get_hub_state(self) -> pd.DataFrame:
        """
        Return current inventory state for all hubs.

        Returns:
            pd.DataFrame: Hub inventory with supply aggregated.
        """
        hubs = pd.read_csv(self.data_dir / "storage_hubs.csv")
        supply = pd.read_csv(self.data_dir / "vaccine_supply.csv")
        supply_agg = supply.groupby("hub_id").agg(
            total_doses=("doses_available", "sum"),
            near_expiry_doses=("doses_available", lambda x: x[supply.loc[x.index, "near_expiry"]].sum())
        ).reset_index()
        merged = hubs.merge(supply_agg, on="hub_id", how="left").fillna(0)
        return merged

    def get_demand_forecast_input(self, lookback: int = 12) -> np.ndarray:
        """
        Return latest feature window for model inference.

        Args:
            lookback: Sequence length.

        Returns:
            np.ndarray: Shape (n_districts, lookback, n_features).
        """
        if self._master_df is None:
            self.load_all()

        feature_cols = [
            "total_births", "total_disease_cases", "coverage_pct",
            "month_sin", "month_cos", "district_encoded", "population_density"
        ]

        sequences = []
        for district in DISTRICTS:
            df = self._master_df[self._master_df["district"] == district].copy()
            df = df.sort_values(["year", "month"]).tail(lookback)
            features = df[feature_cols].values.astype(float)
            if len(features) < lookback:
                pad = np.zeros((lookback - len(features), len(feature_cols)))
                features = np.vstack([pad, features])
            sequences.append(features)

        X = np.array(sequences, dtype=np.float32)

        # Apply saved scaler if available
        scaler_path = MODELS_DIR / "scaler.pkl"
        if scaler_path.exists():
            with open(scaler_path, "rb") as f:
                saved = pickle.load(f)
            scaler = saved["scaler"]
            n_d, seq_len, n_f = X.shape
            X_flat = X.reshape(-1, n_f)
            try:
                X_flat = scaler.transform(X_flat)
            except Exception:
                X_flat = scaler.fit_transform(X_flat)
            X = X_flat.reshape(n_d, seq_len, n_f)

        return X.astype(np.float32)

    def compute_coverage_gap(self) -> pd.DataFrame:
        """
        Compute coverage gap per district.

        Returns:
            pd.DataFrame: District, target_children, vaccinated, gap, coverage_pct.
        """
        coverage = pd.read_csv(self.data_dir / "immunization_coverage.csv")
        latest = coverage[(coverage["year"] == coverage["year"].max())]
        latest = latest.groupby("district").agg(
            target_children=("target_children", "sum"),
            vaccinated=("vaccinated", "sum"),
            coverage_pct=("coverage_pct", "mean")
        ).reset_index()
        latest["gap"] = latest["target_children"] - latest["vaccinated"]
        return latest.fillna(0)

    def get_districts(self) -> list:
        """Return list of all districts."""
        return DISTRICTS

    def get_district_populations(self) -> dict:
        """Return district population mapping."""
        return DISTRICT_POPULATIONS
