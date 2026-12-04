<?php
/**
 * ============================================================================
 * STEP 5: Registration Controller (backend/controllers/registrationController.php)
 * ============================================================================
 * Handles public registration (with server-side validation, capacity check,
 * and student certificate upload) plus organizer dashboard, review, and CSV export.
 */

require_once __DIR__ . '/../helpers/utils.php';
require_once __DIR__ . '/../models/registrationModel.php';

/**
 * Normalizes category input to match SQLite CHECK constraint.
 */
function normalizeCategory($raw)
{
    $map = [
        'student'      => 'Student',
        'professional' => 'Professional',
        'academic'     => 'Academic',
    ];
    $key = strtolower(trim((string) $raw));
    return $map[$key] ?? null;
}

/**
 * Normalizes status input to match SQLite CHECK constraint.
 */
function normalizeStatus($raw)
{
    $map = [
        'pending'   => 'Pending',
        'confirmed' => 'Confirmed',
        'rejected'  => 'Rejected',
    ];
    $key = strtolower(trim((string) $raw));
    return $map[$key] ?? null;
}

/**
 * Formats a database timestamp into "04 Dec 2026".
 */
function formatRegistrationDate($createdAt)
{
    $ts = strtotime((string) $createdAt);
    if ($ts === false) {
        return (string) $createdAt;
    }
    return date('d M Y', $ts);
}

/**
 * Formats stored certificate path as a root-relative URL.
 */
function formatCertificateUrl($path)
{
    $path = trim((string) $path);
    if ($path === '') {
        return '';
    }
    return '/' . ltrim($path, '/');
}

/**
 * POST /backend/register.php (Public)
 */
function handleRegister()
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendJson([
            'success' => false,
            'message' => 'Method not allowed. Use POST.'
        ], 405);
    }

    $data = getRequestData();

    // Support both registration.html (`firstname`/`lastname`) and API style (`first_name`/`last_name`)
    $firstName    = sanitize($data['firstname'] ?? $data['first_name'] ?? '');
    $lastName     = sanitize($data['lastname'] ?? $data['last_name'] ?? '');
    $rawEmail     = trim((string) ($data['email'] ?? ''));
    $phone        = sanitize($data['phone'] ?? '');
    $organization = sanitize($data['organization'] ?? '');
    $category     = normalizeCategory($data['category'] ?? '');

    $rawSessions = $data['sessions'] ?? $data['desired_sessions'] ?? '';
    if (is_array($rawSessions)) {
        $desiredSessions = implode(', ', array_filter(array_map('sanitize', $rawSessions)));
    } else {
        $desiredSessions = sanitize($rawSessions);
    }

    $termsAccepted = !empty($data['terms']) && $data['terms'] !== '0' && $data['terms'] !== 'false';
    if (!$termsAccepted) {
        sendJson([
            'success' => false,
            'message' => 'You must accept the terms of use.'
        ], 400);
    }

    if (
        $firstName === '' || $lastName === '' ||
        !filter_var($rawEmail, FILTER_VALIDATE_EMAIL) ||
        $phone === '' || $organization === '' || $category === null
    ) {
        sendJson([
            'success' => false,
            'message' => 'Please complete all required fields with a valid email and category.'
        ], 400);
    }

    if (findRegistrationByEmail($rawEmail)) {
        sendJson([
            'success' => false,
            'message' => 'This email address is already registered.'
        ], 409);
    }

    $stats = getRegistrationStats();
    if ($stats['remaining'] <= 0) {
        sendJson([
            'success' => false,
            'message' => 'Registration closed: the conference is at full capacity.'
        ], 409);
    }

    // Students must upload a valid PDF or image enrollment certificate (max 5MB)
    $certificatePath = '';
    if ($category === 'Student') {
        $allowedCertMimes = [
            'application/pdf' => 'pdf',
            'image/jpeg'      => 'jpg',
            'image/png'       => 'png',
            'image/webp'      => 'webp',
        ];
        $upload = handleFileUpload('certificate', 'certificates', $allowedCertMimes, 5);
        if (!$upload['ok']) {
            sendJson([
                'success' => false,
                'message' => $upload['message']
            ], 400);
        }
        $certificatePath = $upload['path'];
    }

    $newId = createRegistration([
        'first_name'       => $firstName,
        'last_name'        => $lastName,
        'email'            => sanitize($rawEmail),
        'phone'            => $phone,
        'organization'     => $organization,
        'category'         => $category,
        'desired_sessions' => $desiredSessions,
        'certificate_path' => $certificatePath,
        'status'           => 'Pending',
    ]);

    sendJson([
        'success'         => true,
        'registration_id' => $newId,
        'message'         => 'Registration submitted successfully!'
    ], 201);
}

