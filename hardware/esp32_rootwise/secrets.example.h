// Copy to secrets.h (keep it out of git) and fill in.

// Uncomment to send through ThingSpeak instead of directly to the backend:
// #define THINGSPEAK_WRITE_KEY "your-channel-write-key"
#define WIFI_SSID "your-wifi"
#define WIFI_PASS "your-password"
#define SERVER_URL "http://192.168.1.10:8000/api/iot/ingest"  // your PC's LAN IP
#define DEVICE_ID "ESP32-FIELD-01"
#define DEVICE_KEY "change-this-long-random-key"