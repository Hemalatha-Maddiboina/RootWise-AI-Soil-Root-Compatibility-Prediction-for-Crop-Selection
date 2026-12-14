"""
Django REST API views for RootWise AI.
Supports ML crop prediction, SQLite history, IoT cloud dataset upload & combined retraining,
live IoT sensor telemetry simulation/ingestion, and camera image analysis + sensor fusion.
"""
from __future__ import annotations

import io
import json
import uuid
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd
from django.conf import settings
from django.http import FileResponse, Http404, HttpResponse, JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_http_methods

from crop_api.iot_hardware import ingest_hardware
from crop_api.models import (
    DatasetUpload,
    IoTTelemetryRecord,
    PredictionRecord,
    SoilImageAnalysis,
)
from image_analysis import CAPTURES_DIR, analyze_soil_root_image, decode_image_payload
from predict import get_artifacts, predict_crops
from preprocessing import (
    DATASET_PATH,
    SOIL_INPUT_FEATURES,
    normalize_iot_dataframe,
)
from train_model import train_and_evaluate


def _save_prediction_to_db(result: dict) -> PredictionRecord:
    """Persist a prediction result into PredictionRecord."""
    inp = result["input_parameters"]
    top1 = result["top_recommendations"][0]
    return PredictionRecord.objects.create(
        soil_type=inp["Soil_Type"],
        soil_ph=inp["Soil_pH"],
        nitrogen_mg_kg=inp["Nitrogen_mg_kg"],
        phosphorus_mg_kg=inp["Phosphorus_mg_kg"],
        potassium_mg_kg=inp["Potassium_mg_kg"],
        soil_moisture_pct=inp["Soil_Moisture_pct"],
        soil_temperature_c=inp["Soil_Temperature_C"],
        ec_ds_m=inp["Electrical_Conductivity_dS_m"],
        bulk_density_g_cm3=inp["Bulk_Density_g_cm3"],
        organic_matter_pct=inp["Organic_Matter_pct"],
        annual_rainfall_mm=inp["Annual_Rainfall_mm"],
        top_crop=top1["crop"],
        top_probability_pct=top1["suitability_probability_pct"],
        top_compatibility_score=top1["predicted_compatibility_score"],
        model_used=result["model_used"],
        input_json=json.dumps(inp),
        top_recommendations_json=json.dumps(result["top_recommendations"]),
        full_result_json=json.dumps(result),
    )


@require_GET
def health(request):
    """Service health check verifying trained models and Django SQLite DB."""
    try:
        artifacts = get_artifacts()
        return JsonResponse(
            {
                "status": "healthy",
                "service": "RootWise AI Django Backend",
                "framework": "Django",
                "model_loaded": artifacts.model_performance["best_model_name"],
                "dataset_records": artifacts.dataset_info["shape"]["rows"],
                "crop_classes": len(artifacts.dataset_info["crops"]),
                "saved_predictions": PredictionRecord.objects.count(),
                "uploaded_iot_datasets": DatasetUpload.objects.count(),
                "telemetry_records": IoTTelemetryRecord.objects.count(),
                "image_analyses": SoilImageAnalysis.objects.count(),
                "timestamp": datetime.now(timezone.utc).isoformat(),
            },
            status=200,
        )
    except Exception as exc:
        return JsonResponse({"status": "error", "error": str(exc)}, status=500)


@require_GET
def dataset_info(request):
    """Return full exploratory analysis and schema metadata from the training dataset."""
    try:
        artifacts = get_artifacts()
        return JsonResponse(artifacts.dataset_info, status=200)
    except Exception as exc:
        return JsonResponse({"error": f"Failed to load dataset metadata: {exc}"}, status=500)


