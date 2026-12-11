"""
Data loading, schema inspection, data quality analysis, preprocessing pipelines,
and input validation for RootWise AI.
"""
from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List, Tuple

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

BASE_DIR = Path(__file__).resolve().parent
DATASET_PATH = BASE_DIR / "dataset" / "RootWise_AI_Synthetic_Soil_Root_Dataset_10000.csv"

# Pre-planting soil and environmental inputs known before choosing a crop.
# Post-planting root measurements (Root_Depth_cm, Root_Dry_Biomass_g,
# Total_Root_Length_cm, Root_Health, Compatibility_Score) are excluded from
# crop-classification inputs to prevent target/post-decision data leakage.
SOIL_INPUT_FEATURES: List[str] = [
    "Soil_Type",
    "Soil_pH",
    "Nitrogen_mg_kg",
    "Phosphorus_mg_kg",
    "Potassium_mg_kg",
    "Soil_Moisture_pct",
    "Soil_Temperature_C",
    "Electrical_Conductivity_dS_m",
    "Bulk_Density_g_cm3",
    "Organic_Matter_pct",
    "Annual_Rainfall_mm",
]

CATEGORICAL_SOIL_FEATURES: List[str] = ["Soil_Type"]
NUMERICAL_SOIL_FEATURES: List[str] = [
    col for col in SOIL_INPUT_FEATURES if col not in CATEGORICAL_SOIL_FEATURES
]

TARGET_CROP_COLUMN = "Crop"
ROOT_OUTCOME_COLUMNS: List[str] = [
    "Root_Depth_cm",
    "Root_Dry_Biomass_g",
    "Total_Root_Length_cm",
    "Root_Health",
    "Compatibility_Score",
]

FEATURE_METADATA: Dict[str, Dict[str, Any]] = {
    "Soil_Type": {"label": "Soil Texture / Type", "unit": "", "type": "categorical"},
    "Soil_pH": {"label": "Soil pH", "unit": "pH", "type": "numerical", "min": 3.5, "max": 9.8},
    "Nitrogen_mg_kg": {"label": "Nitrogen (N)", "unit": "mg/kg", "type": "numerical", "min": 0.0, "max": 350.0},
    "Phosphorus_mg_kg": {"label": "Phosphorus (P)", "unit": "mg/kg", "type": "numerical", "min": 0.0, "max": 150.0},
    "Potassium_mg_kg": {"label": "Potassium (K)", "unit": "mg/kg", "type": "numerical", "min": 0.0, "max": 450.0},
    "Soil_Moisture_pct": {"label": "Soil Moisture", "unit": "%", "type": "numerical", "min": 1.0, "max": 100.0},
    "Soil_Temperature_C": {"label": "Soil Temperature", "unit": "°C", "type": "numerical", "min": 0.0, "max": 50.0},
    "Electrical_Conductivity_dS_m": {"label": "Electrical Conductivity (EC)", "unit": "dS/m", "type": "numerical", "min": 0.05, "max": 15.0},
    "Bulk_Density_g_cm3": {"label": "Bulk Density", "unit": "g/cm³", "type": "numerical", "min": 0.6, "max": 2.2},
    "Organic_Matter_pct": {"label": "Organic Matter", "unit": "%", "type": "numerical", "min": 0.05, "max": 10.0},
    "Annual_Rainfall_mm": {"label": "Annual Rainfall", "unit": "mm", "type": "numerical", "min": 50.0, "max": 3500.0},
}


def load_dataset(csv_path: Path = DATASET_PATH) -> pd.DataFrame:
    """Load the CSV dataset and verify required columns exist."""
    if not csv_path.exists():
        raise FileNotFoundError(f"Dataset not found at {csv_path}")
    df = pd.read_csv(csv_path)
    expected = set(SOIL_INPUT_FEATURES + [TARGET_CROP_COLUMN] + ROOT_OUTCOME_COLUMNS)
    missing_cols = expected - set(df.columns)
    if missing_cols:
        raise ValueError(f"Dataset is missing expected columns: {sorted(missing_cols)}")
    return df


