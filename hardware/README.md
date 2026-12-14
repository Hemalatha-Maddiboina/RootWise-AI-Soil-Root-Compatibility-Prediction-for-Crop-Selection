# RootWise hardware mode

## Parts and wiring
ESP32 DevKit, 7-in-1 RS485 soil sensor, 3.3 V MAX485/RS485 module, 12 V supply (check sensor rating).

| From | To |
|---|---|
| Sensor A / B | RS485 A / B |
| RS485 RO | GPIO16 |
| RS485 DI | GPIO17 |
| RS485 DE + RE | GPIO4 |
| RS485 VCC | 3V3 |
| Sensor V+ | +12 V |
| Sensor GND, 12 V GND, RS485 GND, ESP32 GND | common ground |

## Run
    cd backend
    pip install -r requirements.txt            # use Python 3.11
    python manage.py migrate
    export ROOTWISE_IOT_DEVICES="ESP32-FIELD-01:change-this-long-random-key"
    export ROOTWISE_IOT_TEST_DEVICES="TEST-NODE-01:test-key"
    python manage.py runserver 0.0.0.0:8000
    # second terminal
    cd frontend && npm install && npm run dev
(Windows PowerShell: `$env:ROOTWISE_IOT_DEVICES="..."`)

## ESP32
Arduino IDE: install the esp32 board package, ModbusMaster and ArduinoJson 7.
Copy `secrets.example.h` to `secrets.h`, edit, upload, open Serial Monitor at 115200.

## Without hardware
    python hardware/test_device.py http://127.0.0.1:8000 TEST-NODE-01 test-key
In the app choose Physical IoT Hardware, set Device ID to TEST-NODE-01, save site values.
Add `--fault` to see the sensor-error state.

## Limits
- Low-cost NPK probes give rough estimates; compare with a soil lab before acting on them.
- Plain HTTP: use only on a trusted LAN. Use HTTPS if deployed publicly.
- The site-values form has no login, like the rest of the app.

## ThingSpeak route (ESP32 -> ThingSpeak -> RootWise)
1. Create a channel with 8 fields: moisture %, temperature C, EC dS/m, pH, N, P, K, sensor_ok.
2. In `secrets.h` define `THINGSPEAK_WRITE_KEY` and upload the sketch.
3. Before starting Django:
   `export ROOTWISE_THINGSPEAK="ESP32-FIELD-01:CHANNEL_ID:READ_KEY"`
4. In the app choose Physical IoT Hardware and enter the same Device ID.

Test without hardware (use a separate test channel, and add `:test` to its config):
`python hardware/test_thingspeak.py WRITE_KEY`
The server reads ThingSpeak only while a dashboard is open, so readings sent otherwise are not logged.
Anyone holding the write key can post readings to the channel; keep it private.
