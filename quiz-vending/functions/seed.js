const admin = require('firebase-admin');

const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();



async function seed() {
  // ─── TOPICS ───────────────────────────────────────────────────────────────
  const topics = [
    { id: 'power_engineering',    name: 'Power Engineering, Automation and Renewable Energy Sources', servoPin: 1 },
    { id: 'power_systems',        name: 'Power Systems',                                              servoPin: 2 },
    { id: 'math',                 name: 'Math',                                                       servoPin: 3 },
    { id: 'computer_systems',     name: 'Computer System Engineering, Automation and Robotics',       servoPin: 4 },
    { id: 'computer_tech',        name: 'Computer Technologies and Engineering',                      servoPin: 5 },
    { id: 'computer_hardware',    name: 'Computer Hardware Engineering and Electronics',               servoPin: 6 },
    { id: 'telecom',              name: 'Telecommunication and Information Engineering',               servoPin: 7 },
  ];

  for (const topic of topics) {
    await db.collection('topics').doc(topic.id).set(topic);
    console.log(`✓ Topic seeded: ${topic.name}`);
  }

  // ─── QUESTIONS ────────────────────────────────────────────────────────────
  const questions = [
    // Power Engineering, Automation and Renewable Energy Sources
    {
      topicId: 'power_engineering',
      questionText: 'What does MPPT stand for in solar power systems?',
      answers: [
        { id: 'a', text: 'Maximum Power Point Tracking', isCorrect: true  },
        { id: 'b', text: 'Minimum Power Phase Transfer',  isCorrect: false },
        { id: 'c', text: 'Multi-Phase Power Transformer', isCorrect: false },
        { id: 'd', text: 'Modular Power Plant Technology', isCorrect: false },
      ],
    },
    {
      topicId: 'power_engineering',
      questionText: 'Which type of generator is most commonly used in wind turbines?',
      answers: [
        { id: 'a', text: 'DC Shunt Generator',               isCorrect: false },
        { id: 'b', text: 'Doubly Fed Induction Generator',   isCorrect: true  },
        { id: 'c', text: 'Synchronous Reluctance Generator', isCorrect: false },
        { id: 'd', text: 'Brushed DC Generator',             isCorrect: false },
      ],
    },
    {
      topicId: 'power_engineering',
      questionText: 'What is the purpose of a PLC in industrial automation?',
      answers: [
        { id: 'a', text: 'Power Line Conditioning',           isCorrect: false },
        { id: 'b', text: 'Controlling mechanical processes',  isCorrect: true  },
        { id: 'c', text: 'Measuring solar panel efficiency',  isCorrect: false },
        { id: 'd', text: 'Converting AC to DC power',         isCorrect: false },
      ],
    },

    // Power Systems
    {
      topicId: 'power_systems',
      questionText: 'What is the standard frequency of the power grid in Europe?',
      answers: [
        { id: 'a', text: '50 Hz', isCorrect: true  },
        { id: 'b', text: '60 Hz', isCorrect: false },
        { id: 'c', text: '45 Hz', isCorrect: false },
        { id: 'd', text: '55 Hz', isCorrect: false },
      ],
    },
    {
      topicId: 'power_systems',
      questionText: 'What does a transformer primarily do in a power system?',
      answers: [
        { id: 'a', text: 'Converts AC to DC',          isCorrect: false },
        { id: 'b', text: 'Stores electrical energy',   isCorrect: false },
        { id: 'c', text: 'Changes voltage levels',     isCorrect: true  },
        { id: 'd', text: 'Measures power consumption', isCorrect: false },
      ],
    },
    {
      topicId: 'power_systems',
      questionText: 'What is reactive power measured in?',
      answers: [
        { id: 'a', text: 'Watts (W)',              isCorrect: false },
        { id: 'b', text: 'Volt-Ampere Reactive (VAR)', isCorrect: true  },
        { id: 'c', text: 'Joules (J)',             isCorrect: false },
        { id: 'd', text: 'Kilowatt-hours (kWh)',   isCorrect: false },
      ],
    },

    // Math
    {
      topicId: 'math',
      questionText: 'What is the derivative of sin(x)?',
      answers: [
        { id: 'a', text: '-cos(x)', isCorrect: false },
        { id: 'b', text: 'tan(x)',  isCorrect: false },
        { id: 'c', text: 'cos(x)',  isCorrect: true  },
        { id: 'd', text: '-sin(x)', isCorrect: false },
      ],
    },
    {
      topicId: 'math',
      questionText: 'What is the determinant of a 2×2 identity matrix?',
      answers: [
        { id: 'a', text: '0',  isCorrect: false },
        { id: 'b', text: '2',  isCorrect: false },
        { id: 'c', text: '-1', isCorrect: false },
        { id: 'd', text: '1',  isCorrect: true  },
      ],
    },
    {
      topicId: 'math',
      questionText: 'What is the integral of 1/x dx?',
      answers: [
        { id: 'a', text: 'x² + C',    isCorrect: false },
        { id: 'b', text: 'ln|x| + C', isCorrect: true  },
        { id: 'c', text: 'e^x + C',   isCorrect: false },
        { id: 'd', text: '1/x² + C',  isCorrect: false },
      ],
    },

    // Computer System Engineering, Automation and Robotics
    {
      topicId: 'computer_systems',
      questionText: 'What does ROS stand for in robotics?',
      answers: [
        { id: 'a', text: 'Robotic Operating Software',  isCorrect: false },
        { id: 'b', text: 'Robot Operating System',      isCorrect: true  },
        { id: 'c', text: 'Rapid Object Scanning',       isCorrect: false },
        { id: 'd', text: 'Remote Operations Standard',  isCorrect: false },
      ],
    },
    {
      topicId: 'computer_systems',
      questionText: 'Which sensor is commonly used for distance measurement in robotics?',
      answers: [
        { id: 'a', text: 'Thermocouple',    isCorrect: false },
        { id: 'b', text: 'Accelerometer',   isCorrect: false },
        { id: 'c', text: 'Ultrasonic sensor', isCorrect: true  },
        { id: 'd', text: 'Barometer',       isCorrect: false },
      ],
    },
    {
      topicId: 'computer_systems',
      questionText: 'What does SCADA stand for?',
      answers: [
        { id: 'a', text: 'System Control and Data Acquisition',       isCorrect: false },
        { id: 'b', text: 'Supervisory Control and Data Acquisition',  isCorrect: true  },
        { id: 'c', text: 'Software Control and Digital Automation',   isCorrect: false },
        { id: 'd', text: 'Structured Command and Data Architecture',  isCorrect: false },
      ],
    },

    // Computer Technologies and Engineering
    {
      topicId: 'computer_tech',
      questionText: 'What does HTTP stand for?',
      answers: [
        { id: 'a', text: 'HyperText Transfer Protocol',  isCorrect: true  },
        { id: 'b', text: 'High-Speed Text Transmission Protocol', isCorrect: false },
        { id: 'c', text: 'Hybrid Transfer and Tracking Protocol', isCorrect: false },
        { id: 'd', text: 'HyperText Tracking Protocol',  isCorrect: false },
      ],
    },
    {
      topicId: 'computer_tech',
      questionText: 'Which data structure operates on a LIFO principle?',
      answers: [
        { id: 'a', text: 'Queue',       isCorrect: false },
        { id: 'b', text: 'Linked List', isCorrect: false },
        { id: 'c', text: 'Stack',       isCorrect: true  },
        { id: 'd', text: 'Tree',        isCorrect: false },
      ],
    },
    {
      topicId: 'computer_tech',
      questionText: 'What is the time complexity of binary search?',
      answers: [
        { id: 'a', text: 'O(n)',      isCorrect: false },
        { id: 'b', text: 'O(log n)',  isCorrect: true  },
        { id: 'c', text: 'O(n²)',     isCorrect: false },
        { id: 'd', text: 'O(1)',      isCorrect: false },
      ],
    },

    // Computer Hardware Engineering and Electronics
    {
      topicId: 'computer_hardware',
      questionText: 'What does ALU stand for in CPU architecture?',
      answers: [
        { id: 'a', text: 'Automated Logic Unit',     isCorrect: false },
        { id: 'b', text: 'Arithmetic Logic Unit',    isCorrect: true  },
        { id: 'c', text: 'Array Loading Utility',    isCorrect: false },
        { id: 'd', text: 'Allocated Latency Unit',   isCorrect: false },
      ],
    },
    {
      topicId: 'computer_hardware',
      questionText: 'What is the function of a capacitor in an electronic circuit?',
      answers: [
        { id: 'a', text: 'Amplifies current',         isCorrect: false },
        { id: 'b', text: 'Stores electrical charge',  isCorrect: true  },
        { id: 'c', text: 'Converts AC to DC',         isCorrect: false },
        { id: 'd', text: 'Regulates resistance',      isCorrect: false },
      ],
    },
    {
      topicId: 'computer_hardware',
      questionText: 'What type of memory loses its data when power is removed?',
      answers: [
        { id: 'a', text: 'ROM',   isCorrect: false },
        { id: 'b', text: 'Flash', isCorrect: false },
        { id: 'c', text: 'EEPROM', isCorrect: false },
        { id: 'd', text: 'RAM',   isCorrect: true  },
      ],
    },

    // Telecommunication and Information Engineering
    {
      topicId: 'telecom',
      questionText: 'What does OSI stand for in networking?',
      answers: [
        { id: 'a', text: 'Open Systems Interconnection', isCorrect: true  },
        { id: 'b', text: 'Open Software Integration',    isCorrect: false },
        { id: 'c', text: 'Optical Signal Interface',     isCorrect: false },
        { id: 'd', text: 'Organized Signal Infrastructure', isCorrect: false },
      ],
    },
    {
      topicId: 'telecom',
      questionText: 'Which layer of the OSI model handles routing?',
      answers: [
        { id: 'a', text: 'Physical Layer',   isCorrect: false },
        { id: 'b', text: 'Transport Layer',  isCorrect: false },
        { id: 'c', text: 'Network Layer',    isCorrect: true  },
        { id: 'd', text: 'Data Link Layer',  isCorrect: false },
      ],
    },
    {
      topicId: 'telecom',
      questionText: 'What modulation technique does LTE primarily use?',
      answers: [
        { id: 'a', text: 'CDMA',  isCorrect: false },
        { id: 'b', text: 'TDMA',  isCorrect: false },
        { id: 'c', text: 'OFDMA', isCorrect: true  },
        { id: 'd', text: 'FDMA',  isCorrect: false },
      ],
    },
  ];

  for (const q of questions) {
    await db.collection('questions').add(q);
    console.log(`Question seeded: "${q.questionText}"`);
  }

  console.log('\nAll done. 7 topics, 21 questions seeded.');
  process.exit(0);
}

seed().catch(console.error);