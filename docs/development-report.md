# Development Report

**Project:** FEEIT Quiz Vending Machine  
**Developer:** David (FEEIT)  
**AI Assistant:** Claude (Anthropic)  
**Period:** May 2026  

---

## Phase 1 — Backend Foundation

### What was built
- Firebase project created (`vendingmachinefeit-1fd30`)
- Firestore seeded with 7 topics and 21 questions (3 per topic) via `seed.js`
- Two Cloud Functions written and deployed:
  - `getQuestion` — returns a random question with answers shuffled and `isCorrect` stripped
  - `submitAnswer` — validates answer server-side, triggers MQTT on correct answer
- All 4 function tests passed against production Firestore

### Key decisions

**Why Cloud Functions instead of direct Firestore reads from Flutter?**  
Direct Firestore reads would expose `isCorrect` to the client — a determined student could intercept the network call and always answer correctly. By routing through Cloud Functions, the validation happens server-side and only `{ correct: bool }` is returned.

**Why Firebase Blaze plan?**  
Cloud Functions 2nd Gen (required for Node.js 22) requires the Blaze (pay-as-you-go) plan. A $1 budget alert was set to prevent unexpected charges. At the expected usage scale for a faculty project, costs are effectively zero.

---

## Phase 2 — MQTT Integration

### What was built
- HiveMQ Cloud cluster provisioned (free tier, EU region)
- MQTT credential `FEEIT_VM` created with PUBLISH+SUBSCRIBE permission
- `publishMQTT()` function written in `index.js` using the `mqtt` npm package (v5.15.1)
- Credentials stored in `functions/.env`, loaded automatically at deploy time
- Connection verified with MQTT Explorer

### Issue encountered — "Connection refused: Not authorized"

**Symptom:** The deployed Cloud Function consistently received `Connection refused: Not authorized` from HiveMQ, while MQTT Explorer connected successfully with the same credentials.

**Investigation steps:**
1. Confirmed env vars were loading in production via `ENV CHECK` log
2. Hex-dumped `.env` — found CRLF line endings on first two variables, but `.trim()` was already applied
3. Added full password debug log (`MQTT PASS DEBUG`) to confirm exact value reaching the broker
4. Confirmed password was alphanumeric, no special characters, no quotes

**Resolution:** The connection eventually succeeded — the issue was a transient HiveMQ free-tier behaviour during credential propagation after a reset. Once the credential settled, the Cloud Function connected successfully. The debug log confirmed the password was reaching the broker correctly.

**Code hardening applied post-resolution:**
- Removed all debug log statements (password was briefly logged in plaintext — now cleaned up)
- Added `servername: host` for explicit TLS SNI
- Added `protocolVersion: 4` to pin MQTT 3.1.1

---

## Phase 3 — Flutter App

### What was built
- Flutter project scaffolded (existed as blank template)
- Fixed two syntax errors in the template `main.dart` (`.fromSeed` and `.center` missing class prefixes)
- `ProviderScope` import added (was referenced but not imported)
- Full 3-screen app implemented:
  - `TopicsScreen` — 7 topic cards
  - `QuizScreen` — question + answer tiles, loading/error states
  - `ResultScreen` — correct/incorrect result
- Firebase Functions calls wrapped in `QuizService` service class
- `GoRouter` navigation configured
- `flutter analyze` — 0 issues

### Key decisions

**Why hardcode the 7 topics in Flutter rather than fetching from Firestore?**  
Topics are static data that never changes at runtime. A Firestore read on every app launch would add latency and cost reads unnecessarily. The topic list in the app mirrors the seeded Firestore documents.

**Why Riverpod for state management?**  
Riverpod was already declared as a dependency. It provides clean dependency injection (`quizServiceProvider`) without requiring `BuildContext` threading, and the `Notifier` pattern is well-suited to the session stats accumulator.

---

## Phase 4 — UI Polish & Session Stats

### What was built
- `SessionStats` Riverpod notifier tracking correct answers, total answers, and accuracy
- Stats banner on `TopicsScreen` (appears after first answer, shows live accuracy)
- Reset button in app bar clears session stats
- `ResultScreen` reworked with:
  - `AnimationController` — elastic bounce on result icon (700 ms, `Curves.elasticOut`)
  - Fade-in on text and stats card (delayed 40% into the animation)
  - Subtle green/red gradient background tint
  - Stats card showing correct / answered / accuracy

### Key decisions

**Why in-memory stats only?**  
Persisting to Firestore would require authentication (to associate stats with a student identity) or anonymous tracking, both adding significant complexity. For a physical vending machine demo, session stats visible on-screen are sufficient.

---

## Phase 5 — Admin Panel & More Questions

### What was built
- `addQuestion` Cloud Function — PIN-protected, writes directly to Firestore
- `ADMIN_PIN=feeit2026` added to `functions/.env`
- `patch-questions.js` — seeded 35 additional questions (5 per topic, 56 total)
- `AdminScreen` Flutter screen with:
  - PIN field (show/hide toggle)
  - Topic dropdown
  - Question text field (multiline)
  - 4 answer fields with `RadioGroup` to select correct answer
  - Full form validation
- Admin access via shield icon in `TopicsScreen` app bar

### Issues encountered