def analyze_dataset(df: pd.DataFrame) -> Dict[str, Any]:
    """Compute comprehensive EDA metrics, class distributions, and per-crop envelopes."""
    num_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    cat_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()

    missing_values = {col: int(cnt) for col, cnt in df.isnull().sum().items()}
    duplicate_rows = int(df.duplicated().sum())

    outliers_iqr: Dict[str, Dict[str, Any]] = {}
    numeric_summary: Dict[str, Dict[str, float]] = {}
    for col in num_cols:
        series = df[col].dropna()
        q1 = float(series.quantile(0.25))
        q3 = float(series.quantile(0.75))
        iqr = q3 - q1
        lower = q1 - 1.5 * iqr
        upper = q3 + 1.5 * iqr
        out_count = int(((series < lower) | (series > upper)).sum())
        outliers_iqr[col] = {
            "count": out_count,
            "percentage": round(out_count / len(df) * 100.0, 2),
            "lower_fence": round(lower, 3),
            "upper_fence": round(upper, 3),
        }
        numeric_summary[col] = {
            "min": round(float(series.min()), 3),
            "q25": round(q1, 3),
            "median": round(float(series.median()), 3),
            "mean": round(float(series.mean()), 3),
            "q75": round(q3, 3),
            "max": round(float(series.max()), 3),
            "std": round(float(series.std()), 3),
        }

    crop_counts = {str(k): int(v) for k, v in df[TARGET_CROP_COLUMN].value_counts().sort_index().items()}
    soil_type_counts = {str(k): int(v) for k, v in df["Soil_Type"].value_counts().items()}
    root_health_counts = {str(k): int(v) for k, v in df["Root_Health"].value_counts().items()}

    # Per-crop statistical envelopes from the dataset (used for data-grounded explanations)
    crop_profiles: Dict[str, Any] = {}
    for crop, grp in df.groupby(TARGET_CROP_COLUMN):
        soil_dist = grp["Soil_Type"].value_counts(normalize=True)
        top_soils = [
            {"soil_type": st, "share_pct": round(float(pct) * 100.0, 1)}
            for st, pct in soil_dist.head(3).items()
        ]
        param_ranges = {}
        for col in NUMERICAL_SOIL_FEATURES:
            param_ranges[col] = {
                "min": round(float(grp[col].min()), 2),
                "q25": round(float(grp[col].quantile(0.25)), 2),
                "median": round(float(grp[col].median()), 2),
                "mean": round(float(grp[col].mean()), 2),
                "q75": round(float(grp[col].quantile(0.75)), 2),
                "max": round(float(grp[col].max()), 2),
            }
        root_stats = {
            "avg_root_depth_cm": round(float(grp["Root_Depth_cm"].mean()), 2),
            "avg_root_biomass_g": round(float(grp["Root_Dry_Biomass_g"].mean()), 2),
            "avg_total_root_length_cm": round(float(grp["Total_Root_Length_cm"].mean()), 2),
            "avg_compatibility_score": round(float(grp["Compatibility_Score"].mean()), 2),
            "healthy_pct": round(float((grp["Root_Health"] == "Healthy").mean()) * 100.0, 1),
        }
        crop_profiles[str(crop)] = {
            "sample_count": int(len(grp)),
            "preferred_soils": top_soils,
            "soil_type_shares": {str(k): round(float(v) * 100.0, 1) for k, v in soil_dist.items()},
            "optimal_ranges": param_ranges,
            "root_profile": root_stats,
        }

    # Correlation matrix for numerical features
    corr_matrix = df[num_cols].corr().round(3)

    # Soil type average metrics for Soil Analysis dashboard
    soil_type_stats: Dict[str, Any] = {}
    for st, grp in df.groupby("Soil_Type"):
        soil_type_stats[str(st)] = {
            "count": int(len(grp)),
            "avg_ph": round(float(grp["Soil_pH"].mean()), 2),
            "avg_nitrogen": round(float(grp["Nitrogen_mg_kg"].mean()), 2),
            "avg_phosphorus": round(float(grp["Phosphorus_mg_kg"].mean()), 2),
            "avg_potassium": round(float(grp["Potassium_mg_kg"].mean()), 2),
            "avg_moisture": round(float(grp["Soil_Moisture_pct"].mean()), 2),
            "avg_organic_matter": round(float(grp["Organic_Matter_pct"].mean()), 2),
            "avg_bulk_density": round(float(grp["Bulk_Density_g_cm3"].mean()), 2),
            "avg_compatibility": round(float(grp["Compatibility_Score"].mean()), 2),
            "top_crops": [
                {"crop": str(c), "count": int(cnt)}
                for c, cnt in grp[TARGET_CROP_COLUMN].value_counts().head(4).items()
            ],
        }

    return {
        "shape": {"rows": int(df.shape[0]), "columns": int(df.shape[1])},
        "columns": list(df.columns),
        "numerical_columns": num_cols,
        "categorical_columns": cat_cols,
        "input_features": SOIL_INPUT_FEATURES,
        "excluded_leakage_columns": ROOT_OUTCOME_COLUMNS,
        "target_column": TARGET_CROP_COLUMN,
        "missing_values": missing_values,
        "total_missing": int(sum(missing_values.values())),
        "duplicate_rows": duplicate_rows,
        "outliers_iqr": outliers_iqr,
        "numeric_summary": numeric_summary,
        "crop_distribution": crop_counts,
        "soil_type_distribution": soil_type_counts,
        "root_health_distribution": root_health_counts,
        "crop_profiles": crop_profiles,
        "soil_type_stats": soil_type_stats,
        "correlation_matrix": {
            "columns": list(corr_matrix.columns),
            "values": corr_matrix.values.tolist(),
        },
        "soil_types": sorted(list(soil_type_counts.keys())),
        "crops": sorted(list(crop_counts.keys())),
        "feature_metadata": FEATURE_METADATA,
    }


