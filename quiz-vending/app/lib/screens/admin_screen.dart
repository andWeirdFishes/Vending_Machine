import 'package:cloud_functions/cloud_functions.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../quiz_service.dart';

const _topics = [
  ('power_engineering', 'Power Engineering, Automation & Renewable Energy'),
  ('power_systems', 'Power Systems'),
  ('math', 'Math'),
  ('computer_systems', 'Computer System Engineering, Automation & Robotics'),
  ('computer_tech', 'Computer Technologies & Engineering'),
  ('computer_hardware', 'Computer Hardware Engineering & Electronics'),
  ('telecom', 'Telecommunication & Information Engineering'),
];

class AdminScreen extends ConsumerStatefulWidget {
  const AdminScreen({super.key});

  @override
  ConsumerState<AdminScreen> createState() => _AdminScreenState();
}

class _AdminScreenState extends ConsumerState<AdminScreen> {
  final _formKey = GlobalKey<FormState>();
  final _questionCtrl = TextEditingController();
  final _answerCtrls = List.generate(4, (_) => TextEditingController());

  String _selectedTopicId = _topics[0].$1;
  int _correctIndex = 0;
  bool _submitting = false;

  @override
  void dispose() {
    _questionCtrl.dispose();
    for (final c in _answerCtrls) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _submitting = true);

    final answers = List.generate(4, (i) => {
          'text': _answerCtrls[i].text.trim(),
          'isCorrect': i == _correctIndex,
        });

    try {
      await ref.read(quizServiceProvider).addQuestion(
            topicId: _selectedTopicId,
            questionText: _questionCtrl.text.trim(),
            answers: answers,
          );
      if (!mounted) return;
      _questionCtrl.clear();
      for (final c in _answerCtrls) {
        c.clear();
      }
      setState(() {
        _correctIndex = 0;
        _submitting = false;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Question added successfully!'),
          backgroundColor: Colors.green,
        ),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() => _submitting = false);
      final msg =
          e is FirebaseFunctionsException ? e.message : e.toString();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
            content: Text('Error: $msg'), backgroundColor: Colors.red),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Admin — Add Question')),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            // ── Topic ─────────────────────────────────────────────────
            DropdownButtonFormField<String>(
              initialValue: _selectedTopicId,
              isExpanded: true,
              decoration: const InputDecoration(
                labelText: 'Topic',
                border: OutlineInputBorder(),
              ),
              items: _topics
                  .map((t) => DropdownMenuItem(
                        value: t.$1,
                        child: Text(t.$2,
                            overflow: TextOverflow.ellipsis),
                      ))
                  .toList(),
              onChanged: (v) => setState(
                  () => _selectedTopicId = v ?? _selectedTopicId),
            ),
            const SizedBox(height: 20),

            // ── Question ──────────────────────────────────────────────
            TextFormField(
              controller: _questionCtrl,
              maxLines: 3,
              decoration: const InputDecoration(
                labelText: 'Question text',
                border: OutlineInputBorder(),
                alignLabelWithHint: true,
              ),
              validator: (v) => (v == null || v.trim().isEmpty)
                  ? 'Question text required'
                  : null,
            ),
            const SizedBox(height: 24),

            Text(
              'Answers',
              style: Theme.of(context)
                  .textTheme
                  .titleMedium
                  ?.copyWith(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 4),
            Text(
              'Select the radio button next to the correct answer.',
              style: Theme.of(context).textTheme.bodySmall,
            ),
            const SizedBox(height: 12),

            // ── Answer rows with RadioGroup ───────────────────────────
            RadioGroup<int>(
              groupValue: _correctIndex,
              onChanged: (v) =>
                  setState(() => _correctIndex = v ?? _correctIndex),
              child: Column(
                children: List.generate(4, (i) {
                  final label = ['A', 'B', 'C', 'D'][i];
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        Radio<int>(value: i),
                        Expanded(
                          child: TextFormField(
                            controller: _answerCtrls[i],
                            decoration: InputDecoration(
                              labelText: 'Answer $label',
                              border: const OutlineInputBorder(),
                            ),
                            validator: (v) =>
                                (v == null || v.trim().isEmpty)
                                    ? 'Required'
                                    : null,
                          ),
                        ),
                      ],
                    ),
                  );
                }),
              ),
            ),

            const SizedBox(height: 24),
            FilledButton(
              onPressed: _submitting ? null : _submit,
              child: _submitting
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(
                          strokeWidth: 2, color: Colors.white),
                    )
                  : const Text('Add Question'),
            ),
          ],
        ),
      ),
    );
  }
}
