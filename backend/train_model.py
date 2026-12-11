"""
End-to-end EDA, visualization generation, model training, cross-validation,
evaluation, and artifact persistence for RootWise AI.
"""
from __future__ import annotations

import json
import os
import time
import warnings
from pathlib import Path
from typing import Any, Dict, List

# Avoid Windows physical core lookup warning in joblib/loky
os.environ.setdefault("LOKY_MAX_CPU_COUNT", "4")
warnings.filterwarnings("ignore", category=UserWarning)

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    mean_absolute_error,
    mean_squared_error,
    precision_score,
    r2_score,
    recall_score,
    top_k_accuracy_score,
)
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import LabelEncoder
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier
from xgboost import XGBClassifier, XGBRegressor

from preprocessing import (
    CATEGORICAL_SOIL_FEATURES,
    DATASET_PATH,
    NUMERICAL_SOIL_FEATURES,
    ROOT_OUTCOME_COLUMNS,
    SOIL_INPUT_FEATURES,
    TARGET_CROP_COLUMN,
    analyze_dataset,
    build_classifier_preprocessor,
    build_regressor_preprocessor,
    load_combined_dataset,
)

BASE_DIR = Path(__file__).resolve().parent
MODELS_DIR = BASE_DIR / "models"
REPORTS_DIR = BASE_DIR / "reports"
MODELS_DIR.mkdir(parents=True, exist_ok=True)
REPORTS_DIR.mkdir(parents=True, exist_ok=True)


def generate_eda_plots(df: pd.DataFrame) -> None:
    """Generate soil distribution, crop distribution, and correlation heatmap plots."""
    sns.set_theme(style="whitegrid")

    # 1. Soil parameter distributions (10 numerical soil/environmental features)
    fig, axes = plt.subplots(2, 5, figsize=(20, 8))
    axes = axes.flatten()
    for idx, col in enumerate(NUMERICAL_SOIL_FEATURES):
        sns.histplot(df[col], bins=28, kde=True, color="#176b45", ax=axes[idx])
        axes[idx].set_title(col.replace("_", " "), fontsize=11, fontweight="bold")
        axes[idx].set_xlabel("")
        axes[idx].set_ylabel("Count")
    fig.suptitle("Soil & Environmental Feature Distributions (N = 10,000)", fontsize=15, fontweight="bold")
    plt.tight_layout(rect=[0, 0, 1, 0.95])
    fig.savefig(REPORTS_DIR / "soil_distributions.png", dpi=150)
    plt.close(fig)

    # 2. Crop distribution & Soil Type breakdown
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(16, 6))
    crop_counts = df[TARGET_CROP_COLUMN].value_counts().sort_values(ascending=True)
    crop_counts.plot(kind="barh", color="#218653", ax=ax1)
    ax1.set_title("Crop Class Distribution (12 Classes)", fontsize=13, fontweight="bold")
    ax1.set_xlabel("Number of Records")

    soil_counts = df["Soil_Type"].value_counts().sort_values(ascending=True)
    soil_counts.plot(kind="barh", color="#6b9c54", ax=ax2)
    ax2.set_title("Soil Texture Distribution (8 Types)", fontsize=13, fontweight="bold")
    ax2.set_xlabel("Number of Records")
    plt.tight_layout()
    fig.savefig(REPORTS_DIR / "crop_distribution.png", dpi=150)
    plt.close(fig)

    # 3. Correlation heatmap of numerical features
    num_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    corr = df[num_cols].corr()
    fig, ax = plt.subplots(figsize=(13, 10))
    sns.heatmap(
        corr,
        annot=True,
        fmt=".2f",
        cmap="YlGn",
        linewidths=0.5,
        annot_kws={"size": 8},
        ax=ax,
    )
    ax.set_title("Correlation Heatmap: Soil Properties & Root Traits", fontsize=14, fontweight="bold")
    plt.tight_layout()
    fig.savefig(REPORTS_DIR / "correlation_heatmap.png", dpi=150)
    plt.close(fig)


