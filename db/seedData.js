import bcrypt from 'bcryptjs';
import { signQrToken, generateCertificateCode } from '../utils/qr.js';

function offsetDate(daysFromNow) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

function offsetDateTime(daysFromNow, hours = 18, minutes = 0) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromNow);
  d.setUTCHours(hours, minutes, 0, 0);
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

export async function seedDatabase(conn) {
  console.log('Seeding departments...');
  const departments = [
    {
      code: 'CSE',
      name: 'Computer Science & Engineering',
      description: 'Software engineering, algorithms, cloud systems, and hackathons.',
      hod_name: 'Dr. Vikram Deshmukh',
      accent_color: '#4F46E5',
    },
    {
      code: 'AIDS',
      name: 'Artificial Intelligence & Data Science',
      description: 'Machine learning, generative AI, NLP, and data analytics labs.',
      hod_name: 'Dr. Meera Krishnan',
      accent_color: '#7C3AED',
    },
    {
      code: 'ECE',
      name: 'Electronics & Communication',
      description: 'Embedded systems, IoT networks, VLSI design, and signal processing.',
      hod_name: 'Dr. Arvind Subramanian',
      accent_color: '#0EA5E9',
    },
    {
      code: 'MECH',
      name: 'Mechanical Engineering',
      description: 'Robotics, CAD modeling, autonomous vehicles, and prototyping.',
      hod_name: 'Dr. Sanjay Kulkarni',
      accent_color: '#F59E0B',
    },
    {
      code: 'IT',
      name: 'Information Technology',
      description: 'Cybersecurity, DevOps, full-stack development, and web engineering.',
      hod_name: 'Dr. Kavitha Rao',
      accent_color: '#10B981',
    },
    {
      code: 'EEE',
      name: 'Electrical & Electronics',
      description: 'Smart grids, EV powertrains, renewable energy, and automation.',
      hod_name: 'Dr. Prakash Menon',
      accent_color: '#EC4899',
    },
  ];

  const isSqlite = conn.dialect === 'sqlite';

  const deptIdByCode = {};
  for (const dept of departments) {
    if (isSqlite) {
      await conn.execute(
        `INSERT INTO departments (code, name, description, hod_name, accent_color)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(code) DO UPDATE SET
           name = excluded.name,
           description = excluded.description,
           hod_name = excluded.hod_name,
           accent_color = excluded.accent_color`,
        [dept.code, dept.name, dept.description, dept.hod_name, dept.accent_color]
      );
    } else {
      await conn.execute(
        `INSERT INTO departments (code, name, description, hod_name, accent_color)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           description = VALUES(description),
           hod_name = VALUES(hod_name),
           accent_color = VALUES(accent_color)`,
        [dept.code, dept.name, dept.description, dept.hod_name, dept.accent_color]
      );
    }
    const [rows] = await conn.execute('SELECT id FROM departments WHERE code = ? LIMIT 1', [
      dept.code,
    ]);
    deptIdByCode[dept.code] = rows[0].id;
  }

  console.log('Seeding users (admin, coordinators, students)...');
  const adminHash = await bcrypt.hash('Admin@123', 10);
  const coordHash = await bcrypt.hash('Coord@123', 10);
  const studentHash = await bcrypt.hash('Student@123', 10);

  const users = [
    {
      full_name: 'Dr. Rajeshwari Nair',
      email: 'admin@campusconnect.edu',
      password_hash: adminHash,
      role: 'admin',
      department_id: null,
      roll_number: 'ADM-001',
      year_of_study: null,
      phone: '9845000001',
    },
    {
      full_name: 'Prof. Ananya Sharma',
      email: 'cse.coordinator@campusconnect.edu',
      password_hash: coordHash,
      role: 'coordinator',
      department_id: deptIdByCode.CSE,
      roll_number: 'FAC-CSE-01',
      year_of_study: null,
      phone: '9845000101',
    },
    {
      full_name: 'Prof. Rohan Verma',
      email: 'aids.coordinator@campusconnect.edu',
      password_hash: coordHash,
      role: 'coordinator',
      department_id: deptIdByCode.AIDS,
      roll_number: 'FAC-AIDS-01',
      year_of_study: null,
      phone: '9845000102',
    },
    {
      full_name: 'Prof. Deepika Iyer',
      email: 'ece.coordinator@campusconnect.edu',
      password_hash: coordHash,
      role: 'coordinator',
      department_id: deptIdByCode.ECE,
      roll_number: 'FAC-ECE-01',
      year_of_study: null,
      phone: '9845000103',
    },
    {
      full_name: 'Prof. Karthik Hegde',
      email: 'mech.coordinator@campusconnect.edu',
      password_hash: coordHash,
      role: 'coordinator',
      department_id: deptIdByCode.MECH,
      roll_number: 'FAC-MECH-01',
      year_of_study: null,
      phone: '9845000104',
    },
    {
      full_name: 'Prof. Sneha Patil',
      email: 'it.coordinator@campusconnect.edu',
      password_hash: coordHash,
      role: 'coordinator',
      department_id: deptIdByCode.IT,
      roll_number: 'FAC-IT-01',
      year_of_study: null,
      phone: '9845000105',
    },
    // Students
    {
      full_name: 'Aarav Patel',
      email: 'student@campusconnect.edu',
      password_hash: studentHash,
      role: 'student',
      department_id: deptIdByCode.CSE,
      roll_number: '23CS042',
      year_of_study: 3,
      phone: '9876543210',
    },
    {
      full_name: 'Priya Menon',
      email: 'priya.menon@campusconnect.edu',
      password_hash: studentHash,
      role: 'student',
      department_id: deptIdByCode.AIDS,
      roll_number: '23AD018',
      year_of_study: 3,
      phone: '9876543211',
    },
    {
      full_name: 'Siddharth Rao',
      email: 'siddharth.rao@campusconnect.edu',
      password_hash: studentHash,
      role: 'student',
      department_id: deptIdByCode.ECE,
      roll_number: '24EC027',
      year_of_study: 2,
      phone: '9876543212',
    },
    {
      full_name: 'Nisha Kulkarni',
      email: 'nisha.k@campusconnect.edu',
      password_hash: studentHash,
      role: 'student',
      department_id: deptIdByCode.IT,
      roll_number: '22IT011',
      year_of_study: 4,
      phone: '9876543213',
    },
    {
      full_name: 'Aditya Joshi',
      email: 'aditya.joshi@campusconnect.edu',
      password_hash: studentHash,
      role: 'student',
      department_id: deptIdByCode.MECH,
      roll_number: '24ME009',
      year_of_study: 2,
      phone: '9876543214',
    },
  ];

  const userIdByEmail = {};
  for (const u of users) {
    if (isSqlite) {
      await conn.execute(
        `INSERT INTO users (full_name, email, password_hash, role, department_id, roll_number, year_of_study, phone)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(email) DO UPDATE SET
           full_name = excluded.full_name,
           role = excluded.role,
           department_id = excluded.department_id`,
        [u.full_name, u.email, u.password_hash, u.role, u.department_id, u.roll_number, u.year_of_study, u.phone]
      );
    } else {
      await conn.execute(
        `INSERT INTO users (full_name, email, password_hash, role, department_id, roll_number, year_of_study, phone)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           full_name = VALUES(full_name),
           role = VALUES(role),
           department_id = VALUES(department_id)`,
        [u.full_name, u.email, u.password_hash, u.role, u.department_id, u.roll_number, u.year_of_study, u.phone]
      );
    }
    const [rows] = await conn.execute('SELECT id FROM users WHERE email = ? LIMIT 1', [u.email]);
    userIdByEmail[u.email] = rows[0].id;
  }

  console.log('Seeding technical events...');
  const events = [
    {
      title: 'HackAura 2026: 24-Hour Campus Hackathon',
      slug: 'hackaura-2026-hackathon',
      summary: 'Build full-stack AI, sustainability, or campus-tech prototypes in 24 hours with mentorship and ₹1,00,000 in prizes.',
      description:
        'HackAura 2026 is our flagship 24-hour inter-department hackathon hosted by the Department of Computer Science & Engineering. Teams of 2–4 students will ideate, prototype, and pitch real-world software solutions across Smart Campus, FinTech, HealthTech, and Developer Tools tracks. Mentors from leading tech companies will conduct midnight code reviews and architecture clinics. Dinner, snacks, Wi-Fi pods, and verified participation certificates are included for all checked-in participants.',
      department_id: deptIdByCode.CSE,
      coordinator_id: userIdByEmail['cse.coordinator@campusconnect.edu'],
      category: 'Hackathon',
      venue: 'Main Innovation Auditorium & Block A Labs',
      mode: 'Offline',
      event_date: offsetDate(12),
      start_time: '09:00:00',
      end_time: '17:00:00',
      registration_open_date: offsetDateTime(-5, 9, 0),
      registration_deadline: offsetDateTime(10, 23, 59),
      max_capacity: 120,
      entry_fee: 0,
      prize_pool: '₹1,00,000',
      team_size: '2–4 Members',
      banner_theme: 'indigo',
      registration_instructions:
        'Register each team member individually with the same Team Name. Bring your college ID card, laptop, charger, and your CampusConnect QR pass for morning check-in at 8:30 AM.',
      highlights_json: JSON.stringify([
        '24-hour non-stop coding with industry mentors',
        'Top 3 teams earn incubation credits & cash awards',
        'Swag kits & verified digital certificates',
        'Live demo showcase before jury panel',
      ]),
      rules_json: JSON.stringify([
        'Carry your valid college ID card and CampusConnect QR pass.',
        'All code must be committed during the hackathon window.',
        'Open-source libraries and APIs are allowed with attribution.',
        'At least 1 check-in scan is mandatory for certificate eligibility.',
      ]),
      approval_status: 'approved',
      event_status: 'upcoming',
      is_featured: 1,
      certificate_prefix: 'HA26',
    },
    {
      title: 'Generative AI & RAG Systems Bootcamp',
      slug: 'generative-ai-rag-bootcamp',
      summary: 'Hands-on workshop building production Retrieval-Augmented Generation apps using vector databases and evaluation suites.',
      description:
        'Go beyond simple prompts in this full-day intensive workshop organized by the AI & Data Science department. Participants will implement document ingestion pipelines, semantic embeddings, hybrid search, citation grounding, and hallucination checks from scratch. Bring a laptop with Python 3.11+ or Node.js 20+ installed.',
      department_id: deptIdByCode.AIDS,
      coordinator_id: userIdByEmail['aids.coordinator@campusconnect.edu'],
      category: 'AI & Data Science',
      venue: 'AI Research Lab 302, Turing Block',
      mode: 'Offline',
      event_date: offsetDate(6),
      start_time: '10:00:00',
      end_time: '16:30:00',
      registration_open_date: offsetDateTime(-4, 9, 0),
      registration_deadline: offsetDateTime(5, 18, 0),
      max_capacity: 80,
      entry_fee: 100,
      prize_pool: '₹15,000 Best Lab Demo',
      team_size: 'Individual',
      banner_theme: 'violet',
      registration_instructions:
        'Install Python 3.11+ or Node.js 20+ and VS Code before arriving. Lab seats are allocated on a first-come, first-served basis after QR check-in.',
      highlights_json: JSON.stringify([
        'Build & deploy a live campus Q&A assistant',
        'Hands-on prompt evaluation & latency profiling',
        'Starter GitHub repository & dataset access',
        'Faculty-signed merit certificate for top projects',
      ]),
      rules_json: JSON.stringify([
        'Bring your own laptop and charger.',
        'Pre-event setup checklist will be emailed 24 hours prior.',
        'QR attendance scan required at morning and afternoon sessions.',
      ]),
      approval_status: 'approved',
      event_status: 'upcoming',
      is_featured: 1,
      certificate_prefix: 'RAG26',
    },
    {
      title: 'AlgoRush Collegiate Coding Contest',
      slug: 'algorush-coding-contest',
      summary: 'Fast-paced 3-hour competitive programming showdown featuring graph, DP, and greedy challenges.',
      description:
        'Sharpen your data structures and algorithmic problem-solving skills under contest pressure. AlgoRush runs on an automated judging platform with real-time leaderboards and editorial walkthroughs right after the timer hits zero. Open to all undergraduate years with separate Rookie and Open divisions.',
      department_id: deptIdByCode.CSE,
      coordinator_id: userIdByEmail['cse.coordinator@campusconnect.edu'],
      category: 'Coding Contest',
      venue: 'Computing Center Hall 1 & 2',
      mode: 'Offline',
      event_date: offsetDate(18),
      start_time: '14:00:00',
      end_time: '17:00:00',
      registration_deadline: offsetDateTime(17, 12, 0),
      max_capacity: 150,
      entry_fee: 0,
      prize_pool: '₹30,000',
      team_size: 'Individual',
      banner_theme: 'sky',
      highlights_json: JSON.stringify([
        '8 curated algorithmic problems from easy to hard',
        'Live leaderboard & editorial debrief session',
        'Internship referral vouchers for top 5 coders',
      ]),
      rules_json: JSON.stringify([
        'Languages allowed: C++, Java, Python 3, JavaScript.',
        'Plagiarism detection is strictly enforced.',
        'No external AI coding assistants permitted during contest.',
      ]),
      approval_status: 'approved',
      event_status: 'upcoming',
      is_featured: 1,
      certificate_prefix: 'AR26',
    },
    {
      title: 'Embedded IoT & Smart Campus Lab',
      slug: 'embedded-iot-smart-campus-lab',
      summary: 'Wire ESP32 microcontrollers, MQTT telemetry, and real-time dashboards to monitor campus energy and air quality.',
      description:
        'An immersive hardware-plus-cloud workshop by the Department of Electronics & Communication. Sensor kits will be provided to each pair of students so you can leave with a working end-to-end telemetry prototype connected to a live MQTT broker.',
      department_id: deptIdByCode.ECE,
      coordinator_id: userIdByEmail['ece.coordinator@campusconnect.edu'],
      category: 'Workshop',
      venue: 'ECE Microprocessor Lab, Block C',
      mode: 'Offline',
      event_date: offsetDate(9),
      start_time: '09:30:00',
      end_time: '15:30:00',
      registration_deadline: offsetDateTime(8, 17, 0),
      max_capacity: 60,
      entry_fee: 150,
      prize_pool: 'Best IoT Node Award',
      team_size: '2 Members',
      banner_theme: 'emerald',
      highlights_json: JSON.stringify([
        'ESP32 & environmental sensor kits supplied in lab',
        'Live MQTT cloud ingestion & Grafana dashboard',
        'Circuit safety & PCB layout mini-clinic',
      ]),
      rules_json: JSON.stringify([
        'Handle provided development boards responsibly.',
        'One laptop required per team of two.',
      ]),
      approval_status: 'approved',
      event_status: 'upcoming',
      is_featured: 0,
      certificate_prefix: 'IOT26',
    },
    {
      title: 'RoboSprint: Autonomous Line & Maze Challenge',
      slug: 'robosprint-autonomous-maze',
      summary: 'Design, tune, and race autonomous wheeled bots through dynamic curves, intersections, and obstacle ramps.',
      description:
        'Hosted by the Robotics Club & Mechanical Engineering Department, RoboSprint challenges student teams to combine PID motor control, IR/ultrasonic sensing, and chassis agility. Test tracks open at 9:00 AM for calibration runs before the timed qualifiers.',
      department_id: deptIdByCode.MECH,
      coordinator_id: userIdByEmail['mech.coordinator@campusconnect.edu'],
      category: 'Robotics',
      venue: 'Central Quad Arena',
      mode: 'Offline',
      event_date: offsetDate(22),
      start_time: '09:00:00',
      end_time: '16:00:00',
      registration_deadline: offsetDateTime(20, 20, 0),
      max_capacity: 50,
      entry_fee: 200,
      prize_pool: '₹45,000',
      team_size: '2–4 Members',
      banner_theme: 'amber',
      highlights_json: JSON.stringify([
        'Custom wooden arena with dynamic ramp obstacles',
        'PID tuning guidance from senior robotics leads',
        'Trophies for Fastest Bot & Best Mechanical Design',
      ]),
      rules_json: JSON.stringify([
        'Bot dimensions must not exceed 25cm × 25cm × 20cm.',
        'Maximum operating voltage: 12V DC battery pack.',
        'Autonomous mode only—no wireless manual override.',
      ]),
      approval_status: 'approved',
      event_status: 'upcoming',
      is_featured: 1,
      certificate_prefix: 'RS26',
    },
    {
      title: 'CyberShield CTF: Capture The Flag',
      slug: 'cybershield-ctf-2026',
      summary: 'Exploit sandboxes, analyze packets, decode ciphers, and defend services in this jeopardy-style cybersecurity event.',
      description:
        'Dive into web security, reverse engineering, cryptography, forensics, and cloud misconfiguration challenges prepared by the Information Technology department security guild. Ideal for both curious beginners and seasoned bug-bounty hunters.',
      department_id: deptIdByCode.IT,
      coordinator_id: userIdByEmail['it.coordinator@campusconnect.edu'],
      category: 'Cybersecurity',
      venue: 'IT Seminar Hall & Hybrid VPN Arena',
      mode: 'Hybrid',
      event_date: offsetDate(15),
      start_time: '11:00:00',
      end_time: '17:00:00',
      registration_deadline: offsetDateTime(14, 18, 0),
      max_capacity: 100,
      entry_fee: 0,
      prize_pool: '₹25,000',
      team_size: '1–3 Members',
      banner_theme: 'rose',
      highlights_json: JSON.stringify([
        '25+ Jeopardy-style security challenges',
        'Dedicated isolated VPN target network',
        'Post-event live exploit write-up walkthrough',
      ]),
      rules_json: JSON.stringify([
        'Attack only designated CTF target infrastructure.',
        'Do not share flags or brute-force the scoreboard.',
      ]),
      approval_status: 'approved',
      event_status: 'upcoming',
      is_featured: 0,
      certificate_prefix: 'CS26',
    },
    {
      title: 'Cloud-Native Full-Stack Architecture Symposium',
      slug: 'cloud-native-architecture-symposium',
      summary: 'Industry talks and live demos covering Docker, Kubernetes scaling, observability, and distributed SQL patterns.',
      description:
        'Our completed flagship symposium brought together alumni architects and engineering managers to share practical lessons from operating high-throughput SaaS systems. Attendees explored zero-downtime migrations, OpenTelemetry tracing, and edge caching.',
      department_id: deptIdByCode.CSE,
      coordinator_id: userIdByEmail['cse.coordinator@campusconnect.edu'],
      category: 'Symposium',
      venue: 'Sir M. Visvesvaraya Auditorium',
      mode: 'Offline',
      event_date: offsetDate(-7),
      start_time: '10:00:00',
      end_time: '16:00:00',
      registration_deadline: offsetDateTime(-8, 18, 0),
      max_capacity: 180,
      entry_fee: 0,
      prize_pool: 'Networking & Certs',
      team_size: 'Individual',
      banner_theme: 'indigo',
      highlights_json: JSON.stringify([
        '4 keynote sessions by senior platform engineers',
        'Live Kubernetes chaos engineering demo',
        'Verified participation certificates issued',
      ]),
      rules_json: JSON.stringify([
        'Attendance scan completed at registration desk.',
      ]),
      approval_status: 'approved',
      event_status: 'completed',
      is_featured: 0,
      certificate_prefix: 'CN26',
    },
    {
      title: 'VisionAI Paper Presentation Colloquium',
      slug: 'visionai-paper-presentation',
      summary: 'Present undergraduate research in computer vision, edge inference, and medical imaging before a peer-review panel.',
      description:
        'A recently concluded academic forum hosted by AI & Data Science where 18 student teams presented IEEE-format research papers on real-time defect detection, sign language recognition, and lightweight transformer models.',
      department_id: deptIdByCode.AIDS,
      coordinator_id: userIdByEmail['aids.coordinator@campusconnect.edu'],
      category: 'Paper Presentation',
      venue: 'Turing Seminar Hall',
      mode: 'Offline',
      event_date: offsetDate(-3),
      start_time: '09:30:00',
      end_time: '14:30:00',
      registration_deadline: offsetDateTime(-5, 18, 0),
      max_capacity: 70,
      entry_fee: 0,
      prize_pool: '₹20,000 + Best Paper',
      team_size: '1–2 Members',
      banner_theme: 'violet',
      highlights_json: JSON.stringify([
        'Structured faculty peer review feedback',
        'Proceedings published on department portal',
        'Winner & participation PDF certificates available',
      ]),
      rules_json: JSON.stringify([
        '10-minute presentation followed by 5-minute Q&A.',
      ]),
      approval_status: 'approved',
      event_status: 'completed',
      is_featured: 0,
      certificate_prefix: 'VA26',
    },
    {
      title: 'EV Powertrain & Battery Diagnostics Workshop',
      slug: 'ev-powertrain-battery-diagnostics',
      summary: 'Explore BLDC motor controllers, CAN bus telemetry, and lithium-ion thermal safety protocols.',
      description:
        'Proposed upcoming workshop by the ECE & Mechanical joint cell awaiting final admin venue confirmation. Students will examine live BMS data logs and simulate regenerative braking profiles.',
      department_id: deptIdByCode.ECE,
      coordinator_id: userIdByEmail['ece.coordinator@campusconnect.edu'],
      category: 'Tech Talk',
      venue: 'E-Mobility Center, Block D',
      mode: 'Offline',
      event_date: offsetDate(28),
      start_time: '10:30:00',
      end_time: '15:00:00',
      registration_deadline: offsetDateTime(26, 18, 0),
      max_capacity: 60,
      entry_fee: 0,
      prize_pool: 'Lab Credits',
      team_size: 'Individual',
      banner_theme: 'sky',
      highlights_json: JSON.stringify([
        'Live BMS diagnostics bench walkthrough',
        'CAN bus message decoding demo',
      ]),
      rules_json: JSON.stringify(['Closed-toe footwear required inside lab.']),
      approval_status: 'pending',
      event_status: 'upcoming',
      is_featured: 0,
      certificate_prefix: 'EV26',
    },
  ];

  const eventIdBySlug = {};
  for (const ev of events) {
    const evParams = [
      ev.title,
      ev.slug,
      ev.summary,
      ev.description,
      ev.department_id,
      ev.coordinator_id,
      ev.category,
      ev.venue,
      ev.mode,
      ev.event_date,
      ev.start_time,
      ev.end_time,
      ev.registration_open_date || offsetDateTime(-10, 9, 0),
      ev.registration_deadline,
      ev.max_capacity,
      ev.entry_fee,
      ev.prize_pool,
      ev.team_size,
      ev.banner_theme,
      ev.registration_instructions || null,
      ev.highlights_json,
      ev.rules_json,
      ev.approval_status,
      ev.event_status,
      ev.is_featured,
      ev.certificate_prefix,
    ];
    if (isSqlite) {
      await conn.execute(
        `INSERT INTO events (
           title, slug, summary, description, department_id, coordinator_id,
           category, venue, mode, event_date, start_time, end_time,
           registration_open_date, registration_deadline, max_capacity, entry_fee, prize_pool, team_size,
           banner_theme, registration_instructions, highlights_json, rules_json, approval_status, event_status,
           is_featured, certificate_prefix
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(slug) DO UPDATE SET
           title = excluded.title,
           approval_status = excluded.approval_status,
           event_status = excluded.event_status`,
        evParams
      );
    } else {
      await conn.execute(
        `INSERT INTO events (
           title, slug, summary, description, department_id, coordinator_id,
           category, venue, mode, event_date, start_time, end_time,
           registration_open_date, registration_deadline, max_capacity, entry_fee, prize_pool, team_size,
           banner_theme, registration_instructions, highlights_json, rules_json, approval_status, event_status,
           is_featured, certificate_prefix
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           title = VALUES(title),
           approval_status = VALUES(approval_status),
           event_status = VALUES(event_status)`,
        evParams
      );
    }
    const [rows] = await conn.execute('SELECT id FROM events WHERE slug = ? LIMIT 1', [ev.slug]);
    eventIdBySlug[ev.slug] = rows[0].id;
  }

  console.log('Seeding registrations, attendance logs, and certificates...');
  const sampleRegs = [
    // Aarav (demo student)
    {
      slug: 'hackaura-2026-hackathon',
      email: 'student@campusconnect.edu',
      ticketCode: 'CC-CSE-101A2B',
      teamName: 'ByteBuilders',
      paymentStatus: 'free',
      attendance: 'absent',
      certType: null,
      scannerEmail: 'cse.coordinator@campusconnect.edu',
    },
    {
      slug: 'generative-ai-rag-bootcamp',
      email: 'student@campusconnect.edu',
      ticketCode: 'CC-AIDS-204C9E',
      teamName: null,
      paymentStatus: 'paid',
      attendance: 'absent',
      certType: null,
      scannerEmail: 'aids.coordinator@campusconnect.edu',
    },
    {
      slug: 'cloud-native-architecture-symposium',
      email: 'student@campusconnect.edu',
      ticketCode: 'CC-CSE-309F1D',
      teamName: null,
      paymentStatus: 'free',
      attendance: 'present',
      certType: 'participation',
      certCode: 'CN26-2026-AARAV01',
      scannerEmail: 'cse.coordinator@campusconnect.edu',
    },
    {
      slug: 'visionai-paper-presentation',
      email: 'student@campusconnect.edu',
      ticketCode: 'CC-AIDS-412B7A',
      teamName: 'NeuralPulse',
      paymentStatus: 'free',
      attendance: 'present',
      certType: 'merit',
      certCode: 'VA26-2026-AARAV02',
      scannerEmail: 'aids.coordinator@campusconnect.edu',
    },
    // Other students
    {
      slug: 'hackaura-2026-hackathon',
      email: 'priya.menon@campusconnect.edu',
      ticketCode: 'CC-CSE-112D4E',
      teamName: 'TensorSquad',
      paymentStatus: 'free',
      attendance: 'absent',
      certType: null,
      scannerEmail: 'cse.coordinator@campusconnect.edu',
    },
    {
      slug: 'generative-ai-rag-bootcamp',
      email: 'priya.menon@campusconnect.edu',
      ticketCode: 'CC-AIDS-218E3F',
      teamName: null,
      paymentStatus: 'paid',
      attendance: 'absent',
      certType: null,
      scannerEmail: 'aids.coordinator@campusconnect.edu',
    },
    {
      slug: 'cloud-native-architecture-symposium',
      email: 'priya.menon@campusconnect.edu',
      ticketCode: 'CC-CSE-318K8M',
      teamName: null,
      paymentStatus: 'free',
      attendance: 'present',
      certType: 'participation',
      certCode: 'CN26-2026-PRIYA01',
      scannerEmail: 'cse.coordinator@campusconnect.edu',
    },
    {
      slug: 'embedded-iot-smart-campus-lab',
      email: 'siddharth.rao@campusconnect.edu',
      ticketCode: 'CC-ECE-501R2P',
      teamName: 'PulseNodes',
      paymentStatus: 'paid',
      attendance: 'absent',
      certType: null,
      scannerEmail: 'ece.coordinator@campusconnect.edu',
    },
    {
      slug: 'cybershield-ctf-2026',
      email: 'nisha.k@campusconnect.edu',
      ticketCode: 'CC-IT-601W9Q',
      teamName: 'ZeroDayDivas',
      paymentStatus: 'free',
      attendance: 'absent',
      certType: null,
      scannerEmail: 'it.coordinator@campusconnect.edu',
    },
    {
      slug: 'robosprint-autonomous-maze',
      email: 'aditya.joshi@campusconnect.edu',
      ticketCode: 'CC-MECH-701Z5X',
      teamName: 'TorqueMasters',
      paymentStatus: 'paid',
      attendance: 'absent',
      certType: null,
      scannerEmail: 'mech.coordinator@campusconnect.edu',
    },
    {
      slug: 'cloud-native-architecture-symposium',
      email: 'nisha.k@campusconnect.edu',
      ticketCode: 'CC-CSE-329N4L',
      teamName: null,
      paymentStatus: 'free',
      attendance: 'present',
      certType: 'winner',
      certCode: 'CN26-2026-NISHA01',
      scannerEmail: 'cse.coordinator@campusconnect.edu',
    },
  ];

  for (const r of sampleRegs) {
    const eventId = eventIdBySlug[r.slug];
    const studentId = userIdByEmail[r.email];
    const scannerId = userIdByEmail[r.scannerEmail];
    if (!eventId || !studentId) continue;

    const qrToken = signQrToken({ eventId, studentId, ticketCode: r.ticketCode });
    const checkedInAt = r.attendance === 'present' ? offsetDateTime(-5, 10, 15) : null;

    const regParams = [
      eventId,
      studentId,
      r.ticketCode,
      qrToken,
      r.teamName,
      r.paymentStatus,
      r.attendance,
      checkedInAt,
      r.attendance === 'present' ? scannerId : null,
    ];
    if (isSqlite) {
      await conn.execute(
        `INSERT INTO registrations (
           event_id, student_id, ticket_code, qr_token, team_name,
           status, payment_status, attendance_status, checked_in_at, checked_in_by
         ) VALUES (?, ?, ?, ?, ?, 'confirmed', ?, ?, ?, ?)
         ON CONFLICT(event_id, student_id) DO UPDATE SET
           ticket_code = excluded.ticket_code,
           qr_token = excluded.qr_token`,
        regParams
      );
    } else {
      await conn.execute(
        `INSERT INTO registrations (
           event_id, student_id, ticket_code, qr_token, team_name,
           status, payment_status, attendance_status, checked_in_at, checked_in_by
         ) VALUES (?, ?, ?, ?, ?, 'confirmed', ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           ticket_code = VALUES(ticket_code),
           qr_token = VALUES(qr_token)`,
        regParams
      );
    }

    const [regRows] = await conn.execute(
      'SELECT id FROM registrations WHERE event_id = ? AND student_id = ? LIMIT 1',
      [eventId, studentId]
    );
    const registrationId = regRows[0].id;

    if (r.attendance === 'present') {
      const [existingLog] = await conn.execute(
        "SELECT id FROM attendance_logs WHERE registration_id = ? AND result = 'checked_in' LIMIT 1",
        [registrationId]
      );
      if (existingLog.length === 0) {
        await conn.execute(
          `INSERT INTO attendance_logs (registration_id, event_id, student_id, scanned_by, scan_method, result, notes)
           VALUES (?, ?, ?, ?, 'qr_camera', 'checked_in', 'Seeded verified check-in')`,
          [registrationId, eventId, studentId, scannerId]
        );
      }
    }

    if (r.certType) {
      const certCode = r.certCode || generateCertificateCode('CC');
      if (isSqlite) {
        await conn.execute(
          `INSERT INTO certificates (certificate_code, registration_id, event_id, student_id, issued_by, certificate_type)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(registration_id) DO UPDATE SET certificate_type = excluded.certificate_type`,
          [certCode, registrationId, eventId, studentId, scannerId, r.certType]
        );
      } else {
        await conn.execute(
          `INSERT INTO certificates (certificate_code, registration_id, event_id, student_id, issued_by, certificate_type)
           VALUES (?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE certificate_type = VALUES(certificate_type)`,
          [certCode, registrationId, eventId, studentId, scannerId, r.certType]
        );
      }
    }
  }

  console.log('Seed complete!');
  console.log('Demo Accounts:');
  console.log('  Admin       -> admin@campusconnect.edu / Admin@123');
  console.log('  Coordinator -> cse.coordinator@campusconnect.edu / Coord@123');
  console.log('  Student     -> student@campusconnect.edu / Student@123');
}
