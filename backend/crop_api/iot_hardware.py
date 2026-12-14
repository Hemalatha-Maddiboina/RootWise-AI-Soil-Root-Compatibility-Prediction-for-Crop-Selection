"""Authenticated ingestion and live state for physical ESP32 soil nodes."""
import hmac
import json
import math
import os
import urllib.request

from django.core.cache import cache
from django.http import JsonResponse
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from crop_api.models import HardwareDevice, IoTTelemetryRecord
from predict import get_artifacts, predict_crops
from preprocessing import FEATURE_METADATA

SENSOR_FIELDS = [  # order = ThingSpeak field1..field7
    "Soil_Moisture_pct", "Soil_Temperature_C", "Electrical_Conductivity_dS_m", "Soil_pH",
    "Nitrogen_mg_kg", "Phosphorus_mg_kg", "Potassium_mg_kg",
]
MANUAL_FIELDS = ["Soil_Type", "Bulk_Density_g_cm3", "Organic_Matter_pct", "Annual_Rainfall_mm"]
STALE_AFTER_S = 30
THINGSPEAK_STALE_AFTER_S = 60  # free channels accept one update every 15 s


def _thingspeak_config(device_id):
    """ROOTWISE_THINGSPEAK='DEVICE:CHANNEL_ID:READ_KEY[:test],...'"""
    for item in os.environ.get("ROOTWISE_THINGSPEAK", "").split(","):
        parts = [p.strip() for p in item.split(":")]
        if len(parts) >= 3 and parts[0] == device_id:
            source = "hardware_test" if parts[3:] == ["test"] else "hardware_thingspeak"
            return parts[1], parts[2], source
    return None


def sync_thingspeak(device_id):
    """Pull the newest channel entry. Returns an error message or None."""
    config = _thingspeak_config(device_id)
    # Ask ThingSpeak at most every 10 s, however many dashboards are polling.
    if config is None or not cache.add(f"thingspeak:{device_id}", True, 10):
        return None
    channel, key, source = config
    url = f"https://api.thingspeak.com/channels/{int(channel)}/feeds.json?results=1"
    try:
        request = urllib.request.Request(url, headers={"THINGSPEAKAPIKEY": key})
        with urllib.request.urlopen(request, timeout=5) as response:
            feeds = json.load(response)["feeds"]
        if not feeds:
            return None
        entry = feeds[-1]
        measured_at = parse_datetime(entry["created_at"])
    except (OSError, ValueError, KeyError, TypeError):
        return "Could not read the ThingSpeak channel. Check channel ID, read key and internet."

    if HardwareDevice.objects.filter(device_id=device_id, measured_at=measured_at).exists():
        return None  # already processed
    readings = {}
    for number, field in enumerate(SENSOR_FIELDS, start=1):
        try:
            readings[field] = float(entry.get(f"field{number}"))
        except (TypeError, ValueError):
            readings[field] = None
    # Age is judged by ThingSpeak's timestamp, so old cloud data never looks live.
    store_reading(device_id, source, readings, measured_at, measured_at)
    return None


def _registry(env_name):
    """Parse 'id:key,id2:key2' from an environment variable."""
    pairs = (p.split(":", 1) for p in os.environ.get(env_name, "").split(",") if ":" in p)
    return {d.strip(): k.strip() for d, k in pairs}


def _authenticate(device_id, key):
    """Return the server-decided source label, or None. The client cannot choose it."""
    for env_name, source in (("ROOTWISE_IOT_DEVICES", "hardware"),
                             ("ROOTWISE_IOT_TEST_DEVICES", "hardware_test")):
        expected = _registry(env_name).get(device_id)
        if expected and hmac.compare_digest(expected.encode(), key.encode()):
            return source
    return None


def _check_range(field, value):
    meta = FEATURE_METADATA[field]
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        return f"{meta['label']}: no numeric reading"
    if not meta["min"] <= value <= meta["max"]:
        return f"{meta['label']}: {value} outside {meta['min']}-{meta['max']} {meta['unit']}"
    return None


def ingest_hardware(request, body):
    device_id = str(body.get("device_id", ""))[:80]
    source = _authenticate(device_id, request.headers.get("X-Device-Key", ""))
    if source is None:
        return JsonResponse({"error": "Unknown device or wrong X-Device-Key."}, status=401)

    readings = body.get("readings")
    if not isinstance(readings, dict):
        return JsonResponse({"error": "'readings' object is required."}, status=400)

    measured_at = None
    if body.get("timestamp"):
        try:
            measured_at = parse_datetime(str(body["timestamp"]))
        except ValueError:
            pass
        if measured_at is None or measured_at.tzinfo is None:
            return JsonResponse({"error": "timestamp must be ISO 8601 with timezone."}, status=400)

    errors, missing = store_reading(device_id, source, readings, measured_at, timezone.now())
    if errors:
        return JsonResponse({"error": "Sensor error", "details": errors}, status=422)
    return JsonResponse({"status": "accepted", "source": source,
                         "predicted": not missing, "missing_manual_inputs": missing})


