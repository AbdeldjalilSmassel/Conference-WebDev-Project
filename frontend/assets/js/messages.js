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
