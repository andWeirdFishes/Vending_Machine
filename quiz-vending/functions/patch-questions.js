const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

const questions = [
  // ── Power Engineering ────────────────────────────────────────────────
  {
    topicId: 'power_engineering',
    questionText: 'What is the SI unit of electrical resistance?',
    answers: [
      { id: 'a', text: 'Ohm (Ω)',   isCorrect: true  },
      { id: 'b', text: 'Farad (F)', isCorrect: false },
      { id: 'c', text: 'Henry (H)', isCorrect: false },
      { id: 'd', text: 'Tesla (T)', isCorrect: false },
    ],
  },
  {
    topicId: 'power_engineering',
    questionText: 'In a three-phase system, what is the phase difference between each voltage?',
    answers: [
      { id: 'a', text: '90°',  isCorrect: false },
      { id: 'b', text: '180°', isCorrect: false },
      { id: 'c', text: '120°', isCorrect: true  },
      { id: 'd', text: '60°',  isCorrect: false },
    ],
  },
  {
    topicId: 'power_engineering',
    questionText: 'What does a Variable Frequency Drive (VFD) primarily control?',
    answers: [
      { id: 'a', text: 'Voltage level',    isCorrect: false },
      { id: 'b', text: 'Motor speed',      isCorrect: true  },
      { id: 'c', text: 'Power factor',     isCorrect: false },
      { id: 'd', text: 'Current direction', isCorrect: false },
    ],
  },
  {
    topicId: 'power_engineering',
    questionText: 'Which law is expressed as V = IR?',
    answers: [
      { id: 'a', text: "Faraday's Law",  isCorrect: false },
      { id: 'b', text: "Kirchhoff's Law", isCorrect: false },
      { id: 'c', text: "Newton's Law",   isCorrect: false },
      { id: 'd', text: "Ohm's Law",      isCorrect: true  },
    ],
  },
  {
    topicId: 'power_engineering',
    questionText: 'What type of current do batteries produce?',
    answers: [
      { id: 'a', text: 'Alternating Current (AC)', isCorrect: false },
      { id: 'b', text: 'Direct Current (DC)',       isCorrect: true  },
      { id: 'c', text: 'Pulsed Current',            isCorrect: false },
      { id: 'd', text: 'Reactive Current',          isCorrect: false },
    ],
  },

  // ── Power Systems ────────────────────────────────────────────────────
  {
    topicId: 'power_systems',
    questionText: 'What is the primary purpose of a circuit breaker?',
    answers: [
      { id: 'a', text: 'Step up voltage',          isCorrect: false },
      { id: 'b', text: 'Store electrical energy',  isCorrect: false },
      { id: 'c', text: 'Interrupt fault currents', isCorrect: true  },
      { id: 'd', text: 'Measure power factor',     isCorrect: false },
    ],
  },
  {
    topicId: 'power_systems',
    questionText: 'What does power factor measure?',
    answers: [
      { id: 'a', text: 'Ratio of real to apparent power', isCorrect: true  },
      { id: 'b', text: 'Ratio of voltage to current',     isCorrect: false },
      { id: 'c', text: 'Total harmonic distortion',       isCorrect: false },
      { id: 'd', text: 'Grid frequency stability',        isCorrect: false },
    ],
  },
  {
    topicId: 'power_systems',
    questionText: 'What is the function of a busbar in a power system?',
    answers: [
      { id: 'a', text: 'Convert AC to DC',          isCorrect: false },
      { id: 'b', text: 'Connect multiple circuits', isCorrect: true  },
      { id: 'c', text: 'Measure reactive power',    isCorrect: false },
      { id: 'd', text: 'Regulate frequency',        isCorrect: false },
    ],
  },
  {
    topicId: 'power_systems',
    questionText: 'What causes resistive power loss in transmission lines?',
    answers: [
      { id: 'a', text: 'Corona discharge',  isCorrect: false },
      { id: 'b', text: 'Joule heating (I²R)', isCorrect: true  },
      { id: 'c', text: 'Skin effect',       isCorrect: false },
      { id: 'd', text: 'Magnetic flux',     isCorrect: false },
    ],
  },
  {
    topicId: 'power_systems',
    questionText: 'What does UPS stand for?',
    answers: [
      { id: 'a', text: 'Unified Power Station',         isCorrect: false },
      { id: 'b', text: 'Universal Phase Shifter',       isCorrect: false },
      { id: 'c', text: 'Uninterruptible Power Supply',  isCorrect: true  },
      { id: 'd', text: 'Ultra Power Switch',            isCorrect: false },
    ],
  },

  // ── Math ─────────────────────────────────────────────────────────────
  {
    topicId: 'math',
    questionText: "What is Euler's number (e) approximately equal to?",
    answers: [
      { id: 'a', text: '3.14159', isCorrect: false },
      { id: 'b', text: '1.61803', isCorrect: false },
      { id: 'c', text: '2.71828', isCorrect: true  },
      { id: 'd', text: '1.41421', isCorrect: false },
    ],
  },
  {
    topicId: 'math',
    questionText: 'What is the Laplace transform primarily used for?',
    answers: [
      { id: 'a', text: 'Matrix multiplication',          isCorrect: false },
      { id: 'b', text: 'Solving differential equations', isCorrect: true  },
      { id: 'c', text: 'Fourier series expansion',       isCorrect: false },
      { id: 'd', text: 'Statistical regression',         isCorrect: false },
    ],
  },
  {
    topicId: 'math',
    questionText: 'What does a Fourier transform convert?',
    answers: [
      { id: 'a', text: 'Frequency domain to time domain', isCorrect: false },
      { id: 'b', text: 'Time domain to frequency domain', isCorrect: true  },
      { id: 'c', text: 'Spatial domain to color domain',  isCorrect: false },
      { id: 'd', text: 'Complex to real numbers',         isCorrect: false },
    ],
  },
  {
    topicId: 'math',
    questionText: 'What is the rank of a 3×3 identity matrix?',
    answers: [
      { id: 'a', text: '0', isCorrect: false },
      { id: 'b', text: '1', isCorrect: false },
      { id: 'c', text: '9', isCorrect: false },
      { id: 'd', text: '3', isCorrect: true  },
    ],
  },
  {
    topicId: 'math',
    questionText: 'What is the value of sin(90°)?',
    answers: [
      { id: 'a', text: '0',    isCorrect: false },
      { id: 'b', text: '0.5',  isCorrect: false },
      { id: 'c', text: '√2/2', isCorrect: false },
      { id: 'd', text: '1',    isCorrect: true  },
    ],
  },

  // ── Computer Systems ─────────────────────────────────────────────────
  {
    topicId: 'computer_systems',
    questionText: 'What does PID stand for in control systems?',
    answers: [
      { id: 'a', text: 'Process Instruction Driver',           isCorrect: false },
      { id: 'b', text: 'Proportional-Integral-Derivative',     isCorrect: true  },
      { id: 'c', text: 'Parallel Input Device',                isCorrect: false },
      { id: 'd', text: 'Programmable Interface Detector',      isCorrect: false },
    ],
  },
  {
    topicId: 'computer_systems',
    questionText: 'What is an FPGA?',
    answers: [
      { id: 'a', text: 'Fixed Program General Architecture',   isCorrect: false },
      { id: 'b', text: 'Fast Parallel Graphics Accelerator',   isCorrect: false },
      { id: 'c', text: 'Field-Programmable Gate Array',        isCorrect: true  },
      { id: 'd', text: 'Floating Point Geometry Algorithm',    isCorrect: false },
    ],
  },
  {
    topicId: 'computer_systems',
    questionText: 'What does IoT stand for?',
    answers: [
      { id: 'a', text: 'Integration of Technologies',  isCorrect: false },
      { id: 'b', text: 'Internet of Things',           isCorrect: true  },
      { id: 'c', text: 'Interconnected Output Terminals', isCorrect: false },
      { id: 'd', text: 'Input-Output Topology',        isCorrect: false },
    ],
  },
  {
    topicId: 'computer_systems',
    questionText: 'Which protocol is widely used for industrial serial communication?',
    answers: [
      { id: 'a', text: 'HTTP',   isCorrect: false },
      { id: 'b', text: 'MQTT',   isCorrect: false },
      { id: 'c', text: 'Modbus', isCorrect: true  },
      { id: 'd', text: 'FTP',    isCorrect: false },
    ],
  },
  {
    topicId: 'computer_systems',
    questionText: 'What does CAN stand for in automotive/embedded systems?',
    answers: [
      { id: 'a', text: 'Centralized Automation Node',   isCorrect: false },
      { id: 'b', text: 'Controller Area Network',       isCorrect: true  },
      { id: 'c', text: 'Computed Addressing Network',   isCorrect: false },
      { id: 'd', text: 'Circuit Array Negotiator',      isCorrect: false },
    ],
  },

  // ── Computer Tech ────────────────────────────────────────────────────
  {
    topicId: 'computer_tech',
    questionText: 'What does SQL stand for?',
    answers: [
      { id: 'a', text: 'Sequential Query List',      isCorrect: false },
      { id: 'b', text: 'Structured Query Language',  isCorrect: true  },
      { id: 'c', text: 'Simple Queue Logic',         isCorrect: false },
      { id: 'd', text: 'System Query Layer',         isCorrect: false },
    ],
  },
  {
    topicId: 'computer_tech',
    questionText: 'What is the primary job of a compiler?',
    answers: [
      { id: 'a', text: 'Execute machine code at runtime',      isCorrect: false },
      { id: 'b', text: 'Link object files into executables',   isCorrect: false },
      { id: 'c', text: 'Convert source code to machine code',  isCorrect: true  },
      { id: 'd', text: 'Manage memory allocation',             isCorrect: false },
    ],
  },
  {
    topicId: 'computer_tech',
    questionText: 'What does API stand for?',
    answers: [
      { id: 'a', text: 'Application Programming Interface', isCorrect: true  },
      { id: 'b', text: 'Automated Process Integration',     isCorrect: false },
      { id: 'c', text: 'Advanced Protocol Index',           isCorrect: false },
      { id: 'd', text: 'Array Processing Instruction',      isCorrect: false },
    ],
  },
  {
    topicId: 'computer_tech',
    questionText: 'Which sorting algorithm has O(n log n) average-case complexity?',
    answers: [
      { id: 'a', text: 'Bubble Sort',    isCorrect: false },
      { id: 'b', text: 'Insertion Sort', isCorrect: false },
      { id: 'c', text: 'Selection Sort', isCorrect: false },
      { id: 'd', text: 'Merge Sort',     isCorrect: true  },
    ],
  },
  {
    topicId: 'computer_tech',
    questionText: 'What does RAM stand for?',
    answers: [
      { id: 'a', text: 'Read-Access Memory',   isCorrect: false },
      { id: 'b', text: 'Random-Access Memory', isCorrect: true  },
      { id: 'c', text: 'Rapid Array Module',   isCorrect: false },
      { id: 'd', text: 'Runtime Allocation Map', isCorrect: false },
    ],
  },

  // ── Computer Hardware ────────────────────────────────────────────────
  {
    topicId: 'computer_hardware',
    questionText: 'What does GPU stand for?',
    answers: [
      { id: 'a', text: 'General Processing Utility',   isCorrect: false },
      { id: 'b', text: 'Graphical Program Unit',       isCorrect: false },
      { id: 'c', text: 'Graphics Processing Unit',     isCorrect: true  },
      { id: 'd', text: 'Global Parallel Uploader',     isCorrect: false },
    ],
  },
  {
    topicId: 'computer_hardware',
    questionText: 'What is the function of a motherboard?',
    answers: [
      { id: 'a', text: 'Store long-term data',            isCorrect: false },
      { id: 'b', text: 'Process graphics instructions',   isCorrect: false },
      { id: 'c', text: 'Connect all computer components', isCorrect: true  },
      { id: 'd', text: 'Supply power to the system',      isCorrect: false },
    ],
  },
  {
    topicId: 'computer_hardware',
    questionText: 'What does BIOS stand for?',
    answers: [
      { id: 'a', text: 'Binary Integrated Operating System', isCorrect: false },
      { id: 'b', text: 'Basic Input/Output System',          isCorrect: true  },
      { id: 'c', text: 'Boot Initialization Output Stage',   isCorrect: false },
      { id: 'd', text: 'Buffered I/O Subsystem',             isCorrect: false },
    ],
  },
  {
    topicId: 'computer_hardware',
    questionText: 'In what unit is CPU clock speed measured?',
    answers: [
      { id: 'a', text: 'Bytes per second', isCorrect: false },
      { id: 'b', text: 'Watts',            isCorrect: false },
      { id: 'c', text: 'Hertz (Hz/GHz)',   isCorrect: true  },
      { id: 'd', text: 'Amperes',          isCorrect: false },
    ],
  },
  {
    topicId: 'computer_hardware',
    questionText: 'What does NIC stand for in networking hardware?',
    answers: [
      { id: 'a', text: 'Network Interface Card',      isCorrect: true  },
      { id: 'b', text: 'Node Interconnect Circuit',   isCorrect: false },
      { id: 'c', text: 'Null Instruction Cache',      isCorrect: false },
      { id: 'd', text: 'Network Integrity Controller', isCorrect: false },
    ],
  },

  // ── Telecom ──────────────────────────────────────────────────────────
  {
    topicId: 'telecom',
    questionText: 'What does DNS stand for?',
    answers: [
      { id: 'a', text: 'Dynamic Network Switch',  isCorrect: false },
      { id: 'b', text: 'Domain Name System',      isCorrect: true  },
      { id: 'c', text: 'Data Node Service',       isCorrect: false },
      { id: 'd', text: 'Distributed Name Server', isCorrect: false },
    ],
  },
  {
    topicId: 'telecom',
    questionText: 'What does MIMO stand for in wireless communications?',
    answers: [
      { id: 'a', text: 'Minimum Input Maximum Output', isCorrect: false },
      { id: 'b', text: 'Multiple Input Multiple Output', isCorrect: true  },
      { id: 'c', text: 'Modulated Interference Mitigation Option', isCorrect: false },
      { id: 'd', text: 'Multi-band Integrated Module Operation', isCorrect: false },
    ],
  },
  {
    topicId: 'telecom',
    questionText: 'Which OSI layer handles end-to-end reliable data delivery?',
    answers: [
      { id: 'a', text: 'Network Layer',     isCorrect: false },
      { id: 'b', text: 'Data Link Layer',   isCorrect: false },
      { id: 'c', text: 'Transport Layer',   isCorrect: true  },
      { id: 'd', text: 'Session Layer',     isCorrect: false },
    ],
  },
  {
    topicId: 'telecom',
    questionText: 'What is the maximum theoretical speed of USB 3.0?',
    answers: [
      { id: 'a', text: '480 Mbps', isCorrect: false },
      { id: 'b', text: '5 Gbps',   isCorrect: true  },
      { id: 'c', text: '10 Gbps',  isCorrect: false },
      { id: 'd', text: '1 Gbps',   isCorrect: false },
    ],
  },
  {
    topicId: 'telecom',
    questionText: 'What does ISP stand for?',
    answers: [
      { id: 'a', text: 'Integrated Signal Processor',  isCorrect: false },
      { id: 'b', text: 'Internet Service Provider',    isCorrect: true  },
      { id: 'c', text: 'Internal Switching Protocol',  isCorrect: false },
      { id: 'd', text: 'IP Subnet Prefix',             isCorrect: false },
    ],
  },
];

async function patch() {
  console.log(`Adding ${questions.length} new questions...`);
  for (const q of questions) {
    await db.collection('questions').add(q);
    console.log(`  ✓ "${q.questionText}"`);
  }
  console.log('\nDone. 35 questions added.');
  process.exit(0);
}

patch().catch(err => { console.error(err); process.exit(1); });