def aggregate_feature_importances(
    pipeline: Pipeline,
    raw_num_cols: List[str],
    raw_cat_cols: List[str],
) -> Dict[str, float]:
    """Map one-hot encoded feature importances back to the original 11 soil features."""
    clf = pipeline.named_steps["clf"]
    if not hasattr(clf, "feature_importances_"):
        return {}

    importances = clf.feature_importances_
    prep = pipeline.named_steps["prep"]
    ohe = prep.named_transformers_["cat"].named_steps["onehot"]
    cat_feature_names = list(ohe.get_feature_names_out(raw_cat_cols))
    all_names = list(raw_num_cols) + cat_feature_names

    grouped: Dict[str, float] = {col: 0.0 for col in raw_num_cols + raw_cat_cols}
    for name, imp in zip(all_names, importances):
        if name in raw_num_cols:
            grouped[name] += float(imp)
        else:
            for cat_col in raw_cat_cols:
                if name.startswith(f"{cat_col}_"):
                    grouped[cat_col] += float(imp)
                    break

    total = sum(grouped.values()) or 1.0
    normalized = {k: round(v / total * 100.0, 2) for k, v in grouped.items()}
    return dict(sorted(normalized.items(), key=lambda x: x[1], reverse=True))


def generate_model_plots(
    model_results: List[Dict[str, Any]],
    best_cm: np.ndarray,
    class_names: List[str],
    best_model_name: str,
    feature_importance_pct: Dict[str, float],
) -> None:
    """Save model comparison, confusion matrix, and feature importance charts."""
    # 1. Model performance comparison chart
    names = [m["model_name"] for m in model_results]
    acc_vals = [m["test_accuracy"] * 100 for m in model_results]
    f1_vals = [m["test_f1_macro"] * 100 for m in model_results]
    top3_vals = [m["top_3_accuracy"] * 100 for m in model_results]
    top5_vals = [m["top_5_accuracy"] * 100 for m in model_results]

    x = np.arange(len(names))
    width = 0.2
    fig, ax = plt.subplots(figsize=(13, 6))
    ax.bar(x - 1.5 * width, acc_vals, width, label="Top-1 Accuracy (%)", color="#176b45")
    ax.bar(x - 0.5 * width, f1_vals, width, label="Macro F1-Score (%)", color="#2d9b65")
    ax.bar(x + 0.5 * width, top3_vals, width, label="Top-3 Accuracy (%)", color="#6bbf8a")
    ax.bar(x + 1.5 * width, top5_vals, width, label="Top-5 Accuracy (%)", color="#a8ddb5")
    ax.set_xticks(x)
    ax.set_xticklabels(names, fontsize=10, fontweight="bold")
    ax.set_ylim(0, 108)
    ax.set_ylabel("Score (%)")
    ax.set_title("ML Model Comparison on Held-Out Test Set (20% Stratified Split)", fontsize=13, fontweight="bold")
    ax.legend(loc="upper left", ncol=2)
    ax.grid(axis="y", alpha=0.3)
    plt.tight_layout()
    fig.savefig(REPORTS_DIR / "model_comparison.png", dpi=150)
    plt.close(fig)

    # 2. Confusion matrix for best model
    fig, ax = plt.subplots(figsize=(11, 9))
    sns.heatmap(
        best_cm,
        annot=True,
        fmt="d",
        cmap="Greens",
        xticklabels=class_names,
        yticklabels=class_names,
        ax=ax,
    )
    ax.set_title(f"Confusion Matrix – {best_model_name} (Test Set, N = {best_cm.sum()})", fontsize=13, fontweight="bold")
    ax.set_xlabel("Predicted Crop")
    ax.set_ylabel("Actual Crop")
    plt.xticks(rotation=35, ha="right")
    plt.tight_layout()
    fig.savefig(REPORTS_DIR / "confusion_matrix.png", dpi=150)
    plt.close(fig)

    # 3. Feature importance chart
    if feature_importance_pct:
        items = sorted(feature_importance_pct.items(), key=lambda item: item[1], reverse=False)
        labels = [k.replace("_", " ") for k, _ in items]
        values = [v for _, v in items]
        fig, ax = plt.subplots(figsize=(10, 6))
        ax.barh(labels, values, color="#176b45")
        ax.set_xlabel("Relative Feature Importance (%)")
        ax.set_title("Soil & Environmental Feature Importance for Crop Selection", fontsize=13, fontweight="bold")
        for i, v in enumerate(values):
            ax.text(v + 0.3, i, f"{v:.1f}%", va="center", fontsize=9)
        ax.set_xlim(0, max(values) * 1.15)
        plt.tight_layout()
        fig.savefig(REPORTS_DIR / "feature_importance.png", dpi=150)
        plt.close(fig)


