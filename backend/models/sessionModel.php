<?php
/**
 * ============================================================================
 * STEP 4: Session Model (backend/models/sessionModel.php)
 * ============================================================================
 * Handles ONLY SQL/PDO queries for the `sessions` table.
 * All SELECT queries use LEFT JOIN with `speakers` via `speaker_id` so speaker
 * names, titles, and photos stay automatically in sync.
 */

require_once __DIR__ . '/../config/db.php';

/**
 * Returns all sessions with their linked speaker info, ordered by day & time.
 */
function getAllSessionsWithSpeakers()
{
    $pdo = getDB();
    $stmt = $pdo->query('
        SELECT
            s.id,
            s.day_number,
            s.date,
            s.time_start,
            s.time_end,
            s.title,
            s.description,
            s.speaker_id,
            s.room,
            sp.name  AS speaker_name,
            sp.title AS speaker_title,
            sp.photo AS speaker_photo
        FROM sessions s
        LEFT JOIN speakers sp ON s.speaker_id = sp.id
        ORDER BY s.day_number ASC, s.date ASC, s.time_start ASC
    ');
    return $stmt->fetchAll();
}

/**
 * Returns all sessions for one day number (used by organizer programs.js).
 */
function getSessionsByDay($dayNumber)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('
        SELECT
            s.id,
            s.day_number,
            s.date,
            s.time_start,
            s.time_end,
            s.title,
            s.description,
            s.speaker_id,
            s.room,
            sp.name  AS speaker_name,
            sp.title AS speaker_title,
            sp.photo AS speaker_photo
        FROM sessions s
        LEFT JOIN speakers sp ON s.speaker_id = sp.id
        WHERE s.day_number = :day_number
        ORDER BY s.time_start ASC
    ');
    $stmt->execute(['day_number' => (int) $dayNumber]);
    return $stmt->fetchAll();
}

/**
 * Returns a single session by ID with joined speaker info.
 */
function getSessionById($id)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('
        SELECT
            s.id,
            s.day_number,
            s.date,
            s.time_start,
            s.time_end,
            s.title,
            s.description,
            s.speaker_id,
            s.room,
            sp.name  AS speaker_name,
            sp.title AS speaker_title,
            sp.photo AS speaker_photo
        FROM sessions s
        LEFT JOIN speakers sp ON s.speaker_id = sp.id
        WHERE s.id = :id
        LIMIT 1
    ');
    $stmt->execute(['id' => (int) $id]);
    return $stmt->fetch();
}

/**
 * Returns distinct room names currently stored in `sessions`.
 */
function getDistinctRooms()
{
    $pdo = getDB();
    $stmt = $pdo->query("SELECT DISTINCT room FROM sessions WHERE room <> '' ORDER BY room ASC");
    return $stmt->fetchAll(PDO::FETCH_COLUMN);
}

/**
 * Inserts a new session and returns the new ID.
 */
function createSession($fields)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('
        INSERT INTO sessions (day_number, date, time_start, time_end, title, description, speaker_id, room)
        VALUES (:day_number, :date, :time_start, :time_end, :title, :description, :speaker_id, :room)
    ');
    $stmt->execute([
        'day_number'  => (int) $fields['day_number'],
        'date'        => $fields['date'],
        'time_start'  => $fields['time_start'],
        'time_end'    => $fields['time_end'],
        'title'       => $fields['title'],
        'description' => $fields['description'],
        'speaker_id'  => $fields['speaker_id'],
        'room'        => $fields['room'],
    ]);
    return (int) $pdo->lastInsertId();
}

/**
 * Updates an existing session by ID.
 */
function updateSession($id, $fields)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('
        UPDATE sessions
        SET
            day_number  = :day_number,
            date        = :date,
            time_start  = :time_start,
            time_end    = :time_end,
            title       = :title,
            description = :description,
            speaker_id  = :speaker_id,
            room        = :room
        WHERE id = :id
    ');
    return $stmt->execute([
        'id'          => (int) $id,
        'day_number'  => (int) $fields['day_number'],
        'date'        => $fields['date'],
        'time_start'  => $fields['time_start'],
        'time_end'    => $fields['time_end'],
        'title'       => $fields['title'],
        'description' => $fields['description'],
        'speaker_id'  => $fields['speaker_id'],
        'room'        => $fields['room'],
    ]);
}

/**
 * Deletes a session by ID.
 */
function deleteSession($id)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('DELETE FROM sessions WHERE id = :id');
    return $stmt->execute(['id' => (int) $id]);
}