def build_classifier_preprocessor() -> ColumnTransformer:
    """Preprocessor for soil-only inputs -> Crop multiclass classification."""
    num_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])
    cat_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
    ])
    return ColumnTransformer(
        transformers=[
            ("num", num_pipe, NUMERICAL_SOIL_FEATURES),
            ("cat", cat_pipe, CATEGORICAL_SOIL_FEATURES),
        ],
        remainder="drop",
    )


def build_regressor_preprocessor() -> ColumnTransformer:
    """Preprocessor for (soil inputs + candidate Crop) -> compatibility & root traits."""
    num_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])
    cat_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
    ])
    return ColumnTransformer(
        transformers=[
            ("num", num_pipe, NUMERICAL_SOIL_FEATURES),
            ("cat", cat_pipe, ["Soil_Type", TARGET_CROP_COLUMN]),
        ],
        remainder="drop",
    )


def validate_soil_input(
    payload: Dict[str, Any],
    allowed_soil_types: List[str],
) -> Tuple[Dict[str, Any], List[str]]:
    """Validate and coerce incoming JSON soil parameters for inference."""
    errors: List[str] = []
    cleaned: Dict[str, Any] = {}

    if not isinstance(payload, dict):
        return {}, ["Request body must be a valid JSON object."]

    soil_type = payload.get("Soil_Type")
    if soil_type is None or str(soil_type).strip() == "":
        errors.append("Soil_Type is required.")
    else:
        soil_str = str(soil_type).strip()
        # Case-insensitive match against known dataset categories
        match = next((s for s in allowed_soil_types if s.lower() == soil_str.lower()), None)
        if match is None:
            errors.append(
                f"Invalid Soil_Type '{soil_str}'. Allowed values: {', '.join(allowed_soil_types)}"
            )
        else:
            cleaned["Soil_Type"] = match

    for col in NUMERICAL_SOIL_FEATURES:
        meta = FEATURE_METADATA[col]
        raw_val = payload.get(col)
        if raw_val is None or str(raw_val).strip() == "":
            errors.append(f"{meta['label']} ({col}) is required.")
            continue
        try:
            val = float(raw_val)
        except (TypeError, ValueError):
            errors.append(f"{meta['label']} ({col}) must be a valid number.")
            continue
        if np.isnan(val) or np.isinf(val):
            errors.append(f"{meta['label']} ({col}) cannot be NaN or infinite.")
            continue
        if val < meta["min"] or val > meta["max"]:
            errors.append(
                f"{meta['label']} ({col}) must be between {meta['min']} and {meta['max']} {meta['unit']}."
            )
            continue
        cleaned[col] = round(val, 4)

    return cleaned, errors


# Common IoT / Cloud sensor header aliases mapped to canonical dataset columns
IOT_COLUMN_ALIASES: Dict[str, str] = {
    "soil_type": "Soil_Type",
    "soiltype": "Soil_Type",
    "texture": "Soil_Type",
    "soil_texture": "Soil_Type",
    "soil_ph": "Soil_pH",
    "ph": "Soil_pH",
    "nitrogen": "Nitrogen_mg_kg",
    "nitrogen_mg_kg": "Nitrogen_mg_kg",
    "n": "Nitrogen_mg_kg",
    "phosphorus": "Phosphorus_mg_kg",
    "phosphorus_mg_kg": "Phosphorus_mg_kg",
    "p": "Phosphorus_mg_kg",
    "potassium": "Potassium_mg_kg",
    "potassium_mg_kg": "Potassium_mg_kg",
    "k": "Potassium_mg_kg",
    "soil_moisture": "Soil_Moisture_pct",
    "soil_moisture_pct": "Soil_Moisture_pct",
    "moisture": "Soil_Moisture_pct",
    "soil_temperature": "Soil_Temperature_C",
    "soil_temperature_c": "Soil_Temperature_C",
    "temperature": "Soil_Temperature_C",
    "temp": "Soil_Temperature_C",
    "ec": "Electrical_Conductivity_dS_m",
    "electrical_conductivity": "Electrical_Conductivity_dS_m",
    "electrical_conductivity_ds_m": "Electrical_Conductivity_dS_m",
    "conductivity": "Electrical_Conductivity_dS_m",
    "bulk_density": "Bulk_Density_g_cm3",
    "bulk_density_g_cm3": "Bulk_Density_g_cm3",
    "organic_matter": "Organic_Matter_pct",
    "organic_matter_pct": "Organic_Matter_pct",
    "organic_carbon": "Organic_Matter_pct",
    "oc": "Organic_Matter_pct",
    "annual_rainfall": "Annual_Rainfall_mm",
    "annual_rainfall_mm": "Annual_Rainfall_mm",
    "rainfall": "Annual_Rainfall_mm",
    "crop": "Crop",
    "crop_label": "Crop",
    "label": "Crop",
    "root_depth_cm": "Root_Depth_cm",
    "root_dry_biomass_g": "Root_Dry_Biomass_g",
    "total_root_length_cm": "Total_Root_Length_cm",
    "root_health": "Root_Health",
    "compatibility_score": "Compatibility_Score",
}


