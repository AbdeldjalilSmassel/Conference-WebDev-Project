<?php
/**
 * ============================================================================
 * STEP 1: SQLite Database Connection & Auto-Setup (backend/config/db.php)
 * ============================================================================
 * Just like in Chapter 5 Part 2, we use PDO (PHP Data Objects) to talk to our
 * database safely with prepared statements.
 *
 * Because we use SQLite, the entire database is stored in one local file:
 *   backend/database.sqlite
 *
 * The first time any PHP file calls getDB(), this script automatically creates
 * all tables and inserts starter data so the website works immediately.
 */

function getDB()
{
    // "static" keeps the same connection alive during a single request
    static $pdo = null;

    if ($pdo !== null) {
        return $pdo;
    }

    $dbPath = __DIR__ . '/../database.sqlite';

    try {
        // Connect to SQLite using PDO (same PDO syntax as MySQL, just "sqlite:" instead of "mysql:")
        $pdo = new PDO(
            'sqlite:' . $dbPath,
            null,
            null,
            [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION, // Show clear SQL errors
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,       // Return associative arrays
            ]
        );

        // Enforce foreign keys in SQLite
        $pdo->exec('PRAGMA foreign_keys = ON;');

        // Ensure SQLite file is writable by both Apache (www-data) and CLI tools
        @chmod($dbPath, 0666);

        // Make sure tables and starter data exist
        initDatabase($pdo);

        return $pdo;
    } catch (PDOException $e) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'success' => false,
            'message' => 'Database connection failed: ' . $e->getMessage()
        ]);
        exit;
    }
}

/**
 * Creates all database tables if they do not exist yet, and seeds starter data
 * if the database is brand new.
 */
function initDatabase($pdo)
{
    // 1. Organizers table (used for both Organizer Panel login AND the Organizing Team list)
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS organizers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE,
            password_hash TEXT,
            role TEXT NOT NULL DEFAULT 'Organizer',
            institution TEXT NOT NULL DEFAULT 'University of Constantine',
            photo TEXT DEFAULT '',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
    ");

    // 2. Conference Info table (always stores 1 row with id = 1)
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS conference_info (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            name TEXT NOT NULL,
            title_main TEXT NOT NULL,
            theme TEXT NOT NULL,
            description TEXT NOT NULL,
            objectives TEXT NOT NULL,
            start_date TEXT NOT NULL,
            end_date TEXT NOT NULL,
            venue TEXT NOT NULL,
            address TEXT NOT NULL,
            latitude TEXT DEFAULT '',
            longitude TEXT DEFAULT '',
            capacity INTEGER NOT NULL DEFAULT 500,
            target_audience TEXT NOT NULL,
            topics TEXT NOT NULL
        );
    ");

    // 3. Speakers table
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS speakers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            title TEXT DEFAULT 'Keynote Speaker',
            topic TEXT NOT NULL,
            biography TEXT NOT NULL,
            photo TEXT DEFAULT ''
        );
    ");

    // 4. Program Sessions table (links to speakers via foreign key)
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            day_number INTEGER NOT NULL DEFAULT 1,
            date TEXT NOT NULL,
            time_start TEXT NOT NULL,
            time_end TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT DEFAULT '',
            speaker_id INTEGER DEFAULT NULL,
            room TEXT NOT NULL,
            FOREIGN KEY (speaker_id) REFERENCES speakers(id) ON DELETE SET NULL
        );
    ");

    // 5. Registrations table
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS registrations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            first_name TEXT NOT NULL,
            last_name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            phone TEXT NOT NULL,
            organization TEXT NOT NULL,
            category TEXT NOT NULL CHECK (category IN ('Student', 'Professional', 'Academic')),
            desired_sessions TEXT DEFAULT '',
            certificate_path TEXT DEFAULT '',
            status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Confirmed', 'Rejected', 'Waitlist')),
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
    ");

    // 6. Contact Messages table
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS contact_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            subject TEXT NOT NULL,
            message TEXT NOT NULL,
            is_read INTEGER NOT NULL DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );
    ");

    // Idempotent schema migration for existing SQLite files missing `is_read`
    $cmCols = $pdo->query("PRAGMA table_info(contact_messages)")->fetchAll();
    $hasIsRead = false;
    foreach ($cmCols as $col) {
        if (isset($col['name']) && $col['name'] === 'is_read') {
            $hasIsRead = true;
            break;
        }
    }
    if (!$hasIsRead) {
        $pdo->exec("ALTER TABLE contact_messages ADD COLUMN is_read INTEGER NOT NULL DEFAULT 0");
    }

    // 7. FAQ table
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS faqs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            question TEXT NOT NULL,
            answer TEXT NOT NULL
        );
    ");

    // Seed starter data only if conference_info is empty (first run)
    $count = $pdo->query("SELECT COUNT(*) FROM conference_info")->fetchColumn();
    if ((int) $count === 0) {
        seedStarterData($pdo);
    }
}

