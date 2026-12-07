import 'package:cloud_functions/cloud_functions.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../auth_service.dart';
import '../models.dart';
import '../quiz_service.dart';
import '../stats_provider.dart';

class QuizScreen extends ConsumerStatefulWidget {
  final String topicId;
  const QuizScreen({super.key, required this.topicId});

  @override
  ConsumerState<QuizScreen> createState() => _QuizScreenState();
}

class _QuizScreenState extends ConsumerState<QuizScreen> {
  Question? _question;
  bool _loading = true;
  String? _error;
  String? _selectedAnswerId;
  bool _submitting = false;

  @override
  void initState() {
    super.initState();
    _loadQuestion();
  }

  Future<void> _loadQuestion() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final seenIds =
          ref.read(statsProvider).seenIdsForTopic(widget.topicId);
      final q = await ref.read(quizServiceProvider).getQuestion(
            widget.topicId,
            excludeIds: seenIds,
          );
      setState(() {
        _question = q;
        _loading = false;
      });
    } catch (e) {
      setState(() {
        _error = e is FirebaseFunctionsException ? e.message : e.toString();
        _loading = false;
      });
    }
  }

  Future<void> _submitAnswer(String answerId) async {
    if (_submitting || _question == null) return;
    setState(() {
      _selectedAnswerId = answerId;
      _submitting = true;
    });
    try {
      String? deviceId;
      if (ref.read(guestModeProvider)) {
        deviceId = await ref.read(deviceIdProvider.future);
      }
      final correct = await ref.read(quizServiceProvider).submitAnswer(
            questionId: _question!.questionId,
            answerId: answerId,
            topicId: widget.topicId,
            deviceId: deviceId,
          );
      ref.read(statsProvider.notifier).record(
            correct,
            widget.topicId,
            _question!.questionId,
          );
      if (mounted) context.go('/result', extra: correct);
    } catch (e) {
      if (!mounted) return;
      final msg = e is FirebaseFunctionsException
          ? (e.code == 'resource-exhausted'
              ? 'Guest limit reached. Sign in for unlimited access.'
              : e.message ?? e.toString())
          : e.toString();
      setState(() {
        _submitting = false;
        _selectedAnswerId = null;
      });
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(msg)));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Question')),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_error != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text('Failed to load question',
                  style: Theme.of(context).textTheme.titleMedium),
              const SizedBox(height: 8),
              Text(_error!, textAlign: TextAlign.center),
              const SizedBox(height: 16),
              FilledButton(
                  onPressed: _loadQuestion, child: const Text('Retry')),
            ],
          ),
        ),
      );
    }

    final q = _question!;
    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Text(
                q.questionText,
                style: Theme.of(context).textTheme.titleLarge,
                textAlign: TextAlign.center,
              ),
            ),
          ),
          const SizedBox(height: 32),
          ...q.answers.map(
            (a) => Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: _AnswerTile(
                answer: a,
                selected: _selectedAnswerId == a.id,
                disabled: _submitting,
                onTap: () => _submitAnswer(a.id),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _AnswerTile extends StatelessWidget {
  final Answer answer;
  final bool selected;
  final bool disabled;
  final VoidCallback onTap;

  const _AnswerTile({
    required this.answer,
    required this.selected,
    required this.disabled,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Card(
      color: selected ? scheme.primaryContainer : scheme.surface,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: disabled ? null : onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  answer.text,
                  style: TextStyle(
                    fontSize: 15,
                    color: selected
                        ? scheme.onPrimaryContainer
                        : scheme.onSurface,
                  ),
                ),
              ),
              if (selected && disabled)
                const Padding(
                  padding: EdgeInsets.only(left: 12),
                  child: SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