**Flutter analysis errors on first implementation of `AdminScreen`:**
- `curly_braces_in_flow_control_structures` — for loops without `{}` blocks
- `deprecated_member_use` on `DropdownButtonFormField.value` — changed to `initialValue`
- `deprecated_member_use` on `Radio.groupValue` and `Radio.onChanged` — refactored to use `RadioGroup<int>` wrapper (Flutter 3.32+ API)

**Overflow error on `DropdownButtonFormField`:**  
Long topic names caused the dropdown to overflow its container. Fixed by adding `isExpanded: true`.

**Firebase CLI deploy timeout (transient):**  
First redeploy after removing debug logs failed with "User code failed to load. Timeout after 10000." This is a known intermittent Firebase CLI issue. Retry succeeded immediately.

### Key decisions

**Why validate the PIN in the Cloud Function rather than the Flutter app?**  
A PIN hardcoded in a Flutter app can be extracted by decompiling the APK. By sending the PIN to the server and validating it against `process.env.ADMIN_PIN`, the secret never leaves the server environment.

---

## Phase 6 — User Authentication & Role System

### What was built
- **Firebase Auth** integrated — email/password sign-in for admin and staff
- **Three-tier access model:**
  - **Admin** — unlimited questions, add questions, create staff accounts
  - **Staff** — unlimited questions, no admin powers
  - **Guest** — 1 question per device, no account required
- **Role storage** in Firestore `users/{uid}` collection; read via live Firestore stream so role changes propagate instantly
- **Guest tracking** in Firestore `guestUsage/{deviceId}` collection — server-side enforcement prevents bypass
- **New Cloud Functions:** `setupAdminAccount`, `createUser`, `registerAdmin`
- **Auth gate** in Flutter (`App` widget) — shows `LoginScreen` when unauthenticated, full app when authenticated or guest
- **`LoginScreen`** — sign in form, "Set up admin account" dialog (server-side creation, no auth race condition), "Continue as Guest" button
- **`UserManagementScreen`** — admin-only screen to create staff accounts
- **Admin screen** — PIN field removed; Firebase Auth token now handles authorization
- **Topics screen** — role-based app bar buttons; guest limit banner; locked topic cards when guest limit reached

### Key decisions

**Why `setupAdminAccount` instead of client-side `register` + `registerAdmin`?**  
Firebase Auth emits an auth state change immediately when `createUserWithEmailAndPassword` is called. This triggered the app to navigate away from the login screen before `registerAdmin` could complete, leaving the user with an authenticated account but no Firestore role document. By creating the account server-side (Admin SDK in `setupAdminAccount`), the Flutter client stays on the login screen until the entire setup is done, then the user simply signs in.

**Why a `StreamProvider` for `userRoleProvider`?**  
A `FutureProvider` reads the Firestore document once. If the document is created after the provider first ran (e.g. during admin setup), the role would never update. `StreamProvider` with Firestore `.snapshots()` reacts in real time — when `setupAdminAccount` writes the `users/{uid}` document, the stream emits and the app proceeds automatically.

**Why device ID for guest tracking rather than IP?**  
Device ID is stable across sessions. IP addresses change (mobile data, WiFi) and IP-based limits would be trivially bypassed or would falsely block multiple users behind a NAT. `android.id` on Android is unique per device and doesn't require any permissions.

### Issues encountered

**`use_null_aware_elements` lint loop** — Dart 3.11's linter wanted `?'key': value` null-aware map syntax for an `if (deviceId != null)` conditional map entry, but `?'deviceId': value` triggered a different error ("key can't be null"). Resolved by building the data map imperatively (`final data = {}; if (x != null) data['k'] = x`) to sidestep the conflicting lint rules.

---

## Phase 7 — ESP32 Hardware Integration

### What was built
- PlatformIO project at `quiz-vending/esp32/`
- MQTT-over-TLS firmware using PubSubClient + ArduinoJson + Adafruit PCA9685 library
- Full pipeline tested end-to-end: correct answer in Flutter → Cloud Function → HiveMQ → ESP32 serial output confirmed
- PCA9685 servo controller support — 7 servos on channels 0–6, controlled via I2C (GPIO 21/22)
- `SERVO_ENABLED` compile flag — test MQTT without wiring servos first
- `credentials.h` with WiFi + MQTT credentials (gitignored)

### Current hardware status
- MQTT message reception confirmed on physical ESP32-WROOM-32E
- Servos not yet wired — awaiting barrel jack to screw terminal adapter for power supply connection

---

## Current Status (2026-05-19)

| Component | Status |
|-----------|--------|
| Cloud Functions | ✅ 6 functions deployed |
| Firestore | ✅ 7 topics, 56 questions, users + guestUsage collections |
| MQTT | ✅ HiveMQ publish + ESP32 receive confirmed |
| Flutter app | ✅ Full auth system, role-based UI, guest mode, session stats |
| ESP32 firmware | ✅ Written, flashed, MQTT confirmed — servos pending wiring |

---

## Known Limitations

- **No question editing/deletion** — admin panel only supports adding. Edits require direct Firestore console access.
- **Stats are session-only** — closing the app resets the counter.
- **Guest device ID** — `android.id` can be reset on factory reset; not cryptographically tamper-proof, but sufficient for a faculty demo.
- **Free-tier limits** — HiveMQ free tier: 100 concurrent connections, 10 GB/month. Sufficient for demo scale.
- **Servo wiring pending** — power supply adapter not yet connected to PCA9685.