def store_reading(device_id, source, readings, measured_at, seen_at, log_telemetry=True):
    """Validate, predict and store one reading from any hardware route."""
    errors = [e for e in (_check_range(f, readings.get(f)) for f in SENSOR_FIELDS) if e]
    device, _ = HardwareDevice.objects.get_or_create(device_id=device_id)
    device.source = source
    device.last_seen = seen_at
    device.measured_at = measured_at
    device.readings = {f: readings.get(f) for f in SENSOR_FIELDS}
    device.errors = errors
    device.prediction = None

    missing = [f for f in MANUAL_FIELDS if f not in device.profile]
    if not errors and not missing:
        result = predict_crops({**device.profile, **device.readings}, top_k=5)
        device.prediction = result
        inp, top = result["input_parameters"], result["top_recommendations"][0]
        if log_telemetry:
            IoTTelemetryRecord.objects.create(
                device_id=device_id, source=source, soil_type=inp["Soil_Type"],
                soil_ph=inp["Soil_pH"], nitrogen_mg_kg=inp["Nitrogen_mg_kg"],
                phosphorus_mg_kg=inp["Phosphorus_mg_kg"], potassium_mg_kg=inp["Potassium_mg_kg"],
                soil_moisture_pct=inp["Soil_Moisture_pct"], soil_temperature_c=inp["Soil_Temperature_C"],
                ec_ds_m=inp["Electrical_Conductivity_dS_m"], bulk_density_g_cm3=inp["Bulk_Density_g_cm3"],
                organic_matter_pct=inp["Organic_Matter_pct"], annual_rainfall_mm=inp["Annual_Rainfall_mm"],
                top_crop=top["crop"], top_probability_pct=top["suitability_probability_pct"],
                top_compatibility_score=top["predicted_compatibility_score"],
            )
    device.save()
    return errors, missing


@csrf_exempt
@require_http_methods(["GET", "POST"])
def hardware_state(request):
    """GET: live state for the dashboard. POST: save manual/lab values for a device."""
    if request.method == "POST":
        try:
            body = json.loads(request.body)
            device_id = str(body["device_id"]).strip()[:80]
            soils = get_artifacts().dataset_info["soil_types"]
            soil = body.get("Soil_Type")
            if not device_id or soil not in soils:
                raise ValueError("Device ID and a valid soil type are required.")
            profile = {"Soil_Type": soil}
            for field in MANUAL_FIELDS[1:]:
                value = float(body[field])
                problem = _check_range(field, value)
                if problem:
                    raise ValueError(problem)
                profile[field] = value
        except (KeyError, TypeError, ValueError) as exc:
            return JsonResponse({"error": f"Invalid site values: {exc}"}, status=400)
        device, _ = HardwareDevice.objects.update_or_create(
            device_id=device_id,
            defaults={"profile": profile},
        )
        prediction = None
        if device.readings:
            store_reading(
                device_id,
                device.source or "hardware",
                device.readings,
                device.measured_at,
                timezone.now(),
                log_telemetry=False,
            )
            device.refresh_from_db()
            prediction = device.prediction
        return JsonResponse({"profile": profile, "prediction": prediction})

    device_id = request.GET.get("device_id", "")
    cloud_error = sync_thingspeak(device_id)
    device = HardwareDevice.objects.filter(device_id=device_id).first()
    if device is None or device.last_seen is None:
        return JsonResponse({"status": "unavailable", "cloud_error": cloud_error,
                             "profile": device.profile if device else {}})
    age = (timezone.now() - device.last_seen).total_seconds()
    limit = THINGSPEAK_STALE_AFTER_S if _thingspeak_config(device_id) else STALE_AFTER_S
    status = "disconnected" if age > limit else "sensor_error" if device.errors else "connected"
    return JsonResponse({
        "status": status, "cloud_error": cloud_error, "device_id": device.device_id, "source": device.source,
        "last_seen": device.last_seen, "measured_at": device.measured_at,
        "readings": device.readings, "errors": device.errors,
        "profile": device.profile, "prediction": device.prediction,
    })
