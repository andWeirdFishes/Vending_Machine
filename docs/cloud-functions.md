# Cloud Functions — Backend Reference

**Runtime:** Node.js 22, Firebase Cloud Functions 2nd Gen  
**Project:** `vendingmachinefeit-1fd30`  
**Source:** `quiz-vending/functions/index.js`  
**Dependencies:** `firebase-admin`, `firebase-functions`, `mqtt`

---

## Abuse Protection

### Firebase App Check

`getQuestion` and `submitAnswer` both verify `request.app` is present. This is set automatically when the Flutter app sends a valid App Check attestation token (Play Integrity API on Android). Requests from scripts, curl, or any non-app source will receive `unauthenticated`.

**Enforcement is a console toggle** — it is off by default so existing APKs keep working. Enable it at: Firebase Console → App Check → Apps → Android → Enforce.

> Once enforced, any APK without `firebase_app_check` activated will stop working. Distribute the updated APK before flipping the switch.

### Guest Rate Limiting

`getQuestion` limits unauthenticated (guest) callers to one fetch per 5 seconds per `deviceId`. The cooldown timestamp is stored in the existing `guestUsage/{deviceId}` document under `lastFetchAt`. Authenticated staff/admin calls are not rate-limited.

---

## Environment Variables

Stored in `quiz-vending/functions/.env` — loaded automatically by Firebase at deploy time and available as `process.env.*` in the running function.

| Variable | Purpose |
|----------|---------|
| `MQTT_HOST` | HiveMQ Cloud cluster hostname |
| `MQTT_USER` | HiveMQ credential username |
| `MQTT_PASS` | HiveMQ credential password |
| `ADMIN_PIN` | PIN required by `setupAdminAccount` and `registerAdmin` |

> `.env` is excluded from git via `.gitignore`. Never commit it.

---

## Functions

### `getQuestion`

**Type:** HTTPS Callable  
**Auth required:** No  

Fetches all questions for the given topic, picks one at random, shuffles the answer order, and returns it **without** the `isCorrect` field.

**Request:**
```json
{ "topicId": "math" }
```

**Response:**
```json
{
  "questionId": "abc123",
  "questionText": "What is the derivative of sin(x)?",
  "answers": [
    { "id": "c", "text": "cos(x)" },
    { "id": "a", "text": "-cos(x)" },
    { "id": "d", "text": "-sin(x)" },
    { "id": "b", "text": "tan(x)" }
  ]
}
```

**Key design decision:** `isCorrect` is stripped with `.map(a => ({ id: a.id, text: a.text }))` before the response is built. Even if the client intercepts the network call, they cannot determine the correct answer from the payload.

**Errors:**
| Code | Condition |
|------|-----------|
| `invalid-argument` | `topicId` missing |
| `not-found` | No questions exist for that topic |

---

### `submitAnswer`

**Type:** HTTPS Callable  
**Auth required:** No  

Validates the submitted answer by reading the full question document from Firestore (including `isCorrect`), then either returns `{ correct: false }` or triggers an MQTT publish and returns `{ correct: true }`.

**Request:**
```json
{
  "questionId": "abc123",
  "answerId": "c",
  "topicId": "math"
}
```

**Response:**
```json
{ "correct": true }
```

**Internal flow:**
```
1. Read questions/{questionId} from Firestore
2. Find the answer with matching answerId
3. Check answer.isCorrect
4. If correct:
     a. Read topics/{topicId} to get servoPin
     b. Call publishMQTT(servoPin)  ← non-blocking on failure
5. Return { correct: isCorrect }
```

**MQTT failure handling:** If the MQTT publish fails (network error, broker timeout), the error is logged but the function still returns `{ correct: true }`. The student gets their result; the hardware failure is handled separately.

**Errors:**
| Code | Condition |
|------|-----------|
| `invalid-argument` | Any of the three parameters missing, or `answerId` not found in question |
| `not-found` | `questionId` or `topicId` does not exist in Firestore |

---

### `addQuestion`

**Type:** HTTPS Callable  
**Auth required:** `ADMIN_PIN` in request body  

Creates a new question document in Firestore. Validates the admin PIN server-side — the PIN is never stored in the Flutter app.

**Request:**
```json
{
  "adminPin": "feeit2026",
  "topicId": "math",
  "questionText": "What is 2 + 2?",
  "answers": [
    { "text": "3",  "isCorrect": false },
    { "text": "4",  "isCorrect": true  },
    { "text": "5",  "isCorrect": false },
    { "text": "22", "isCorrect": false }
  ]
}
```

**Response:**
```json
{ "questionId": "xyz789" }
```

**Validation rules:**
- `adminPin` must match `process.env.ADMIN_PIN` (throws `permission-denied` otherwise)
- `answers` must be an array of exactly 4 items
- Exactly 1 answer must have `isCorrect: true`
- The topic must already exist in Firestore

**Answer ID assignment:** The function assigns IDs `a`, `b`, `c`, `d` in the order answers are submitted. The order displayed to the student is randomised by `getQuestion`.

**Errors:**
| Code | Condition |
|------|-----------|
| `permission-denied` | Wrong admin PIN |
| `invalid-argument` | Missing fields, wrong number of answers, or wrong number of correct answers |
| `not-found` | `topicId` does not exist |

---

## Internal — `publishMQTT(servoPin)`

Not an exported function. Called by `submitAnswer` when the answer is correct.

```
mqtts://MQTT_HOST:8883
  username: MQTT_USER
  password: MQTT_PASS
  connectTimeout: 5000 ms
  reconnectPeriod: 0       ← no auto-reconnect; each invocation is one-shot
```

**Message:**
- Topic: `vending/dispense`
- QoS: 1 (at least once delivery)
- Payload: `{ "servoPin": <number> }`

**Timeout:** A 6-second Promise timeout wraps the connection. If the broker does not respond in time, the promise rejects. `submitAnswer` catches this and logs the error without failing the HTTP response.

**Why `reconnectPeriod: 0`?** Cloud Functions are short-lived. Auto-reconnect would keep the function alive indefinitely and exhaust the invocation timeout.

---

### `setupAdminAccount`

**Type:** HTTPS Callable  
**Auth required:** No (protected by `ADMIN_PIN`)

Creates the first admin account entirely server-side. Can only be called once — returns `already-exists` if an admin document already exists in Firestore.

**Request:**
```json
{ "email": "admin@example.com", "password": "secret", "adminPin": "feeit2026" }
```
**Response:** `{ "success": true }`

---

### `createUser`

**Type:** HTTPS Callable  
**Auth required:** Admin role

Creates a staff Firebase Auth account and writes their `users/{uid}` document with `role: 'staff'`.

**Request:**
```json
{ "email": "staff@example.com", "password": "temp123", "displayName": "Jane" }
```
**Response:** `{ "uid": "..." }`

---

### `registerAdmin`

**Type:** HTTPS Callable  
**Auth required:** Firebase Auth (any authenticated user) + `ADMIN_PIN`

Alternative admin bootstrap: promotes an already-authenticated user to admin. Prefer `setupAdminAccount` for the standard setup flow.

---

## Deployment

```bash
cd quiz-vending
firebase deploy --only functions
```

The `.env` file is bundled at deploy time and baked into the function's runtime environment. After changing `.env`, you must redeploy.

To check logs:
```bash
firebase functions:log --only submitAnswer
```
