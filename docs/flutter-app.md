# Flutter App — Code & Architecture Reference

**Framework:** Flutter (Dart SDK ^3.11)  
**Platform:** Android  
**Source:** `quiz-vending/app/`  
**State management:** Riverpod 2.x  
**Navigation:** go_router 14.x  
**Backend:** Firebase Cloud Functions via `cloud_functions` package

---

## File Structure

```
app/lib/
├── main.dart                   App entry point, auth gate, GoRouter config
├── models.dart                 Data classes: Answer, Question
├── quiz_service.dart           Service layer — wraps all Cloud Function calls
├── auth_service.dart           Firebase Auth providers + AuthService class
├── stats_provider.dart         Riverpod provider for session statistics
└── screens/
    ├── login_screen.dart       Sign in, admin setup dialog, guest entry
    ├── topics_screen.dart      7 topic cards, role-based buttons, guest banner
    ├── quiz_screen.dart        Question display + answer submission
    ├── result_screen.dart      Correct/incorrect result + animation + stats
    ├── admin_screen.dart       Add questions (admin only, auth-protected)
    └── user_management_screen.dart  Create staff accounts (admin only)
```

---

## Auth Gate

The `App` ConsumerWidget (in `main.dart`) controls which `MaterialApp` is shown based on auth state:

```
authState loading              → loading spinner
user == null && !isGuest       → MaterialApp(home: LoginScreen)
user != null && role loading   → loading spinner
user != null && role set       → MaterialApp.router (GoRouter app)
isGuest                        → MaterialApp.router (GoRouter app)
```

Sign-out or exiting guest mode triggers an `authState` / `guestModeProvider` change that automatically rebuilds `App` back to `LoginScreen`.

---

## Navigation

Managed by `GoRouter` (active only when authenticated or guest). Routes:

```
/topics             → TopicsScreen
/quiz/:topicId      → QuizScreen(topicId)
/result             → ResultScreen(correct)   extra: bool
/admin              → AdminScreen  (admin only — enforced server-side)
/users              → UserManagementScreen  (admin only — enforced server-side)
```

**Navigation rules:**
- `TopicsScreen → QuizScreen`: `context.push()` — back button returns to topics
- `QuizScreen → ResultScreen`: `context.go()` — replaces quiz screen; student cannot go back to the same question
- `ResultScreen → TopicsScreen`: `context.go('/topics')` — resets the navigation stack
- `TopicsScreen → AdminScreen`: `context.push()` — back button returns to topics

---

## Data Models (`models.dart`)

### `Answer`
```dart
class Answer {
  final String id;    // 'a' | 'b' | 'c' | 'd'
  final String text;  // Display text — no isCorrect field
}
```

### `Question`
```dart
class Question {
  final String questionId;
  final String questionText;
  final List<Answer> answers;  // Already shuffled by server
}
```

These models map directly to what `getQuestion` returns. `isCorrect` is intentionally absent — it is never sent to the client.

---

## Service Layer (`quiz_service.dart`)

A plain Dart class exposed via a Riverpod `Provider`. All Firebase Functions calls live here, keeping screens free of networking logic.

```dart
final quizServiceProvider = Provider<QuizService>((ref) => QuizService());
```

| Method | Cloud Function | Returns |
|--------|---------------|---------|
| `getQuestion(topicId)` | `getQuestion` | `Future<Question>` |
| `submitAnswer(questionId, answerId, topicId)` | `submitAnswer` | `Future<bool>` |
| `addQuestion(adminPin, topicId, questionText, answers)` | `addQuestion` | `Future<String>` (questionId) |

Screens access the service via `ref.read(quizServiceProvider)`.

---

## State Management (`stats_provider.dart`)

Session statistics are held in a `Notifier` and reset when the user taps the reset button in the app bar.

```dart
class SessionStats {
  final int answered;   // Total questions submitted this session
  final int correct;    // Total correct answers
  double get accuracy;  // correct / answered (0.0 if answered == 0)
}
```

**Provider:**
```dart
final statsProvider = NotifierProvider<StatsNotifier, SessionStats>(StatsNotifier.new);
```

**Actions:**
- `ref.read(statsProvider.notifier).record(bool)` — called in `QuizScreen` after `submitAnswer` resolves
- `ref.read(statsProvider.notifier).reset()` — called from the reset button in `TopicsScreen`

Stats are **in-memory only** — they reset when the app is killed. Persistence to Firestore is a potential future enhancement.