/**
 * GET /backend/get_dashboard_data.php (Protected — Organizer only)
 */
function handleGetDashboardData()
{
    requireAuth();

    $stats  = getRegistrationStats();
    $latest = getLatestRegistrations(5);

    $formattedLatest = [];
    foreach ($latest as $row) {
        $formattedLatest[] = [
            'id'       => (int) $row['id'],
            'name'     => trim($row['first_name'] . ' ' . $row['last_name']),
            'email'    => $row['email'],
            'category' => $row['category'],
            'date'     => formatRegistrationDate($row['created_at']),
            'status'   => $row['status'],
        ];
    }

    sendJson([
        'stats'                => $stats,
        'latest_registrations' => $formattedLatest,
    ]);
}

/**
 * GET /backend/get_registrations.php?page=1&search=&status=&category= (Protected)
 */
function handleGetRegistrations()
{
    requireAuth();

    $page     = max(1, (int) ($_GET['page'] ?? 1));
    $search   = trim((string) ($_GET['search'] ?? ''));
    $status   = trim((string) ($_GET['status'] ?? ''));
    $category = trim((string) ($_GET['category'] ?? ''));

    $result = getPaginatedRegistrations($page, 10, $search, $status, $category);

    $formatted = [];
    foreach ($result['rows'] as $row) {
        $formatted[] = [
            'id'       => (int) $row['id'],
            'name'     => trim($row['first_name'] . ' ' . $row['last_name']),
            'email'    => $row['email'],
            'category' => $row['category'],
            'date'     => formatRegistrationDate($row['created_at']),
            'status'   => $row['status'],
        ];
    }

    sendJson([
        'data'       => $formatted,
        'total'      => $result['total'],
        'page'       => $result['page'],
        'totalPages' => $result['totalPages'],
    ]);
}

/**
 * GET /backend/get_registration_details.php?id=1 (Protected)
 */
function handleGetRegistrationDetails()
{
    requireAuth();

    $id = (int) ($_GET['id'] ?? 0);
    if ($id <= 0) {
        sendJson([
            'success' => false,
            'message' => 'Valid registration ID is required.'
        ], 400);
    }

    $row = getRegistrationById($id);
    if (!$row) {
        sendJson([
            'success' => false,
            'message' => 'Registration not found.'
        ], 404);
    }

    sendJson([
        'id'               => (int) $row['id'],
        'name'             => trim($row['first_name'] . ' ' . $row['last_name']),
        'first_name'       => $row['first_name'],
        'last_name'        => $row['last_name'],
        'category'         => $row['category'],
        'email'            => $row['email'],
        'phone'            => $row['phone'],
        'organization'     => $row['organization'],
        'desired_sessions' => $row['desired_sessions'],
        'certificate_url'  => formatCertificateUrl($row['certificate_path']),
        'date'             => formatRegistrationDate($row['created_at']),
        'status'           => $row['status'],
    ]);
}

/**
 * POST /backend/update_registration.php (Protected)
 */
