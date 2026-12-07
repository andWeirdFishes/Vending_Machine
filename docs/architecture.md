# System Architecture

## Overview

The FEEIT Quiz Vending Machine is a multi-layer IoT system. A student picks a topic on a mobile app, answers a randomly served multiple-choice question, and — if correct — a servo motor in the physical vending machine dispenses a product. The entire validation chain runs server-side; the client never knows the correct answer until after submission.

---

## System Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                     FEEIT QUIZ VENDING MACHINE                      │
└─────────────────────────────────────────────────────────────────────┘

  ┌─────────────────┐          HTTPS (gRPC)         ┌──────────────────────────┐
  │   Flutter App   │  ─── getQuestion() ─────────► │  Firebase Cloud          │
  │   (Android)     │  ◄── question + answers ────  │  Functions (Node.js 22)  │
  │                 │                               │                          │
  │                 │  ─── submitAnswer() ────────► │  • getQuestion           │
  │                 │  ◄── { correct: bool } ─────  │  • submitAnswer          │
  │                 │                               │  • addQuestion (admin)   │
  │                 │  ─── addQuestion() (admin) ─► │                          │
  └─────────────────┘                               └────────────┬─────────────┘
                                                                 │
                                          ┌──────────────────────┤
                                          │ Firestore Admin SDK  │ MQTT publish
                                          ▼                      │ mqtts://:8883
                               ┌──────────────────┐             │
                               │  Cloud Firestore  │             ▼
                               │                  │  ┌──────────────────────┐
                               │  /topics         │  │   HiveMQ Cloud       │
                               │  /questions      │  │   (MQTT Broker)      │
                               │                  │  │   TLS, port 8883     │
                               └──────────────────┘  └──────────┬───────────┘
                                                                 │
                                                    MQTT subscribe
                                                    topic: vending/dispense
                                                                 │
                                                                 ▼
                                                      ┌──────────────────────┐
                                                      │   ESP32              │
                                                      │   WiFi + MQTT client │
                                                      └──────────┬───────────┘
                                                                 │
                                                        PWM servo signal
                                                                 │
                                              ┌──────────────────▼───────────────────┐
                                              │          Servo Motors × 7            │
                                              │  Pin 1 → Power Engineering           │
                                              │  Pin 2 → Power Systems               │
                                              │  Pin 3 → Math                        │
                                              │  Pin 4 → Computer Systems            │
                                              │  Pin 5 → Computer Tech               │
                                              │  Pin 6 → Computer Hardware           │
                                              │  Pin 7 → Telecom                     │
                                              └──────────────────────────────────────┘
```

---

## Layers

### Layer 1 — Mobile Client (Flutter)

The student-facing Android application. Responsible for:
- Presenting the 7 topic categories
- Calling `getQuestion` and displaying the randomised question
- Submitting the selected answer via `submitAnswer`
- Showing the correct/incorrect result and session statistics
- Providing an admin panel (PIN-protected) to add new questions

The client **never receives `isCorrect` data** from Firestore directly. All answer validation happens server-side.

### Layer 2 — Backend (Firebase Cloud Functions)

Three HTTP-callable functions deployed to Google Cloud (Node.js 22, 2nd Gen):

| Function | Trigger | Purpose |
|----------|---------|---------|
| `getQuestion` | Client call | Fetch a random question for a topic; strip `isCorrect` before returning |
| `submitAnswer` | Client call | Validate the answer server-side; publish MQTT on correct answer |
| `addQuestion` | Admin client call | Validate admin PIN; write new question to Firestore |

### Layer 3 — Database (Cloud Firestore)

Two collections: `topics` (7 documents) and `questions` (56+ documents). The Cloud Functions use the Firebase Admin SDK to read and write, bypassing client-facing security rules.

### Layer 4 — Message Broker (HiveMQ Cloud)

A free-tier HiveMQ Cloud MQTT broker. The Cloud Function publishes a JSON payload to `vending/dispense` whenever a correct answer is submitted. The ESP32 subscribes to this topic.

### Layer 5 — Hardware (ESP32 + Servo Motors)

The ESP32 connects to HiveMQ over TLS, subscribes to `vending/dispense`, parses the `servoPin` field from the JSON payload, and actuates the corresponding servo motor to dispense the product. *(Implementation pending.)*

---

## Data Flow — Correct Answer

```
Student taps answer
        │
        ▼
Flutter calls submitAnswer(questionId, answerId, topicId)
        │
        ▼
Cloud Function reads question from Firestore
        │
        ├─ answer wrong → return { correct: false }
        │
        └─ answer correct
                │
                ├─ read servoPin from topics/{topicId}
                │
                ├─ publish MQTT: { "servoPin": 3 } → vending/dispense
                │
                └─ return { correct: true }
                        │
                        ▼
                ESP32 receives message
                        │
                        ▼
                Servo on pin 3 actuates → product dispensed
```

---

## Security Model

| What | How |
|------|-----|
| Answer validation | Server-side only; `isCorrect` field never sent to client |
| Admin question creation | `ADMIN_PIN` env var checked in Cloud Function; PIN never stored in app |
| Firestore access | Only via Cloud Functions using Admin SDK (bypasses client rules) |
| MQTT credentials | Stored in Cloud Functions `.env`; never exposed to client |
| HiveMQ | TLS on port 8883; credential has PUBLISH+SUBSCRIBE permission |
