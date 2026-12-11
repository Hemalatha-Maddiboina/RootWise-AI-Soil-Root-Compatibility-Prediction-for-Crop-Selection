"""
Django REST API views for RootWise AI.
"""
from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

from django.conf import settings
from django.http import FileResponse, Http404, JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_http_methods

from crop_api.models import PredictionRecord
from predict import get_artifacts, predict_crops


@require_GET
def health(request):
    """Service health check verifying trained models and Django SQLite DB."""
    try:
        artifacts = get_artifacts()
        history_count = PredictionRecord.objects.count()
        return JsonResponse(
            {
                "status": "healthy",
                "service": "RootWise AI Django Backend",
                "framework": "Django",
                "model_loaded": artifacts.model_performance["best_model_name"],
                "dataset_records": artifacts.dataset_info["shape"]["rows"],
                "crop_classes": len(artifacts.dataset_info["crops"]),
                "saved_predictions": history_count,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            },
            status=200,
        )
    except Exception as exc:
        return JsonResponse({"status": "error", "error": str(exc)}, status=500)


@require_GET
def dataset_info(request):
    """Return full exploratory analysis and schema metadata from the 10,000-row CSV."""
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
        inp = result["input_parameters"]
        top1 = result["top_recommendations"][0]

        record = PredictionRecord.objects.create(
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
