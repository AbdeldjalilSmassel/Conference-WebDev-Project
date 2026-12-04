<?php
/**
 * ============================================================================
 * STEP 4: Session Controller (backend/controllers/sessionController.php)
 * ============================================================================
 * Handles program options (days/speakers/rooms), public & organizer session
 * listing, and organizer session CRUD.
 */

require_once __DIR__ . '/../helpers/utils.php';
require_once __DIR__ . '/../models/sessionModel.php';
require_once __DIR__ . '/../models/speakerModel.php';
require_once __DIR__ . '/../models/conferenceModel.php';

/**
 * Formats a stored speaker photo path as a root-relative URL.
 */
function formatSessionSpeakerPhoto($path)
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
 * Converts a DB session row into the flat object expected by organizer/programs.js.
 */
function formatFlatSession($row)
{
    return [
        'id'          => (int) $row['id'],
        'day'         => (int) $row['day_number'],
        'date'        => $row['date'],
        'time_start'  => substr((string) $row['time_start'], 0, 5),
        'time_end'    => substr((string) $row['time_end'], 0, 5),
        'title'       => $row['title'],
        'description' => $row['description'] ?? '',
        'speaker'     => $row['speaker_name'] ?? '',
        'speaker_id'  => $row['speaker_id'] !== null ? (int) $row['speaker_id'] : null,
        'room'        => $row['room'],
    ];
}

/**
 * Formats a 24h time string ("09:00" or "14:30:00") into "09:00 AM" / "02:30 PM".
 */
function formatDisplayTime($timeStr)
{
    $ts = strtotime((string) $timeStr);
    if ($ts === false) {
        return (string) $timeStr;
    }
    return date('h:i A', $ts);
}

/**
 * GET /backend/get_options.php (Public)
 * Returns dynamic days (from conference start_date..end_date), speakers, and rooms.
 */
function handleGetOptions()
{
    $conf = getConferenceInfo();
    $days = [];

    $startTs = $conf ? strtotime((string) $conf['start_date']) : false;
    $endTs   = $conf ? strtotime((string) $conf['end_date']) : false;

    if ($startTs !== false && $endTs !== false && $endTs >= $startTs) {
        $totalDays = min(14, (int) floor(($endTs - $startTs) / 86400) + 1);
        for ($i = 0; $i < $totalDays; $i++) {
            $dayTs = $startTs + ($i * 86400);
            $days[] = [
                'id'    => $i + 1,
                'label' => 'Day ' . ($i + 1) . ' · ' . date('d M', $dayTs),
                'date'  => date('Y-m-d', $dayTs),
            ];
        }
    } else {
        $days = [
            ['id' => 1, 'label' => 'Day 1 · 26 Dec', 'date' => '2026-12-26'],
            ['id' => 2, 'label' => 'Day 2 · 27 Dec', 'date' => '2026-12-27'],
            ['id' => 3, 'label' => 'Day 3 · 28 Dec', 'date' => '2026-12-28'],
        ];
    }

    $speakerRows = getAllSpeakers();
    $speakers = [];
    foreach ($speakerRows as $sp) {
        $speakers[] = $sp['name'];
    }

    $defaultRooms = ['Main Hall', 'Room A', 'Room B', 'Workshop Hall'];
    $dbRooms      = getDistinctRooms();
    $rooms        = array_values(array_unique(array_merge($defaultRooms, $dbRooms)));

    sendJson([
        'days'     => $days,
        'speakers' => $speakers,
        'rooms'    => $rooms,
    ]);
}

/**
 * GET /backend/get_sessions.php (Public — 3 response modes)
 *   - ?id=101 -> single flat session object (for editing in programs.js)
 *   - ?day=1  -> flat array of sessions for that day (for programs.js table)
 *   - default -> array of days with nested sessions + speaker objects (for public session.js)
 */
function handleGetSessions()
{
    if (isset($_GET['id'])) {
        $id = (int) $_GET['id'];
        if ($id <= 0) {
            sendJson([
                'success' => false,
                'message' => 'Valid session ID is required.'
            ], 400);
        }

        $row = getSessionById($id);
        if (!$row) {
            sendJson([
                'success' => false,
                'message' => 'Session not found.'
            ], 404);
        }

        sendJson(formatFlatSession($row));
    }

    if (isset($_GET['day'])) {
        $day  = (int) $_GET['day'];
        $rows = getSessionsByDay($day);
        $list = [];
        foreach ($rows as $row) {
            $list[] = formatFlatSession($row);
        }
        sendJson($list);
    }

    // Default public view: group all sessions by day_number
    $rows = getAllSessionsWithSpeakers();
    $daysMap = [];

    foreach ($rows as $row) {
        $dayNum = (int) $row['day_number'];
        if (!isset($daysMap[$dayNum])) {
            $dateTs = strtotime((string) $row['date']);
            $daysMap[$dayNum] = [
                'day_number'      => $dayNum,
                'date'            => ($dateTs !== false) ? date('d F, Y', $dateTs) : $row['date'],
                'min_start'       => $row['time_start'],
                'max_end'         => $row['time_end'],
                'morning_count'   => 0,
                'afternoon_count' => 0,
                'sessions'        => [],
            ];
        }

        if ($row['time_start'] < $daysMap[$dayNum]['min_start']) {
            $daysMap[$dayNum]['min_start'] = $row['time_start'];
        }
        if ($row['time_end'] > $daysMap[$dayNum]['max_end']) {
            $daysMap[$dayNum]['max_end'] = $row['time_end'];
        }

        $hour = (int) substr((string) $row['time_start'], 0, 2);
        if ($hour < 12) {
            $daysMap[$dayNum]['morning_count']++;
        } else {
            $daysMap[$dayNum]['afternoon_count']++;
        }

        $sessionIndex = count($daysMap[$dayNum]['sessions']) + 1;
        $daysMap[$dayNum]['sessions'][] = [
            'id'          => (int) $row['id'],
            'title'       => 'Session ' . $sessionIndex,
            'time'        => formatDisplayTime($row['time_start']) . ' – ' . formatDisplayTime($row['time_end']),
            'topic'       => $row['title'],
            'description' => $row['description'] ?: ('Room: ' . $row['room']),
            'room'        => $row['room'],
            'images'      => [],
            'speaker'     => [
                'name'  => $row['speaker_name'] ?: 'TBA',
                'title' => $row['speaker_title'] ?: 'Conference Speaker',
                'image' => formatSessionSpeakerPhoto($row['speaker_photo'] ?? ''),
            ],
        ];
    }

    $result = [];
    foreach ($daysMap as $day) {
        $result[] = [
            'day_number'      => $day['day_number'],
            'date'            => $day['date'],
            'time_range'      => formatDisplayTime($day['min_start']) . ' – ' . formatDisplayTime($day['max_end']),
            'morning_count'   => $day['morning_count'],
            'afternoon_count' => $day['afternoon_count'],
            'sessions'        => $day['sessions'],
        ];
    }

    sendJson($result);
}

