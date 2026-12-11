"""
Inference module for RootWise AI.
Loads the persisted scikit-learn/XGBoost pipelines and generates
multi-crop suitability rankings, predicted compatibility scores,
predicted root morphology traits, and data-grounded explanations.
"""
from __future__ import annotations

import json
import os
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List

os.environ.setdefault("LOKY_MAX_CPU_COUNT", "4")

import joblib
import numpy as np
import pandas as pd

from preprocessing import (
    FEATURE_METADATA,
    NUMERICAL_SOIL_FEATURES,
    SOIL_INPUT_FEATURES,
    TARGET_CROP_COLUMN,
    validate_soil_input,
)

BASE_DIR = Path(__file__).resolve().parent
MODELS_DIR = BASE_DIR / "models"


class ModelArtifacts:
    """Container for loaded joblib pipelines and training metadata."""

    def __init__(self) -> None:
        self.classifier = joblib.load(MODELS_DIR / "best_crop_classifier.joblib")
        self.label_encoder = joblib.load(MODELS_DIR / "label_encoder.joblib")
        self.compat_regressor = joblib.load(MODELS_DIR / "compatibility_regressor.joblib")
        self.root_depth_regressor = joblib.load(MODELS_DIR / "root_depth_regressor.joblib")
        self.root_biomass_regressor = joblib.load(MODELS_DIR / "root_biomass_regressor.joblib")
        self.root_length_regressor = joblib.load(MODELS_DIR / "root_length_regressor.joblib")

        with open(MODELS_DIR / "dataset_info.json", "r", encoding="utf-8") as f:
            self.dataset_info: Dict[str, Any] = json.load(f)
        with open(MODELS_DIR / "model_performance.json", "r", encoding="utf-8") as f:
            self.model_performance: Dict[str, Any] = json.load(f)


@lru_cache(maxsize=1)
def get_artifacts() -> ModelArtifacts:
    """Lazy-load and cache trained ML artifacts in memory."""
    return ModelArtifacts()


def _evaluate_parameter_alignment(
    cleaned_input: Dict[str, Any],
    crop_profile: Dict[str, Any],
    feature_importance: Dict[str, float],
) -> Dict[str, Any]:
    """Compare user soil parameters against a crop's actual dataset IQR and soil shares."""
    ranges = crop_profile["optimal_ranges"]
    soil_shares = crop_profile["soil_type_shares"]
    user_soil_type = cleaned_input["Soil_Type"]
    soil_share_pct = soil_shares.get(user_soil_type, 0.0)

    checks: List[Dict[str, Any]] = []
    aligned_factors: List[str] = []
    limiting_factors: List[str] = []

    # Check categorical Soil_Type alignment from dataset crop-soil distribution
    soil_status = "Optimal" if soil_share_pct >= 12.0 else ("Acceptable" if soil_share_pct >= 6.0 else "Uncommon")
    checks.append({
        "feature": "Soil_Type",
        "label": "Soil Texture / Type",
        "user_value": user_soil_type,
        "optimal_range": ", ".join(s["soil_type"] for s in crop_profile["preferred_soils"]),
        "unit": "",
        "status": soil_status,
        "dataset_share_pct": soil_share_pct,
        "importance_pct": feature_importance.get("Soil_Type", 0.0),
    })
    if soil_status == "Optimal":
        aligned_factors.append(
            f"{user_soil_type} soil accounts for {soil_share_pct:.1f}% of {crop_profile['sample_count']} dataset observations for this crop"
        )
    elif soil_status == "Uncommon":
        limiting_factors.append(
            f"{user_soil_type} soil is uncommon for this crop ({soil_share_pct:.1f}% in dataset)"
        )

    # Check numerical parameters sorted by global model feature importance
    sorted_num_cols = sorted(
        NUMERICAL_SOIL_FEATURES,
        key=lambda c: feature_importance.get(c, 0.0),
        reverse=True,
    )

    for col in sorted_num_cols:
        val = float(cleaned_input[col])
        r = ranges[col]
        q25, q75, med = r["q25"], r["q75"], r["median"]
        unit = FEATURE_METADATA[col]["unit"]
        label = FEATURE_METADATA[col]["label"]
        imp = feature_importance.get(col, 0.0)

        if q25 <= val <= q75:
            status = "Optimal"
            if len(aligned_factors) < 4:
                aligned_factors.append(
                    f"{label} ({val} {unit}) is within the dataset IQR [{q25}–{q75} {unit}]"
                )
        elif r["min"] <= val <= r["max"]:
            direction = "below" if val < q25 else "above"
            # Consider within 1.5x half-IQR margin as Acceptable, else Limiting
            iqr = max(q75 - q25, 1e-6)
            dist = (q25 - val) if val < q25 else (val - q75)
            status = "Acceptable" if dist <= 0.6 * iqr else "Limiting"
            if status == "Limiting" and len(limiting_factors) < 3:
                limiting_factors.append(
                    f"{label} ({val} {unit}) is {direction} the typical range [{q25}–{q75} {unit}]"
                )
        else:
            direction = "below" if val < r["min"] else "above"
            status = "Limiting"
            if len(limiting_factors) < 3:
                limiting_factors.append(
                    f"{label} ({val} {unit}) is {direction} the observed dataset range [{r['min']}–{r['max']} {unit}]"
                )

        checks.append({
            "feature": col,
            "label": label,
            "user_value": val,
            "optimal_range": f"{q25} – {q75}",
            "median": med,
            "unit": unit,
            "status": status,
            "importance_pct": imp,
        })

    return {
        "parameter_checks": checks,
        "aligned_factors": aligned_factors,
        "limiting_factors": limiting_factors,
    }


