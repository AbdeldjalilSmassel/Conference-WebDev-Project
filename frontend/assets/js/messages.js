<<<<<<< HEAD
document.addEventListener("DOMContentLoaded", function() {

    // --- API Endpoints ---
    const apiGetUrl = '../backend/get_contact_messages.php';
    /*Has to return this json:
    [
  {
    "id": 1,
    "name": "Sarah Johnson",
    "email": "sarah.johnson@email.com",
    "subject": "Question about registration",
    "message": "Hello,\nI would like to know if students can register for the conference. Thank you!",
    "date": "Today, 10:30",
    "is_read": false
  }
]
    */
    const apiDeleteUrl = '../backend/delete_contact_message.php';
    //Return {"success": true} if deleted, or {"success": false, "message": "Error"} if it fails.

    // --- Elements ---
    const listContainer = document.getElementById('message-list-container');
    const detailsPanel = document.getElementById('message-details-panel');
    const unreadBadge = document.getElementById('unread-badge');
    const searchInput = document.getElementById('search-input');
    const filterSelect = document.getElementById('filter-select');

    let allMessages = [];
    let activeMessageId = null;

    // --- 1. FETCH MESSAGES ---
    function loadMessages() {
        fetch(apiGetUrl)
            .then(res => res.json())
            .then(data => {
                allMessages = data;
                updateUnreadCount();
                renderMessageList(allMessages);
            })
            .catch(err => {
                console.error('Error fetching messages:', err);
                listContainer.innerHTML = '<div style="text-align: center; color: var(--neon-red); padding: 20px;">Failed to load messages.</div>';
            });
    }

    // --- 2. RENDER LIST ---
    function renderMessageList(messages) {
        listContainer.innerHTML = '';

        if (messages.length === 0) {
            listContainer.innerHTML = '<div style="text-align: center; color: var(--text-muted); padding: 20px;">No messages found.</div>';
            return;
        }

        messages.forEach(msg => {
            const isActive = msg.id === activeMessageId ? 'active' : '';
            const unreadDot = !msg.is_read ? '<span class="msg-dot"></span>' : '';
            const newBadge = !msg.is_read ? '<span class="badge-new">New</span>' : '';

            // Format date if needed, assuming backend sends a formatted string or timestamp
            const displayTime = msg.date;

            const card = document.createElement('div');
            card.className = `message-card ${isActive}`;
            card.innerHTML = `
                <div class="msg-top">
                    <div class="msg-name">${unreadDot} ${msg.name}</div>
                    <div class="msg-time">${displayTime}</div>
                </div>
                <span class="msg-subject">${msg.subject}</span>
                <div class="msg-footer">
                    ${newBadge}
                    <svg style="width: 16px; height: 16px; fill: currentColor; opacity: 0.5; margin-left: auto;" viewBox="0 0 24 24"><path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z"/></svg>
                </div>
            `;

            card.addEventListener('click', () => selectMessage(msg));
            listContainer.appendChild(card);
        });
    }

    // --- 3. SELECT MESSAGE ---
    function selectMessage(msg) {
        activeMessageId = msg.id;

        // Mark as read visually (and update backend later)
        msg.is_read = true;
        updateUnreadCount();
        renderMessageList(applyFilters(allMessages)); // Refresh list UI

        // Render Details Panel
        detailsPanel.innerHTML = `
            <div class="details-header">
                <div class="details-name">${msg.name}</div>
                <div class="details-meta">
                    <div class="meta-item">
                        <svg viewBox="0 0 24 24"><path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/></svg>
                        ${msg.email}
                    </div>
                    <div class="meta-item">
                        <svg viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zM5 8V6h14v2H5z"/></svg>
                        ${msg.date}
                    </div>
                </div>
            </div>
            
            <div class="details-content">
                <div class="details-label">Subject:</div>
                <div class="details-text" style="margin-bottom: 20px;">${msg.subject}</div>
                
                <div class="details-label">Message:</div>
                <div class="details-text">${msg.message.replace(/\n/g, '<br>')}</div>
            </div>
            
            <div class="details-actions">
                <button class="btn-reply" onclick="window.location.href='mailto:${msg.email}?subject=Re: ${msg.subject}'">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 17 4 12 9 7"></polyline><path d="M20 18v-2a4 4 0 0 0-4-4H4"></path></svg>
                    Reply
                </button>
                <button class="btn-delete" onclick="deleteMessage(${msg.id})">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                    Delete
                </button>
            </div>
        `;
    }

    // --- 4. DELETE MESSAGE ---
    window.deleteMessage = function(id) {
        if (!confirm('Are you sure you want to delete this message?')) return;

        const formData = new FormData();
        formData.append('id', id);

        fetch(apiDeleteUrl, {
            method: 'POST',
            body: formData
        })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    // Remove from local array
                    allMessages = allMessages.filter(m => m.id !== id);

                    // Reset details panel
                    activeMessageId = null;
                    detailsPanel.innerHTML = `
                    <div style="display: flex; flex-direction: column; justify-content: center; align-items: center; height: 100%; color: var(--text-muted); text-align: center;">
                        <svg viewBox="0 0 24 24" style="width: 60px; height: 60px; fill: var(--glass-border); margin-bottom: 20px;"><path d="M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z"/></svg>
                        <h3>Message Deleted</h3>
                        <p>Select another message from the list.</p>
                    </div>
                `;

                    updateUnreadCount();
                    renderMessageList(applyFilters(allMessages));
                } else {
                    alert(data.message || 'Failed to delete message.');
                }
            })
            .catch(err => alert('Server error. Please try again.'));
    };

    // --- 5. SEARCH & FILTER ---
    function applyFilters(messages) {
        const searchTerm = searchInput.value.toLowerCase();
        const filterValue = filterSelect.value;

        return messages.filter(msg => {
            // Search match
            const matchesSearch =
                msg.name.toLowerCase().includes(searchTerm) ||
                msg.email.toLowerCase().includes(searchTerm) ||
                msg.subject.toLowerCase().includes(searchTerm) ||
                msg.message.toLowerCase().includes(searchTerm);

            // Filter match
            let matchesFilter = true;
            if (filterValue === 'unread') matchesFilter = !msg.is_read;
            if (filterValue === 'read') matchesFilter = msg.is_read;

            return matchesSearch && matchesFilter;
        });
    }

    searchInput.addEventListener('input', () => renderMessageList(applyFilters(allMessages)));
    filterSelect.addEventListener('change', () => renderMessageList(applyFilters(allMessages)));

    // --- 6. UPDATE UNREAD BADGE ---
    function updateUnreadCount() {
        const unreadCount = allMessages.filter(m => !m.is_read).length;
        if (unreadCount > 0) {
            unreadBadge.textContent = `${unreadCount} Unread`;
            unreadBadge.style.display = 'flex';
        } else {
            unreadBadge.style.display = 'none';
        }
    }

    // --- Initial Load ---
    loadMessages();
});
=======
// FIX: Added Contact Messages script so the organizer sidebar link loads visitor messages from the backend.
document.addEventListener("DOMContentLoaded", function () {
    const API_GET_MESSAGES = '../../backend/get_messages.php';
    /*
    Expected JSON output:
    [
        {
            "id": 1,
            "name": "Sara Mansouri",
            "email": "sara@example.com",
            "subject": "Student discount question",
            "message": "Hello, is registration free for students?",
            "created_at": "02 Dec 2026"
        }
    ]
    */

    const tableBody = document.getElementById('messages-table-body');

    fetch(API_GET_MESSAGES)
        .then(res => res.json())
        .then(data => {
            tableBody.innerHTML = '';

            if (!Array.isArray(data) || data.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 24px; color: var(--text-muted);">No contact messages yet.</td></tr>';
                return;
            }

            data.forEach(msg => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td><strong>${msg.name || ''}</strong></td>
                    <td>${msg.email || ''}</td>
                    <td>${msg.subject || ''}</td>
                    <td>${msg.message || ''}</td>
                    <td>${msg.created_at || ''}</td>
                `;
                tableBody.appendChild(tr);
            });
        })
        .catch(err => {
            console.error('Error loading contact messages:', err);
            tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding: 24px; color: var(--text-muted);">Could not load messages (backend not connected yet).</td></tr>';
        });
});
>>>>>>> origin/main
