document.addEventListener("DOMContentLoaded", function() {

    // =========================================================================
    // SET YOUR BACKEND PHP FILE PATHS HERE
    // FIX: Organizer pages live in frontend/organizer/, so root backend/ is ../../backend/
    // =========================================================================
    const API_GET_OPTIONS    = '../../backend/get_options.php';
    const API_GET_SESSIONS   = '../../backend/get_sessions.php';
    const API_SAVE_SESSION   = '../../backend/save_session.php';
    const API_DELETE_SESSION = '../../backend/delete_session.php';
    // =========================================================================

    // =========================================================================
    // 📄 EXPECTED JSON OUTPUT FROM PHP FILES
    // =========================================================================

    /*
    1. API_GET_OPTIONS (get_options.php)
    -------------------------------------------------------------------------
    Expected JSON Output:
    {
        "days": [
            { "id": 1, "label": "Day 1 · 26 Dec" },
            { "id": 2, "label": "Day 2 · 27 Dec" },
            { "id": 3, "label": "Day 3 · 28 Dec" }
        ],
        "speakers": [
            "Amel Benali",
            "Karim Bensaïd",
            "Yasmine Haddad"
        ],
        "rooms": [
            "Main Hall",
            "Room A",
            "Room B"
        ]
    }
    */

    /*
    2. API_GET_SESSIONS (get_sessions.php)
    -------------------------------------------------------------------------
    Expected JSON Output (Array of objects for a full day):
    [
        {
            "id": 101,
            "day": 1,
            "date": "2026-12-26",
            "time_start": "09:00:00",
            "time_end": "09:45:00",
            "title": "Opening Keynote",
            "speaker": "Amel Benali",
            "room": "Main Hall"
        },
        {
            "id": 102,
            "day": 1,
            "date": "2026-12-26",
            "time_start": "10:00:00",
            "time_end": "10:45:00",
            "title": "Applied AI",
            "speaker": "Karim Bensaïd",
            "room": "Room A"
        }
    ]

    * Note: If fetching a single session by ID (e.g. get_sessions.php?id=101),
      it should return JUST the single object: { "id": 101, "title": "..." }
    */

    /*
    3. API_SAVE_SESSION (save_session.php)
    -------------------------------------------------------------------------
    Expected JSON Output (For both Add and Update):
    {
        "success": true,
        "message": "Session saved successfully"
    }
    */

    /*
    4. API_DELETE_SESSION (delete_session.php)
    -------------------------------------------------------------------------
    Expected JSON Output:
    {
        "success": true,
        "message": "Session deleted"
    }
    */
    // =========================================================================


    let currentDay = null;
    let currentSessionId = null;
    // FIX: Track each day's real date from get_options.php (avoids hardcoded dates & UTC timezone shift)
    let dayDates = {};

    // Edit Form Elements
    const tabsContainer = document.getElementById('day-tabs');
    const tableBody = document.getElementById('sessions-table-body');
    const editForm = document.getElementById('session-form');
    const editSpeakerSelect = document.getElementById('session-speaker');
    const editRoomSelect = document.getElementById('session-room');

    // Modal Elements
    const modalOverlay = document.getElementById('add-session-modal');
    const addForm = document.getElementById('add-session-form');
    const addSpeakerSelect = document.getElementById('add-session-speaker');
    const addRoomSelect = document.getElementById('add-session-room');
    const toast = document.getElementById('toast');

    // Helper: Show Toast
    function showToast(message, isError = false) {
        toast.textContent = message;
        toast.className = isError ? 'show error' : 'show';
        setTimeout(() => { toast.className = toast.className.replace('show', ''); }, 3000);
    }

    // 1. Fetch Options (Days, Speakers, Rooms)
    function loadOptions() {
        fetch(API_GET_OPTIONS)
            .then(response => response.json())
            .then(data => {
                // Populate Tabs
                tabsContainer.innerHTML = '';
                data.days.forEach((day, index) => {
                    const btn = document.createElement('button');
                    btn.className = `tab ${index === 0 ? 'active' : ''}`;
                    btn.dataset.day = day.id;
                    btn.textContent = day.label;
                    btn.addEventListener('click', (e) => {
                        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
                        e.target.classList.add('active');
                        currentDay = e.target.dataset.day;
                        currentSessionId = null;
                        resetEditForm();
                        loadSessions();
                    });
                    tabsContainer.appendChild(btn);
                    if (day.date) dayDates[day.id] = day.date;
                    if (index === 0) currentDay = day.id;
                });

                // Populate BOTH Speaker Dropdowns (Edit + Add)
                let speakerHTML = '<option value="" disabled selected>Select a speaker</option>';
                data.speakers.forEach(speaker => {
                    speakerHTML += `<option value="${speaker}">${speaker}</option>`;
                });
                editSpeakerSelect.innerHTML = speakerHTML;
                addSpeakerSelect.innerHTML = speakerHTML;

                // Populate BOTH Room Dropdowns (Edit + Add)
                let roomHTML = '<option value="" disabled selected>Select a room</option>';
                data.rooms.forEach(room => {
                    roomHTML += `<option value="${room}">${room}</option>`;
                });
                editRoomSelect.innerHTML = roomHTML;
                addRoomSelect.innerHTML = roomHTML;

                if (currentDay) loadSessions();
            })
            .catch(error => console.error('Error loading options:', error));
    }

    // 2. Fetch Sessions for Selected Day
    function loadSessions() {
        if (!currentDay) return;

        fetch(`${API_GET_SESSIONS}?day=${currentDay}`)
            .then(response => response.json())
            .then(data => {
                tableBody.innerHTML = '';

                if (!data || data.length === 0) {
                    tableBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 20px;">No sessions for this day.</td></tr>`;
                    return;
                }

                data.forEach(session => {
                    const tr = document.createElement('tr');
                    if (session.id == currentSessionId) tr.classList.add('active-row');

                    const start = session.time_start.substring(0, 5);
                    const end = session.time_end.substring(0, 5);

                    tr.innerHTML = `
                        <td>${start}–${end}</td>
                        <td><strong>${session.title}</strong></td>
                        <td>${session.speaker}</td>
                        <td>${session.room}</td>
                        <td style="text-align: right;">
                            <button class="btn-edit" data-id="${session.id}">Edit</button>
                        </td>
                    `;
                    tableBody.appendChild(tr);
                });
            })
            .catch(error => console.error('Error fetching sessions:', error));
    }

    // 3. Handle Edit Click
    tableBody.addEventListener('click', function(e) {
        if (e.target && e.target.classList.contains('btn-edit')) {
            const id = e.target.getAttribute('data-id');
            currentSessionId = id;

            fetch(`${API_GET_SESSIONS}?id=${id}`)
                .then(response => response.json())
                .then(session => {
                    if (!session || session.error) return;

                    document.getElementById('session-id').value = session.id;
                    document.getElementById('session-title').value = session.title;
                    document.getElementById('session-date').value = session.date;
                    document.getElementById('start-time').value = session.time_start;
                    document.getElementById('end-time').value = session.time_end;
                    document.getElementById('session-speaker').value = session.speaker;
                    document.getElementById('session-room').value = session.room;

                    loadSessions();
                })
                .catch(error => console.error('Error fetching session:', error));
        }
    });

    // 4. Reset Edit Form
    function resetEditForm() {
        editForm.reset();
        document.getElementById('session-id').value = '';
        currentSessionId = null;
        loadSessions();
    }
    document.getElementById('btn-cancel-edit').addEventListener('click', resetEditForm);

    // 5. MODAL LOGIC (Add Session)
    document.getElementById('btn-add-session').addEventListener('click', () => {
        addForm.reset();
        // FIX: Use day's date from API if provided, otherwise format local YYYY-MM-DD
        // (Previously used toISOString(), which shifted the date back by 1 day in UTC+1 timezones)
        let defaultDate = dayDates[currentDay];
        if (!defaultDate) {
            const dayNum = parseInt(currentDay, 10) || 1;
            const dateObj = new Date(2026, 11, 25 + dayNum);
            const yyyy = dateObj.getFullYear();
            const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
            const dd = String(dateObj.getDate()).padStart(2, '0');
            defaultDate = `${yyyy}-${mm}-${dd}`;
        }
        document.getElementById('add-session-date').value = defaultDate;

        modalOverlay.style.display = 'flex';
    });

    document.getElementById('close-modal').addEventListener('click', () => {
        modalOverlay.style.display = 'none';
    });

    document.getElementById('btn-cancel-add').addEventListener('click', () => {
        modalOverlay.style.display = 'none';
    });

    // 6. Save Edit Form
    editForm.addEventListener('submit', function(e) {
        e.preventDefault();

        const payload = {
            id: document.getElementById('session-id').value,
            date: document.getElementById('session-date').value,
            time_start: document.getElementById('start-time').value,
            time_end: document.getElementById('end-time').value,
            title: document.getElementById('session-title').value,
            speaker: document.getElementById('session-speaker').value,
            room: document.getElementById('session-room').value
        };

        saveSession(payload);
    });

    // 7. Submit Add Form (Modal)
    addForm.addEventListener('submit', function(e) {
        e.preventDefault();

        const payload = {
            id: null, // Null means insert new
            date: document.getElementById('add-session-date').value,
            time_start: document.getElementById('add-start-time').value,
            time_end: document.getElementById('add-end-time').value,
            title: document.getElementById('add-session-title').value,
            speaker: document.getElementById('add-session-speaker').value,
            room: document.getElementById('add-session-room').value
        };

        saveSession(payload, true);
    });

    // Shared Save Function
    function saveSession(payload, isModal = false) {
        fetch(API_SAVE_SESSION, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    loadSessions();
                    if (isModal) {
                        modalOverlay.style.display = 'none';
                        showToast('Session added successfully!');
                    } else {
                        resetEditForm();
                        showToast('Session updated successfully!');
                    }
                } else {
                    showToast('Error: ' + data.message, true);
                }
            })
            .catch(error => console.error('Error saving session:', error));
    }

    // 8. Delete Session
    document.getElementById('btn-delete-session').addEventListener('click', function() {
        const id = document.getElementById('session-id').value;
        if (!id) {
            showToast("Please select a session to delete.", true);
            return;
        }

        if (confirm("Are you sure you want to delete this session?")) {
            fetch(`${API_DELETE_SESSION}?id=${id}`, { method: 'DELETE' })
                .then(response => response.json())
                .then(data => {
                    if (data.success) {
                        loadSessions();
                        resetEditForm();
                        showToast('Session deleted!');
                    } else {
                        showToast('Error deleting session: ' + data.message, true);
                    }
                })
                .catch(error => console.error('Error deleting session:', error));
        }
    });

    // Start
    loadOptions();
});