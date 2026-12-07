# MQTT Layer — HiveMQ Cloud & Message Protocol

## Overview

MQTT (Message Queuing Telemetry Transport) is the communication protocol between the Firebase Cloud Function and the ESP32. When a student answers correctly, the Cloud Function publishes a small JSON message to the HiveMQ broker. The ESP32 receives this message and actuates the appropriate servo.

MQTT was chosen over direct HTTP to the ESP32 because:
- The ESP32 does not need a public IP or open port
- The broker decouples the backend from the hardware
- MQTT is lightweight and well-supported on microcontrollers
- HiveMQ Cloud provides a managed free-tier broker with TLS

---

## Broker Details

| Property | Value |
|----------|-------|
| Provider | HiveMQ Cloud (free tier) |
| Cluster | `48d846fce5ae4bb6ba452701665f98e1.s1.eu.hivemq.cloud` |
| Port | `8883` (MQTT over TLS) |
| Protocol | MQTT 3.1.1 |
| Region | EU (s1) |

---

## Credentials

| Property | Value |
|----------|-------|
| Username | `FEEIT_VM` |
| Permission | PUBLISH + SUBSCRIBE |
| Password | Stored in `functions/.env` as `MQTT_PASS` |

Credentials are managed in the HiveMQ Cloud console. The password is shown only once at creation — store it immediately in `.env`.

---

## Topic

| Property | Value |
|----------|-------|
| Topic | `vending/dispense` |
| Direction | Cloud Function → ESP32 |
| QoS | 1 (at least once) |

---

## Message Format

**Publisher:** `submitAnswer` Cloud Function  
**Subscriber:** ESP32

```json
{ "servoPin": 3 }
```

`servoPin` is an integer from 1 to 7, matching the servo motor assigned to the topic:

| servoPin | Topic |
|----------|-------|
| 1 | Power Engineering |
| 2 | Power Systems |
| 3 | Math |
| 4 | Computer Systems |
| 5 | Computer Tech |
| 6 | Computer Hardware |
| 7 | Telecom |

---

## Cloud Function — Connection Code

```js
const client = mqtt.connect({
  protocol: 'mqtts',
  host,                    // HiveMQ cluster hostname
  port: 8883,
  username: user,
  password: pass,
  protocolVersion: 4,      // MQTT 3.1.1
  servername: host,        // explicit SNI for TLS
  rejectUnauthorized: true,
  connectTimeout: 5000,
  reconnectPeriod: 0,      // no auto-reconnect; function is short-lived
});
```

The function creates a **new connection per invocation** and tears it down immediately after publish. This is intentional — Cloud Functions have a limited lifetime and holding open a persistent connection would exhaust the invocation timeout.

**Timeout:** A 6-second wrapper rejects the promise if the broker does not confirm the publish within that window.

---

## ESP32 — Expected Subscriber Behaviour

*(See [esp32-spec.md](esp32-spec.md) for full firmware spec.)*

The ESP32 should:
1. Connect to HiveMQ on port 8883 with TLS (using the same credentials or a separate subscriber credential)
2. Subscribe to `vending/dispense` with QoS 1
3. On message receipt, parse the JSON body
4. Extract `servoPin`
5. Activate the servo on that pin for a fixed duration (e.g. 180° rotation, 1-second hold, then return)

```cpp
// Pseudocode
void onMessage(char* topic, byte* payload, unsigned int length) {
  DynamicJsonDocument doc(64);
  deserializeJson(doc, payload, length);
  int pin = doc["servoPin"];
  actuateServo(pin);
}
```

---

## Troubleshooting

| Symptom | Likely cause |
|---------|-------------|
| `Connection refused: Not authorized` | Wrong username or password; credential was reset in HiveMQ console but `.env` not updated |
| `MQTT connection timed out` | HiveMQ free tier rate limit; firewall blocking egress on port 8883; wrong hostname |
| Message published but ESP32 doesn't respond | ESP32 not connected to broker; wrong topic name (case-sensitive); QoS mismatch |
| Duplicate dispensing | QoS 1 can deliver at-least-once; ESP32 firmware should be idempotent per message ID |

---

## Testing Without ESP32

Use **MQTT Explorer** (desktop app) to subscribe to `vending/dispense`. When a correct answer is submitted through the Flutter app, the message appears in MQTT Explorer within ~1 second, confirming the full Cloud Function → broker pipeline is working.

**MQTT Explorer settings:**
- Protocol: `mqtts://`
- Host: `48d846fce5ae4bb6ba452701665f98e1.s1.eu.hivemq.cloud`
- Port: `8883`
- Username: `FEEIT_VM`
- Password: (from `.env`)
- TLS: enabled
