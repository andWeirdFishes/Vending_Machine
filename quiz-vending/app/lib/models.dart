class Answer {
  final String id;
  final String text;

  const Answer({required this.id, required this.text});

  factory Answer.fromMap(Map<String, dynamic> m) =>
      Answer(id: m['id'] as String, text: m['text'] as String);
}

class Question {
  final String questionId;
  final String questionText;
  final List<Answer> answers;

  const Question({
    required this.questionId,
    required this.questionText,
    required this.answers,
  });

  factory Question.fromMap(Map<String, dynamic> m) => Question(
        questionId: m['questionId'] as String,
        questionText: m['questionText'] as String,
        answers: (m['answers'] as List)
            .map((a) => Answer.fromMap(Map<String, dynamic>.from(a as Map)))
            .toList(),
      );
}
