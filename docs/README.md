# FEEIT Quiz Vending Machine — Documentation Index

This folder contains all technical documentation for the FEEIT Quiz Vending Machine project. The system allows students to answer multiple-choice questions on a mobile app; a correct answer triggers the physical vending machine to dispense a product.

---

## Documents

| File | Description |
|------|-------------|
| [architecture.md](architecture.md) | Full system architecture, data flow diagram, and layer overview |
| [cloud-functions.md](cloud-functions.md) | Firebase Cloud Functions — code walkthrough, API reference |
| [flutter-app.md](flutter-app.md) | Flutter mobile app — screens, navigation, state management, service layer |
| [firebase-firestore.md](firebase-firestore.md) | Firestore data schema, collections, and security model |
| [mqtt-layer.md](mqtt-layer.md) | MQTT broker (HiveMQ Cloud), topic structure, message format |
| [esp32-spec.md](esp32-spec.md) | ESP32 firmware — PCA9685 servo driver, PlatformIO setup |
| [auth-system.md](auth-system.md) | User authentication, roles (admin/staff/guest), Firestore security |
| [development-report.md](development-report.md) | Chronological work log, decisions made, issues resolved |
| [deployment-guide.md](deployment-guide.md) | Step-by-step guide to deploy and run the full system |

---

## Quick Summary

**Stack:** Flutter (Android) → Firebase Cloud Functions (Node.js 22) → Firestore + HiveMQ Cloud (MQTT) → ESP32 → Servo Motors

**Status as of 2026-05-19:**
- ✅ Firestore seeded — 7 topics, 56 questions
- ✅ Cloud Functions deployed — `getQuestion`, `submitAnswer`, `addQuestion`, `setupAdminAccount`, `createUser`, `registerAdmin`
- ✅ Flutter app — full auth system (admin/staff/guest), quiz flow, admin panel, user management, session stats
- ✅ MQTT publish + ESP32 receive confirmed end-to-end
- ✅ ESP32 firmware written and flashed — MQTT working, servos pending wiring
