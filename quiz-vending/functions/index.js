const functions = require('firebase-functions');
const admin = require('firebase-admin');
const mqtt = require('mqtt');

admin.initializeApp();
const db = admin.firestore();
// ─── GET QUESTION ─────────────────────────────────────────────────────────────
exports.getQuestion = functions.https.onCall(async (request) => {
  const { topicId, excludeIds = [] } = request.data;

  if (!topicId) {
    throw new functions.https.HttpsError('invalid-argument', 'topicId is required');
  }

  // Rate-limit guest callers: 1 fetch per 5 seconds per device
  const isAuthenticated = !!(request.auth && request.auth.uid);
  if (!isAuthenticated) {
    const deviceId = (request.data.deviceId || '').trim();
    if (deviceId) {
      const guestDoc = await db.collection('guestUsage').doc(deviceId).get();
      const lastFetch = guestDoc.exists ? (guestDoc.data().lastFetchAt?.toMillis?.() || 0) : 0;
      if (Date.now() - lastFetch < 5000) {
        throw new functions.https.HttpsError('resource-exhausted', 'Please wait before fetching another question');
      }
      db.collection('guestUsage').doc(deviceId).set(
        { lastFetchAt: admin.firestore.FieldValue.serverTimestamp() },
        { merge: true }
      );
    }
  }

  const snapshot = await db.collection('questions')
    .where('topicId', '==', topicId)
    .get();

  if (snapshot.empty) {
    throw new functions.https.HttpsError('not-found', `No questions found for topic: ${topicId}`);
  }

  const all = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
  const unseen = all.filter(q => !excludeIds.includes(q.id));
  const pool = unseen.length > 0 ? unseen : all; // reset when all seen
  const q = pool[Math.floor(Math.random() * pool.length)];

  // Answers are shuffled so correct position isn't predictable
  const shuffled = q.answers
    .map(a => ({ id: a.id, text: a.text })) // isCorrect stripped here
    .sort(() => Math.random() - 0.5);

  return {
    questionId:   q.id,
    questionText: q.questionText,
    answers:      shuffled,
  };
});

// ─── SUBMIT ANSWER ────────────────────────────────────────────────────────────
exports.submitAnswer = functions.https.onCall(async (request) => {
  const { questionId, answerId, topicId } = request.data;

  if (!questionId || !answerId || !topicId) {
    throw new functions.https.HttpsError('invalid-argument', 'questionId, answerId and topicId are all required');
  }

  const isAuthenticated = !!(request.auth && request.auth.uid);
  let deviceId = null;

  if (!isAuthenticated) {
    deviceId = (request.data.deviceId || '').trim();
    if (!deviceId) {
      throw new functions.https.HttpsError('unauthenticated', 'Login or provide deviceId for guest access');
    }
    const guestDoc = await db.collection('guestUsage').doc(deviceId).get();
    if (guestDoc.exists && (guestDoc.data().answered || 0) >= 1) {
      throw new functions.https.HttpsError('resource-exhausted', 'Guest limit reached. Please log in for unlimited access.');
    }
  }

  // Validate question exists
  const qDoc = await db.collection('questions').doc(questionId).get();
  if (!qDoc.exists) {
    throw new functions.https.HttpsError('not-found', 'Question not found');
  }

  const question  = qDoc.data();
  const selected  = question.answers.find(a => a.id === answerId);

  if (!selected) {
    throw new functions.https.HttpsError('invalid-argument', 'Invalid answerId');
  }

  const isCorrect = selected.isCorrect === true;

  if (isCorrect) {
    const topicDoc = await db.collection('topics').doc(topicId).get();
    if (!topicDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'Topic not found');
    }

    const { servoPin } = topicDoc.data();

    try {
      await publishMQTT(servoPin);
    } catch (err) {
      // Log but don't fail the response — answer was still correct
      console.error('MQTT publish failed:', err.message);
    }
  }

  if (!isAuthenticated && deviceId) {
    await db.collection('guestUsage').doc(deviceId).set(
      { answered: admin.firestore.FieldValue.increment(1) },
      { merge: true }
    );
  }

  return { correct: isCorrect };
});

// ─── ADD QUESTION (admin) ─────────────────────────────────────────────────────
exports.addQuestion = functions.https.onCall(async (request) => {
  const { topicId, questionText, answers } = request.data;

  if (!request.auth || !request.auth.uid) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in');
  }
  const callerDoc = await db.collection('users').doc(request.auth.uid).get();
  if (!callerDoc.exists || callerDoc.data().role !== 'admin') {
    throw new functions.https.HttpsError('permission-denied', 'Admin access required');
  }

  if (!topicId || !questionText || !Array.isArray(answers) || answers.length !== 4) {
    throw new functions.https.HttpsError('invalid-argument', 'topicId, questionText, and exactly 4 answers are required');
  }

  const correctCount = answers.filter(a => a.isCorrect === true).length;
  if (correctCount !== 1) {
    throw new functions.https.HttpsError('invalid-argument', 'Exactly one answer must be marked correct');
  }

  const topicDoc = await db.collection('topics').doc(topicId).get();
  if (!topicDoc.exists) {
    throw new functions.https.HttpsError('not-found', 'Topic not found');
  }

  const ids = ['a', 'b', 'c', 'd'];
  const formatted = answers.map((a, i) => ({
    id: ids[i],
    text: a.text,
    isCorrect: a.isCorrect === true,
  }));

  const ref = await db.collection('questions').add({ topicId, questionText, answers: formatted });
  return { questionId: ref.id };
});

