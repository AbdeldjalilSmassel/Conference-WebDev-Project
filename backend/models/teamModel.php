<?php
/**
 * ============================================================================
 * STEP 3: Organizing Team Model (backend/models/teamModel.php)
 * ============================================================================
 * Handles ONLY SQL/PDO queries for the organizing team (`organizers` table).
 * Never returns sensitive columns (`password_hash`, `email`) in public team lists.
 */

require_once __DIR__ . '/../config/db.php';

/**
 * Returns all organizing team members for display and management.
 */
function getAllTeamMembers()
{
    $pdo = getDB();
    $stmt = $pdo->query('
        SELECT id, name, role, institution, photo
        FROM organizers
        ORDER BY id ASC
    ');
    return $stmt->fetchAll();
}

/**
 * Finds a single organizing team member by ID.
 */
function getTeamMemberById($id)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('
        SELECT id, name, role, institution, photo
        FROM organizers
        WHERE id = :id
        LIMIT 1
    ');
    $stmt->execute(['id' => (int) $id]);
    return $stmt->fetch();
}

/**
 * Inserts a new organizing team member and returns the new ID.
 */
function createTeamMember($name, $role, $institution, $photo = '')
{
    $pdo = getDB();
    $stmt = $pdo->prepare('
        INSERT INTO organizers (name, role, institution, photo)
        VALUES (:name, :role, :institution, :photo)
    ');
    $stmt->execute([
        'name'        => $name,
        'role'        => $role,
        'institution' => $institution,
        'photo'       => $photo,
    ]);
    return (int) $pdo->lastInsertId();
}

/**
 * Updates an existing organizing team member.
 * Only replaces `photo` if a new photo path was uploaded ($photo !== null).
 */
function updateTeamMember($id, $name, $role, $institution, $photo = null)
{
    $pdo = getDB();

    if ($photo !== null) {
        $stmt = $pdo->prepare('
            UPDATE organizers
            SET name = :name, role = :role, institution = :institution, photo = :photo
            WHERE id = :id
        ');
        return $stmt->execute([
            'id'          => (int) $id,
            'name'        => $name,
            'role'        => $role,
            'institution' => $institution,
            'photo'       => $photo,
        ]);
    }

    $stmt = $pdo->prepare('
        UPDATE organizers
        SET name = :name, role = :role, institution = :institution
        WHERE id = :id
    ');
    return $stmt->execute([
        'id'          => (int) $id,
        'name'        => $name,
        'role'        => $role,
        'institution' => $institution,
    ]);
}

/**
 * Deletes a team member by ID.
 */
function deleteTeamMember($id)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('DELETE FROM organizers WHERE id = :id');
    return $stmt->execute(['id' => (int) $id]);
}