def _build_soil_health_overview(
    cleaned_input: Dict[str, Any],
    dataset_info: Dict[str, Any],
) -> List[Dict[str, Any]]:
    """Summarize user's soil values relative to the overall 10,000-sample dataset."""
    summary = dataset_info["numeric_summary"]
    overview: List[Dict[str, Any]] = []
    for col in NUMERICAL_SOIL_FEATURES:
        val = float(cleaned_input[col])
        stats = summary[col]
        meta = FEATURE_METADATA[col]
        if val < stats["q25"]:
            band = "Low (Bottom 25%)"
        elif val <= stats["q75"]:
            band = "Typical (Middle 50%)"
        else:
            band = "High (Top 25%)"
        overview.append({
            "feature": col,
            "label": meta["label"],
            "value": val,
            "unit": meta["unit"],
            "dataset_mean": stats["mean"],
            "dataset_q25": stats["q25"],
            "dataset_q75": stats["q75"],
            "band": band,
        })
    return overview


def predict_crops(payload: Dict[str, Any], top_k: int = 5) -> Dict[str, Any]:
    """
    Validate soil inputs, run trained classifier & regressors, and return
    ranked crop recommendations with model- and data-supported explanations.
    """
    artifacts = get_artifacts()
    allowed_soils = artifacts.dataset_info["soil_types"]

    cleaned, errors = validate_soil_input(payload, allowed_soils)
    if errors:
        raise ValueError("; ".join(errors))

    # 1. Classifier probability prediction on pre-planting soil features only
    X_soil = pd.DataFrame([cleaned], columns=SOIL_INPUT_FEATURES)
    probs = artifacts.classifier.predict_proba(X_soil)[0]
    crop_classes = list(artifacts.label_encoder.classes_)

    # 2. Batch prediction for leakage-free Compatibility_Score & Root Morphology across all 12 crops
    batch_rows = [{**cleaned, TARGET_CROP_COLUMN: crop} for crop in crop_classes]
    X_cond = pd.DataFrame(batch_rows, columns=SOIL_INPUT_FEATURES + [TARGET_CROP_COLUMN])

    pred_compat = np.clip(artifacts.compat_regressor.predict(X_cond), 0.0, 100.0)
    pred_depth = np.clip(artifacts.root_depth_regressor.predict(X_cond), 5.0, 300.0)
    pred_biomass = np.clip(artifacts.root_biomass_regressor.predict(X_cond), 1.0, 150.0)
    pred_length = np.clip(artifacts.root_length_regressor.predict(X_cond), 50.0, 3000.0)

    feature_importance = artifacts.model_performance.get("global_feature_importance_pct", {})
    crop_profiles = artifacts.dataset_info["crop_profiles"]

    ranked_items: List[Dict[str, Any]] = []
    for idx, crop_name in enumerate(crop_classes):
        prob_pct = round(float(probs[idx]) * 100.0, 2)
        compat_score = round(float(pred_compat[idx]), 2)
        depth_cm = round(float(pred_depth[idx]), 1)
        biomass_g = round(float(pred_biomass[idx]), 1)
        length_cm = round(float(pred_length[idx]), 1)

        profile = crop_profiles[crop_name]
        alignment = _evaluate_parameter_alignment(cleaned, profile, feature_importance)

        # Build concise explanation grounded purely in model output + dataset IQR alignment
        aligned_txt = (
            "; ".join(alignment["aligned_factors"][:2])
            if alignment["aligned_factors"]
            else "Moderate alignment across secondary soil indicators"
        )
        limiting_txt = (
            f" Key watch-outs: {'; '.join(alignment['limiting_factors'][:2])}."
            if alignment["limiting_factors"]
            else " All major soil parameters lie within favorable dataset bounds."
        )
        explanation = (
            f"Classifier suitability probability is {prob_pct:.1f}% with a predicted soil-root "
            f"compatibility score of {compat_score:.1f}/100. Strongest alignment: {aligned_txt}.{limiting_txt}"
        )

        ranked_items.append({
            "crop": crop_name,
            "suitability_probability_pct": prob_pct,
            "predicted_compatibility_score": compat_score,
            "predicted_root_traits": {
                "root_depth_cm": depth_cm,
                "root_dry_biomass_g": biomass_g,
                "total_root_length_cm": length_cm,
            },
            "dataset_root_profile": profile["root_profile"],
            "suitable_soil_conditions": {
                "preferred_soils": profile["preferred_soils"],
                "soil_pH_iqr": f"{profile['optimal_ranges']['Soil_pH']['q25']} – {profile['optimal_ranges']['Soil_pH']['q75']}",
                "nitrogen_iqr": f"{profile['optimal_ranges']['Nitrogen_mg_kg']['q25']} – {profile['optimal_ranges']['Nitrogen_mg_kg']['q75']} mg/kg",
                "moisture_iqr": f"{profile['optimal_ranges']['Soil_Moisture_pct']['q25']} – {profile['optimal_ranges']['Soil_Moisture_pct']['q75']}%",
                "temperature_iqr": f"{profile['optimal_ranges']['Soil_Temperature_C']['q25']} – {profile['optimal_ranges']['Soil_Temperature_C']['q75']} °C",
                "rainfall_iqr": f"{profile['optimal_ranges']['Annual_Rainfall_mm']['q25']} – {profile['optimal_ranges']['Annual_Rainfall_mm']['q75']} mm",
            },
            "parameter_checks": alignment["parameter_checks"],
            "aligned_factors": alignment["aligned_factors"],
            "limiting_factors": alignment["limiting_factors"],
            "explanation": explanation,
        })

    # Rank strictly by model probability descending (tie-break by predicted compatibility score)
    ranked_items.sort(
        key=lambda item: (item["suitability_probability_pct"], item["predicted_compatibility_score"]),
        reverse=True,
    )

    for rank_idx, item in enumerate(ranked_items, start=1):
        item["rank"] = rank_idx
        prob_val = item["suitability_probability_pct"]
        if rank_idx <= 2 and prob_val >= 12.0:
            item["suitability_tier"] = "Highly Suitable"
        elif rank_idx <= top_k and prob_val >= 5.0:
            item["suitability_tier"] = "Suitable"
        elif prob_val >= 2.0:
            item["suitability_tier"] = "Moderate Fit"
        else:
            item["suitability_tier"] = "Low Suitability"

    return {
        "model_used": artifacts.model_performance["best_model_name"],
        "compatibility_model_used": artifacts.model_performance["auxiliary_regressors"]["Compatibility_Score"]["model_name"],
        "input_parameters": cleaned,
        "soil_health_overview": _build_soil_health_overview(cleaned, artifacts.dataset_info),
        "top_recommendations": ranked_items[:top_k],
        "lower_ranked_crops": ranked_items[top_k:],
        "all_crops_ranked": ranked_items,
        "ranking_note": (
            f"Ranked across all {len(crop_classes)} dataset crop classes using calibrated multiclass "
            f"probabilities from {artifacts.model_performance['best_model_name']} "
            f"(Top-5 test accuracy: {artifacts.model_performance['models'][0]['top_5_accuracy']*100:.1f}%)."
        ),
    }
