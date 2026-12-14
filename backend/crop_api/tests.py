import io
import json
import os
from unittest.mock import patch

from django.test import TestCase
from django.utils import timezone

from crop_api.models import IoTTelemetryRecord

GOOD = {"Soil_Moisture_pct": 45, "Soil_Temperature_C": 26, "Soil_pH": 6.5,
        "Nitrogen_mg_kg": 72, "Phosphorus_mg_kg": 26, "Potassium_mg_kg": 122,
        "Electrical_Conductivity_dS_m": 1.4}
SITE = {"device_id": "N1", "Soil_Type": "Loamy", "Bulk_Density_g_cm3": 1.38,
        "Organic_Matter_pct": 1.65, "Annual_Rainfall_mm": 650}


@patch.dict(os.environ, {"ROOTWISE_IOT_DEVICES": "N1:k"})
class HardwareTests(TestCase):
    def post(self, url, body, **headers):
        return self.client.post(url, json.dumps(body), content_type="application/json", **headers)

    def send(self, readings, key="k"):
        return self.post("/api/iot/ingest", {"device_id": "N1", "readings": readings},
                         HTTP_X_DEVICE_KEY=key)

    def state(self):
        return self.client.get("/api/iot/hardware?device_id=N1").json()

    def test_flow(self):
        self.assertEqual(self.state()["status"], "unavailable")
        self.assertEqual(self.send(GOOD, key="bad").status_code, 401)
        self.assertEqual(self.post("/api/iot/ingest", {"source": "hardware"}).status_code, 401)
        self.assertFalse(self.send(GOOD).json()["predicted"])  # no site values yet
        self.assertEqual(self.post("/api/iot/hardware", SITE).status_code, 200)
        self.assertTrue(self.send(GOOD).json()["predicted"])
        self.assertEqual(len(self.state()["prediction"]["top_recommendations"]), 5)
        self.assertEqual(self.send({**GOOD, "Soil_pH": None}).status_code, 422)
        self.assertEqual(self.state()["status"], "sensor_error")
        self.assertEqual(IoTTelemetryRecord.objects.count(), 1)
        with patch("crop_api.iot_hardware.STALE_AFTER_S", -1):
            self.assertEqual(self.state()["status"], "disconnected")

    def test_saving_site_values_predicts_from_existing_reading(self):
        response = self.send(GOOD)
        self.assertFalse(response.json()["predicted"])
        self.assertEqual(IoTTelemetryRecord.objects.count(), 0)

        response = self.post("/api/iot/hardware", SITE)

        self.assertEqual(response.status_code, 200)
        prediction = response.json()["prediction"]
        self.assertEqual(len(prediction["top_recommendations"]), 5)
        self.assertEqual(len(self.state()["prediction"]["top_recommendations"]), 5)
        self.assertEqual(IoTTelemetryRecord.objects.count(), 0)

    @patch.dict(os.environ, {"ROOTWISE_THINGSPEAK": "N1:123:READKEY"})
    def test_thingspeak(self):
        self.post("/api/iot/hardware", SITE)
        order = ["Soil_Moisture_pct", "Soil_Temperature_C", "Electrical_Conductivity_dS_m",
                 "Soil_pH", "Nitrogen_mg_kg", "Phosphorus_mg_kg", "Potassium_mg_kg"]
        entry = {f"field{i}": str(GOOD[name]) for i, name in enumerate(order, 1)}
        entry["created_at"] = timezone.now().isoformat()
        reply = io.BytesIO(json.dumps({"feeds": [entry]}).encode())
        with patch("urllib.request.urlopen", return_value=reply):
            state = self.state()
        self.assertEqual((state["status"], state["source"]), ("connected", "hardware_thingspeak"))
        self.assertEqual(state["readings"]["Soil_pH"], 6.5)
        self.assertEqual(len(state["prediction"]["top_recommendations"]), 5)
