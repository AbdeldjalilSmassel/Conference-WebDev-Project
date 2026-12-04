<?php
/**
 * ============================================================================
 * STEP 1: Shared Backend Helper Functions (backend/helpers/utils.php)
 * ============================================================================
 * Small, reusable plain PHP functions used by all controllers:
 *   1. sendJson()          -> Send a clean JSON response & stop execution
 *   2. sanitize()          -> Clean text input to prevent XSS (Chapter 5 Part 1)
 *   3. getRequestData()    -> Read JSON body OR $_POST seamlessly
 *   4. requireAuth()       -> Protect organizer-only endpoints with PHP sessions
 *   5. handleFileUpload()  -> Safely validate & save uploaded files (PDF/images)
 */

// Start PHP session once for any script that includes utils.php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Return clean JSON (instead of an empty 500) if an uncaught exception occurs
set_exception_handler(function ($e) {
    error_log('API Uncaught Exception: ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine());
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
    }
    echo json_encode([
        'success' => false,
        'message' => 'Server error: ' . $e->getMessage()
    ]);
    exit;
});

/**
 * Sends a JSON response with the given HTTP status code and exits.
 * (Equivalent to `res.status(code).json(data)` in Express!)
 */
function sendJson($data, $statusCode = 200)
{
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data);
    exit;
}

/**
 * Cleans user text input to prevent XSS attacks (strips HTML tags & angle brackets)
 * without double-encoding characters like `&`, `'`, or `"` in JSON/form inputs.
 */
function sanitize($value)
{
    if ($value === null) {
        return '';
    }
    $clean = strip_tags(trim((string) $value));
    return str_replace(['<', '>'], '', $clean);
}

/**
 * Reads incoming request data whether the frontend sent JSON (fetch + JSON.stringify)
 * OR FormData ($_POST).
 */
function getRequestData()
{
    $raw = file_get_contents('php://input');
    $decoded = json_decode($raw, true);

    if (is_array($decoded)) {
        return $decoded;
    }

    return $_POST;
}

/**
 * Middleware-style helper for organizer endpoints.
 * Stops the request with 401 Unauthorized if no organizer is logged in.
 */
function requireAuth()
{
    if (!isset($_SESSION['organizer_id'])) {
        sendJson([
            'success'       => false,
            'authenticated' => false,
            'message'       => 'Unauthorized. Please log in as an organizer.'
        ], 401);
    }
}

/**
 * Safely validates and saves an uploaded file (Section 3.9 of project spec).
 *
 * @param string $fieldName    Name of the <input type="file"> (e.g. 'certificate' or 'photo')
 * @param string $subFolder    Folder inside backend/uploads/ (e.g. 'certificates', 'speakers', 'team')
 * @param array  $allowedMimes Map of MIME type => extension (e.g. ['application/pdf' => 'pdf', 'image/jpeg' => 'jpg'])
 * @param int    $maxSizeMB    Maximum allowed file size in megabytes
 * @return array               ['ok' => true, 'path' => 'backend/uploads/...'] or ['ok' => false, 'message' => '...']
 */
function handleFileUpload($fieldName, $subFolder, $allowedMimes, $maxSizeMB = 5)
{
    if (!isset($_FILES[$fieldName]) || $_FILES[$fieldName]['error'] === UPLOAD_ERR_NO_FILE) {
        return ['ok' => false, 'missing' => true, 'message' => 'No file uploaded.'];
    }

    $file = $_FILES[$fieldName];

    if ($file['error'] !== UPLOAD_ERR_OK) {
        return ['ok' => false, 'message' => 'File upload failed (error code ' . $file['error'] . ').'];
    }

    // 1. Check maximum file size
    $maxBytes = $maxSizeMB * 1024 * 1024;
    if ($file['size'] > $maxBytes) {
        return ['ok' => false, 'message' => "File size must be {$maxSizeMB}MB or smaller."];
    }

    // 2. Check the REAL file type on the server (never trust the filename extension alone)
    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $realMime = $finfo->file($file['tmp_name']);

    if (!isset($allowedMimes[$realMime])) {
        return ['ok' => false, 'message' => 'Invalid file type. Allowed types: ' . implode(', ', array_unique($allowedMimes))];
    }

    // 3. Make sure the upload folder exists
    $targetDir = __DIR__ . '/../uploads/' . $subFolder;
    if (!is_dir($targetDir)) {
        mkdir($targetDir, 0775, true);
    }

    // 4. Save with a safe random filename
    $extension = $allowedMimes[$realMime];
    $newFilename = bin2hex(random_bytes(12)) . '.' . $extension;
    $destination = $targetDir . '/' . $newFilename;

    if (!move_uploaded_file($file['tmp_name'], $destination)) {
        return ['ok' => false, 'message' => 'Failed to save uploaded file on the server.'];
    }

    return [
        'ok'   => true,
        'path' => 'backend/uploads/' . $subFolder . '/' . $newFilename
    ];
}