---

## Screens

### `TopicsScreen`

A `ConsumerWidget` (reads `statsProvider`).

**Responsibilities:**
- Display 7 static topic cards with icon, colour, and name
- Show the session stats banner (correct/answered/accuracy) when at least one question has been answered
- Provide a reset button (app bar) and admin access button

**Topic metadata** (hardcoded, mirrors Firestore):

| ID | Name | Icon | Colour |
|----|------|------|--------|
| `power_engineering` | Power Engineering… | bolt | Amber |
| `power_systems` | Power Systems | electrical_services | Deep Orange |
| `math` | Math | calculate | Blue |
| `computer_systems` | Computer System… | smart_toy | Green |
| `computer_tech` | Computer Technologies… | code | Purple |
| `computer_hardware` | Computer Hardware… | memory | Teal |
| `telecom` | Telecommunication… | cell_tower | Indigo |

---

### `QuizScreen`

A `ConsumerStatefulWidget`. Receives `topicId` from the route.

**Lifecycle:**
1. `initState` → calls `_loadQuestion()` → calls `quizService.getQuestion(topicId)`
2. While loading: `CircularProgressIndicator`
3. On load: renders question card + 4 answer tiles
4. On answer tap: sets `_selectedAnswerId`, sets `_submitting = true`, shows spinner on tapped tile
5. Calls `submitAnswer` → records stats → navigates to `/result`
6. On error: resets submitting state, shows snackbar

**Error states:**
- Network failure during load → retry button
- Network failure during submit → snackbar, answers re-enabled

---

### `ResultScreen`

A `ConsumerStatefulWidget` (reads `statsProvider`, uses `AnimationController`).

**Animation:** Single `AnimationController` (700 ms) with:
- `_scaleAnim` — `Curves.elasticOut` — bounces the result icon in from scale 0 → 1
- `_fadeAnim` — `Interval(0.4, 1.0)` with `Curves.easeIn` — fades in text and stats card after icon lands

**Background:** Subtle radial gradient tinted green (correct) or red (incorrect) using `LinearGradient` with low-opacity colour.

**Stats card:** Displays `correct / answered / accuracy %` using the live `statsProvider` value.

---

### `AdminScreen`

A `ConsumerStatefulWidget`. No PIN field — authorization is handled by Firebase Auth token.

**Form fields:**
1. **Topic** — `DropdownButtonFormField` (all 7 topics)
2. **Question text** — multiline `TextFormField`
3. **Answers A–D** — 4 `TextFormField`s wrapped in a `RadioGroup<int>` to select the correct answer

**Submit flow:**
1. `Form.validate()` — checks all fields are non-empty
2. Calls `quizService.addQuestion(...)` — Cloud Function checks `users/{uid}.role === 'admin'`
3. On success: clears form, shows green snackbar

**Access:** Admin-only shield icon in the `TopicsScreen` app bar.

---

### `LoginScreen`

Entry point for all users. Three paths:
1. **Sign In** — email + password → Firebase Auth → `userRoleProvider` stream emits role → `App` rebuilds to full app
2. **Set up admin account** — opens `_AdminSetupDialog` which calls `setupAdminAccount` Cloud Function (no auth needed); on success, user signs in normally
3. **Continue as Guest** — sets `guestModeProvider = true` → `App` rebuilds to full app

---

### `UserManagementScreen`

Admin-only screen to create staff accounts. Form: display name, email, temporary password. Calls `createUser` Cloud Function. Server creates Firebase Auth user and writes `users/{uid}` with `role: 'staff'`. Admin shares credentials with the staff member out-of-band.

---

## Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `firebase_core` | ^3.1.0 | Firebase SDK initialisation |
| `cloud_functions` | ^5.0.0 | Call Cloud Functions |
| `flutter_riverpod` | ^2.5.0 | State management |
| `go_router` | ^14.2.0 | Declarative navigation |
| `google_fonts` | ^6.2.0 | Typography (available, not yet applied) |
| `lottie` | ^3.1.0 | Animations (available, not yet applied) |
| `firebase_auth` | ^5.0.0 | Email/password authentication |
| `firebase_app_check` | ^0.3.0 | App Check — proves requests come from the real app binary |
| `cloud_firestore` | ^5.1.0 | Read user role document client-side |
| `device_info_plus` | ^10.0.0 | Android device ID for guest tracking |
| `shared_preferences` | ^2.3.0 | Local storage (available, reserved for future use) |