/**
 * POST /backend/save_session.php (Protected — Organizer only)
 * Inserts a new session when `id` is null/0, or updates an existing session.
 */
function handleSaveSession()
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        sendJson([
            'success' => false,
            'message' => 'Method not allowed. Use POST.'
        ], 405);
    }

    requireAuth();

    $data        = getRequestData();
    $id          = is_numeric($data['id'] ?? null) ? (int) $data['id'] : 0;
    $title       = sanitize($data['title'] ?? '');
    $date        = sanitize($data['date'] ?? '');
    $timeStart   = sanitize($data['time_start'] ?? '');
    $timeEnd     = sanitize($data['time_end'] ?? '');
    $room        = sanitize($data['room'] ?? '');
    $description = sanitize($data['description'] ?? '');
    $speakerName = trim((string) ($data['speaker'] ?? ''));

    if ($title === '' || $date === '' || $timeStart === '' || $timeEnd === '' || $room === '') {
        sendJson([
            'success' => false,
            'message' => 'Title, date, start time, end time, and room are required.'
        ], 400);
    }

    if (substr($timeEnd, 0, 5) <= substr($timeStart, 0, 5)) {
        sendJson([
            'success' => false,
            'message' => 'End time must be after start time.'
        ], 400);
    }

    // Resolve speaker_id from provided ID or speaker name
    $speakerId = null;
    if (is_numeric($data['speaker_id'] ?? null)) {
        $speakerId = (int) $data['speaker_id'];
    } elseif ($speakerName !== '') {
        $sp = findSpeakerByName($speakerName);
        if ($sp) {
            $speakerId = (int) $sp['id'];
        }
    }

    // Compute day_number relative to conference start_date unless explicitly provided
    if (is_numeric($data['day'] ?? null) && (int) $data['day'] > 0) {
        $dayNumber = (int) $data['day'];
    } else {
        $conf      = getConferenceInfo();
        $startTs   = $conf ? strtotime((string) $conf['start_date']) : false;
        $sessionTs = strtotime($date);
        if ($startTs !== false && $sessionTs !== false) {
            $dayNumber = max(1, (int) floor(($sessionTs - $startTs) / 86400) + 1);
        } else {
            $dayNumber = 1;
        }
    }

    $fields = [
        'day_number'  => $dayNumber,
        'date'        => $date,
        'time_start'  => substr($timeStart, 0, 5),
        'time_end'    => substr($timeEnd, 0, 5),
        'title'       => $title,
        'description' => $description,
        'speaker_id'  => $speakerId,
        'room'        => $room,
    ];

    if ($id > 0) {
        $existing = getSessionById($id);
        if (!$existing) {
            sendJson([
                'success' => false,
                'message' => 'Session not found.'
            ], 404);
        }

        updateSession($id, $fields);
        sendJson([
            'success' => true,
            'message' => 'Session updated successfully.'
        ]);
    }

    $newId = createSession($fields);
    sendJson([
        'success' => true,
        'id'      => $newId,
        'message' => 'Session saved successfully.'
    ], 201);
}

/**
 * DELETE or POST /backend/delete_session.php?id=101 (Protected — Organizer only)
 */
function handleDeleteSession()
{
    $method = $_SERVER['REQUEST_METHOD'];
    if ($method !== 'DELETE' && $method !== 'POST') {
        sendJson([
            'success' => false,
            'message' => 'Method not allowed. Use DELETE or POST.'
        ], 405);
    }

    requireAuth();

    $data = getRequestData();
    $id   = (int) ($_GET['id'] ?? $data['id'] ?? 0);

    if ($id <= 0) {
        sendJson([
            'success' => false,
            'message' => 'Valid session ID is required.'
        ], 400);
    }

    $existing = getSessionById($id);
    if (!$existing) {
        sendJson([
            'success' => false,
            'message' => 'Session not found.'
        ], 404);
    }

    deleteSession($id);
    sendJson([
        'success' => true,
        'message' => 'Session deleted successfully.'
    ]);
}
