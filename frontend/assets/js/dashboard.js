document.addEventListener("DOMContentLoaded", function() {

    // FIX: Organizer pages are inside frontend/organizer/, so root backend/ is ../../backend/
    const apiEndpoint = '../../backend/get_dashboard_data.php';
    /*Make sure the php return this json:
   {
    "stats": {
        "total": 520,
        "confirmed": 450,
        "pending": 50,
        "rejected": 20,
        "remaining": 50
    },
    "latest_registrations": [
        {
            "name": "Ahmed Benamar",
            "email": "ahmed.benamar@example.com",
            "category": "Researcher",
            "date": "02 Dec 2026",
            "status": "Confirmed"
        },
        {
            "name": "Yasmine Boudiaf",
            "email": "yasmine.boudiaf@example.com",
            "category": "Student",
            "date": "02 Dec 2026",
            "status": "Pending"
        }
    ]
}


   */

    // 2. Fetch the data
    fetch(apiEndpoint)
        .then(response => response.json())
        .then(data => {
            // 3. Update the Stat Cards
            if (data.stats) {
                document.getElementById('stat-total').textContent = data.stats.total;
                document.getElementById('stat-confirmed').textContent = data.stats.confirmed;
                document.getElementById('stat-pending').textContent = data.stats.pending;
                document.getElementById('stat-rejected').textContent = data.stats.rejected;
                document.getElementById('stat-remaining').textContent = data.stats.remaining;
            }

            // 4. Update the Latest Registrations Table
            const tableBody = document.getElementById('latest-registrations-body');
            tableBody.innerHTML = ''; // Clear the hardcoded rows

            if (data.latest_registrations && data.latest_registrations.length > 0) {
                data.latest_registrations.forEach(reg => {
                    // Determine the CSS class for the status badge
                    let statusClass = 'status-pending';
                    if (reg.status.toLowerCase() === 'confirmed') statusClass = 'status-confirmed';
                    if (reg.status.toLowerCase() === 'rejected') statusClass = 'status-rejected';

                    // Create the row
                    const row = `
                        <tr>
                            <td><strong>${reg.name}</strong></td>
                            <td>${reg.email}</td>
                            <td>${reg.category}</td>
                            <td>${reg.date}</td>
                            <td><span class="status-badge ${statusClass}">${reg.status}</span></td>
                        </tr>
                    `;
                    tableBody.insertAdjacentHTML('beforeend', row);
                });
            } else {
                tableBody.innerHTML = '<tr><td colspan="5" style="text-align:center;">No registrations yet.</td></tr>';
            }
        })
        .catch(error => {
            console.error('Error fetching dashboard data:', error);
        });
});