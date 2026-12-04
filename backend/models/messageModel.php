<?php
/**
 * ============================================================================
 * STEP 6: Contact Messages & FAQs Model (backend/models/messageModel.php)
 * ============================================================================
 * Handles ONLY SQL/PDO queries for `contact_messages` and `faqs`.
 */

require_once __DIR__ . '/../config/db.php';

/**
 * Inserts a new contact message from a visitor and returns the new ID.
 */
function createContactMessage($name, $email, $subject, $message)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('
        INSERT INTO contact_messages (name, email, subject, message)
        VALUES (:name, :email, :subject, :message)
    ');
    $stmt->execute([
        'name'    => $name,
        'email'   => $email,
        'subject' => $subject,
        'message' => $message,
    ]);
    return (int) $pdo->lastInsertId();
}

/**
 * Returns all contact messages newest-first (for organizer/messages.html).
 */
function getAllContactMessages()
{
    $pdo = getDB();
    $stmt = $pdo->query('
        SELECT id, name, email, subject, message, is_read, created_at
        FROM contact_messages
        ORDER BY id DESC
    ');
    return $stmt->fetchAll();
}

/**
 * Fetches one contact message by ID.
 */
function getContactMessageById($id)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('
        SELECT id, name, email, subject, message, is_read, created_at
        FROM contact_messages
        WHERE id = :id
        LIMIT 1
    ');
    $stmt->execute(['id' => (int) $id]);
    return $stmt->fetch();
}

/**
 * Marks a contact message as read.
 */
function markContactMessageRead($id)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('UPDATE contact_messages SET is_read = 1 WHERE id = :id');
    return $stmt->execute(['id' => (int) $id]);
}

/**
 * Deletes a contact message by ID.
 */
function deleteContactMessage($id)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('DELETE FROM contact_messages WHERE id = :id');
    return $stmt->execute(['id' => (int) $id]);
}

/**
 * Returns the primary organizer email for public contact info.
 */
function getPrimaryContactEmail()
{
    $pdo = getDB();
    $stmt = $pdo->query("
        SELECT email
        FROM organizers
        WHERE email IS NOT NULL AND email <> ''
        ORDER BY id ASC
        LIMIT 1
    ");
    $email = $stmt->fetchColumn();
    return $email ? (string) $email : 'info@innovex.com';
}

/**
 * Returns all FAQs ordered by ID.
 */
function getAllFaqs()
{
    $pdo = getDB();
    $stmt = $pdo->query('SELECT id, question, answer FROM faqs ORDER BY id ASC');
    return $stmt->fetchAll();
}