/**
 * Inserts default INNOVEX 2026 data so every page works immediately out of the box.
 */
function seedStarterData($pdo)
{
    // Default Organizer Login: admin@innovex.com / admin123
    $adminStmt = $pdo->prepare("
        INSERT INTO organizers (name, email, password_hash, role, institution)
        VALUES (:name, :email, :password_hash, :role, :institution)
    ");
    $adminStmt->execute([
        'name'          => 'Amel Benali',
        'email'         => 'admin@innovex.com',
        'password_hash' => password_hash('admin123', PASSWORD_DEFAULT),
        'role'          => 'Conference Chair',
        'institution'   => 'University of Constantine 2',
    ]);
    $adminStmt->execute([
        'name'          => 'Karim Bensaid',
        'email'         => 'karim@innovex.com',
        'password_hash' => password_hash('admin123', PASSWORD_DEFAULT),
        'role'          => 'Program Coordinator',
        'institution'   => 'University of Constantine 2',
    ]);

    // Default Conference Info
    $confStmt = $pdo->prepare("
        INSERT INTO conference_info (
            id, name, title_main, theme, description, objectives,
            start_date, end_date, venue, address, latitude, longitude,
            capacity, target_audience, topics
        ) VALUES (
            1, :name, :title_main, :theme, :description, :objectives,
            :start_date, :end_date, :venue, :address, :latitude, :longitude,
            :capacity, :target_audience, :topics
        )
    ");
    $confStmt->execute([
        'name'            => 'INNOVEX 2026',
        'title_main'      => 'Build Your Future With',
        'theme'           => 'Technology & Innovation',
        'description'     => 'Step Into A World Of Innovation Where Bold Ideas Meet Emerging Technologies. Discover New Perspectives And Be Part Of The Future Being Built Today.',
        'objectives'      => json_encode([
            'Promote technological innovation and scientific collaboration',
            'Connect students, researchers, and industry professionals',
            'Explore emerging trends in AI, Cybersecurity, and Smart Systems'
        ]),
        'start_date'      => '2026-12-26',
        'end_date'        => '2026-12-28',
        'venue'           => 'Zenith',
        'address'         => 'Zenith Hall, Constantine, Algeria',
        'latitude'        => '36.3650',
        'longitude'       => '6.6147',
        'capacity'        => 500,
        'target_audience' => 'Students, researchers, engineers, and technology professionals',
        'topics'          => 'AI & Machine Learning, Cybersecurity, IoT & Smart Cities, Web3 & Cloud Computing',
    ]);

    // Default Speakers (save inserted IDs so sessions link cleanly via speaker_id)
    $speakerStmt = $pdo->prepare("
        INSERT INTO speakers (name, title, topic, biography)
        VALUES (:name, :title, :topic, :biography)
    ");
    $speakers = [
        ['Dr. Adam Carter', 'AI & Innovation Researcher', 'The Next Era of AI', 'Researcher focusing on generative AI systems and their real-world applications in science and engineering.'],
        ['Prof. Nadia Khelifi', 'Cybersecurity Lead', 'Securing Modern Web & Cloud Systems', 'Professor of computer security with 15 years of experience in cryptography and resilient infrastructure.'],
        ['Youssef Mansouri', 'IoT Systems Architect', 'IoT & Smart Cities in North Africa', 'Lead architect designing connected sensor networks and energy-efficient smart urban solutions.'],
    ];
    $speakerIds = [];
    foreach ($speakers as $s) {
        $speakerStmt->execute([
            'name'      => $s[0],
            'title'     => $s[1],
            'topic'     => $s[2],
            'biography' => $s[3],
        ]);
        $speakerIds[$s[0]] = (int) $pdo->lastInsertId();
    }

    // Default Sessions (across 3 days)
    $sessionStmt = $pdo->prepare("
        INSERT INTO sessions (day_number, date, time_start, time_end, title, description, speaker_id, room)
        VALUES (:day_number, :date, :time_start, :time_end, :title, :description, :speaker_id, :room)
    ");
    $sessions = [
        [1, '2026-12-26', '09:00', '10:30', 'Opening Keynote: The Next Era of AI', 'Explore how artificial intelligence is evolving and what it means for research and industry.', $speakerIds['Dr. Adam Carter'], 'Main Hall'],
        [1, '2026-12-26', '11:00', '12:30', 'Securing Modern Web & Cloud Systems', 'Hands-on overview of common web threats and practical defensive architectures.', $speakerIds['Prof. Nadia Khelifi'], 'Room A'],
        [2, '2026-12-27', '09:30', '11:00', 'IoT & Smart Cities Workshop', 'Building real-time telemetry dashboards with low-power sensors and cloud APIs.', $speakerIds['Youssef Mansouri'], 'Room B'],
        [3, '2026-12-28', '14:00', '15:30', 'Closing Panel & Innovation Awards', 'Final discussion with all speakers and awards for the best student projects.', $speakerIds['Dr. Adam Carter'], 'Main Hall'],
    ];
    foreach ($sessions as $ses) {
        $sessionStmt->execute([
            'day_number'  => $ses[0],
            'date'        => $ses[1],
            'time_start'  => $ses[2],
            'time_end'    => $ses[3],
            'title'       => $ses[4],
            'description' => $ses[5],
            'speaker_id'  => $ses[6],
            'room'        => $ses[7],
        ]);
    }

    // Default Sample Registrations
    $regStmt = $pdo->prepare("
        INSERT INTO registrations (first_name, last_name, email, phone, organization, category, desired_sessions, status)
        VALUES (:first_name, :last_name, :email, :phone, :organization, :category, :desired_sessions, :status)
    ");
    $regStmt->execute([
        'first_name'       => 'Ahmed',
        'last_name'        => 'Benamar',
        'email'            => 'ahmed.benamar@example.com',
        'phone'            => '+213 555 111 222',
        'organization'     => 'University of Constantine 2',
        'category'         => 'Academic',
        'desired_sessions' => 'Opening Keynote: The Next Era of AI',
        'status'           => 'Confirmed',
    ]);
    $regStmt->execute([
        'first_name'       => 'Yasmine',
        'last_name'        => 'Boudiaf',
        'email'            => 'yasmine.boudiaf@example.com',
        'phone'            => '+213 555 333 444',
        'organization'     => 'University of Constantine 2',
        'category'         => 'Student',
        'desired_sessions' => 'Securing Modern Web & Cloud Systems, IoT & Smart Cities Workshop',
        'status'           => 'Pending',
    ]);

    // Default FAQs
    $faqStmt = $pdo->prepare("INSERT INTO faqs (question, answer) VALUES (:q, :a)");
    $faqs = [
        ['Is registration free for students?', 'Yes! University students can attend for free by uploading a valid enrollment certificate during registration.'],
        ['Can I cancel or update my registration?', 'Yes, simply send a message via the Contact form and an organizer will update or cancel your registration.'],
        ['How do I reach the Zenith Hall venue?', 'Zenith Hall is located in Constantine and is easily accessible by tramway, taxi, and dedicated conference shuttle buses.'],
        ['Are meals and coffee breaks included?', 'Coffee breaks and lunch are included for all confirmed attendees across all three days of the conference.'],
    ];
    foreach ($faqs as $f) {
        $faqStmt->execute(['q' => $f[0], 'a' => $f[1]]);
    }

    // Default Sample Contact Message
    $msgStmt = $pdo->prepare("
        INSERT INTO contact_messages (name, email, subject, message)
        VALUES (:name, :email, :subject, :message)
    ");
    $msgStmt->execute([
        'name'    => 'Sara Mansouri',
        'email'   => 'sara.mansouri@example.com',
        'subject' => 'Student certificate format',
        'message' => 'Hello, can I upload a clear photo of my student card as my enrollment certificate?',
    ]);
}