def normalize_iot_dataframe(df_raw: pd.DataFrame) -> Tuple[pd.DataFrame, Dict[str, Any]]:
    """
    Map common IoT/cloud CSV or JSON headers to canonical RootWise AI schema,
    validate soil input features, and report whether crop labels are present.
    """
    if df_raw.empty:
        raise ValueError("Uploaded dataset is empty.")

    renamed: Dict[str, str] = {}
    for col in df_raw.columns:
        key = str(col).strip().lower().replace(" ", "_").replace("-", "_")
        if key in IOT_COLUMN_ALIASES:
            renamed[col] = IOT_COLUMN_ALIASES[key]
        elif str(col).strip() in SOIL_INPUT_FEATURES + [TARGET_CROP_COLUMN] + ROOT_OUTCOME_COLUMNS:
            renamed[col] = str(col).strip()

    df = df_raw.rename(columns=renamed).copy()
    # Keep first occurrence if duplicate mapped columns exist
    df = df.loc[:, ~df.columns.duplicated()]

    missing_inputs = [c for c in SOIL_INPUT_FEATURES if c not in df.columns]
    if missing_inputs:
        raise ValueError(
            "Uploaded IoT dataset is missing required soil input columns: "
            + ", ".join(missing_inputs)
        )

    for col in NUMERICAL_SOIL_FEATURES:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    df["Soil_Type"] = df["Soil_Type"].astype(str).str.strip()
    df = df.dropna(subset=SOIL_INPUT_FEATURES).reset_index(drop=True)
    if df.empty:
        raise ValueError("No valid rows remained after cleaning numeric soil inputs.")

    has_crop_labels = (
        TARGET_CROP_COLUMN in df.columns
        and df[TARGET_CROP_COLUMN].notna().all()
        and (df[TARGET_CROP_COLUMN].astype(str).str.strip() != "").all()
    )
    if has_crop_labels:
        df[TARGET_CROP_COLUMN] = df[TARGET_CROP_COLUMN].astype(str).str.strip()

    has_root_outcomes = all(c in df.columns for c in ROOT_OUTCOME_COLUMNS)
    summary = {
        "row_count": int(len(df)),
        "columns_detected": list(df.columns),
        "has_crop_labels": bool(has_crop_labels),
        "has_root_outcomes": bool(has_root_outcomes),
        "soil_types_present": sorted(df["Soil_Type"].unique().tolist()),
        "crops_present": sorted(df[TARGET_CROP_COLUMN].unique().tolist()) if has_crop_labels else [],
    }
    return df, summary


def load_combined_dataset(extra_csv_paths: List[Path] | None = None) -> Tuple[pd.DataFrame, Dict[str, Any]]:
    """
    Load the original 10,000-record dataset and optionally merge labeled IoT cloud
    datasets while preserving the base dataset intact.
    """
    base_df = load_dataset(DATASET_PATH)
    base_df["Dataset_Source"] = "Base 10K Dataset"
    frames = [base_df]
    merged_sources = [{"name": DATASET_PATH.name, "rows": int(len(base_df))}]

    for extra_path in extra_csv_paths or []:
        if not extra_path.exists():
            continue
        extra_raw = pd.read_csv(extra_path)
        extra_df, meta = normalize_iot_dataframe(extra_raw)
        if not meta["has_crop_labels"]:
            continue
        extra_df["Dataset_Source"] = extra_path.name
        # Keep rows aligned; post-planting outcomes remain NaN if IoT file only logged soil+crop
        for col in ROOT_OUTCOME_COLUMNS:
            if col not in extra_df.columns:
                extra_df[col] = np.nan
        frames.append(extra_df[list(base_df.columns)])
        merged_sources.append({"name": extra_path.name, "rows": int(len(extra_df))})

    combined = pd.concat(frames, ignore_index=True)
    return combined, {
        "base_rows": int(len(base_df)),
        "total_rows": int(len(combined)),
        "sources": merged_sources,
    }
