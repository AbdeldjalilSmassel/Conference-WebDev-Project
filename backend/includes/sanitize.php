<?php
/**
 * Input sanitization and validation helpers (Section 3.9).
 */

function sanitizeString(?string $value): string
{
    if ($value === null) {
        return '';
    }
    return htmlspecialchars(trim($value), ENT_QUOTES | ENT_HTML5, 'UTF-8');
}

function isValidEmail(string $email): bool
{
    return filter_var(trim($email), FILTER_VALIDATE_EMAIL) !== false;
}
