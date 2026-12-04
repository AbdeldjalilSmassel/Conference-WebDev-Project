<?php
/**
 * ============================================================================
 * STEP 2: Organizer Model (backend/models/organizerModel.php)
 * ============================================================================
 * Handles ONLY database queries (PDO prepared statements) for the `organizers` table.
 * Never reads $_POST, $_SESSION, or sends JSON directly.
 */

require_once __DIR__ . '/../config/db.php';

/**
 * Finds an organizer account by email (case-insensitive).
 * Used during login to fetch the stored password_hash.
 */
function findOrganizerByEmail($email)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('
        SELECT id, name, email, password_hash, role, institution, photo
        FROM organizers
        WHERE LOWER(email) = LOWER(:email)
        LIMIT 1
    ');
    $stmt->execute(['email' => trim((string) $email)]);
    return $stmt->fetch();
}

/**
 * Finds an organizer profile by ID (never returns password_hash).
 * Used by check_auth.php to confirm the logged-in user still exists.
 */
function findOrganizerById($id)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('
        SELECT id, name, email, role, institution, photo
        FROM organizers
        WHERE id = :id
        LIMIT 1
    ');
    $stmt->execute(['id' => (int) $id]);
    return $stmt->fetch();
}
