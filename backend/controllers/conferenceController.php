<?php
/**
 * ============================================================================
 * STEP 3: Conference Controller (backend/controllers/conferenceController.php)
 * ============================================================================
 * Serves public conference data (home.js, session.js, registration.js,
 * conference_info.js) and handles organizer updates.
 */

require_once __DIR__ . '/../helpers/utils.php';
require_once __DIR__ . '/../models/conferenceModel.php';

/**
 * Formats a human-readable date range from start_date and end_date.
 * Example: "2026-12-26" and "2026-12-28" -> "26 – 28 December 2026"
 */
function formatConferenceDateText($startDate, $endDate)
{
    $startTs = strtotime((string) $startDate);
    $endTs   = strtotime((string) $endDate);

    if ($startTs !== false && $endTs !== false) {
        if (date('Y-m', $startTs) === date('Y-m', $endTs)) {
            if (date('d', $startTs) === date('d', $endTs)) {
                return date('d F Y', $startTs);
            }
            return date('d', $startTs) . ' – ' . date('d F Y', $endTs);
        }
        return date('d M Y', $startTs) . ' – ' . date('d M Y', $endTs);
    }

    if ($startDate !== '' && $endDate !== '') {
        return $startDate . ' – ' . $endDate;
    }

    return (string) $startDate;
}

/**
 * GET /backend/get_conference_info.php (Public)
 * Returns one combined JSON payload covering both public display fields
 * and raw admin edit fields.
 */
function handleGetConferenceInfo()
{
    $info = getConferenceInfo();
    if (!$info) {
        sendJson([
            'success' => false,
            'message' => 'Conference information not found.'
        ], 404);
    }

    $activeRegs      = getActiveRegistrationCount();
    $capacity        = (int) $info['capacity'];
    $remainingPlaces = max(0, $capacity - $activeRegs);

    $objectives = json_decode((string) $info['objectives'], true);
    if (!is_array($objectives)) {
        $objectives = [];
    }

    $startTs    = strtotime((string) $info['start_date']);
    $targetDate = ($startTs !== false) ? date('Y-m-d', $startTs) . 'T09:00:00' : '2026-12-26T09:00:00';

    $locationText = $info['venue'];
    if (!empty($info['address'])) {
        $locationText .= ' — ' . $info['address'];
    }

    sendJson([
        // Raw DB fields (used by organizer/conference_info.js)
        'name'             => $info['name'],
        'theme'            => $info['theme'],
        'description'      => $info['description'],
        'objectives'       => $objectives,
        'start_date'       => $info['start_date'],
        'end_date'         => $info['end_date'],
        'venue'            => $info['venue'],
        'address'          => $info['address'],
        'latitude'         => $info['latitude'],
        'longitude'        => $info['longitude'],
        'capacity'         => $capacity,
        'target_audience'  => $info['target_audience'],
        'topics'           => $info['topics'],

        // Computed/display fields (used by home.js, session.js, registration.js)
        'title_main'       => $info['title_main'],
        'title_highlight'  => $info['name'],
        'date_text'        => formatConferenceDateText($info['start_date'], $info['end_date']),
        'location_text'    => $locationText,
        'target_date'      => $targetDate,
        'remaining_places' => $remainingPlaces,
    ]);
}

/**
 * POST /backend/update_conference_info.php (Protected — Organizer only)
 */
function handleUpdateConferenceInfo()
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendJson([
            'success' => false,
            'message' => 'Method not allowed. Use POST.'
        ], 405);
    }

    requireAuth();

    $data = getRequestData();

    $name           = sanitize($data['name'] ?? '');
    $theme          = sanitize($data['theme'] ?? '');
    $description    = sanitize($data['description'] ?? '');
    $startDate      = sanitize($data['start_date'] ?? '');
    $endDate        = sanitize($data['end_date'] ?? '');
    $venue          = sanitize($data['venue'] ?? '');
    $address        = sanitize($data['address'] ?? '');
    $latitude       = sanitize($data['latitude'] ?? '');
    $longitude      = sanitize($data['longitude'] ?? '');
    $capacity       = (int) ($data['capacity'] ?? 0);
    $targetAudience = sanitize($data['target_audience'] ?? '');
    $topics         = sanitize($data['topics'] ?? '');

    if (
        $name === '' || $theme === '' || $description === '' ||
        $startDate === '' || $endDate === '' || $venue === '' ||
        $address === '' || $capacity <= 0
    ) {
        sendJson([
            'success' => false,
            'message' => 'Please fill in all required conference fields and provide a positive capacity.'
        ], 400);
    }

    // Sanitize each non-empty objective item
    $rawObjectives = $data['objectives'] ?? [];
    $cleanObjectives = [];
    if (is_array($rawObjectives)) {
        foreach ($rawObjectives as $obj) {
            $cleaned = sanitize($obj);
            if ($cleaned !== '') {
                $cleanObjectives[] = $cleaned;
            }
        }
    }

    updateConferenceInfo([
        'name'            => $name,
        'theme'           => $theme,
        'description'     => $description,
        'objectives'      => json_encode(array_values($cleanObjectives)),
        'start_date'      => $startDate,
        'end_date'        => $endDate,
        'venue'           => $venue,
        'address'         => $address,
        'latitude'        => $latitude,
        'longitude'       => $longitude,
        'capacity'        => $capacity,
        'target_audience' => $targetAudience,
        'topics'          => $topics,
    ]);

    sendJson([
        'success' => true,
        'message' => 'Conference information updated successfully.'
    ]);
}