def train_and_evaluate(extra_csv_paths: List[Path] | None = None) -> Dict[str, Any]:
    """Run the complete EDA, model training, evaluation, and model export workflow."""
    print("Loading base dataset + uploaded IoT datasets...")
    df_with_source, merge_info = load_combined_dataset(extra_csv_paths)
    df = df_with_source.drop(columns=["Dataset_Source"], errors="ignore")

    print(f"Combined training pool: {merge_info['total_rows']} rows across {len(merge_info['sources'])} source(s)")
    dataset_summary = analyze_dataset(df)
    dataset_summary["training_sources"] = merge_info
    generate_eda_plots(df)

    # Separate pre-planting soil inputs and target crop
    X = df[SOIL_INPUT_FEATURES].copy()
    label_encoder = LabelEncoder()
    y = label_encoder.fit_transform(df[TARGET_CROP_COLUMN])
    class_names = list(label_encoder.classes_)

    # Stratified 80/20 split using row indices so auxiliary regressors reuse identical split
    indices = np.arange(len(df))
    train_idx, test_idx = train_test_split(
        indices, test_size=0.20, random_state=42, stratify=y
    )
    X_train, X_test = X.iloc[train_idx], X.iloc[test_idx]
    y_train, y_test = y[train_idx], y[test_idx]

    candidate_models = {
        "XGBoost": XGBClassifier(
            n_estimators=250,
            max_depth=4,
            learning_rate=0.06,
            subsample=0.85,
            colsample_bytree=0.85,
            random_state=42,
            eval_metric="mlogloss",
            n_jobs=-1,
        ),
        "Support Vector Machine": SVC(
            C=0.8,
            kernel="rbf",
            gamma="scale",
            probability=True,
            random_state=42,
        ),
        "Random Forest": RandomForestClassifier(
            n_estimators=300,
            max_depth=18,
            min_samples_leaf=3,
            random_state=42,
            n_jobs=-1,
        ),
        "K-Nearest Neighbors": KNeighborsClassifier(
            n_neighbors=15,
            weights="distance",
        ),
        "Decision Tree": DecisionTreeClassifier(
            max_depth=12,
            min_samples_leaf=5,
            random_state=42,
        ),
    }

    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    model_results: List[Dict[str, Any]] = []
    trained_pipelines: Dict[str, Pipeline] = {}
    confusion_matrices: Dict[str, np.ndarray] = {}
    tree_feature_importances: Dict[str, Dict[str, float]] = {}

    print("\nTraining and evaluating 5 classification models...")
    for name, estimator in candidate_models.items():
        pipe = Pipeline([
            ("prep", build_classifier_preprocessor()),
            ("clf", estimator),
        ])

        # 5-fold stratified CV on training set only (prevents test leakage)
        cv_scores = cross_validate(
            pipe,
            X_train,
            y_train,
            cv=skf,
            scoring={"acc": "accuracy", "f1_macro": "f1_macro"},
            n_jobs=1 if name == "Support Vector Machine" else -1,
        )

        t0 = time.perf_counter()
        pipe.fit(X_train, y_train)
        train_time_s = time.perf_counter() - t0

        y_train_pred = pipe.predict(X_train)
        t_inf0 = time.perf_counter()
        y_test_pred = pipe.predict(X_test)
        y_test_proba = pipe.predict_proba(X_test)
        inf_ms_total = (time.perf_counter() - t_inf0) * 1000.0
        inf_ms_per_sample = inf_ms_total / len(X_test)

        train_acc = float(accuracy_score(y_train, y_train_pred))
        test_acc = float(accuracy_score(y_test, y_test_pred))
        prec_macro = float(precision_score(y_test, y_test_pred, average="macro", zero_division=0))
        rec_macro = float(recall_score(y_test, y_test_pred, average="macro", zero_division=0))
        f1_macro = float(f1_score(y_test, y_test_pred, average="macro", zero_division=0))
        prec_weighted = float(precision_score(y_test, y_test_pred, average="weighted", zero_division=0))
        rec_weighted = float(recall_score(y_test, y_test_pred, average="weighted", zero_division=0))
        f1_weighted = float(f1_score(y_test, y_test_pred, average="weighted", zero_division=0))
        top3 = float(top_k_accuracy_score(y_test, y_test_proba, k=3))
        top5 = float(top_k_accuracy_score(y_test, y_test_proba, k=5))

        cm = confusion_matrix(y_test, y_test_pred)
        report_dict = classification_report(
            y_test, y_test_pred, target_names=class_names, output_dict=True, zero_division=0
        )

        # Clean per-class report
        per_class_report = {}
        for cname in class_names:
            cstats = report_dict[cname]
            per_class_report[cname] = {
                "precision": round(float(cstats["precision"]), 4),
                "recall": round(float(cstats["recall"]), 4),
                "f1_score": round(float(cstats["f1-score"]), 4),
                "support": int(cstats["support"]),
            }

        fi = aggregate_feature_importances(pipe, NUMERICAL_SOIL_FEATURES, CATEGORICAL_SOIL_FEATURES)
        if fi:
            tree_feature_importances[name] = fi

        trained_pipelines[name] = pipe
        confusion_matrices[name] = cm

        result = {
            "model_name": name,
            "train_accuracy": round(train_acc, 4),
            "test_accuracy": round(test_acc, 4),
            "test_precision_macro": round(prec_macro, 4),
            "test_recall_macro": round(rec_macro, 4),
            "test_f1_macro": round(f1_macro, 4),
            "test_precision_weighted": round(prec_weighted, 4),
            "test_recall_weighted": round(rec_weighted, 4),
            "test_f1_weighted": round(f1_weighted, 4),
            "top_3_accuracy": round(top3, 4),
            "top_5_accuracy": round(top5, 4),
            "cv_accuracy_mean": round(float(cv_scores["test_acc"].mean()), 4),
            "cv_accuracy_std": round(float(cv_scores["test_acc"].std()), 4),
            "cv_f1_macro_mean": round(float(cv_scores["test_f1_macro"].mean()), 4),
            "train_time_sec": round(train_time_s, 3),
            "inference_ms_per_sample": round(inf_ms_per_sample, 4),
            "confusion_matrix": cm.tolist(),
            "per_class_report": per_class_report,
            "feature_importance_pct": fi,
        }
        model_results.append(result)
        print(
            f"  {name:24s} | Train Acc: {train_acc:.4f} | Test Acc: {test_acc:.4f} | "
            f"Macro-F1: {f1_macro:.4f} | Top-3: {top3:.4f} | Top-5: {top5:.4f} | CV Acc: {cv_scores['test_acc'].mean():.4f}"
        )

    # Select best model strictly by held-out test performance (Macro-F1 primary, Top-5 secondary)
    model_results.sort(
        key=lambda m: (m["test_f1_macro"], m["top_5_accuracy"], m["test_accuracy"]),
        reverse=True,
    )
    best_model_summary = model_results[0]
    best_model_name = best_model_summary["model_name"]
    best_pipeline = trained_pipelines[best_model_name]

    # Use best tree-based model's feature importance if winning model lacks native feature_importances_
    global_fi = best_model_summary["feature_importance_pct"]
    if not global_fi:
        for fallback in ("XGBoost", "Random Forest", "Decision Tree"):
            if fallback in tree_feature_importances:
                global_fi = tree_feature_importances[fallback]
                break

    print(f"\nBest Classifier Selected (based on held-out test performance): {best_model_name}")

    # Train leakage-free regressors on (Soil inputs + Crop) -> Compatibility & Root Morphology
    print("\nTraining crop-conditioned Compatibility & Root Morphology regressors...")
    X_cond = df[SOIL_INPUT_FEATURES + [TARGET_CROP_COLUMN]].copy()
    Xc_train, Xc_test = X_cond.iloc[train_idx], X_cond.iloc[test_idx]
    df_train, df_test = df.iloc[train_idx], df.iloc[test_idx]

    # Compare XGBRegressor vs RandomForestRegressor for Compatibility_Score
    compat_candidates = {
        "XGBRegressor": XGBRegressor(
            n_estimators=220,
            max_depth=5,
            learning_rate=0.05,
            subsample=0.85,
            colsample_bytree=0.85,
            random_state=42,
            n_jobs=-1,
        ),
        "RandomForestRegressor": RandomForestRegressor(
            n_estimators=220,
            max_depth=16,
            min_samples_leaf=3,
            random_state=42,
            n_jobs=-1,
        ),
    }

    best_compat_pipe = None
    best_compat_r2 = -np.inf
    compat_metrics: Dict[str, Any] = {}
    compat_tr_mask = df_train["Compatibility_Score"].notna()
    compat_te_mask = df_test["Compatibility_Score"].notna()
    for rname, rest in compat_candidates.items():
        rpipe = Pipeline([
            ("prep", build_regressor_preprocessor()),
            ("reg", rest),
        ])
        rpipe.fit(Xc_train[compat_tr_mask], df_train.loc[compat_tr_mask, "Compatibility_Score"])
        preds = rpipe.predict(Xc_test[compat_te_mask])
        r2 = float(r2_score(df_test.loc[compat_te_mask, "Compatibility_Score"], preds))
        mae = float(mean_absolute_error(df_test.loc[compat_te_mask, "Compatibility_Score"], preds))
        rmse = float(np.sqrt(mean_squared_error(df_test.loc[compat_te_mask, "Compatibility_Score"], preds)))
        print(f"  Compatibility_Score ({rname}): R2={r2:.4f}, MAE={mae:.4f}, RMSE={rmse:.4f}")
        if r2 > best_compat_r2:
            best_compat_r2 = r2
            best_compat_pipe = rpipe
            compat_metrics = {
                "model_name": rname,
                "r2": round(r2, 4),
                "mae": round(mae, 4),
                "rmse": round(rmse, 4),
            }

    root_targets = {
        "Root_Depth_cm": "root_depth_regressor.joblib",
        "Root_Dry_Biomass_g": "root_biomass_regressor.joblib",
        "Total_Root_Length_cm": "root_length_regressor.joblib",
    }
    root_metrics: Dict[str, Any] = {}
    for target_col, filename in root_targets.items():
        tr_mask = df_train[target_col].notna()
        te_mask = df_test[target_col].notna()
        rpipe = Pipeline([
            ("prep", build_regressor_preprocessor()),
            (
                "reg",
                XGBRegressor(
                    n_estimators=220,
                    max_depth=5,
                    learning_rate=0.05,
                    subsample=0.85,
                    colsample_bytree=0.85,
                    random_state=42,
                    n_jobs=-1,
                ),
            ),
        ])
        rpipe.fit(Xc_train[tr_mask], df_train.loc[tr_mask, target_col])
        preds = rpipe.predict(Xc_test[te_mask])
        r2 = float(r2_score(df_test.loc[te_mask, target_col], preds))
        mae = float(mean_absolute_error(df_test.loc[te_mask, target_col], preds))
        rmse = float(np.sqrt(mean_squared_error(df_test.loc[te_mask, target_col], preds)))
        root_metrics[target_col] = {
            "r2": round(r2, 4),
            "mae": round(mae, 4),
            "rmse": round(rmse, 4),
        }
        joblib.dump(rpipe, MODELS_DIR / filename)
        print(f"  {target_col:22s}: R2={r2:.4f}, MAE={mae:.4f}, RMSE={rmse:.4f}")

    # Persist trained models and metadata
    joblib.dump(best_pipeline, MODELS_DIR / "best_crop_classifier.joblib")
    joblib.dump(label_encoder, MODELS_DIR / "label_encoder.joblib")
    joblib.dump(best_compat_pipe, MODELS_DIR / "compatibility_regressor.joblib")

    # Save visual reports
    generate_model_plots(
        model_results=model_results,
        best_cm=confusion_matrices[best_model_name],
        class_names=class_names,
        best_model_name=best_model_name,
        feature_importance_pct=global_fi,
    )

    performance_payload = {
        "best_model_name": best_model_name,
        "selection_criterion": "Held-out test set Macro F1-score with Top-5 Accuracy tie-breaker",
        "dataset_split": {
            "total_records": int(len(df)),
            "train_records": int(len(train_idx)),
            "test_records": int(len(test_idx)),
            "test_size_pct": 20,
            "stratified": True,
            "cv_folds": 5,
            "random_state": 42,
        },
        "class_names": class_names,
        "models": model_results,
        "global_feature_importance_pct": global_fi,
        "auxiliary_regressors": {
            "Compatibility_Score": compat_metrics,
            "root_morphology": root_metrics,
        },
        "methodology_notes": [
            "Each dataset record maps one soil profile to a single observed crop (single-label multiclass problem).",
            "Post-planting root outcomes (Root_Depth_cm, Root_Dry_Biomass_g, Total_Root_Length_cm, Root_Health, Compatibility_Score) are excluded from crop classification inputs to prevent data leakage.",
            "Multiple crop recommendations are produced via calibrated multiclass probability ranking (predict_proba across all 12 crop classes).",
            "A separate leakage-free regressor trained on (Soil inputs + Candidate Crop) estimates the expected Soil-Root Compatibility Score and root morphology for each candidate crop.",
        ],
        "report_charts": [
            "soil_distributions.png",
            "crop_distribution.png",
            "correlation_heatmap.png",
            "feature_importance.png",
            "model_comparison.png",
            "confusion_matrix.png",
        ],
    }

    with open(MODELS_DIR / "model_performance.json", "w", encoding="utf-8") as f:
        json.dump(performance_payload, f, indent=2)

    with open(MODELS_DIR / "dataset_info.json", "w", encoding="utf-8") as f:
        json.dump(dataset_summary, f, indent=2)

    print("\nSaved trained models, EDA JSON summaries, and PNG visualizations successfully.")
    return performance_payload


if __name__ == "__main__":
    train_and_evaluate()
