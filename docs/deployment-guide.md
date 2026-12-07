# Deployment Guide

This guide covers how to set up, run, and maintain the full FEEIT Quiz Vending Machine system from scratch.

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Node.js | 18+ (local) | https://nodejs.org |
| Firebase CLI | Latest | `npm install -g firebase-tools` |
| Flutter SDK | 3.x | `C:\Users\david\flutter\` |
| Android Studio | Latest | For emulator (AVD Manager) |
| MQTT Explorer | Any | For MQTT testing |

---

## 1 — Firebase Setup

### 1.1 Login
```bash
firebase login
```

### 1.2 Select project
```bash
cd quiz-vending
firebase use vendingmachinefeit-1fd30
```

### 1.3 Verify `.env` exists
```
quiz-vending/functions/.env
```
Must contain:
```
MQTT_HOST=48d846fce5ae4bb6ba452701665f98e1.s1.eu.hivemq.cloud
MQTT_USER=FEEIT_VM
MQTT_PASS=<password>
ADMIN_PIN=feeit2026
```

> If `.env` is missing (e.g. fresh clone), recreate it manually. The password is in the HiveMQ Cloud console.

---

## 2 — Seeding Firestore

Run only once per fresh project. Running twice creates duplicate questions.

### 2.1 Install dependencies
```bash
cd quiz-vending/functions
npm install
```

### 2.2 Seed topics and initial questions
```bash
node seed.js
```
Creates 7 topic documents and 21 questions.

### 2.3 Patch additional questions
```bash
node patch-questions.js
```
Adds 35 more questions (56 total). **Run only once.**

---

## 3 — Deploy Cloud Functions

```bash
cd quiz-vending
firebase deploy --only functions
```

Expected output:
```
✔ functions: Finished running predeploy script.
✔ functions[getQuestion] ...
✔ functions[submitAnswer] ...
✔ functions[addQuestion] ...
✔ Deploy complete!
```

If the deploy fails with "User code failed to load. Timeout after 10000" — retry once. This is a transient Firebase CLI issue.

### Verify deployment
```bash
firebase functions:log --only submitAnswer
```

---

## 4 — Running the Flutter App

### 4.1 Add google-services.json
Ensure `quiz-vending/app/android/app/google-services.json` exists.  
Download from: Firebase Console → Project Settings → Your Apps → Android.

### 4.2 Install Flutter dependencies
```bash
cd quiz-vending/app
flutter pub get
```

### 4.3 Launch the emulator (first time)
```bash
flutter emulators --launch Pixel_6
```
Wait ~60 seconds for Android to boot fully.

### 4.4 Run the app
```bash
flutter run
```

**Or use the root convenience script:**
```powershell
# From C:\Users\david\Vending_Machine\
.\run.ps1
```
This script launches the Pixel_6 emulator, waits for boot, then runs `flutter run` automatically.

### Hot reload / restart while running
| Key | Action |
|-----|--------|
| `r` | Hot reload — apply code changes without restarting |
| `R` | Hot restart — full restart, resets app state |
| `q` | Quit — terminates the app and Flutter process |

---

## 5 — Flutter Path (if not in system PATH)

If `flutter` is not recognised in PowerShell:

**Permanent fix:**
```powershell
[System.Environment]::SetEnvironmentVariable("Path", $env:Path + ";C:\Users\david\flutter\bin", "User")
```
Restart PowerShell after running.

**One-off:**
```powershell
C:\Users\david\flutter\bin\flutter run
```

---

## 6 — Updating the Admin PIN

1. Edit `quiz-vending/functions/.env`:
   ```
   ADMIN_PIN=yournewpin
   ```
2. Redeploy:
   ```bash
   firebase deploy --only functions
   ```

---

## 7 — Adding Questions via Admin Panel

1. Open the app
2. Tap the shield icon (top-right of topics screen)
3. Enter the admin PIN (`feeit2026` by default)
4. Select a topic, fill in the question and 4 answers, mark the correct one
5. Tap **Add Question** — the question is live immediately

---

## 8 — ESP32 Setup (when hardware is available)

See [esp32-spec.md](esp32-spec.md) for the full firmware specification.

Quick checklist:
- Install Arduino IDE + ESP32 board support
- Install libraries: `PubSubClient`, `ArduinoJson`, `ESP32Servo`
- Configure WiFi SSID/password and HiveMQ credentials in the sketch
- Flash to ESP32
- Verify connection: ESP32 should print `Connected to MQTT broker` to serial
- Test: submit a correct answer in the app → servo on the matching pin should actuate

---

## 9 — Monitoring & Logs

| What to check | How |
|---------------|-----|
| Cloud Function logs | `firebase functions:log` |
| Specific function | `firebase functions:log --only submitAnswer` |
| Firestore data | Firebase Console → Firestore Database |
| MQTT traffic | MQTT Explorer → subscribe to `vending/dispense` |
| Flutter errors | Terminal running `flutter run`, or Flutter DevTools |

---

## 10 — Cost Summary

| Service | Tier | Cost |
|---------|------|------|
| Firebase Firestore | Blaze (pay-as-you-go) | ~$0 at demo scale |
| Firebase Cloud Functions | Blaze | ~$0 at demo scale |
| HiveMQ Cloud | Free | $0 |
| Flutter / Android | Free | $0 |

A $1 budget alert is active on the Firebase project. An email notification fires if costs approach this threshold.
