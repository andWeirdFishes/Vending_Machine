# ESP32 Firmware Specification

**Status:** ⏳ Not yet implemented — hardware not currently available  
**Target board:** ESP32 (any variant with WiFi)  
**Framework:** Arduino (via Arduino IDE or PlatformIO)

---

## Overview

The ESP32 is the hardware controller of the vending machine. It:
1. Connects to WiFi and then to HiveMQ Cloud over TLS
2. Subscribes to the `vending/dispense` MQTT topic
3. On each message, parses the `servoPin` from the JSON payload
4. Actuates the servo on that pin for a fixed duration
5. Returns the servo to the resting position

---

## Required Libraries

| Library | Purpose | Install via |
|---------|---------|-------------|
| `WiFiClientSecure` | TLS WiFi connection | Built-in (ESP32 Arduino core) |
| `PubSubClient` | MQTT client | Arduino Library Manager |
| `ArduinoJson` | Parse JSON payload | Arduino Library Manager |
| `ESP32Servo` | PWM servo control | Arduino Library Manager |

---

## Hardware Wiring

| Servo | GPIO Pin | Topic |
|-------|----------|-------|
| Servo 1 | GPIO 1 | Power Engineering |
| Servo 2 | GPIO 2 | Power Systems |
| Servo 3 | GPIO 3 | Math |
| Servo 4 | GPIO 4 | Computer Systems |
| Servo 5 | GPIO 5 | Computer Tech |
| Servo 6 | GPIO 6 | Computer Hardware |
| Servo 7 | GPIO 7 | Telecom |

> Note: GPIOs 1 and 3 are the default UART TX/RX pins on most ESP32 boards. If serial debugging is needed, use alternate pins (e.g. 12–19) and update both the sketch and the Firestore `servoPin` values via the admin panel.

Each servo requires:
- Signal → GPIO pin (PWM)
- VCC → 5V external supply (not from ESP32 3.3V — insufficient current for 7 servos)
- GND → Common ground with ESP32

---

## Firmware Structure

```cpp
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <ESP32Servo.h>

// ── Configuration ─────────────────────────────────────────────────────
const char* WIFI_SSID     = "YourWiFiSSID";
const char* WIFI_PASS     = "YourWiFiPassword";
const char* MQTT_HOST     = "48d846fce5ae4bb6ba452701665f98e1.s1.eu.hivemq.cloud";
const char* MQTT_USER     = "FEEIT_VM";
const char* MQTT_PASS     = "your_mqtt_password";
const int   MQTT_PORT     = 8883;
const char* MQTT_TOPIC    = "vending/dispense";
const char* CLIENT_ID     = "esp32-vending-01";

// Servo GPIO pins indexed by servoPin value (1-based, index 0 unused)
const int SERVO_PINS[8] = { 0, 1, 2, 3, 4, 5, 6, 7 };
const int DISPENSE_ANGLE  = 180;  // degrees to rotate for dispense
const int REST_ANGLE      = 0;    // resting position
const int HOLD_MS         = 1000; // ms to hold dispensed position

Servo servos[8];
WiFiClientSecure wifiClient;
PubSubClient mqttClient(wifiClient);

// ── MQTT message handler ───────────────────────────────────────────────
void onMessage(char* topic, byte* payload, unsigned int length) {
  StaticJsonDocument<64> doc;
  DeserializationError err = deserializeJson(doc, payload, length);
  if (err) {
    Serial.printf("JSON parse error: %s\n", err.c_str());
    return;
  }

  int pin = doc["servoPin"] | 0;
  if (pin < 1 || pin > 7) {
    Serial.printf("Invalid servoPin: %d\n", pin);
    return;
  }

  Serial.printf("Dispensing — servo pin %d\n", pin);
  servos[pin].write(DISPENSE_ANGLE);
  delay(HOLD_MS);
  servos[pin].write(REST_ANGLE);
}

// ── WiFi connection ────────────────────────────────────────────────────
void connectWiFi() {
  Serial.printf("Connecting to WiFi: %s\n", WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.printf("\nWiFi connected — IP: %s\n", WiFi.localIP().toString().c_str());
}

// ── MQTT connection ────────────────────────────────────────────────────
void connectMQTT() {
  mqttClient.setServer(MQTT_HOST, MQTT_PORT);
  mqttClient.setCallback(onMessage);

  while (!mqttClient.connected()) {
    Serial.printf("Connecting to MQTT broker...\n");
    if (mqttClient.connect(CLIENT_ID, MQTT_USER, MQTT_PASS)) {
      Serial.println("Connected to MQTT broker");
      mqttClient.subscribe(MQTT_TOPIC, 1);  // QoS 1
      Serial.printf("Subscribed to %s\n", MQTT_TOPIC);
    } else {
      Serial.printf("MQTT connect failed, rc=%d — retrying in 5s\n",
                    mqttClient.state());
      delay(5000);
    }
  }
}

// ── Setup ──────────────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);

  // Attach servos and set resting position
  for (int i = 1; i <= 7; i++) {
    servos[i].attach(SERVO_PINS[i]);
    servos[i].write(REST_ANGLE);
  }

  // TLS: skip certificate verification (acceptable for a local lab setup)
  // For production, load the HiveMQ root CA instead.
  wifiClient.setInsecure();

  connectWiFi();
  connectMQTT();
}

// ── Loop ───────────────────────────────────────────────────────────────
void loop() {
  if (!mqttClient.connected()) {
    connectMQTT();
  }
  mqttClient.loop();
}
```

---

## TLS Note

`wifiClient.setInsecure()` skips server certificate verification. This is acceptable in a closed lab environment. For a production deployment, replace it with the HiveMQ root CA certificate:

```cpp
// Load the ISRG Root X1 or HiveMQ's CA cert as a PEM string
const char* ROOT_CA = R"(
-----BEGIN CERTIFICATE-----
...
-----END CERTIFICATE-----
)";

wifiClient.setCACert(ROOT_CA);
```

---

## Expected Serial Output

```
Connecting to WiFi: YourWiFiSSID
...
WiFi connected — IP: 192.168.1.42
Connecting to MQTT broker...
Connected to MQTT broker
Subscribed to vending/dispense
Dispensing — servo pin 3
Dispensing — servo pin 1
```

---

## Testing Checklist

- [ ] ESP32 powers on and serial output shows WiFi connected
- [ ] Serial output shows "Connected to MQTT broker"
- [ ] Submit a correct answer in the Flutter app → serial shows "Dispensing — servo pin X"
- [ ] Physical servo rotates to dispense position and returns to rest
- [ ] All 7 servos tested individually via the admin panel (add a test question for each topic and answer it correctly)

---

## Potential Issues

| Issue | Solution |
|-------|----------|
| Servo jitter at rest | Add `servo.detach()` after positioning; reattach before next dispense |
| TLS handshake failure | Ensure `wifiClient.setInsecure()` is called before `connectMQTT()` |
| MQTT disconnects frequently | HiveMQ free tier has a 60s keepalive; `PubSubClient` default is 15s — set `mqttClient.setKeepAlive(30)` |
| Multiple servos draw too much current | Use an external 5V power supply rated for the total stall current of all servos |
| Missed messages during dispense | `delay()` blocks the loop; consider using a non-blocking state machine or FreeRTOS task |
