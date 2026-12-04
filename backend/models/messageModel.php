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
        SELECT id, name, email, subject, message, created_at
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
        SELECT id, name, email, subject, message, created_at
        FROM contact_messages
        WHERE id = :id
        LIMIT 1
    ');
    $stmt->execute(['id' => (int) $id]);
    return $stmt->fetch();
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
 * Returns all FAQs ordered by ID.
 */
function getAllFaqs()
{
    $pdo = getDB();
    $stmt = $pdo->query('SELECT id, question, answer FROM faqs ORDER BY id ASC');
    return $stmt->fetchAll();
}
