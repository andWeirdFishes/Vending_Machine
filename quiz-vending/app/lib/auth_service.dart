import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:device_info_plus/device_info_plus.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

// ── Firebase auth state ───────────────────────────────────────────────
final authStateProvider = StreamProvider<User?>(
  (ref) => FirebaseAuth.instance.authStateChanges(),
);

// ── Guest mode flag ───────────────────────────────────────────────────
final guestModeProvider = StateProvider<bool>((ref) => false);

// ── Device ID ─────────────────────────────────────────────────────────
final deviceIdProvider = FutureProvider<String>((ref) async {
  final info = DeviceInfoPlugin();
  try {
    if (defaultTargetPlatform == TargetPlatform.android) {
      final android = await info.androidInfo;
      return android.id;
    }
    if (defaultTargetPlatform == TargetPlatform.iOS) {
      final ios = await info.iosInfo;
      return ios.identifierForVendor ?? 'unknown-ios';
    }
  } catch (_) {}
  return 'unknown-device';
});

// ── User role — live Firestore stream ─────────────────────────────────
// StreamProvider so it reacts immediately when the users/{uid} doc is
// created (e.g. right after setupAdminAccount completes).
final userRoleProvider = StreamProvider<String?>((ref) {
  final authAsync = ref.watch(authStateProvider);
  final user = authAsync.value;
  if (user == null) return Stream.value(null);
  return FirebaseFirestore.instance
      .collection('users')
      .doc(user.uid)
      .snapshots()
      .map((doc) => doc.exists ? (doc.data()?['role'] as String?) : null);
});

// ── Auth service ──────────────────────────────────────────────────────
final authServiceProvider =
    Provider<AuthService>((ref) => AuthService(ref));

class AuthService {
  AuthService(this._ref);
  final Ref _ref;

  Future<void> signIn(String email, String password) async {
    await FirebaseAuth.instance.signInWithEmailAndPassword(
      email: email.trim(),
      password: password.trim(),
    );
    _ref.read(guestModeProvider.notifier).state = false;
  }

  Future<void> signOut() async {
    await FirebaseAuth.instance.signOut();
    _ref.read(guestModeProvider.notifier).state = false;
  }

  void enterGuestMode() {
    _ref.read(guestModeProvider.notifier).state = true;
  }

  User? get currentUser => FirebaseAuth.instance.currentUser;
}
