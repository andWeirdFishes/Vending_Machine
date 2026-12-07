# Authentication & User System

## Overview

The app uses Firebase Authentication for admin and staff users, and device-ID-based tracking for guests. All authorization decisions are enforced server-side in Cloud Functions — the client never has elevated trust.

---

## Three-Tier Access Model

| Role | How they access | Quiz limit | Add questions | Create users |
|------|----------------|-----------|--------------|-------------|
| **Admin** | Email + password (Firebase Auth) | Unlimited | ✅ | ✅ |
| **Staff** | Email + password (Firebase Auth) | Unlimited | ❌ | ❌ |
| **Guest** | Tap "Continue as Guest" | 1 per device | ❌ | ❌ |

---

## Firestore Collections

### `users/{uid}`
Created when an admin or staff account is set up. Authenticated users can read their own document (Firestore rule).

```
users/{uid}
  role:       'admin' | 'staff'
  email:      string
  displayName: string   (staff only)
  createdBy:  string    (staff only — uid of the admin who created it)
```

### `guestUsage/{deviceId}`
Created on first guest question attempt. Written by the Cloud Function only.

```
guestUsage/{deviceId}
  answered: number   (max 1 for guests; enforced server-side)
```

---

## Firestore Security Rules

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read: if request.auth != null && request.auth.uid == userId;
    }
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

All writes go through Cloud Functions (Admin SDK), which bypass these rules. The only client-side read is a user reading their own role document.

---

## Cloud Functions — Auth-Related

### `setupAdminAccount` (no auth required)
Creates the first admin account server-side. Protected by `ADMIN_PIN`.

```json
Request: { "email": "...", "password": "...", "adminPin": "feeit2026" }
Response: { "success": true }
```

Fails with `already-exists` if any admin already exists — one-time use.

### `registerAdmin` (auth required)
Alternative: promotes an already-authenticated user to admin. Also protected by `ADMIN_PIN`. Use `setupAdminAccount` instead for the initial setup flow.

### `createUser` (admin auth required)
Creates a new staff Firebase Auth account and writes their `users/{uid}` document.

```json
Request: { "email": "...", "password": "...", "displayName": "..." }
Response: { "uid": "..." }
```

### `submitAnswer` — guest enforcement
When no Firebase Auth token is present, a `deviceId` must be included in the request. The function checks `guestUsage/{deviceId}.answered` and rejects if `>= 1`. Increments the counter after every attempt (correct or wrong).

### `addQuestion` — admin enforcement
Verifies `users/{uid}.role === 'admin'` via Firestore read. No PIN needed — the Firebase Auth token is sufficient.

---

## Flutter Implementation

### Auth state (`auth_service.dart`)

| Provider | Type | Purpose |
|---------|------|---------|
| `authStateProvider` | `StreamProvider<User?>` | Firebase auth changes |
| `guestModeProvider` | `StateProvider<bool>` | Guest mode flag |
| `userRoleProvider` | `StreamProvider<String?>` | Live role from Firestore stream |
| `deviceIdProvider` | `FutureProvider<String>` | Android device ID |
| `authServiceProvider` | `Provider<AuthService>` | signIn, signOut, enterGuestMode |

`userRoleProvider` uses a Firestore snapshot stream so it reacts immediately when the `users/{uid}` document is created (e.g. right after `setupAdminAccount` completes and the user signs in).

### Auth gate (`main.dart`)

The `App` widget watches `authStateProvider`, `guestModeProvider`, and `userRoleProvider` to decide what to render:

```
authState loading                → CircularProgressIndicator
user == null && !isGuest         → LoginScreen (MaterialApp)
user != null && role loading     → CircularProgressIndicator
user != null && role == null     → CircularProgressIndicator (waiting for Firestore doc)
user != null && role set         → Full app (MaterialApp.router)
isGuest                          → Full app (MaterialApp.router)
```

### Screens

| Screen | Access | Route |
|--------|--------|-------|
| `LoginScreen` | Unauthenticated | Rendered by App (not GoRouter) |
| `TopicsScreen` | All | `/topics` |
| `AdminScreen` | Admin only (enforced server-side) | `/admin` |
| `UserManagementScreen` | Admin only (enforced server-side) | `/users` |
| `QuizScreen` | All | `/quiz/:topicId` |
| `ResultScreen` | All | `/result` |

---

## First-Time Setup Flow

1. Open the app → `LoginScreen` appears
2. Tap **"Set up admin account"**
3. Enter email, password, and admin PIN (`feeit2026`)
4. `setupAdminAccount` Cloud Function creates the Firebase Auth user and Firestore `users/{uid}` doc server-side
5. Dialog shows success → close dialog
6. Enter email + password in the login form → **Sign In**
7. `userRoleProvider` reads `users/{uid}` → role = `'admin'` → full app opens

## Creating Staff Accounts

1. Sign in as admin
2. Tap **person-add icon** in the topics screen app bar → `UserManagementScreen`
3. Fill in display name, email, and temporary password
4. `createUser` Cloud Function creates the Firebase Auth user and staff Firestore doc
5. Share the email + password with the staff member
6. Staff member opens app → signs in → `userRoleProvider` reads role = `'staff'`

## Guest Flow

1. Tap **"Continue as Guest"** on the login screen
2. `guestModeProvider` set to `true` → app opens directly
3. Select a topic → answer question → `submitAnswer` called with `deviceId`
4. Server increments `guestUsage/{deviceId}.answered`
5. Topics screen shows "Guest limit reached" banner; all topics locked except completed one
6. Tap logout icon to exit guest mode → login screen returns
