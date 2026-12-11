"""
Flask REST API server for RootWise AI – Soil-Root Compatibility Prediction for Crop Selection.
Connects the trained scikit-learn / XGBoost pipelines and SQLite prediction history
to the React frontend.
"""
from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS

from predict import get_artifacts, predict_crops

BASE_DIR = Path(__file__).resolve().parent
DATABASE_DIR = BASE_DIR / "database"
REPORTS_DIR = BASE_DIR / "reports"
FRONTEND_DIST_DIR = BASE_DIR.parent / "frontend" / "dist"
DB_PATH = DATABASE_DIR / "rootwise.db"

DATABASE_DIR.mkdir(parents=True, exist_ok=True)

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})


def get_db_connection() -> sqlite3.Connection:
    """Open a SQLite connection with row dictionary access."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    """Create prediction_history table if it does not already exist."""
    with get_db_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS prediction_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL,
                soil_type TEXT NOT NULL,
                soil_ph REAL NOT NULL,
                nitrogen_mg_kg REAL NOT NULL,
                phosphorus_mg_kg REAL NOT NULL,
                potassium_mg_kg REAL NOT NULL,
                soil_moisture_pct REAL NOT NULL,
                soil_temperature_c REAL NOT NULL,
                ec_ds_m REAL NOT NULL,
                bulk_density_g_cm3 REAL NOT NULL,
                organic_matter_pct REAL NOT NULL,
                annual_rainfall_mm REAL NOT NULL,
                top_crop TEXT NOT NULL,
                top_probability_pct REAL NOT NULL,
                top_compatibility_score REAL NOT NULL,
                model_used TEXT NOT NULL,
                input_json TEXT NOT NULL,
                top_recommendations_json TEXT NOT NULL,
                full_result_json TEXT NOT NULL
            )
            """
        )
        conn.commit()


