<?php
/**
 * ============================================================================
 * STEP 2: Auth Controller (backend/controllers/authController.php)
 * ============================================================================
 * Handles organizer authentication logic:
 *   1. handleLogin()     -> Validates email/password, verifies hash, starts session
 *   2. handleLogout()    -> Clears session + cookie, returns JSON or redirects
 *   3. handleCheckAuth() -> Checks if the current session is authenticated
 */

require_once __DIR__ . '/../helpers/utils.php';
require_once __DIR__ . '/../models/organizerModel.php';

/**
 * POST /backend/login.php
 * Verifies organizer credentials and saves their info in $_SESSION.
 */
function handleLogin()
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendJson([
            'success' => false,
            'message' => 'Method not allowed. Use POST.'
        ], 405);
    }

    $data     = getRequestData();
    $email    = trim((string) ($data['email'] ?? ''));
    $password = (string) ($data['password'] ?? '');

    if ($email === '' || $password === '') {
        sendJson([
            'success' => false,
            'message' => 'Email and password are required.'
        ], 400);
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        sendJson([
            'success' => false,
            'message' => 'Please enter a valid email address.'
        ], 400);
    }

    $organizer = findOrganizerByEmail($email);

    if (!$organizer || empty($organizer['password_hash']) || !password_verify($password, $organizer['password_hash'])) {
        sendJson([
            'success' => false,
            'message' => 'Invalid email or password.'
        ], 401);
    }

    // Prevent session fixation by generating a fresh session ID on login
    session_regenerate_id(true);

    $_SESSION['organizer_id']    = (int) $organizer['id'];
    $_SESSION['organizer_name']  = $organizer['name'];
    $_SESSION['organizer_email'] = $organizer['email'];
    $_SESSION['organizer_role']  = $organizer['role'];

    sendJson([
        'success'   => true,
        'message'   => 'Login successful.',
        'organizer' => [
            'id'    => (int) $organizer['id'],
            'name'  => $organizer['name'],
            'email' => $organizer['email'],
            'role'  => $organizer['role']
        ]
    ]);
}

/**
 * GET or POST /backend/logout.php
 * Destroys the PHP session and clears the session cookie.
 */
function handleLogout()
{
    $_SESSION = [];

    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(
            session_name(),
            '',
            time() - 42000,
            $params['path'],
            $params['domain'],
            $params['secure'],
            $params['httponly']
        );
    }

    session_destroy();

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        sendJson([
            'success' => true,
            'message' => 'Logged out successfully.'
        ]);
    }

    // Sidebar Logout button is an <a> tag (GET), so redirect back to login page
    $docRoot = rtrim((string) ($_SERVER['DOCUMENT_ROOT'] ?? ''), '/\\');
    if (preg_match('#[/\\\\]frontend$#', $docRoot)) {
        header('Location: /organizer/login.html');
    } else {
        header('Location: ../frontend/organizer/login.html');
    }
    exit;
}

/**
 * GET /backend/check_auth.php
 * Used by organizer HTML pages (via auth_guard.js) to verify login status.
 */
function handleCheckAuth()
{
    if (!isset($_SESSION['organizer_id'])) {
        sendJson(['authenticated' => false], 401);
    }

    $organizer = findOrganizerById($_SESSION['organizer_id']);

    if (!$organizer) {
        $_SESSION = [];
        session_destroy();
        sendJson(['authenticated' => false], 401);
    }

    sendJson([
        'authenticated' => true,
        'organizer'     => $organizer
    ]);
}
