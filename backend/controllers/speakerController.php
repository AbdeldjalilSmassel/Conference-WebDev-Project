<?php
/**
 * ============================================================================
 * STEP 4: Speaker Controller (backend/controllers/speakerController.php)
 * ============================================================================
 * Handles public speaker listing/details and organizer speaker CRUD + photos.
 */

require_once __DIR__ . '/../helpers/utils.php';
require_once __DIR__ . '/../models/speakerModel.php';

/**
 * Formats stored photo path as a root-relative URL (/backend/uploads/speakers/...).
 */
function formatSpeakerPhotoUrl($path)
{
    $path = trim((string) $path);
    if ($path === '') {
        return '';
    }
    if (strpos($path, 'http://') === 0 || strpos($path, 'https://') === 0) {
        return $path;
    }
    return '/' . ltrim($path, '/');
}

/**
 * GET /backend/get_speakers.php (Public)
 */
function handleGetSpeakers()
{
    $speakers = getAllSpeakers();
    foreach ($speakers as &$sp) {
        $sp['id']    = (int) $sp['id'];
        $sp['photo'] = formatSpeakerPhotoUrl($sp['photo'] ?? '');
    }
    unset($sp);

    sendJson($speakers);
}

/**
 * GET /backend/get_speaker.php?id=1 (Public)
 */
function handleGetSpeaker()
{
    $id = (int) ($_GET['id'] ?? 0);
    if ($id <= 0) {
        sendJson([
            'success' => false,
            'message' => 'Valid speaker ID is required.'
        ], 400);
    }

    $speaker = getSpeakerById($id);
    if (!$speaker) {
        sendJson([
            'success' => false,
            'message' => 'Speaker not found.'
        ], 404);
    }

    $speaker['id']    = (int) $speaker['id'];
    $speaker['photo'] = formatSpeakerPhotoUrl($speaker['photo'] ?? '');
    sendJson($speaker);
}

/**
 * POST /backend/save_speaker.php (Protected — Organizer only)
 * Inserts when `id` is empty/0, or updates when `id` > 0.
 */
function handleSaveSpeaker()
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendJson([
            'success' => false,
            'message' => 'Method not allowed. Use POST.'
        ], 405);
    }

    requireAuth();

    $data      = getRequestData();
    $id        = is_numeric($data['id'] ?? null) ? (int) $data['id'] : 0;
    $name      = sanitize($data['name'] ?? '');
    $title     = sanitize($data['title'] ?? 'Keynote Speaker');
    $topic     = sanitize($data['topic'] ?? '');
    $biography = sanitize($data['biography'] ?? '');

    if ($title === '') {
        $title = 'Keynote Speaker';
    }

    if ($name === '' || $topic === '' || $biography === '') {
        sendJson([
            'success' => false,
            'message' => 'Name, talk topic, and biography are required.'
        ], 400);
    }

    // Handle optional speaker photo upload
    $photoPath = null;
    if (isset($_FILES['photo']) && $_FILES['photo']['error'] !== UPLOAD_ERR_NO_FILE) {
        $allowedImages = [
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp',
        ];
        $upload = handleFileUpload('photo', 'speakers', $allowedImages, 5);
        if (!$upload['ok']) {
            sendJson([
                'success' => false,
                'message' => $upload['message']
            ], 400);
        }
        $photoPath = $upload['path'];
    }

    if ($id > 0) {
        $existing = getSpeakerById($id);
        if (!$existing) {
            sendJson([
                'success' => false,
                'message' => 'Speaker not found.'
            ], 404);
        }

        // Delete old uploaded photo if replaced
        if ($photoPath !== null && !empty($existing['photo']) && strpos($existing['photo'], 'backend/uploads/speakers/') === 0) {
            $oldFile = __DIR__ . '/../../' . $existing['photo'];
            if (is_file($oldFile)) {
                @unlink($oldFile);
            }
        }

        updateSpeaker($id, $name, $title, $topic, $biography, $photoPath);
        sendJson([
            'success' => true,
            'message' => 'Speaker updated successfully.'
        ]);
    }

    $newId = createSpeaker($name, $title, $topic, $biography, $photoPath ?? '');
    sendJson([
        'success' => true,
        'id'      => $newId,
        'message' => 'Speaker added successfully.'
    ], 201);
}

/**
 * DELETE or POST /backend/delete_speaker.php?id=1 (Protected — Organizer only)
 */
function handleDeleteSpeaker()
{
    $method = $_SERVER['REQUEST_METHOD'];
    if ($method !== 'DELETE' && $method !== 'POST') {
        sendJson([
            'success' => false,
            'message' => 'Method not allowed. Use DELETE or POST.'
        ], 405);
    }

    requireAuth();

    $data = getRequestData();
    $id   = (int) ($_GET['id'] ?? $data['id'] ?? 0);

    if ($id <= 0) {
        sendJson([
            'success' => false,
            'message' => 'Valid speaker ID is required.'
        ], 400);
    }

    $existing = getSpeakerById($id);
    if (!$existing) {
        sendJson([
            'success' => false,
            'message' => 'Speaker not found.'
        ], 404);
    }

    if (!empty($existing['photo']) && strpos($existing['photo'], 'backend/uploads/speakers/') === 0) {
        $oldFile = __DIR__ . '/../../' . $existing['photo'];
        if (is_file($oldFile)) {
            @unlink($oldFile);
        }
    }

    deleteSpeaker($id);
    sendJson([
        'success' => true,
        'message' => 'Speaker deleted successfully.'
    ]);
}
