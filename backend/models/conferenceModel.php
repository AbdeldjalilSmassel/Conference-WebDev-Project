<?php
/**
 * ============================================================================
 * STEP 3: Conference Model (backend/models/conferenceModel.php)
 * ============================================================================
 * Handles ONLY SQL/PDO queries for `conference_info` and active registration count.
 */

require_once __DIR__ . '/../config/db.php';

/**
 * Fetches the single conference configuration row (id = 1).
 */
function getConferenceInfo()
{
    $pdo = getDB();
    $stmt = $pdo->query('SELECT * FROM conference_info WHERE id = 1 LIMIT 1');
    return $stmt->fetch();
}

/**
 * Counts registrations that occupy conference capacity (Pending + Confirmed).
 * Per Section 3.8 of the spec, Rejected registrations are excluded.
 */
function getActiveRegistrationCount()
{
    $pdo = getDB();
    $stmt = $pdo->query("
        SELECT COUNT(*)
        FROM registrations
        WHERE status IN ('Pending', 'Confirmed')
    ");
    return (int) $stmt->fetchColumn();
}

/**
 * Updates the conference_info row (id = 1) using a prepared statement.
 */
function updateConferenceInfo($fields)
{
    $pdo = getDB();
    $stmt = $pdo->prepare('
        UPDATE conference_info
        SET
            name            = :name,
            theme           = :theme,
            description     = :description,
            objectives      = :objectives,
            start_date      = :start_date,
            end_date        = :end_date,
            venue           = :venue,
            address         = :address,
            latitude        = :latitude,
            longitude       = :longitude,
            capacity        = :capacity,
            target_audience = :target_audience,
            topics          = :topics
        WHERE id = 1
    ');

    return $stmt->execute([
        'name'            => $fields['name'],
        'theme'           => $fields['theme'],
        'description'     => $fields['description'],
        'objectives'      => $fields['objectives'],
        'start_date'      => $fields['start_date'],
        'end_date'        => $fields['end_date'],
        'venue'           => $fields['venue'],
        'address'         => $fields['address'],
        'latitude'        => $fields['latitude'],
        'longitude'       => $fields['longitude'],
        'capacity'        => (int) $fields['capacity'],
        'target_audience' => $fields['target_audience'],
        'topics'          => $fields['topics'],
    ]);
}