@require_GET
def model_performance(request):
    """Return genuine evaluation metrics for all trained models and regressors."""
    try:
        artifacts = get_artifacts()
        return JsonResponse(artifacts.model_performance, status=200)
    except Exception as exc:
        return JsonResponse({"error": f"Failed to load model performance metrics: {exc}"}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
def predict(request):
    """Validate soil inputs, run trained ML models, save to Django ORM, and return JSON."""
    try:
        payload = json.loads(request.body.decode("utf-8"))
    except Exception:
        return JsonResponse({"error": "Invalid or missing JSON payload."}, status=400)

    try:
        result = predict_crops(payload, top_k=5)
        record = _save_prediction_to_db(result)
        result["prediction_id"] = record.id
        result["created_at"] = record.created_at.isoformat()
        return JsonResponse(result, status=200)
    except ValueError as val_err:
        return JsonResponse({"error": str(val_err)}, status=400)
    except Exception as exc:
        return JsonResponse({"error": f"Prediction failed: {exc}"}, status=500)


@require_GET
def prediction_history(request):
    """Return stored prediction records from SQLite via Django ORM."""
    try:
        raw_limit = request.GET.get("limit", "50")
        limit = min(max(int(raw_limit), 1), 200)
        records = PredictionRecord.objects.all()[:limit]
        history = [
            {
                "id": rec.id,
                "created_at": rec.created_at.isoformat(),
                "top_crop": rec.top_crop,
                "top_probability_pct": rec.top_probability_pct,
                "top_compatibility_score": rec.top_compatibility_score,
                "model_used": rec.model_used,
                "input_parameters": json.loads(rec.input_json),
                "top_recommendations": json.loads(rec.top_recommendations_json),
            }
            for rec in records
        ]
        return JsonResponse({"count": len(history), "history": history}, status=200)
    except Exception as exc:
        return JsonResponse({"error": f"Failed to fetch prediction history: {exc}"}, status=500)


@csrf_exempt
@require_http_methods(["GET", "DELETE"])
def prediction_history_detail(request, pred_id: int):
    """Fetch full stored prediction JSON or delete a specific record."""
    try:
        rec = PredictionRecord.objects.filter(id=pred_id).first()
        if rec is None:
            return JsonResponse({"error": f"Prediction #{pred_id} not found."}, status=404)

        if request.method == "DELETE":
            rec.delete()
            return JsonResponse({"deleted": True, "id": pred_id}, status=200)

        payload = json.loads(rec.full_result_json)
        payload["prediction_id"] = rec.id
        payload["created_at"] = rec.created_at.isoformat()
        return JsonResponse(payload, status=200)
    except Exception as exc:
        return JsonResponse({"error": f"Database operation failed: {exc}"}, status=500)


@require_GET
def serve_report_image(request, filename: str):
    """Serve generated Matplotlib/Seaborn analytical report PNGs safely."""
    reports_dir = Path(settings.REPORTS_DIR).resolve()
    target = (reports_dir / filename).resolve()
    if not str(target).startswith(str(reports_dir)) or not target.is_file():
        raise Http404("Report image not found.")
    return FileResponse(open(target, "rb"), content_type="image/png")


@require_GET
def list_datasets(request):
    """List the preserved base 10K dataset plus all uploaded cloud/IoT datasets."""
    try:
        artifacts = get_artifacts()
        uploads = DatasetUpload.objects.all()
        uploaded_list = [
            {
                "id": u.id,
                "name": u.name,
                "filename": u.filename,
                "source_type": u.source_type,
                "row_count": u.row_count,
                "has_crop_labels": u.has_crop_labels,
                "included_in_training": u.included_in_training,
                "uploaded_at": u.uploaded_at.isoformat(),
                "schema_summary": json.loads(u.schema_summary_json),
            }
            for u in uploads
        ]
        return JsonResponse(
            {
                "base_dataset": {
                    "name": "Original Base Dataset (Preserved)",
                    "filename": DATASET_PATH.name,
                    "row_count": 10000,
                    "protected": True,
                },
                "active_training_sources": artifacts.dataset_info.get(
                    "training_sources",
                    {"base_rows": 10000, "total_rows": artifacts.dataset_info["shape"]["rows"], "sources": []},
                ),
                "uploaded_datasets": uploaded_list,
            },
            status=200,
        )
    except Exception as exc:
        return JsonResponse({"error": f"Failed to list datasets: {exc}"}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
def upload_iot_dataset(request):
    """
    Upload an IoT cloud CSV or JSON dataset, normalize column names,
    store it under backend/dataset/iot_uploads/ without modifying the base dataset,
    and register it in SQLite.
    """
    try:
        uploaded_file = request.FILES.get("file")
        source_type = request.POST.get("source_type", "iot_cloud_upload")
        dataset_name = request.POST.get("name", "").strip()

        if uploaded_file is not None:
            raw_name = uploaded_file.name
            raw_bytes = uploaded_file.read()
            if raw_name.lower().endswith(".json"):
                parsed = json.loads(raw_bytes.decode("utf-8"))
                rows = parsed.get("rows", parsed) if isinstance(parsed, dict) else parsed
                df_raw = pd.DataFrame(rows)
            else:
                df_raw = pd.read_csv(io.BytesIO(raw_bytes))
            if not dataset_name:
                dataset_name = Path(raw_name).stem
        else:
            body = json.loads(request.body.decode("utf-8"))
            rows = body.get("rows")
            if not isinstance(rows, list) or not rows:
                return JsonResponse({"error": "Provide a CSV/JSON file or non-empty JSON 'rows' array."}, status=400)
            df_raw = pd.DataFrame(rows)
            raw_name = body.get("filename", "iot_cloud_sync.json")
            dataset_name = body.get("name", "Cloud IoT Sensor Sync")
            source_type = body.get("source_type", "iot_cloud_sync")

        df_clean, summary = normalize_iot_dataframe(df_raw)
        saved_filename = f"iot_{uuid.uuid4().hex[:8]}_{Path(raw_name).stem}.csv"
        save_path = Path(settings.IOT_UPLOADS_DIR) / saved_filename
        df_clean.to_csv(save_path, index=False)

        record = DatasetUpload.objects.create(
            name=dataset_name,
            filename=saved_filename,
            file_path=str(save_path),
            source_type=source_type,
            row_count=summary["row_count"],
            has_crop_labels=summary["has_crop_labels"],
            included_in_training=summary["has_crop_labels"],
            schema_summary_json=json.dumps(summary),
        )

        preview_rows = df_clean.head(5).fillna("").to_dict(orient="records")
        return JsonResponse(
            {
                "dataset": {
                    "id": record.id,
                    "name": record.name,
                    "filename": record.filename,
                    "source_type": record.source_type,
                    "row_count": record.row_count,
                    "has_crop_labels": record.has_crop_labels,
                    "included_in_training": record.included_in_training,
                    "uploaded_at": record.uploaded_at.isoformat(),
                    "schema_summary": summary,
                },
                "preview_rows": preview_rows,
                "message": (
                    f"Uploaded {summary['row_count']} IoT records. Base 10,000-row dataset remains preserved."
                ),
            },
            status=201,
        )
    except ValueError as val_err:
        return JsonResponse({"error": str(val_err)}, status=400)
    except Exception as exc:
        return JsonResponse({"error": f"Dataset upload failed: {exc}"}, status=500)


@csrf_exempt
@require_http_methods(["PATCH", "DELETE"])
def dataset_detail(request, ds_id: int):
    """Toggle whether an uploaded labeled IoT dataset is included in retraining, or delete it."""
    rec = DatasetUpload.objects.filter(id=ds_id).first()
    if rec is None:
        return JsonResponse({"error": f"Dataset #{ds_id} not found."}, status=404)

    if request.method == "DELETE":
        try:
            Path(rec.file_path).unlink(missing_ok=True)
        except Exception:
            pass
        rec.delete()
        return JsonResponse({"deleted": True, "id": ds_id}, status=200)

    try:
        body = json.loads(request.body.decode("utf-8"))
        if "included_in_training" in body:
            rec.included_in_training = bool(body["included_in_training"]) and rec.has_crop_labels
            rec.save()
        return JsonResponse(
            {
                "id": rec.id,
                "included_in_training": rec.included_in_training,
                "has_crop_labels": rec.has_crop_labels,
            },
            status=200,
        )
    except Exception as exc:
        return JsonResponse({"error": str(exc)}, status=400)


@require_GET
def dataset_rows(request, ds_id: int):
    """Return normalized soil input rows from an uploaded IoT dataset for live simulation replay."""
    rec = DatasetUpload.objects.filter(id=ds_id).first()
    if rec is None:
        return JsonResponse({"error": f"Dataset #{ds_id} not found."}, status=404)
    try:
        limit = min(max(int(request.GET.get("limit", "100")), 1), 500)
        df = pd.read_csv(rec.file_path).head(limit)
        return JsonResponse(
            {
                "id": rec.id,
                "name": rec.name,
                "row_count": len(df),
                "rows": df.fillna("").to_dict(orient="records"),
            },
            status=200,
        )
    except Exception as exc:
        return JsonResponse({"error": f"Failed to read dataset rows: {exc}"}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
def dataset_predict_batch(request, ds_id: int):
    """Run trained ML model across rows of an uploaded IoT dataset."""
    rec = DatasetUpload.objects.filter(id=ds_id).first()
    if rec is None:
        return JsonResponse({"error": f"Dataset #{ds_id} not found."}, status=404)
    try:
        df = pd.read_csv(rec.file_path).head(50)
        results = []
        for idx, row in df.iterrows():
            payload = {col: row[col] for col in SOIL_INPUT_FEATURES}
            pred = predict_crops(payload, top_k=3)
            top1 = pred["top_recommendations"][0]
            results.append(
                {
                    "row_index": int(idx) + 1,
                    "soil_type": payload["Soil_Type"],
                    "soil_ph": payload["Soil_pH"],
                    "moisture_pct": payload["Soil_Moisture_pct"],
                    "actual_crop": str(row["Crop"]) if "Crop" in df.columns and pd.notna(row["Crop"]) else None,
                    "predicted_top_crop": top1["crop"],
                    "probability_pct": top1["suitability_probability_pct"],
                    "compatibility_score": top1["predicted_compatibility_score"],
                    "top_3": [
                        {"crop": r["crop"], "prob": r["suitability_probability_pct"]}
                        for r in pred["top_recommendations"]
                    ],
                }
            )
        return JsonResponse({"dataset_name": rec.name, "processed_rows": len(results), "results": results}, status=200)
    except Exception as exc:
        return JsonResponse({"error": f"Batch prediction failed: {exc}"}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
def retrain_models(request):
    """
    Retrain the ML pipeline using the preserved 10,000-row base dataset combined
    with all selected labeled IoT cloud datasets, then hot-reload cached models.
    """
    try:
        selected = DatasetUpload.objects.filter(has_crop_labels=True, included_in_training=True)
        extra_paths = [Path(ds.file_path) for ds in selected if Path(ds.file_path).exists()]
        perf = train_and_evaluate(extra_csv_paths=extra_paths)
        get_artifacts.cache_clear()
        artifacts = get_artifacts()
        return JsonResponse(
            {
                "retrained": True,
                "best_model_name": perf["best_model_name"],
                "training_sources": artifacts.dataset_info.get("training_sources", {}),
                "model_performance": perf,
            },
            status=200,
        )
    except Exception as exc:
        return JsonResponse({"error": f"Retraining failed: {exc}"}, status=500)


@require_GET
def sample_iot_template(request):
    """Provide a realistic sample IoT Cloud CSV export for testing upload & retraining."""
    sample_csv = (
        "Soil_Type,Soil_pH,Nitrogen_mg_kg,Phosphorus_mg_kg,Potassium_mg_kg,Soil_Moisture_pct,"
        "Soil_Temperature_C,Electrical_Conductivity_dS_m,Bulk_Density_g_cm3,Organic_Matter_pct,"
        "Annual_Rainfall_mm,Crop\n"
        "Clay,6.15,92.4,23.1,115.0,72.5,26.5,1.32,1.37,1.78,1120.0,Rice\n"
        "Sandy,7.25,36.8,17.9,86.5,26.0,30.1,2.95,1.48,1.18,335.0,Pearl millet\n"
        "Black,6.78,111.0,25.8,159.0,65.2,27.8,1.72,1.38,1.74,1210.0,Sugarcane\n"
        "Loamy,6.45,103.5,28.4,116.2,54.8,25.2,1.18,1.39,1.62,655.0,Maize\n"
        "Silty,5.88,80.2,27.6,149.5,60.5,18.4,1.14,1.36,1.68,595.0,Potato\n"
    )
    resp = HttpResponse(sample_csv, content_type="text/csv")
    resp["Content-Disposition"] = 'attachment; filename="iot_cloud_sample_export.csv"'
    return resp


@csrf_exempt
@require_http_methods(["GET", "POST"])
def iot_ingest(request):
    """
    Ingest a live IoT sensor reading (from simulation or external IoT device),
    run real-time ML inference, store telemetry, and optionally save to PredictionRecord.
    """
    if request.method == "GET":
        records = IoTTelemetryRecord.objects.all()[:30]
        return JsonResponse(
            {
                "count": len(records),
                "telemetry": [
                    {
                        "id": r.id,
                        "created_at": r.created_at.isoformat(),
                        "device_id": r.device_id,
                        "source": r.source,
                        "Soil_Type": r.soil_type,
                        "Soil_pH": r.soil_ph,
                        "Nitrogen_mg_kg": r.nitrogen_mg_kg,
                        "Phosphorus_mg_kg": r.phosphorus_mg_kg,
                        "Potassium_mg_kg": r.potassium_mg_kg,
                        "Soil_Moisture_pct": r.soil_moisture_pct,
                        "Soil_Temperature_C": r.soil_temperature_c,
                        "Electrical_Conductivity_dS_m": r.ec_ds_m,
                        "Bulk_Density_g_cm3": r.bulk_density_g_cm3,
                        "Organic_Matter_pct": r.organic_matter_pct,
                        "Annual_Rainfall_mm": r.annual_rainfall_mm,
                        "top_crop": r.top_crop,
                        "top_probability_pct": r.top_probability_pct,
                        "top_compatibility_score": r.top_compatibility_score,
                    }
                    for r in records
                ],
            },
            status=200,
        )

    try:
        body = json.loads(request.body.decode("utf-8"))
    except Exception:
        return JsonResponse({"error": "Invalid JSON payload."}, status=400)

    if not isinstance(body, dict):
        return JsonResponse({"error": "JSON body must be an object."}, status=400)
    # Hardware requests are authenticated; anonymous ones can never claim to be hardware.
    if "X-Device-Key" in request.headers:
        return ingest_hardware(request, body)
    if str(body.get("source", "")).lower().startswith("hardware"):
        return JsonResponse({"error": "Hardware data requires X-Device-Key."}, status=401)

    try:
        device_id = str(body.get("device_id", "IOT-SOIL-NODE-01"))
        source = str(body.get("source", "live_simulation"))
        save_history = bool(body.get("save_to_history", False))
        log_telemetry = bool(body.get("log_telemetry", True))

        result = predict_crops(body, top_k=5)
        inp = result["input_parameters"]
        top1 = result["top_recommendations"][0]

        telemetry_id = None
        if log_telemetry:
            t_rec = IoTTelemetryRecord.objects.create(
                device_id=device_id,
                source=source,
                soil_type=inp["Soil_Type"],
                soil_ph=inp["Soil_pH"],
                nitrogen_mg_kg=inp["Nitrogen_mg_kg"],
                phosphorus_mg_kg=inp["Phosphorus_mg_kg"],
                potassium_mg_kg=inp["Potassium_mg_kg"],
                soil_moisture_pct=inp["Soil_Moisture_pct"],
                soil_temperature_c=inp["Soil_Temperature_C"],
                ec_ds_m=inp["Electrical_Conductivity_dS_m"],
                bulk_density_g_cm3=inp["Bulk_Density_g_cm3"],
                organic_matter_pct=inp["Organic_Matter_pct"],
                annual_rainfall_mm=inp["Annual_Rainfall_mm"],
                top_crop=top1["crop"],
                top_probability_pct=top1["suitability_probability_pct"],
                top_compatibility_score=top1["predicted_compatibility_score"],
            )
            telemetry_id = t_rec.id

        if save_history:
            p_rec = _save_prediction_to_db(result)
            result["prediction_id"] = p_rec.id
            result["created_at"] = p_rec.created_at.isoformat()

        result["telemetry_id"] = telemetry_id
        result["device_id"] = device_id
        return JsonResponse(result, status=200)
    except ValueError as val_err:
        return JsonResponse({"error": str(val_err)}, status=400)
    except Exception as exc:
        return JsonResponse({"error": f"Live IoT ingestion failed: {exc}"}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
def analyze_image(request):
    """
    Analyze a camera-captured or uploaded soil/root image via computer vision,
    fuse visual cues with live IoT/manual sensor data, and run the trained ML model.
    """
    try:
        image_file = request.FILES.get("image")
        if image_file is not None:
            img, filename = decode_image_payload(file_bytes=image_file.read())
            soil_data_raw = request.POST.get("soil_data", "{}")
            soil_data = json.loads(soil_data_raw) if soil_data_raw else {}
            apply_cam_soil = request.POST.get("apply_camera_soil_type", "true").lower() == "true"
            apply_cam_moist = request.POST.get("apply_camera_moisture", "false").lower() == "true"
            save_history = request.POST.get("save_to_history", "true").lower() == "true"
        else:
            body = json.loads(request.body.decode("utf-8"))
            img, filename = decode_image_payload(image_base64=body.get("image_base64"))
            soil_data = body.get("soil_data") or {}
            apply_cam_soil = bool(body.get("apply_camera_soil_type", True))
            apply_cam_moist = bool(body.get("apply_camera_moisture", False))
            save_history = bool(body.get("save_to_history", True))

        cv_result = analyze_soil_root_image(img)

        # Fuse CV image cues with live IoT/manual sensor readings
        fused_input = {
            "Soil_Type": cv_result["suggested_soil_type"] if apply_cam_soil else soil_data.get("Soil_Type", cv_result["suggested_soil_type"]),
            "Soil_pH": soil_data.get("Soil_pH", 6.5),
            "Nitrogen_mg_kg": soil_data.get("Nitrogen_mg_kg", 72.0),
            "Phosphorus_mg_kg": soil_data.get("Phosphorus_mg_kg", 26.0),
            "Potassium_mg_kg": soil_data.get("Potassium_mg_kg", 122.0),
            "Soil_Moisture_pct": (
                round(0.6 * float(soil_data.get("Soil_Moisture_pct", 50.0)) + 0.4 * cv_result["estimated_surface_moisture_pct"], 2)
                if apply_cam_moist
                else soil_data.get("Soil_Moisture_pct", cv_result["estimated_surface_moisture_pct"])
            ),
            "Soil_Temperature_C": soil_data.get("Soil_Temperature_C", 25.0),
            "Electrical_Conductivity_dS_m": soil_data.get("Electrical_Conductivity_dS_m", 1.4),
            "Bulk_Density_g_cm3": soil_data.get("Bulk_Density_g_cm3", 1.38),
            "Organic_Matter_pct": soil_data.get("Organic_Matter_pct", 1.65),
            "Annual_Rainfall_mm": soil_data.get("Annual_Rainfall_mm", 650.0),
        }

        prediction = predict_crops(fused_input, top_k=5)
        if save_history:
            p_rec = _save_prediction_to_db(prediction)
            prediction["prediction_id"] = p_rec.id
            prediction["created_at"] = p_rec.created_at.isoformat()

        img_rec = SoilImageAnalysis.objects.create(
            image_filename=filename,
            suggested_soil_type=cv_result["suggested_soil_type"],
            visual_moisture_cue=cv_result["visual_moisture_cue"],
            green_cover_pct=cv_result["metrics"]["green_cover_pct"],
            cv_metrics_json=json.dumps(cv_result),
            fused_input_json=json.dumps(fused_input),
            combined_prediction_json=json.dumps(prediction["top_recommendations"]),
        )

        return JsonResponse(
            {
                "analysis_id": img_rec.id,
                "image_url": f"/api/media/captures/{filename}",
                "cv_analysis": cv_result,
                "fusion_applied": {
                    "used_camera_soil_type": apply_cam_soil,
                    "blended_camera_moisture": apply_cam_moist,
                },
                "prediction": prediction,
            },
            status=200,
        )
    except ValueError as val_err:
        return JsonResponse({"error": str(val_err)}, status=400)
    except Exception as exc:
        return JsonResponse({"error": f"Image analysis failed: {exc}"}, status=500)


@require_GET
def list_image_analyses(request):
    """List past camera-captured / uploaded soil & root image analyses."""
    records = SoilImageAnalysis.objects.all()[:20]
    items = [
        {
            "id": r.id,
            "created_at": r.created_at.isoformat(),
            "image_url": f"/api/media/captures/{r.image_filename}",
            "suggested_soil_type": r.suggested_soil_type,
            "visual_moisture_cue": r.visual_moisture_cue,
            "green_cover_pct": r.green_cover_pct,
            "cv_analysis": json.loads(r.cv_metrics_json),
            "fused_input": json.loads(r.fused_input_json),
            "top_recommendations": json.loads(r.combined_prediction_json),
        }
        for r in records
    ]
    return JsonResponse({"count": len(items), "analyses": items}, status=200)


@require_GET
def serve_capture_image(request, filename: str):
    """Serve captured soil/root camera images safely."""
    captures_dir = CAPTURES_DIR.resolve()
    target = (captures_dir / filename).resolve()
    if not str(target).startswith(str(captures_dir)) or not target.is_file():
        raise Http404("Capture image not found.")
    return FileResponse(open(target, "rb"), content_type="image/jpeg")
