<?php
/**
 * ============================================================================
 * STEP 5: Registration Model (backend/models/registrationModel.php)
 * ============================================================================
 * Handles ONLY SQL/PDO queries for `registrations` and dashboard statistics.
 */

require_once __DIR__ . '/../config/db.php';

/**
 * Checks whether an email address is already registered.
 */
function findRegistrationByEmail($email)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('
        SELECT id, email, status
        FROM registrations
        WHERE LOWER(email) = LOWER(:email)
        LIMIT 1
    ');
    $stmt->execute(['email' => trim((string) $email)]);
    return $stmt->fetch();
}

/**
 * Inserts a new participant registration and returns the new ID.
 */
function createRegistration($fields)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('
        INSERT INTO registrations (
            first_name, last_name, email, phone, organization,
            category, desired_sessions, certificate_path, status
        ) VALUES (
            :first_name, :last_name, :email, :phone, :organization,
            :category, :desired_sessions, :certificate_path, :status
        )
    ');
    $stmt->execute([
        'first_name'       => $fields['first_name'],
        'last_name'        => $fields['last_name'],
        'email'            => $fields['email'],
        'phone'            => $fields['phone'],
        'organization'     => $fields['organization'],
        'category'         => $fields['category'],
        'desired_sessions' => $fields['desired_sessions'],
        'certificate_path' => $fields['certificate_path'],
        'status'           => $fields['status'] ?? 'Pending',
    ]);
    return (int) $pdo->lastInsertId();
}

/**
 * Computes total, confirmed, pending, rejected, and remaining places.
 * Per Section 3.8: remaining = capacity - (confirmed + pending).
 */
function getRegistrationStats()
{
    $pdo = getDB();

    $row = $pdo->query("
        SELECT
            COUNT(*) AS total,
            SUM(CASE WHEN status = 'Confirmed' THEN 1 ELSE 0 END) AS confirmed,
            SUM(CASE WHEN status = 'Pending'   THEN 1 ELSE 0 END) AS pending,
            SUM(CASE WHEN status = 'Rejected'  THEN 1 ELSE 0 END) AS rejected
        FROM registrations
    ")->fetch();

    $capacity = (int) $pdo->query('SELECT capacity FROM conference_info WHERE id = 1')->fetchColumn();

    $total     = (int) ($row['total'] ?? 0);
    $confirmed = (int) ($row['confirmed'] ?? 0);
    $pending   = (int) ($row['pending'] ?? 0);
    $rejected  = (int) ($row['rejected'] ?? 0);
    $remaining = max(0, $capacity - ($confirmed + $pending));

    return [
        'total'     => $total,
        'confirmed' => $confirmed,
        'pending'   => $pending,
        'rejected'  => $rejected,
        'remaining' => $remaining,
    ];
}

/**
 * Returns the most recent registrations for the Dashboard table.
 */
function getLatestRegistrations($limit = 5)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('
        SELECT *
        FROM registrations
        ORDER BY id DESC
        LIMIT :limit
    ');
    $stmt->bindValue(':limit', (int) $limit, PDO::PARAM_INT);
    $stmt->execute();
    return $stmt->fetchAll();
}

/**
 * Returns filtered & paginated registrations for registration_review.html.
 */
function getPaginatedRegistrations($page = 1, $perPage = 10, $search = '', $status = '', $category = '')
{
    $pdo = getDB();

    $where  = [];
    $params = [];

    if ($search !== '') {
        $where[]          = "(LOWER(first_name || ' ' || last_name) LIKE LOWER(:search) OR LOWER(email) LIKE LOWER(:search))";
        $params['search'] = '%' . $search . '%';
    }
    if ($status !== '') {
        $where[]          = 'LOWER(status) = LOWER(:status)';
        $params['status'] = $status;
    }
    if ($category !== '') {
        $where[]            = 'LOWER(category) = LOWER(:category)';
        $params['category'] = $category;
    }

    $whereSql = count($where) > 0 ? ('WHERE ' . implode(' AND ', $where)) : '';

    $countStmt = $pdo->prepare("SELECT COUNT(*) FROM registrations $whereSql");
    $countStmt->execute($params);
    $total = (int) $countStmt->fetchColumn();

    $totalPages = max(1, (int) ceil($total / $perPage));
    $page       = max(1, min((int) $page, $totalPages));
    $offset     = ($page - 1) * $perPage;

    $dataStmt = $pdo->prepare("
        SELECT *
        FROM registrations
        $whereSql
        ORDER BY id DESC
        LIMIT :limit OFFSET :offset
    ");
    foreach ($params as $key => $val) {
        $dataStmt->bindValue(':' . $key, $val);
    }
    $dataStmt->bindValue(':limit', (int) $perPage, PDO::PARAM_INT);
    $dataStmt->bindValue(':offset', (int) $offset, PDO::PARAM_INT);
    $dataStmt->execute();

    return [
        'rows'       => $dataStmt->fetchAll(),
        'total'      => $total,
        'page'       => $page,
        'totalPages' => $totalPages,
    ];
}

/**
 * Fetches a single registration by ID.
 */
function getRegistrationById($id)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('SELECT * FROM registrations WHERE id = :id LIMIT 1');
    $stmt->execute(['id' => (int) $id]);
    return $stmt->fetch();
}

/**
 * Returns all registrations for CSV export.
 */
function getAllRegistrationsForExport()
{
    $pdo = getDB();
    $stmt = $pdo->query('SELECT * FROM registrations ORDER BY id DESC');
    return $stmt->fetchAll();
}

/**
 * Updates editable fields of a registration.
 */
function updateRegistrationInfo($id, $fields)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('
        UPDATE registrations
        SET
            first_name   = :first_name,
            last_name    = :last_name,
            email        = :email,
            phone        = :phone,
            organization = :organization,
            category     = :category
        WHERE id = :id
    ');
    return $stmt->execute([
        'id'           => (int) $id,
        'first_name'   => $fields['first_name'],
        'last_name'    => $fields['last_name'],
        'email'        => $fields['email'],
        'phone'        => $fields['phone'],
        'organization' => $fields['organization'],
        'category'     => $fields['category'],
    ]);
}

/**
 * Updates a registration's status (Pending, Confirmed, Rejected).
 */
function updateRegistrationStatus($id, $status)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('UPDATE registrations SET status = :status WHERE id = :id');
    return $stmt->execute([
        'id'     => (int) $id,
        'status' => $status,
    ]);
}

/**
 * Deletes a registration by ID.
 */
function deleteRegistration($id)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('DELETE FROM registrations WHERE id = :id');
    return $stmt->execute(['id' => (int) $id]);
}