def _save_prediction_record(result: Dict[str, Any]) -> Dict[str, Any]:
    """Persist a completed prediction result to SQLite and return its ID & timestamp."""
    inp = result["input_parameters"]
    top1 = result["top_recommendations"][0]
    created_at = datetime.now(timezone.utc).isoformat()

    with get_db_connection() as conn:
        cursor = conn.execute(
            """
            INSERT INTO prediction_history (
                created_at, soil_type, soil_ph, nitrogen_mg_kg, phosphorus_mg_kg,
                potassium_mg_kg, soil_moisture_pct, soil_temperature_c, ec_ds_m,
                bulk_density_g_cm3, organic_matter_pct, annual_rainfall_mm,
                top_crop, top_probability_pct, top_compatibility_score, model_used,
                input_json, top_recommendations_json, full_result_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                created_at,
                inp["Soil_Type"],
                inp["Soil_pH"],
                inp["Nitrogen_mg_kg"],
                inp["Phosphorus_mg_kg"],
                inp["Potassium_mg_kg"],
                inp["Soil_Moisture_pct"],
                inp["Soil_Temperature_C"],
                inp["Electrical_Conductivity_dS_m"],
                inp["Bulk_Density_g_cm3"],
                inp["Organic_Matter_pct"],
                inp["Annual_Rainfall_mm"],
                top1["crop"],
                top1["suitability_probability_pct"],
                top1["predicted_compatibility_score"],
                result["model_used"],
                json.dumps(inp),
                json.dumps(result["top_recommendations"]),
                json.dumps(result),
            ),
        )
        conn.commit()
        pred_id = int(cursor.lastrowid)

    return {"prediction_id": pred_id, "created_at": created_at}


init_db()


@app.route("/api/health", methods=["GET"])
def health() -> Any:
    """Service health check verifying trained models and SQLite availability."""
    try:
        artifacts = get_artifacts()
        with get_db_connection() as conn:
            count_row = conn.execute("SELECT COUNT(*) AS cnt FROM prediction_history").fetchone()
            history_count = int(count_row["cnt"])
        return jsonify({
            "status": "healthy",
            "service": "RootWise AI Backend",
            "model_loaded": artifacts.model_performance["best_model_name"],
            "dataset_records": artifacts.dataset_info["shape"]["rows"],
            "crop_classes": len(artifacts.dataset_info["crops"]),
            "saved_predictions": history_count,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }), 200
    except Exception as exc:
        return jsonify({"status": "error", "error": str(exc)}), 500


@app.route("/api/dataset-info", methods=["GET"])
def dataset_info() -> Any:
    """Return full exploratory analysis and schema metadata from the 10,000-row CSV."""
    try:
        artifacts = get_artifacts()
        return jsonify(artifacts.dataset_info), 200
    except Exception as exc:
        return jsonify({"error": f"Failed to load dataset metadata: {exc}"}), 500


@app.route("/api/model-performance", methods=["GET"])
def model_performance() -> Any:
    """Return genuine evaluation metrics for all trained models and regressors."""
    try:
        artifacts = get_artifacts()
        return jsonify(artifacts.model_performance), 200
    except Exception as exc:
        return jsonify({"error": f"Failed to load model performance metrics: {exc}"}), 500


@app.route("/api/predict", methods=["POST"])
def predict() -> Any:
    """Validate soil parameters, run trained ML models, persist history, and return JSON."""
    payload = request.get_json(silent=True)
    if payload is None:
        return jsonify({"error": "Invalid or missing JSON payload."}), 400

    try:
        result = predict_crops(payload, top_k=5)
        meta = _save_prediction_record(result)
        result["prediction_id"] = meta["prediction_id"]
        result["created_at"] = meta["created_at"]
        return jsonify(result), 200
    except ValueError as val_err:
        return jsonify({"error": str(val_err)}), 400
    except Exception as exc:
        return jsonify({"error": f"Prediction failed: {exc}"}), 500


@app.route("/api/prediction-history", methods=["GET"])
def prediction_history() -> Any:
    """Return stored prediction records from SQLite (newest first)."""
    try:
        limit = min(max(int(request.args.get("limit", 50)), 1), 200)
        with get_db_connection() as conn:
            rows = conn.execute(
                """
                SELECT id, created_at, soil_type, soil_ph, nitrogen_mg_kg,
                       phosphorus_mg_kg, potassium_mg_kg, soil_moisture_pct,
                       soil_temperature_c, ec_ds_m, bulk_density_g_cm3,
                       organic_matter_pct, annual_rainfall_mm,
                       top_crop, top_probability_pct, top_compatibility_score,
                       model_used, input_json, top_recommendations_json
                FROM prediction_history
                ORDER BY id DESC
                LIMIT ?
                """,
                (limit,),
            ).fetchall()

        records: List[Dict[str, Any]] = []
        for row in rows:
            records.append({
                "id": row["id"],
                "created_at": row["created_at"],
                "top_crop": row["top_crop"],
                "top_probability_pct": row["top_probability_pct"],
                "top_compatibility_score": row["top_compatibility_score"],
                "model_used": row["model_used"],
                "input_parameters": json.loads(row["input_json"]),
                "top_recommendations": json.loads(row["top_recommendations_json"]),
            })

        return jsonify({"count": len(records), "history": records}), 200
    except Exception as exc:
        return jsonify({"error": f"Failed to fetch prediction history: {exc}"}), 500


@app.route("/api/prediction-history/<int:pred_id>", methods=["GET", "DELETE"])
def prediction_history_detail(pred_id: int) -> Any:
    """Fetch full stored prediction JSON or delete a specific prediction record."""
    try:
        with get_db_connection() as conn:
            row = conn.execute(
                "SELECT id, created_at, full_result_json FROM prediction_history WHERE id = ?",
                (pred_id,),
            ).fetchone()
            if row is None:
                return jsonify({"error": f"Prediction #{pred_id} not found."}), 404

            if request.method == "DELETE":
                conn.execute("DELETE FROM prediction_history WHERE id = ?", (pred_id,))
                conn.commit()
                return jsonify({"deleted": True, "id": pred_id}), 200

            payload = json.loads(row["full_result_json"])
            payload["prediction_id"] = row["id"]
            payload["created_at"] = row["created_at"]
            return jsonify(payload), 200
    except Exception as exc:
        return jsonify({"error": f"Database operation failed: {exc}"}), 500


@app.route("/api/reports/<path:filename>", methods=["GET"])
def serve_report_image(filename: str) -> Any:
    """Serve generated Matplotlib/Seaborn analytical report PNGs."""
    return send_from_directory(REPORTS_DIR, filename)


@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_frontend(path: str) -> Any:
    """Serve built React frontend if frontend/dist exists (useful for single-server demos)."""
    if path.startswith("api/"):
        return jsonify({"error": "API endpoint not found."}), 404
    if FRONTEND_DIST_DIR.exists():
        target = FRONTEND_DIST_DIR / path
        if path and target.is_file():
            return send_from_directory(FRONTEND_DIST_DIR, path)
        return send_from_directory(FRONTEND_DIST_DIR, "index.html")
    return jsonify({
        "message": "RootWise AI Flask API is running. Start the React frontend with 'npm run dev' in frontend/."
    }), 200


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
