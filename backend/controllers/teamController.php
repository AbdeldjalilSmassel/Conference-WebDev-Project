<?php
/**
 * ============================================================================
 * STEP 3: Organizing Team Controller (backend/controllers/teamController.php)
 * ============================================================================
 * Handles public team listing and organizer CRUD + photo uploads.
 */

require_once __DIR__ . '/../helpers/utils.php';
require_once __DIR__ . '/../models/teamModel.php';

/**
 * Normalizes a stored photo path into a root-relative URL (/backend/uploads/...)
 * so images load cleanly from both /frontend/ and /frontend/organizer/.
 */
function formatTeamPhotoUrl($path)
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
 * GET /backend/get_team.php (Public)
 */
function handleGetTeam()
{
    $members = getAllTeamMembers();
    foreach ($members as &$member) {
        $member['id']    = (int) $member['id'];
        $member['photo'] = formatTeamPhotoUrl($member['photo'] ?? '');
    }
    unset($member);

    sendJson($members);
}

/**
 * POST /backend/save_team_member.php (Protected — Organizer only)
 * Creates a new member when `id` is empty/0, or updates when `id` > 0.
 */
function handleSaveTeamMember()
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendJson([
            'success' => false,
            'message' => 'Method not allowed. Use POST.'
        ], 405);
    }

    requireAuth();

    $data        = getRequestData();
    $id          = (int) ($data['id'] ?? 0);
    $name        = sanitize($data['name'] ?? '');
    $role        = sanitize($data['role'] ?? '');
    $institution = sanitize($data['institution'] ?? '');

    if ($name === '' || $role === '' || $institution === '') {
        sendJson([
            'success' => false,
            'message' => 'Name, role, and institution are required.'
        ], 400);
    }

    // Handle optional photo upload
    $photoPath = null;
    if (isset($_FILES['photo']) && $_FILES['photo']['error'] !== UPLOAD_ERR_NO_FILE) {
        $allowedImages = [
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp',
        ];
        $upload = handleFileUpload('photo', 'team', $allowedImages, 5);
        if (!$upload['ok']) {
            sendJson([
                'success' => false,
                'message' => $upload['message']
            ], 400);
        }
        $photoPath = $upload['path'];
    }

    if ($id > 0) {
        $existing = getTeamMemberById($id);
        if (!$existing) {
            sendJson([
                'success' => false,
                'message' => 'Team member not found.'
            ], 404);
        }

        // Delete old photo from disk if replaced with a new upload
        if ($photoPath !== null && !empty($existing['photo']) && strpos($existing['photo'], 'backend/uploads/team/') === 0) {
            $oldFile = __DIR__ . '/../../' . $existing['photo'];
            if (is_file($oldFile)) {
                @unlink($oldFile);
            }
        }

        updateTeamMember($id, $name, $role, $institution, $photoPath);
        sendJson([
            'success' => true,
            'message' => 'Team member updated successfully.'
        ]);
    }

    $newId = createTeamMember($name, $role, $institution, $photoPath ?? '');
    sendJson([
        'success' => true,
        'id'      => $newId,
        'message' => 'Team member added successfully.'
    ], 201);
}

/**
 * POST or DELETE /backend/delete_team_member.php (Protected — Organizer only)
 */
function handleDeleteTeamMember()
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
    $id   = (int) ($data['id'] ?? $_GET['id'] ?? 0);

    if ($id <= 0) {
        sendJson([
            'success' => false,
            'message' => 'Valid team member ID is required.'
        ], 400);
    }

    // Prevent an organizer from deleting their own currently logged-in account
    if ($id === (int) $_SESSION['organizer_id']) {
        sendJson([
            'success' => false,
            'message' => 'You cannot delete your own logged-in account.'
        ], 400);
    }

    $existing = getTeamMemberById($id);
    if (!$existing) {
        sendJson([
            'success' => false,
            'message' => 'Team member not found.'
        ], 404);
    }

    if (!empty($existing['photo']) && strpos($existing['photo'], 'backend/uploads/team/') === 0) {
        $oldFile = __DIR__ . '/../../' . $existing['photo'];
        if (is_file($oldFile)) {
            @unlink($oldFile);
        }
    }

    deleteTeamMember($id);
    sendJson([
        'success' => true,
        'message' => 'Team member deleted successfully.'
    ]);
}
