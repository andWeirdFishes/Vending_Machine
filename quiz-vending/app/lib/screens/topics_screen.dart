import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../auth_service.dart';
import '../stats_provider.dart';

class _TopicMeta {
  final String id;
  final String name;
  final IconData icon;
  final Color color;
  const _TopicMeta(this.id, this.name, this.icon, this.color);
}

const _topics = [
  _TopicMeta('power_engineering',
      'Power Engineering, Automation & Renewable Energy', Icons.bolt,
      Color(0xFFFF8F00)),
  _TopicMeta('power_systems', 'Power Systems', Icons.electrical_services,
      Color(0xFFE65100)),
  _TopicMeta('math', 'Math', Icons.calculate, Color(0xFF1565C0)),
  _TopicMeta(
      'computer_systems',
      'Computer System Engineering, Automation & Robotics',
      Icons.smart_toy,
      Color(0xFF2E7D32)),
  _TopicMeta('computer_tech', 'Computer Technologies & Engineering',
      Icons.code, Color(0xFF6A1B9A)),
  _TopicMeta(
      'computer_hardware',
      'Computer Hardware Engineering & Electronics',
      Icons.memory,
      Color(0xFF00695C)),
  _TopicMeta('telecom', 'Telecommunication & Information Engineering',
      Icons.cell_tower, Color(0xFF283593)),
];

class TopicsScreen extends ConsumerWidget {
  const TopicsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final stats = ref.watch(statsProvider);
    final isGuest = ref.watch(guestModeProvider);
    final role = ref.watch(userRoleProvider).value;
    final isAdmin = role == 'admin';
    final guestLimitReached = isGuest && stats.answered >= 1;

    void signOut() {
      ref.read(statsProvider.notifier).reset();
      if (isGuest) {
        ref.read(guestModeProvider.notifier).state = false;
      } else {
        ref.read(authServiceProvider).signOut();
      }
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text('FEEIT Quiz Vending'),
        centerTitle: true,
        actions: [
          if (isAdmin) ...[
            IconButton(
              icon: const Icon(Icons.person_add_outlined),
              tooltip: 'User Management',
              onPressed: () => context.push('/users'),
            ),
            IconButton(
              icon: const Icon(Icons.admin_panel_settings_outlined),
              tooltip: 'Add Question',
              onPressed: () => context.push('/admin'),
            ),
          ],
          if (stats.answered > 0 && !guestLimitReached)
            IconButton(
              icon: const Icon(Icons.refresh),
              tooltip: 'Reset session',
              onPressed: () => ref.read(statsProvider.notifier).reset(),
            ),
          IconButton(
            icon: Icon(isGuest ? Icons.exit_to_app : Icons.logout),
            tooltip: isGuest ? 'Exit guest mode' : 'Sign out',
            onPressed: signOut,
          ),
        ],
      ),
      body: Column(
        children: [
          if (isGuest)
            _GuestBanner(limitReached: guestLimitReached)
          else if (stats.answered > 0)
            _SessionBanner(stats: stats),
          Expanded(
            child: ListView.separated(
              padding: const EdgeInsets.all(16),
              itemCount: _topics.length,
              separatorBuilder: (context, index) =>
                  const SizedBox(height: 12),
              itemBuilder: (context, i) {
                final t = _topics[i];
                final done = stats.completedTopics.contains(t.id);
                final locked = guestLimitReached && !done;

                return Card(
                  clipBehavior: Clip.antiAlias,
                  color: done
                      ? Colors.green.withValues(alpha: 0.06)
                      : locked
                          ? Colors.grey.withValues(alpha: 0.04)
                          : null,
                  child: ListTile(
                    contentPadding: const EdgeInsets.symmetric(
                        horizontal: 16, vertical: 8),
                    leading: CircleAvatar(
                      backgroundColor: done
                          ? Colors.green.withValues(alpha: 0.15)
                          : locked
                              ? Colors.grey.withValues(alpha: 0.15)
                              : t.color.withValues(alpha: 0.15),
                      child: Icon(
                        done ? Icons.check : locked ? Icons.lock : t.icon,
                        color: done
                            ? Colors.green
                            : locked
                                ? Colors.grey
                                : t.color,
                      ),
                    ),
                    title: Text(
                      t.name,
                      style: TextStyle(
                        fontWeight: FontWeight.w600,
                        color: (done || locked)
                            ? Theme.of(context)
                                .colorScheme
                                .onSurface
                                .withValues(alpha: 0.45)
                            : null,
                      ),
                    ),
                    trailing: done
                        ? const Icon(Icons.check_circle,
                            color: Colors.green, size: 22)
                        : locked
                            ? null
                            : const Icon(Icons.arrow_forward_ios,
                                size: 16),
                    onTap: locked
                        ? () => _showGuestLimitDialog(context)
                        : () => context.push('/quiz/${t.id}'),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  void _showGuestLimitDialog(BuildContext context) {
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Guest Limit Reached'),
        content: const Text(
            'You have used your guest question. Sign in for unlimited access.'),
        actions: [
          TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: const Text('OK')),
        ],
      ),
    );
  }
}

class _GuestBanner extends StatelessWidget {
  final bool limitReached;
  const _GuestBanner({required this.limitReached});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      color: limitReached
          ? Colors.red.withValues(alpha: 0.1)
          : Colors.orange.withValues(alpha: 0.1),
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 20),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(
            limitReached ? Icons.block : Icons.person_outline,
            size: 18,
            color: limitReached ? Colors.red : Colors.orange.shade800,
          ),
          const SizedBox(width: 8),
          Text(
            limitReached
                ? 'Guest limit reached — sign in for unlimited access'
                : 'Guest mode — 1 question remaining',
            style: TextStyle(
              color: limitReached
                  ? Colors.red
                  : Colors.orange.shade800,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}

class _SessionBanner extends StatelessWidget {
  final SessionStats stats;
  const _SessionBanner({required this.stats});

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final pct = '${(stats.accuracy * 100).round()}%';
    return Container(
      width: double.infinity,
      color: scheme.primaryContainer,
      padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 20),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.bar_chart_rounded,
              size: 18, color: scheme.onPrimaryContainer),
          const SizedBox(width: 8),
          Text(
            'Session: ${stats.correct}/${stats.answered} correct  ·  $pct accuracy',
            style: TextStyle(
              color: scheme.onPrimaryContainer,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}
