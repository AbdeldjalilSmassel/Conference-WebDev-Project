document.addEventListener("DOMContentLoaded", function() {

    // =========================================================================
    // ⚠️ BACKEND API ENDPOINTS (YOUR FRIEND CAN CHANGE THESE)
    // FIX: Organizer pages live in frontend/organizer/, so root backend/ is ../../backend/
    // =========================================================================
    const API_GET_REGISTRATIONS   = '../../backend/get_registrations.php';
    const API_GET_DETAILS         = '../../backend/get_registration_details.php';
    const API_UPDATE_REGISTRATION = '../../backend/update_registration.php';
    const API_UPDATE_STATUS       = '../../backend/update_status.php';
    const API_DELETE_REGISTRATION = '../../backend/delete_registration.php';
    const API_EXPORT_CSV          = '../../backend/export_csv.php';

    // Configuration Variables
    let currentPage = 1;
    let totalPages = 1;
    let currentFilters = { search: '', status: '', category: '' };
    let selectedRegistrationId = null;
    let isEditing = false;

    // DOM Elements
    const tableBody = document.getElementById('registrations-table-body');
    const pageInfo = document.getElementById('page-info');
    const paginationControls = document.getElementById('pagination-controls');
    const searchInput = document.getElementById('search-input');
    const filterStatus = document.getElementById('filter-status');
    const filterCategory = document.getElementById('filter-category');
    const toast = document.getElementById('toast');

    // Details Panel Elements
    const noSelectionMsg = document.getElementById('no-selection-msg');
    const detailsContent = document.getElementById('details-content');
    const btnToggleEdit = document.getElementById('btn-toggle-edit');
    const detailInputs = document.querySelectorAll('.detail-input');

    // Helper: Toast
    function showToast(message, isError = false) {
        toast.textContent = message;
        toast.className = isError ? 'show error' : 'show';
        setTimeout(() => { toast.className = toast.className.replace('show', ''); }, 3000);
    }

    // =========================================================================
    // 📄 EXPECTED JSON OUTPUT FROM PHP FILES
    // =========================================================================
    /*
    1. API_GET_REGISTRATIONS (get_registrations.php?page=1&search=&status=&category=)
       Output:
       {
           "data": [
               { "id": 1, "name": "Ahmed Benamar", "email": "ahmed@example.com", "category": "Researcher", "date": "02 Dec 2026", "status": "Confirmed" },
               { "id": 2, "name": "Yasmine Boudiaf", "email": "yasmine@example.com", "category": "Student", "date": "02 Dec 2026", "status": "Pending" }
           ],
           "total": 520,
           "page": 1,
           "totalPages": 130
       }

    2. API_GET_DETAILS (get_registration_details.php?id=2)
       Output:
       {
           "id": 2, "name": "Yasmine Boudiaf", "category": "Student", "email": "yasmine@example.com",
           "phone": "+213 555 012 345", "organization": "University of Constantine",
           "date": "02 Dec 2026", "status": "Pending"
       }

    3. API_UPDATE_REGISTRATION (POST) & API_UPDATE_STATUS (POST)
       Output: { "success": true, "message": "Updated successfully" }

    4. API_DELETE_REGISTRATION (POST/DELETE)
       Output: { "success": true, "message": "Deleted successfully" }
    */
    // =========================================================================

    // 1. Fetch and Render Table
    function loadRegistrations() {
        const url = `${API_GET_REGISTRATIONS}?page=${currentPage}&search=${encodeURIComponent(currentFilters.search)}&status=${currentFilters.status}&category=${currentFilters.category}`;

        fetch(url)
            .then(res => res.json())
            .then(data => {
                tableBody.innerHTML = '';
                totalPages = data.totalPages;

                if (!data.data || data.data.length === 0) {
                    tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 30px;">No registrations found.</td></tr>`;
                    updatePaginationUI(0, 0, 0);
                    return;
                }

                data.data.forEach(reg => {
                    let badgeClass = 'status-pending';
                    if (reg.status === 'Confirmed') badgeClass = 'status-confirmed';
                    if (reg.status === 'Rejected') badgeClass = 'status-rejected';

                    const tr = document.createElement('tr');
                    if (reg.id == selectedRegistrationId) tr.classList.add('active-row');

                    tr.innerHTML = `
                        <td>
                            <div class="member-info">
                                <span class="member-name">${reg.name}</span>
                                <span class="member-email">${reg.email}</span>
                            </div>
                        </td>
                        <td>${reg.category}</td>
                        <td>${reg.date}</td>
                        <td><span class="status-badge ${badgeClass}">${reg.status}</span></td>
                        <td style="text-align: right;">
                            <button class="btn-view" onclick="viewRegistration(${reg.id})">View</button>
                        </td>
                    `;
                    tableBody.appendChild(tr);
                });

                updatePaginationUI(data.page, data.data.length, data.total);
            })
            .catch(err => console.error("Error loading table:", err));
    }

    // Make viewRegistration global so the inline onclick works
    window.viewRegistration = function(id) {
        selectedRegistrationId = id;
        isEditing = false;
        loadRegistrations(); // To highlight the row

        // Fetch Details
        fetch(`${API_GET_DETAILS}?id=${id}`)
            .then(res => res.json())
            .then(data => {
                noSelectionMsg.style.display = 'none';
                detailsContent.style.display = 'block';

                // Update Status Badge
                const badge = document.getElementById('detail-status-badge');
                badge.textContent = data.status;
                badge.className = `status-badge status-${data.status.toLowerCase()}`;

                // Populate Inputs
                document.getElementById('detail-name').value = data.name;
                document.getElementById('detail-category').value = data.category;
                document.getElementById('detail-email').value = data.email;
                document.getElementById('detail-phone').value = data.phone;
                document.getElementById('detail-org').value = data.organization;
                document.getElementById('detail-date').value = data.date;

                // Reset edit mode
                toggleEditMode(false);
            })
            .catch(err => console.error("Error loading details:", err));
    };

    // 2. Toggle Edit Mode
    btnToggleEdit.addEventListener('click', function() {
        if (!selectedRegistrationId) return;

        if (isEditing) {
            // Save Changes
            const payload = {
                id: selectedRegistrationId,
                name: document.getElementById('detail-name').value,
                category: document.getElementById('detail-category').value,
                email: document.getElementById('detail-email').value,
                phone: document.getElementById('detail-phone').value,
                organization: document.getElementById('detail-org').value
            };

            fetch(API_UPDATE_REGISTRATION, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })
                .then(res => res.json())
                .then(data => {
                    if (data.success) {
                        showToast("Information updated!");
                        toggleEditMode(false);
                        loadRegistrations(); // Refresh table if names changed
                    } else {
                        showToast(data.message, true);
                    }
                });
        } else {
            toggleEditMode(true);
        }
    });

    function toggleEditMode(edit) {
        isEditing = edit;
        detailInputs.forEach(input => {
            if (input.id !== 'detail-date') { // Date cannot be edited
                input.readOnly = !edit;
            }
        });

        if (edit) {
            btnToggleEdit.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg> Save changes`;
            btnToggleEdit.style.borderColor = "var(--neon-pink)";
            btnToggleEdit.style.color = "var(--neon-pink)";
        } else {
            btnToggleEdit.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg> Edit information`;
            btnToggleEdit.style.borderColor = "rgba(255,255,255,0.4)";
            btnToggleEdit.style.color = "#fff";
        }
    }

    // 3. Confirm / Reject Actions
    function updateStatus(newStatus) {
        if (!selectedRegistrationId) return;

        fetch(API_UPDATE_STATUS, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: selectedRegistrationId, status: newStatus })
        })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    showToast(`Registration ${newStatus}!`);
                    document.getElementById('detail-status-badge').textContent = newStatus;
                    document.getElementById('detail-status-badge').className = `status-badge status-${newStatus.toLowerCase()}`;
                    loadRegistrations();
                } else {
                    showToast(data.message, true);
                }
            });
    }

    document.getElementById('btn-confirm').addEventListener('click', () => updateStatus('Confirmed'));
    document.getElementById('btn-reject').addEventListener('click', () => updateStatus('Rejected'));

    // 4. Delete Action
    document.getElementById('btn-delete-reg').addEventListener('click', function() {
        if (!selectedRegistrationId) return;
        if (!confirm("Are you sure you want to delete this registration? This cannot be undone.")) return;

        fetch(API_DELETE_REGISTRATION, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: selectedRegistrationId })
        })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    showToast("Registration deleted.");
                    selectedRegistrationId = null;
                    detailsContent.style.display = 'none';
                    noSelectionMsg.style.display = 'block';
                    loadRegistrations();
                } else {
                    showToast(data.message, true);
                }
            });
    });

    // 5. Filters and Pagination
    function resetAndSearch() {
        currentPage = 1;
        loadRegistrations();
    }

    // FIX: Added 300ms debounced live search on input (previously only searched when pressing Enter)
    let searchDebounceTimer = null;
    searchInput.addEventListener('input', function() {
        currentFilters.search = this.value;
        clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(resetAndSearch, 300);
    });

    // Trigger search immediately on Enter
    searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            clearTimeout(searchDebounceTimer);
            resetAndSearch();
        }
    });

    filterStatus.addEventListener('change', function() {
        currentFilters.status = this.value;
        resetAndSearch();
    });

    filterCategory.addEventListener('change', function() {
        currentFilters.category = this.value;
        resetAndSearch();
    });

    function updatePaginationUI(page, count, total) {
        let start = (page - 1) * 10 + 1;
        let end = start + count - 1;
        if (count === 0) start = 0;
        pageInfo.textContent = `Showing ${start}–${end} of ${total}`;

        paginationControls.innerHTML = '';

        // Prev Button
        const prevBtn = document.createElement('button');
        prevBtn.className = `page-btn ${page === 1 ? 'disabled' : ''}`;
        prevBtn.innerHTML = '&lt;';
        prevBtn.onclick = () => { if(page > 1) { currentPage--; loadRegistrations(); } };
        paginationControls.appendChild(prevBtn);

        // Page Numbers (simplified for mockup: 1, 2, 3, ..., 130)
        // In a real scenario, you'd calculate dynamic ranges
        if (totalPages <= 5) {
            for(let i = 1; i <= totalPages; i++) {
                addPageBtn(i);
            }
        } else {
            addPageBtn(1);
            if (page > 3) paginationControls.appendChild(createEllipsis());

            let startPage = Math.max(2, page - 1);
            let endPage = Math.min(totalPages - 1, page + 1);

            for(let i = startPage; i <= endPage; i++) {
                addPageBtn(i);
            }

            if (page < totalPages - 2) paginationControls.appendChild(createEllipsis());
            addPageBtn(totalPages);
        }

        // Next Button
        const nextBtn = document.createElement('button');
        nextBtn.className = `page-btn ${page === totalPages ? 'disabled' : ''}`;
        nextBtn.innerHTML = '&gt;';
        nextBtn.onclick = () => { if(page < totalPages) { currentPage++; loadRegistrations(); } };
        paginationControls.appendChild(nextBtn);
    }

    function addPageBtn(num) {
        const btn = document.createElement('button');
        btn.className = `page-btn ${num === currentPage ? 'active' : ''}`;
        btn.textContent = num;
        btn.onclick = () => { currentPage = num; loadRegistrations(); };
        paginationControls.appendChild(btn);
    }

    function createEllipsis() {
        const span = document.createElement('span');
        span.textContent = '...';
        span.style.color = 'var(--text-muted)';
        span.style.padding = '0 5px';
        return span;
    }

    // 6. Export CSV
    document.getElementById('btn-export-csv').addEventListener('click', function() {
        window.location.href = API_EXPORT_CSV; // Triggers a file download
    });

    // Initial Load
    loadRegistrations();
});