// ─── CREATE STAFF USER (admin only) ───────────────────────────────────────────
exports.createUser = functions.https.onCall(async (request) => {
  if (!request.auth || !request.auth.uid) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in');
  }
  const callerDoc = await db.collection('users').doc(request.auth.uid).get();
  if (!callerDoc.exists || callerDoc.data().role !== 'admin') {
    throw new functions.https.HttpsError('permission-denied', 'Admin access required');
  }
  const { email, password, displayName } = request.data;
  if (!email || !password || !displayName) {
    throw new functions.https.HttpsError('invalid-argument', 'email, password and displayName are required');
  }
  const newUser = await admin.auth().createUser({ email, password, displayName });
  await db.collection('users').doc(newUser.uid).set({
    role: 'staff',
    email,
    displayName,
    createdBy: request.auth.uid,
  });
  return { uid: newUser.uid };
});

// ─── REGISTER ADMIN (one-time, PIN-protected) ─────────────────────────────────
exports.registerAdmin = functions.https.onCall(async (request) => {
  if (!request.auth || !request.auth.uid) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in');
  }
  const { adminPin } = request.data;
  if (adminPin !== process.env.ADMIN_PIN) {
    throw new functions.https.HttpsError('permission-denied', 'Invalid admin PIN');
  }
  const userRef = db.collection('users').doc(request.auth.uid);
  const existing = await userRef.get();
  if (existing.exists) {
    throw new functions.https.HttpsError('already-exists', 'User already has a role assigned');
  }
  await userRef.set({
    role: 'admin',
    email: request.auth.token.email || '',
  });
  return { role: 'admin' };
});

// ─── SETUP ADMIN ACCOUNT (server-side, no prior auth needed) ─────────────────
exports.setupAdminAccount = functions.https.onCall(async (request) => {
  const { email, password, adminPin } = request.data;
  if (!email || !password || !adminPin) {
    throw new functions.https.HttpsError('invalid-argument', 'email, password and adminPin are required');
  }
  if (adminPin !== process.env.ADMIN_PIN) {
    throw new functions.https.HttpsError('permission-denied', 'Invalid admin PIN');
  }
  const existing = await db.collection('users').where('role', '==', 'admin').limit(1).get();
  if (!existing.empty) {
    throw new functions.https.HttpsError('already-exists', 'An admin account already exists');
  }
  let newUser;
  try {
    newUser = await admin.auth().createUser({ email, password });
  } catch (err) {
    if (err.code === 'auth/email-already-exists') {
      throw new functions.https.HttpsError('already-exists', 'That email is already registered in Firebase Auth. Delete it from the Firebase Console first, or use a different email.');
    }
    if (err.code === 'auth/weak-password') {
      throw new functions.https.HttpsError('invalid-argument', 'Password must be at least 6 characters');
    }
    if (err.code === 'auth/invalid-email') {
      throw new functions.https.HttpsError('invalid-argument', 'Invalid email address format');
    }
    console.error('setupAdminAccount createUser error:', err);
    throw new functions.https.HttpsError('internal', err.message || 'Failed to create Firebase Auth user');
  }
  await db.collection('users').doc(newUser.uid).set({ role: 'admin', email });
  return { success: true };
});

// ─── MQTT PUBLISH (internal) ──────────────────────────────────────────────────
async function publishMQTT(servoPin) {
  const host = (process.env.MQTT_HOST || '').trim();
  const user = (process.env.MQTT_USER || '').trim();
  const pass = (process.env.MQTT_PASS || '').trim();

  if (!host) {
    console.warn('No MQTT config found — skipping publish (emulator mode)');
    return;
  }

  const client = mqtt.connect(`mqtts://${host}`, {
    port:            8883,
    username:        user,
    password:        pass,
    connectTimeout:  5000,
    reconnectPeriod: 0,
  });

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      client.end(true);
      reject(new Error('MQTT connection timed out'));
    }, 6000);

    client.on('connect', () => {
      client.publish(
        'vending/dispense',
        JSON.stringify({ servoPin }),
        { qos: 1 },
        (err) => {
          clearTimeout(timeout);
          client.end();
          err ? reject(err) : resolve();
        }
      );
    });

    client.on('error', (err) => {
      clearTimeout(timeout);
      client.end(true); 
      reject(err);
    });
  });
}