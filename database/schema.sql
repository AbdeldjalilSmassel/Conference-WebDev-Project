-- ============================================================================
-- INNOVEX 2026 — SQLite Database Schema
-- Matches backend/config/db.php 1-to-1 (English table and column names)
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. Organizers (Admin accounts & Organizing Team presentation)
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

-- 2. General Conference Information (single-row configuration table)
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

-- 3. Speakers
CREATE TABLE IF NOT EXISTS speakers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    title TEXT DEFAULT 'Keynote Speaker',
    topic TEXT NOT NULL,
    biography TEXT NOT NULL,
    photo TEXT DEFAULT ''
);

-- 4. Conference Program / Sessions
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

-- 5. Participant Registrations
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

-- 6. Contact Messages
CREATE TABLE IF NOT EXISTS contact_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 7. Frequently Asked Questions (FAQ)
CREATE TABLE IF NOT EXISTS faqs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    question TEXT NOT NULL,
    answer TEXT NOT NULL
);
