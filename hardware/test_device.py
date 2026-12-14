"""Software stand-in for the ESP32. Sends TEST data (server labels it hardware_test).

Usage: python test_device.py http://127.0.0.1:8000 TEST-NODE-01 test-key [--fault]
"""
import json
import random
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone

url, device_id, key = sys.argv[1:4]
base = {"Soil_Moisture_pct": 45, "Soil_Temperature_C": 26, "Soil_pH": 6.5,
        "Nitrogen_mg_kg": 72, "Phosphorus_mg_kg": 26, "Potassium_mg_kg": 122,
        "Electrical_Conductivity_dS_m": 1.4}

while True:
    readings = {k: round(v * random.uniform(0.97, 1.03), 2) for k, v in base.items()}
    if "--fault" in sys.argv:
        readings["Soil_pH"] = 25
    body = {"device_id": device_id, "readings": readings,
            "timestamp": datetime.now(timezone.utc).isoformat()}
    request = urllib.request.Request(
        url + "/api/iot/ingest", data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "X-Device-Key": key})
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            print(response.status, response.read().decode())
    except urllib.error.HTTPError as err:
        print(err.code, err.read().decode())
    except OSError as err:
        print("connection failed, retrying:", err)
    time.sleep(5)
