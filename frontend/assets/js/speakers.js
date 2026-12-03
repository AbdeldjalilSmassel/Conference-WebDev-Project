document.addEventListener("DOMContentLoaded", function() {

    // =========================================================================
    // ⚠️ SET YOUR BACKEND PHP FILE PATHS HERE (YOUR FRIEND CAN CHANGE THESE)
    // FIX: Organizer pages live in frontend/organizer/, so root backend/ is ../../backend/
    // =========================================================================
    const API_GET_SPEAKERS   = '../../backend/get_speakers.php';
    const API_GET_SPEAKER    = '../../backend/get_speaker.php';
    const API_SAVE_SPEAKER   = '../../backend/save_speaker.php';
    const API_DELETE_SPEAKER = '../../backend/delete_speaker.php';
    // =========================================================================


    // =========================================================================
    // 📄 EXPECTED JSON OUTPUT FROM PHP FILES
    // =========================================================================
    /*
    1. API_GET_SPEAKERS (get_speakers.php)
    -------------------------------------------------------------------------
    Expected JSON Output (Array of objects):
    [
        {
            "id": 1,
            "name": "Amel Benali",
            "topic": "Opening Keynote",
            "photo": "../uploads/speakers/amel.jpg"
        },
        {
            "id": 2,
            "name": "Karim Bensaïd",
            "topic": "Applied AI",
            "photo": "../uploads/speakers/karim.jpg"
        }
    ]

    2. API_GET_SPEAKER (get_speaker.php?id=1)
    -------------------------------------------------------------------------
    Expected JSON Output (Single object):
    {
        "id": 1,
        "name": "Amel Benali",
        "topic": "Opening Keynote",
        "biography": "Amel Benali is a researcher and conference chair...",
        "photo": "../uploads/speakers/amel.jpg"
    }

    3. API_SAVE_SPEAKER (save_speaker.php)
    -------------------------------------------------------------------------
    Note: This must accept POST requests with FormData (for image upload).
    Expected JSON Output:
    { "success": true, "message": "Speaker saved successfully" }

    4. API_DELETE_SPEAKER (delete_speaker.php)
    -------------------------------------------------------------------------
    Expected JSON Output:
    { "success": true, "message": "Speaker deleted" }
    */
    // =========================================================================

    // FIX: Replaced defunct https://via.placeholder.com/150 with an inline SVG avatar fallback
    const DEFAULT_AVATAR = "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 150 150'%3E%3Crect width='150' height='150' fill='%232b1745'/%3E%3Ccircle cx='75' cy='58' r='26' fill='%23b8b5c6'/%3E%3Cpath d='M30 135c0-25 20-42 45-42s45 17 45 42' fill='%23b8b5c6'/%3E%3C/svg%3E";

    let currentSpeakerId = null;

    // DOM Elements
    const tableBody = document.getElementById('speakers-table-body');
    const editForm = document.getElementById('edit-speaker-form');
    const editPreview = document.getElementById('edit-avatar-preview');
    const addPreview = document.getElementById('add-avatar-preview');
    const modalOverlay = document.getElementById('add-speaker-modal');
    const toast = document.getElementById('toast');

    // Helper: Toast
    function showToast(message, isError = false) {
        toast.textContent = message;
        toast.className = isError ? 'show error' : 'show';
        setTimeout(() => { toast.className = toast.className.replace('show', ''); }, 3000);
    }

    // 1. Fetch and Render Speakers List
    function loadSpeakers() {
        fetch(API_GET_SPEAKERS)
            .then(res => res.json())
            .then(data => {
                tableBody.innerHTML = '';

                if (!data || data.length === 0) {
                    tableBody.innerHTML = `<tr><td colspan="3" style="text-align: center; padding: 20px;">No speakers found.</td></tr>`;
                    return;
                }

                data.forEach(speaker => {
                    const tr = document.createElement('tr');
                    if (speaker.id == currentSpeakerId) tr.classList.add('active-row');

                    // Fallback image if photo is missing
                    const imgSrc = speaker.photo ? speaker.photo : DEFAULT_AVATAR;

                    tr.innerHTML = `
                        <td>
                            <div class="member-info">
                                <img src="${imgSrc}" alt="${speaker.name}" class="avatar">
                                <span class="member-name">${speaker.name}</span>
                            </div>
                        </td>
                        <td>${speaker.topic}</td>
                        <td style="text-align: right;">
                            <button class="btn-edit" onclick="editSpeaker(${speaker.id})">Edit</button>
                        </td>
                    `;
                    tableBody.appendChild(tr);
                });
            })
            .catch(err => console.error("Error loading speakers:", err));
    }

    // 2. Handle Edit Click
    window.editSpeaker = function(id) {
        currentSpeakerId = id;
        loadSpeakers(); // To highlight the row

        fetch(`${API_GET_SPEAKER}?id=${id}`)
            .then(res => res.json())
            .then(data => {
                if (!data || data.error) return;

                document.getElementById('edit-speaker-id').value = data.id;
                document.getElementById('edit-name').value = data.name;
                document.getElementById('edit-bio').value = data.biography;
                document.getElementById('edit-topic').value = data.topic;

                // Set image preview
                if (data.photo) {
                    editPreview.src = data.photo;
                } else {
                    editPreview.src = DEFAULT_AVATAR;
                }

                // Reset file input so previous selections don't linger
                document.getElementById('edit-avatar-input').value = '';
            })
            .catch(err => console.error("Error fetching speaker details:", err));
    };

    // 3. Reset Edit Form
    function resetEditForm() {
        editForm.reset();
        document.getElementById('edit-speaker-id').value = '';
        editPreview.src = DEFAULT_AVATAR;
        currentSpeakerId = null;
        loadSpeakers();
    }
    document.getElementById('btn-cancel-edit').addEventListener('click', resetEditForm);

    // 4. Image Preview Logic
    document.getElementById('edit-avatar-input').addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) editPreview.src = URL.createObjectURL(file);
    });

    document.getElementById('add-avatar-input').addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) addPreview.src = URL.createObjectURL(file);
    });

    // 5. Modal Logic (Add Speaker)
    document.getElementById('btn-add-speaker').addEventListener('click', () => {
        document.getElementById('add-speaker-form').reset();
        addPreview.src = DEFAULT_AVATAR;
        modalOverlay.style.display = 'flex';
    });

    document.getElementById('close-modal').addEventListener('click', () => {
        modalOverlay.style.display = 'none';
    });

    document.getElementById('btn-cancel-add').addEventListener('click', () => {
        modalOverlay.style.display = 'none';
    });

    // 6. Save Edit Form (Uses FormData for image upload)
    editForm.addEventListener('submit', function(e) {
        e.preventDefault();

        const formData = new FormData(this);
        formData.append('id', currentSpeakerId); // Append the ID for updating

        fetch(API_SAVE_SPEAKER, {
            method: 'POST',
            body: formData // No headers needed, browser sets multipart/form-data automatically
        })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    showToast('Speaker updated successfully!');
                    loadSpeakers();
                } else {
                    showToast(data.message, true);
                }
            })
            .catch(err => console.error("Error saving speaker:", err));
    });

    // 7. Save Add Form (Uses FormData)
    document.getElementById('add-speaker-form').addEventListener('submit', function(e) {
        e.preventDefault();

        const formData = new FormData(this);
        // No ID appended here, this is a new record

        fetch(API_SAVE_SPEAKER, {
            method: 'POST',
            body: formData
        })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    showToast('Speaker added successfully!');
                    modalOverlay.style.display = 'none';
                    loadSpeakers();
                } else {
                    showToast(data.message, true);
                }
            })
            .catch(err => console.error("Error adding speaker:", err));
    });

    // 8. Delete Speaker
    document.getElementById('btn-delete-speaker').addEventListener('click', function() {
        if (!currentSpeakerId) {
            showToast("Please select a speaker to delete.", true);
            return;
        }

        if (confirm("Are you sure you want to delete this speaker? This cannot be undone.")) {
            fetch(`${API_DELETE_SPEAKER}?id=${currentSpeakerId}`, { method: 'DELETE' })
                .then(res => res.json())
                .then(data => {
                    if (data.success) {
                        showToast('Speaker deleted.');
                        resetEditForm();
                    } else {
                        showToast(data.message, true);
                    }
                })
                .catch(err => console.error("Error deleting speaker:", err));
        }
    });

    // Initial Load
    loadSpeakers();
});