document.addEventListener("DOMContentLoaded", function() {

    // --- 1. SETUP API ENDPOINTS ---
    // FIX: Organizer pages are inside frontend/organizer/, so root backend/ is ../../backend/
    const fetchUrl = '../../backend/get_conference_info.php';
    /*Make sure it returns this:
    {
  "name": "INNOVEX 2026",
  "theme": "Technology & Innovation",
  "description": "INNOVEX is a...",
  "start_date": "26 Dec 2026",
  "end_date": "28 Dec 2026",
  "venue": "Zenith",
  "address": "Constantine",
  "latitude": "36.3650",
  "longitude": "6.6147",
  "capacity": 500,
  "target_audience": "Students, researchers...",
  "objectives": [
    "Promote innovation...",
    "Share knowledge..."
  ]
}

    */
    const saveUrl = '../../backend/update_conference_info.php'; // FIX: Use ../../backend/ from frontend/organizer/
    /*Make sure it returns { "success" : true}  or {"success": false, "message": "Error details here"} */
    // --- 2. OBJECTIVES LOGIC ---
    const objectivesContainer = document.getElementById('objectives-container');
    const addObjectiveBtn = document.getElementById('add-objective-btn');

    // Function to create a new objective input row
    function createObjectiveRow(value = '') {
        const div = document.createElement('div');
        div.className = 'objective-item';
        div.innerHTML = `
            <input type="text" class="form-control objective-input" name="objectives[]" value="${value}" placeholder="Enter objective" required>
            <button type="button" class="btn-remove-objective">
                <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            </button>
        `;

        // Add delete event listener
        div.querySelector('.btn-remove-objective').addEventListener('click', function() {
            div.remove();
        });

        return div;
    }

    // Add button click event
    addObjectiveBtn.addEventListener('click', function() {
        objectivesContainer.appendChild(createObjectiveRow());
    });

    // --- 3. FETCH EXISTING DATA ON LOAD ---
    fetch(fetchUrl)
        .then(response => response.json())
        .then(data => {
            if (data.error) {
                console.error(data.error);
                return;
            }

            // Populate text inputs
            document.getElementById('conf-name').value = data.name || '';
            document.getElementById('conf-theme').value = data.theme || '';
            document.getElementById('conf-desc').value = data.description || '';
            document.getElementById('start-date').value = data.start_date || '';
            document.getElementById('end-date').value = data.end_date || '';
            document.getElementById('venue').value = data.venue || '';
            document.getElementById('address').value = data.address || '';
            document.getElementById('latitude').value = data.latitude || '';
            document.getElementById('longitude').value = data.longitude || '';
            document.getElementById('capacity').value = data.capacity || '';
            document.getElementById('target-audience').value = data.target_audience || '';
            // FIX: Populate the topics field when loading conference info
            document.getElementById('topics').value = data.topics || '';

            // Populate objectives
            if (data.objectives && data.objectives.length > 0) {
                data.objectives.forEach(obj => {
                    objectivesContainer.appendChild(createObjectiveRow(obj));
                });
            } else {
                // If no objectives exist, add one empty row by default
                objectivesContainer.appendChild(createObjectiveRow());
            }
        })
        .catch(error => console.error('Error fetching data:', error));

    // --- 4. SAVE DATA ---
    const form = document.getElementById('conference-form');
    const saveBtn = document.getElementById('save-btn');
    const toast = document.getElementById('toast');

    form.addEventListener('submit', function(e) {
        e.preventDefault();
    });

    saveBtn.addEventListener('click', function() {
        // Basic validation
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';

        // Collect form data
        const formData = new FormData(form);

        fetch(saveUrl, {
            method: 'POST',
            body: formData
        })
            .then(response => response.json())
            .then(data => {
                saveBtn.disabled = false;
                saveBtn.textContent = 'Save changes';

                if (data.success) {
                    showToast('Changes saved successfully!', false);
                } else {
                    showToast(data.message || 'Failed to save changes.', true);
                }
            })
            .catch(error => {
                console.error('Error saving:', error);
                saveBtn.disabled = false;
                saveBtn.textContent = 'Save changes';
                showToast('Server error. Please try again.', true);
            });
    });

    // --- 5. TOAST NOTIFICATION HELPER ---
    function showToast(message, isError) {
        toast.textContent = message;
        toast.className = isToastError(isError);
        toast.classList.add('show');

        setTimeout(function(){ toast.classList.remove('show'); }, 3000);
    }

    function isToastError(isError) {
        return isError ? 'error' : '';
    }
});