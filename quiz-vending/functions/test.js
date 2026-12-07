const { initializeApp } = require('firebase/app');
const { getFunctions, httpsCallable } = require('firebase/functions');

const app = initializeApp({
  projectId: 'vendingmachinefeit-1fd30',
  apiKey: 'YOUR_REAL_API_KEY'
});

const functions = getFunctions(app);

async function run() {
  const getQuestion  = httpsCallable(functions, 'getQuestion');
  const submitAnswer = httpsCallable(functions, 'submitAnswer');

  console.log('\n── TEST 1: getQuestion ──────────────────────────');
  const qResult = await getQuestion({ topicId: 'math' });
  const q = qResult.data;
  console.log('Question:', q.questionText);
  console.log('Answers:', q.answers);

  const exposed = q.answers.some(a => 'isCorrect' in a);
  console.log('isCorrect exposed to client:', exposed, exposed ? '❌ FAIL' : '✅ PASS');

  // Look up correct answer from seed data — hardcoded map
  const correctAnswers = {
    'What is the derivative of sin(x)?':          'c',
    'What is the determinant of a 2×2 identity matrix?': 'd',
    'What is the integral of 1/x dx?':            'b',
  };

  const correctId = correctAnswers[q.questionText];

  console.log('\n── TEST 2: correct answer ───────────────────────');
  if (!correctId) {
    console.log('⚠️  Unknown question returned — add it to correctAnswers map');
  } else {
    const correct = await submitAnswer({
      questionId: q.questionId,
      answerId:   correctId,
      topicId:    'math',
    });
    console.log('Result:', correct.data, correct.data.correct ? '✅ PASS' : '❌ FAIL');
  }

  console.log('\n── TEST 3: wrong answer ─────────────────────────');
  const wrong = await submitAnswer({
    questionId: q.questionId,
    answerId:   'a',
    topicId:    'math',
  });
  console.log('Result:', wrong.data, !wrong.data.correct ? '✅ PASS' : '❌ FAIL');

  console.log('\n── TEST 4: invalid topicId ──────────────────────');
  try {
    await getQuestion({ topicId: 'nonexistent' });
    console.log('❌ FAIL — should have thrown');
  } catch (e) {
    console.log('Caught expected error:', e.message, '✅ PASS');
  }
}

run().catch(console.error);