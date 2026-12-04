document.addEventListener("DOMContentLoaded", function() {
    // FIX: Organizer pages live in frontend/organizer/, so root backend/ is ../../backend/
    const apiGetUrl = '../../backend/get_team.php';
    const apiSaveUrl = '../../backend/save_team_member.php';
    const apiDeleteUrl = '../../backend/delete_team_member.php';

    // FIX: Replaced defunct https://via.placeholder.com/150 with an inline SVG avatar fallback
    const DEFAULT_AVATAR = "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 150 150'%3E%3Crect width='150' height='150' fill='%232b1745'/%3E%3Ccircle cx='75' cy='58' r='26' fill='%23b8b5c6'/%3E%3Cpath d='M30 135c0-25 20-42 45-42s45 17 45 42' fill='%23b8b5c6'/%3E%3C/svg%3E";

    const tableBody = document.getElementById('team-table-body');
    const toast = document.getElementById('toast');

    // --- EDIT FORM (RIGHT PANEL) ---
    const editForm = document.getElementById('team-form');
    const formTitle = document.getElementById('form-title');
    const btnCancelEdit = document.getElementById('btn-cancel-edit');
    const btnDelete = document.getElementById('btn-delete');
    const avatarPreview = document.getElementById('avatar-preview');
    const avatarInput = document.getElementById('avatar-input');

    // --- ADD FORM (MODAL) ---
    const modal = document.getElementById('add-member-modal');
    const btnAddNew = document.getElementById('btn-add-new');
    const btnCloseModal = document.getElementById('close-modal');
    const btnCancelAdd = document.getElementById('btn-cancel-add');
    const addForm = document.getElementById('add-member-form');
    const addAvatarPreview = document.getElementById('add-avatar-preview');
    const addAvatarInput = document.getElementById('add-avatar-input');

    // --- 1. FETCH TEAM MEMBERS ---
    function loadTeam() {
        fetch(apiGetUrl)
            .then(res => res.json())
            .then(data => {
                tableBody.innerHTML = '';

                if (data.length === 0) {
                    tableBody.innerHTML = '<tr><td colspan="4" style="text-align:center;">No team members added yet.</td></tr>';
                    return;
                }

                data.forEach(member => {
                    const tr = document.createElement('tr');
                    // FIX: Use root-relative /backend/... (or full http) URLs directly instead of broken ../ prefix
                    const imgSrc = member.photo
                        ? (member.photo.startsWith('/') || member.photo.startsWith('http') ? member.photo : `../../${member.photo}`)
                        : DEFAULT_AVATAR;

                    tr.innerHTML = `
                        <td>
                            <div class="member-info">
                                <img src="${imgSrc}" alt="Avatar" class="avatar">
                                <span class="member-name">${member.name}</span>
                            </div>
                        </td>
                        <td class="member-role">${member.role}</td>
                        <td class="member-inst">${member.institution}</td>
                        <td><button class="btn-edit" data-id="${member.id}">Edit</button></td>
                    `;

                    // When row is clicked, populate the right-side panel
                    tr.addEventListener('click', () => {
                        document.querySelectorAll('tr').forEach(r => r.classList.remove('active-row'));
                        tr.classList.add('active-row');
                        populateEditForm(member);
                    });

                    tableBody.appendChild(tr);
                });
            })
            .catch(err => console.error('Error fetching team:', err));
    }

    // --- 2. POPULATE EDIT FORM (Right Panel) ---
    function populateEditForm(member) {
        formTitle.textContent = "Edit team member";
        document.getElementById('member-id').value = member.id;
        document.getElementById('full-name').value = member.name;
        document.getElementById('role').value = member.role;
        document.getElementById('institution').value = member.institution;

        // FIX: Use root-relative /backend/... (or full http) URLs directly instead of broken ../ prefix
        const imgSrc = member.photo
            ? (member.photo.startsWith('/') || member.photo.startsWith('http') ? member.photo : `../../${member.photo}`)
            : DEFAULT_AVATAR;
        avatarPreview.src = imgSrc;

        btnDelete.style.display = 'flex';
    }

    // Clear edit form (Reset state)
    function resetEditForm() {
        document.querySelectorAll('tr').forEach(r => r.classList.remove('active-row'));
        editForm.reset();
        document.getElementById('member-id').value = '';
        avatarPreview.src = DEFAULT_AVATAR;
        formTitle.textContent = "Edit team member";
        btnDelete.style.display = 'none';
    }

    btnCancelEdit.addEventListener('click', (e) => {
        e.preventDefault();
        resetEditForm();
    });

    // --- 3. MODAL LOGIC (Add Member) ---
    btnAddNew.addEventListener('click', () => {
        addForm.reset();
        addAvatarPreview.src = DEFAULT_AVATAR;
        modal.style.display = 'flex';
    });

    function closeModal() {
        modal.style.display = 'none';
    }

    btnCloseModal.addEventListener('click', closeModal);
    btnCancelAdd.addEventListener('click', closeModal);

    // Close modal when clicking outside the box
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    // --- 4. IMAGE PREVIEWS ---
    // Edit form preview
    avatarInput.addEventListener('change', function() {
        const file = this.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) { avatarPreview.src = e.target.result; }
            reader.readAsDataURL(file);
        }
    });

    // Add form preview
    addAvatarInput.addEventListener('change', function() {
        const file = this.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) { addAvatarPreview.src = e.target.result; }
            reader.readAsDataURL(file);
        }
    });

    // --- 5. SAVE (Edit Form) ---
    editForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const btnSave = document.getElementById('btn-save-edit');
        btnSave.textContent = 'Saving...';
        btnSave.disabled = true;

        const formData = new FormData(this);

        fetch(apiSaveUrl, {
            method: 'POST',
            body: formData
        })
            .then(res => res.json())
            .then(data => {
                btnSave.textContent = 'Save changes';
                btnSave.disabled = false;

                if (data.success) {
                    showToast('Team member updated!', false);
                    loadTeam();
                    resetEditForm();
                } else {
                    showToast(data.message || 'Error saving.', true);
                }
            })
            .catch(err => {
                btnSave.textContent = 'Save changes';
                btnSave.disabled = false;
                showToast('Server error.', true);
            });
    });

    // --- 6. SAVE (Add Form Modal) ---
    addForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const btnSave = document.getElementById('btn-save-add');
        btnSave.textContent = 'Adding...';
        btnSave.disabled = true;

        const formData = new FormData(this);

        fetch(apiSaveUrl, {
            method: 'POST',
            body: formData
        })
            .then(res => res.json())
            .then(data => {
                btnSave.textContent = 'Add member';
                btnSave.disabled = false;

                if (data.success) {
                    showToast('Team member added!', false);
                    closeModal();
                    loadTeam(); // Refresh table
                } else {
                    showToast(data.message || 'Error adding member.', true);
                }
            })
            .catch(err => {
                btnSave.textContent = 'Add member';
                btnSave.disabled = false;
                showToast('Server error.', true);
            });
    });

    // --- 7. DELETE ---
    btnDelete.addEventListener('click', function() {
        const id = document.getElementById('member-id').value;
        if (!id) return;

        if (confirm('Are you sure you want to delete this team member?')) {
            btnDelete.textContent = 'Deleting...';

            const formData = new FormData();
            formData.append('id', id);

            fetch(apiDeleteUrl, {
                method: 'POST',
                body: formData
            })
                .then(res => res.json())
                .then(data => {
                    btnDelete.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg> Delete team member`;

                    if (data.success) {
                        showToast('Member deleted.', false);
                        loadTeam();
                        resetEditForm();
                    } else {
                        showToast(data.message || 'Error deleting.', true);
                    }
                })
                .catch(err => {
                    btnDelete.innerHTML = `Delete team member`;
                    showToast('Server error.', true);
                });
        }
    });

    // --- 8. TOAST HELPER ---
    function showToast(message, isError) {
        toast.textContent = message;
        toast.className = isError ? 'error' : '';
        toast.classList.add('show');
        setTimeout(() => { toast.classList.remove('show'); }, 3000);
    }

    // Initial Setup
    loadTeam();
    resetEditForm();
});