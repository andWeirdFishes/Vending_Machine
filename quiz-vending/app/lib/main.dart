import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_app_check/firebase_app_check.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'firebase_options.dart';
import 'auth_service.dart';
import 'screens/login_screen.dart';
import 'screens/topics_screen.dart';
import 'screens/quiz_screen.dart';
import 'screens/result_screen.dart';
import 'screens/admin_screen.dart';
import 'screens/user_management_screen.dart';

final _router = GoRouter(
  initialLocation: '/topics',
  routes: [
    GoRoute(
      path: '/topics',
      builder: (context, state) => const TopicsScreen(),
    ),
    GoRoute(
      path: '/quiz/:topicId',
      builder: (context, state) =>
          QuizScreen(topicId: state.pathParameters['topicId']!),
    ),
    GoRoute(
      path: '/result',
      builder: (context, state) =>
          ResultScreen(correct: state.extra as bool),
    ),
    GoRoute(
      path: '/admin',
      builder: (context, state) => const AdminScreen(),
    ),
    GoRoute(
      path: '/users',
      builder: (context, state) => const UserManagementScreen(),
    ),
  ],
);

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);
  await FirebaseAppCheck.instance.activate(
    androidProvider: kDebugMode ? AndroidProvider.debug : AndroidProvider.playIntegrity,
  );
  runApp(const ProviderScope(child: App()));
}

final _theme = ThemeData(
  colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF1565C0)),
  useMaterial3: true,
);

class App extends ConsumerWidget {
  const App({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authStateProvider);
    final isGuest = ref.watch(guestModeProvider);

    // Waiting for Firebase to restore auth state
    if (authState.isLoading) {
      return MaterialApp(
        theme: _theme,
        home: const Scaffold(
            body: Center(child: CircularProgressIndicator())),
      );
    }

    final user = authState.value;

    // Not logged in and not guest → show login
    if (user == null && !isGuest) {
      return MaterialApp(
        theme: _theme,
        title: 'FEEIT Quiz',
        home: const LoginScreen(),
      );
    }

    // Logged in → wait for role to load before entering app
    if (user != null) {
      final roleAsync = ref.watch(userRoleProvider);
      if (roleAsync.isLoading ||
          (!roleAsync.isLoading && roleAsync.value == null)) {
        return MaterialApp(
          theme: _theme,
          home: const Scaffold(
              body: Center(child: CircularProgressIndicator())),
        );
      }
    }

    // Authenticated (with role) or guest → full app
    return MaterialApp.router(
      title: 'FEEIT Quiz',
      theme: _theme,
      routerConfig: _router,
    );
  }
}
