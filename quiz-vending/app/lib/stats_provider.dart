import 'package:flutter_riverpod/flutter_riverpod.dart';

class SessionStats {
  final int answered;
  final int correct;
  final Set<String> completedTopics;
  final Map<String, List<String>> seenQuestionIds;

  const SessionStats({
    this.answered = 0,
    this.correct = 0,
    this.completedTopics = const {},
    this.seenQuestionIds = const {},
  });

  double get accuracy => answered == 0 ? 0 : correct / answered;

  List<String> seenIdsForTopic(String topicId) =>
      seenQuestionIds[topicId] ?? const [];

  SessionStats copyWith({
    int? answered,
    int? correct,
    Set<String>? completedTopics,
    Map<String, List<String>>? seenQuestionIds,
  }) =>
      SessionStats(
        answered: answered ?? this.answered,
        correct: correct ?? this.correct,
        completedTopics: completedTopics ?? this.completedTopics,
        seenQuestionIds: seenQuestionIds ?? this.seenQuestionIds,
      );
}

class StatsNotifier extends Notifier<SessionStats> {
  @override
  SessionStats build() => const SessionStats();

  void record(bool wasCorrect, String topicId, String questionId) {
    final newSeen = Map<String, List<String>>.from(state.seenQuestionIds);
    newSeen[topicId] = [...(newSeen[topicId] ?? []), questionId];

    final newCompleted = Set<String>.from(state.completedTopics);
    if (wasCorrect) newCompleted.add(topicId);

    state = state.copyWith(
      answered: state.answered + 1,
      correct: state.correct + (wasCorrect ? 1 : 0),
      completedTopics: newCompleted,
      seenQuestionIds: newSeen,
    );
  }

  void reset() => state = const SessionStats();
}

final statsProvider =
    NotifierProvider<StatsNotifier, SessionStats>(StatsNotifier.new);
