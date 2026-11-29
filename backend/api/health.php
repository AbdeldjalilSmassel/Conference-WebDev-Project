<?php
header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../config/database.php';

try {
    $pdo = getDatabaseConnection();
    $pdo->query('SELECT 1');
    echo json_encode([
        'status' => 'ok',
        'database' => 'connected',
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'database' => 'disconnected',
        'message' => $e->getMessage(),
    ]);
}
