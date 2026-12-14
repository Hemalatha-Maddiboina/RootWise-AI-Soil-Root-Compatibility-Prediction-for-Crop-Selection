// RootWise AI field node: ESP32 + 7-in-1 RS485 Modbus soil sensor + MAX485.
// Libraries: ModbusMaster (Doc Walker), ArduinoJson 7.
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <ModbusMaster.h>
#include <ArduinoJson.h>
#include <time.h>
#include "secrets.h"

// CHECK YOUR SENSOR'S DATASHEET: baud, slave ID, register order and scales vary.
const int RX_PIN = 16, TX_PIN = 17, DE_RE_PIN = 4;
const long SENSOR_BAUD = 4800;
const uint8_t SLAVE_ID = 1;
const uint16_t FIRST_REGISTER = 0x0000;

struct Channel { const char* name; float scale; };
// Order of the 7 consecutive registers. EC: uS/cm -> dS/m.
const Channel CHANNELS[7] = {
  {"Soil_Moisture_pct", 0.1f}, {"Soil_Temperature_C", 0.1f},
  {"Electrical_Conductivity_dS_m", 0.001f}, {"Soil_pH", 0.1f},
  {"Nitrogen_mg_kg", 1.0f}, {"Phosphorus_mg_kg", 1.0f}, {"Potassium_mg_kg", 1.0f}};
// Calibration offsets, same order. Set from reference measurements (e.g. pH buffers).
const float OFFSETS[7] = {0, 0, 0, 0, 0, 0, 0};

ModbusMaster node;

void preTx() { digitalWrite(DE_RE_PIN, HIGH); }
void postTx() { digitalWrite(DE_RE_PIN, LOW); }

bool connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return true;
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  for (int i = 0; i < 30 && WiFi.status() != WL_CONNECTED; i++) delay(500);
  return WiFi.status() == WL_CONNECTED;
}

String buildPayload() {
  JsonDocument doc;
  doc["device_id"] = DEVICE_ID;
  struct tm t;
  if (getLocalTime(&t, 100)) {
    char stamp[25];
    strftime(stamp, sizeof(stamp), "%Y-%m-%dT%H:%M:%SZ", &t);
    doc["timestamp"] = stamp;
  }
  JsonObject readings = doc["readings"].to<JsonObject>();
  uint8_t result = node.readHoldingRegisters(FIRST_REGISTER, 7);
  for (int i = 0; i < 7; i++) {
    if (result != node.ku8MBSuccess) {
      readings[CHANNELS[i].name] = nullptr;  // never invent a value
      continue;
    }
    int16_t raw = (int16_t)node.getResponseBuffer(i);  // signed for sub-zero temps
    readings[CHANNELS[i].name] = raw * CHANNELS[i].scale + OFFSETS[i];
  }
  if (result != node.ku8MBSuccess) Serial.printf("Modbus error 0x%02X\n", result);
  String out;
  serializeJson(doc, out);
  return out;
}

void sendWithRetry(const String& payload) {
  for (int attempt = 0; attempt < 3; attempt++) {
    if (connectWiFi()) {
      HTTPClient http;
      http.begin(SERVER_URL);
      http.addHeader("Content-Type", "application/json");
      http.addHeader("X-Device-Key", DEVICE_KEY);
      int code = http.POST(payload);
      Serial.printf("HTTP %d %s\n", code, http.getString().c_str());
      http.end();
      if (code > 0 && code < 500) return;  // delivered (4xx will not improve on retry)
    }
    delay(1000 << attempt);
  }
  Serial.println("Send failed; a fresh reading goes out next cycle.");
}

#ifdef THINGSPEAK_WRITE_KEY
// field1..field7 follow CHANNELS order; field8 = 1 (sensor OK) or 0 (read failed).
void sendToThingSpeak(const String& payload) {
  JsonDocument doc;
  deserializeJson(doc, payload);
  String body = String("api_key=") + THINGSPEAK_WRITE_KEY;
  bool ok = true;
  for (int i = 0; i < 7; i++) {
    JsonVariant value = doc["readings"][CHANNELS[i].name];
    if (value.isNull()) { ok = false; continue; }
    body += "&field" + String(i + 1) + "=" + String(value.as<float>(), 3);
  }
  body += ok ? "&field8=1" : "&field8=0";

  for (int attempt = 0; attempt < 3; attempt++) {
    if (connectWiFi()) {
      WiFiClientSecure client;
      client.setInsecure();  // encrypted, but the certificate is not verified
      HTTPClient http;
      http.begin(client, "https://api.thingspeak.com/update");
      http.addHeader("Content-Type", "application/x-www-form-urlencoded");
      int code = http.POST(body);
      String entry = http.getString();
      http.end();
      Serial.printf("ThingSpeak HTTP %d, entry %s\n", code, entry.c_str());
      if (code == 200 && entry.toInt() > 0) return;
    }
    delay(16000);  // respect the 15 s free-tier limit
  }
}
#endif

void setup() {
  Serial.begin(115200);
  pinMode(DE_RE_PIN, OUTPUT);
  postTx();
  Serial2.begin(SENSOR_BAUD, SERIAL_8N1, RX_PIN, TX_PIN);
  node.begin(SLAVE_ID, Serial2);
  node.preTransmission(preTx);
  node.postTransmission(postTx);
  connectWiFi();
  configTime(0, 0, "pool.ntp.org");
}

void loop() {
#ifdef THINGSPEAK_WRITE_KEY
  sendToThingSpeak(buildPayload());
  delay(20000);
#else
  sendWithRetry(buildPayload());
  delay(5000);
#endif
}
