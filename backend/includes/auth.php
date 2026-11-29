<?php
/**
 * Organizer session and authentication helpers (Section 3.10).
 */

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

function isOrganizerLoggedIn(): bool
{
    return isset($_SESSION['organizer_id']) && is_numeric($_SESSION['organizer_id']);
}

function requireOrganizerAuth(string $redirectTo = '/organizer/login.php'): void
{
    if (!isOrganizerLoggedIn()) {
        header('Location: ' . $redirectTo);
        exit;
    }
}
