<?php
/**
 * ============================================================================
 * STEP 6: Message & FAQ Controller (backend/controllers/messageController.php)
 * ============================================================================
 * Handles public contact submissions, public FAQ fetching, and organizer
 * inbox viewing/deletion.
 */

require_once __DIR__ . '/../helpers/utils.php';
require_once __DIR__ . '/../models/messageModel.php';
require_once __DIR__ . '/../models/conferenceModel.php';

/**
 * Formats a database timestamp into "04 Dec 2026".
 */
function formatMessageDate($createdAt)
{
    $ts = strtotime((string) $createdAt);
    if ($ts === false) {
        return (string) $createdAt;
    }
    return date('d M Y', $ts);
}

/**
 * POST /backend/submit_contact.php (Public)
 */
function handleSubmitContact()
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendJson([
            'success' => false,
            'message' => 'Method not allowed. Use POST.'
        ], 405);
    }

    $data     = getRequestData();
    $name     = sanitize($data['name'] ?? '');
    $rawEmail = trim((string) ($data['email'] ?? ''));
    $subject  = sanitize($data['subject'] ?? '');
    $message  = sanitize($data['message'] ?? '');

    if ($name === '' || !filter_var($rawEmail, FILTER_VALIDATE_EMAIL) || $subject === '' || $message === '') {
        sendJson([
            'success' => false,
            'message' => 'Please provide a valid name, email, subject, and message.'
        ], 400);
    }

    $newId = createContactMessage($name, sanitize($rawEmail), $subject, $message);
    sendJson([
        'success' => true,
        'id'      => $newId,
        'message' => 'Your message has been sent successfully!'
    ], 201);
}

/**
 * GET /backend/get_messages.php (Protected — Organizer only)
 */
function handleGetMessages()
{
    requireAuth();

    $rows = getAllContactMessages();
    foreach ($rows as &$row) {
        $formattedDate     = formatMessageDate($row['created_at']);
        $row['id']         = (int) $row['id'];
        $row['created_at'] = $formattedDate;
        $row['date']       = $formattedDate;
        $row['is_read']    = !empty($row['is_read']);
    }
    unset($row);

    sendJson($rows);
}

/**
 * POST /backend/mark_message_read.php (Protected — Organizer only)
 */
function handleMarkMessageRead()
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendJson([
            'success' => false,
            'message' => 'Method not allowed. Use POST.'
        ], 405);
    }

    requireAuth();

    $data = getRequestData();
    $id   = (int) ($data['id'] ?? $_GET['id'] ?? 0);

    if ($id <= 0) {
        sendJson([
            'success' => false,
            'message' => 'Valid message ID is required.'
        ], 400);
    }

    $existing = getContactMessageById($id);
    if (!$existing) {
        sendJson([
            'success' => false,
            'message' => 'Message not found.'
        ], 404);
    }

    markContactMessageRead($id);
    sendJson(['success' => true]);
}

/**
 * GET /backend/get_contact_info.php (Public)
 */
function handleGetContactInfo()
{
    $conf     = getConferenceInfo() ?: [];
    $venue    = trim((string) ($conf['venue'] ?? ''));
    $address  = trim((string) ($conf['address'] ?? ''));
    $location = $venue !== '' && $address !== ''
        ? $venue . ' — ' . $address
        : ($venue !== '' ? $venue : ($address !== '' ? $address : 'Zenith – Constantine'));

    sendJson([
        'email'    => getPrimaryContactEmail(),
        'phone'    => '+213 555 123 456',
        'location' => $location,
    ]);
}

/**
 * POST or DELETE /backend/delete_message.php (Protected — Organizer only)
 */
function handleDeleteMessage()
{
    $method = $_SERVER['REQUEST_METHOD'];
    if ($method !== 'POST' && $method !== 'DELETE') {
        sendJson([
            'success' => false,
            'message' => 'Method not allowed. Use POST or DELETE.'
        ], 405);
    }

    requireAuth();

    $data = getRequestData();
    $id   = (int) ($_GET['id'] ?? $data['id'] ?? 0);

    if ($id <= 0) {
        sendJson([
            'success' => false,
            'message' => 'Valid message ID is required.'
        ], 400);
    }

    $existing = getContactMessageById($id);
    if (!$existing) {
        sendJson([
            'success' => false,
            'message' => 'Message not found.'
        ], 404);
    }

    deleteContactMessage($id);
    sendJson([
        'success' => true,
        'message' => 'Message deleted successfully.'
    ]);
}

/**
 * GET /backend/get_faqs.php (Public)
 */
function handleGetFaqs()
{
    $faqs = getAllFaqs();
    foreach ($faqs as &$faq) {
        $faq['id'] = (int) $faq['id'];
    }
    unset($faq);

    sendJson($faqs);
}
