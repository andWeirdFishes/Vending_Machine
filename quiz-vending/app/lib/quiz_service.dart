import 'package:cloud_functions/cloud_functions.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'models.dart';

final quizServiceProvider = Provider<QuizService>((ref) => QuizService());

class QuizService {
  final _functions = FirebaseFunctions.instance;

  Future<Question> getQuestion(String topicId,
      {List<String> excludeIds = const []}) async {
    final result = await _functions.httpsCallable('getQuestion').call({
      'topicId': topicId,
      if (excludeIds.isNotEmpty) 'excludeIds': excludeIds,
    });
    return Question.fromMap(Map<String, dynamic>.from(result.data as Map));
  }

  Future<bool> submitAnswer({
    required String questionId,
    required String answerId,
    required String topicId,
    String? deviceId,
  }) async {
    final data = <String, dynamic>{
      'questionId': questionId,
      'answerId': answerId,
      'topicId': topicId,
    };
    if (deviceId != null) data['deviceId'] = deviceId;
    final result =
        await _functions.httpsCallable('submitAnswer').call(data);
    return (result.data as Map)['correct'] == true;
  }

  Future<String> addQuestion({
    required String topicId,
    required String questionText,
    required List<Map<String, dynamic>> answers,
  }) async {
    final result = await _functions.httpsCallable('addQuestion').call({
      'topicId': topicId,
      'questionText': questionText,
      'answers': answers,
    });
    return (result.data as Map)['questionId'] as String;
  }

  Future<void> setupAdminAccount({
    required String email,
    required String password,
    required String adminPin,
  }) async {
    await _functions.httpsCallable('setupAdminAccount').call({
      'email': email,
      'password': password,
      'adminPin': adminPin,
    });
  }

  Future<String> createUser({
    required String email,
    required String password,
    required String displayName,
  }) async {
    final result = await _functions.httpsCallable('createUser').call({
      'email': email,
      'password': password,
      'displayName': displayName,
    });
    return (result.data as Map)['uid'] as String;
  }
}