function handleUpdateRegistration()
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendJson([
            'success' => false,
            'message' => 'Method not allowed. Use POST.'
        ], 405);
    }

    requireAuth();

    $data = getRequestData();
    $id   = (int) ($data['id'] ?? 0);

    if ($id <= 0) {
        sendJson([
            'success' => false,
            'message' => 'Valid registration ID is required.'
        ], 400);
    }

    $existing = getRegistrationById($id);
    if (!$existing) {
        sendJson([
            'success' => false,
            'message' => 'Registration not found.'
        ], 404);
    }

    $fullName     = sanitize($data['name'] ?? '');
    $rawEmail     = trim((string) ($data['email'] ?? ''));
    $phone        = sanitize($data['phone'] ?? '');
    $organization = sanitize($data['organization'] ?? '');
    $category     = normalizeCategory($data['category'] ?? '');

    if ($fullName === '' || !filter_var($rawEmail, FILTER_VALIDATE_EMAIL) || $phone === '' || $organization === '' || $category === null) {
        sendJson([
            'success' => false,
            'message' => 'Please provide valid name, category (Student/Professional/Academic), email, phone, and organization.'
        ], 400);
    }

    // Split full name on the first space into first_name and last_name
    $parts     = preg_split('/\s+/', $fullName, 2);
    $firstName = $parts[0] ?? '';
    $lastName  = $parts[1] ?? '';

    try {
        updateRegistrationInfo($id, [
            'first_name'   => $firstName,
            'last_name'    => $lastName,
            'email'        => sanitize($rawEmail),
            'phone'        => $phone,
            'organization' => $organization,
            'category'     => $category,
        ]);
    } catch (PDOException $e) {
        sendJson([
            'success' => false,
            'message' => 'Email already belongs to another registration.'
        ], 409);
    }

    sendJson([
        'success' => true,
        'message' => 'Registration updated successfully.'
    ]);
}

/**
 * POST /backend/update_status.php (Protected)
 */
function handleUpdateStatus()
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendJson([
            'success' => false,
            'message' => 'Method not allowed. Use POST.'
        ], 405);
    }

    requireAuth();

    $data   = getRequestData();
    $id     = (int) ($data['id'] ?? 0);
    $status = normalizeStatus($data['status'] ?? '');

    if ($id <= 0 || $status === null) {
        sendJson([
            'success' => false,
            'message' => 'Valid registration ID and status (Pending, Confirmed, Rejected) are required.'
        ], 400);
    }

    $existing = getRegistrationById($id);
    if (!$existing) {
        sendJson([
            'success' => false,
            'message' => 'Registration not found.'
        ], 404);
    }

    // Re-activating a previously Rejected registration requires an available spot
    if ($existing['status'] === 'Rejected' && ($status === 'Pending' || $status === 'Confirmed')) {
        $stats = getRegistrationStats();
        if ($stats['remaining'] <= 0) {
            sendJson([
                'success' => false,
                'message' => 'Cannot confirm or restore registration: conference capacity is full.'
            ], 409);
        }
    }

    updateRegistrationStatus($id, $status);
    sendJson([
        'success' => true,
        'message' => 'Status updated successfully.'
    ]);
}

/**
 * POST or DELETE /backend/delete_registration.php (Protected)
 */
function handleDeleteRegistration()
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
            'message' => 'Valid registration ID is required.'
        ], 400);
    }

    $existing = getRegistrationById($id);
    if (!$existing) {
        sendJson([
            'success' => false,
            'message' => 'Registration not found.'
        ], 404);
    }

    if (!empty($existing['certificate_path']) && strpos($existing['certificate_path'], 'backend/uploads/certificates/') === 0) {
        $oldFile = __DIR__ . '/../../' . $existing['certificate_path'];
        if (is_file($oldFile)) {
            @unlink($oldFile);
        }
    }

    deleteRegistration($id);
    sendJson([
        'success' => true,
        'message' => 'Registration deleted successfully.'
    ]);
}

/**
 * GET /backend/export_csv.php (Protected — Organizer only)
 */
function handleExportCsv()
{
    requireAuth();

    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="innovex_registrations.csv"');

    $out = fopen('php://output', 'w');
    fputcsv($out, [
        'ID', 'First Name', 'Last Name', 'Email', 'Phone',
        'Organization', 'Category', 'Desired Sessions', 'Status', 'Created At'
    ]);

    foreach (getAllRegistrationsForExport() as $row) {
        fputcsv($out, [
            $row['id'],
            $row['first_name'],
            $row['last_name'],
            $row['email'],
            $row['phone'],
            $row['organization'],
            $row['category'],
            $row['desired_sessions'],
            $row['status'],
            $row['created_at'],
        ]);
    }

    fclose($out);
    exit;
}
