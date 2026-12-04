<?php
/**
 * ============================================================================
 * STEP 4: Speaker Model (backend/models/speakerModel.php)
 * ============================================================================
 * Handles ONLY SQL/PDO queries for the `speakers` table.
 */

require_once __DIR__ . '/../config/db.php';

/**
 * Returns all speakers ordered by ID.
 */
function getAllSpeakers()
{
    $pdo = getDB();
    $stmt = $pdo->query('
        SELECT id, name, title, topic, biography, photo
        FROM speakers
        ORDER BY id ASC
    ');
    return $stmt->fetchAll();
}

/**
 * Fetches one speaker by ID.
 */
function getSpeakerById($id)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('
        SELECT id, name, title, topic, biography, photo
        FROM speakers
        WHERE id = :id
        LIMIT 1
    ');
    $stmt->execute(['id' => (int) $id]);
    return $stmt->fetch();
}

/**
 * Finds a speaker by name (used when linking a session to speaker_id).
 */
function findSpeakerByName($name)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('
        SELECT id, name
        FROM speakers
        WHERE LOWER(name) = LOWER(:name)
        LIMIT 1
    ');
    $stmt->execute(['name' => trim((string) $name)]);
    return $stmt->fetch();
}

/**
 * Inserts a new speaker and returns the generated ID.
 */
function createSpeaker($name, $title, $topic, $biography, $photo = '')
{
    $pdo = getDB();
    $stmt = $pdo->prepare('
        INSERT INTO speakers (name, title, topic, biography, photo)
        VALUES (:name, :title, :topic, :biography, :photo)
    ');
    $stmt->execute([
        'name'      => $name,
        'title'     => $title,
        'topic'     => $topic,
        'biography' => $biography,
        'photo'     => $photo,
    ]);
    return (int) $pdo->lastInsertId();
}

/**
 * Updates an existing speaker.
 * Only replaces `photo` when a new photo was uploaded ($photo !== null).
 */
function updateSpeaker($id, $name, $title, $topic, $biography, $photo = null)
{
    $pdo = getDB();

    if ($photo !== null) {
        $stmt = $pdo->prepare('
            UPDATE speakers
            SET name = :name, title = :title, topic = :topic, biography = :biography, photo = :photo
            WHERE id = :id
        ');
        return $stmt->execute([
            'id'        => (int) $id,
            'name'      => $name,
            'title'     => $title,
            'topic'     => $topic,
            'biography' => $biography,
            'photo'     => $photo,
        ]);
    }

    $stmt = $pdo->prepare('
        UPDATE speakers
        SET name = :name, title = :title, topic = :topic, biography = :biography
        WHERE id = :id
    ');
    return $stmt->execute([
        'id'        => (int) $id,
        'name'      => $name,
        'title'     => $title,
        'topic'     => $topic,
        'biography' => $biography,
    ]);
}

/**
 * Deletes a speaker by ID.
 * Any linked sessions automatically keep working with speaker_id = NULL (ON DELETE SET NULL).
 */
function deleteSpeaker($id)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('DELETE FROM speakers WHERE id = :id');
    return $stmt->execute(['id' => (int) $id]);
}
