/**
 * Organizer Auth Guard (frontend/assets/js/auth_guard.js)
 * Checks PHP session via check_auth.php on protected organizer pages.
 * Redirects to login.html if the backend responds 401 or unauthenticated.
 */
document.addEventListener('DOMContentLoaded', function () {
    fetch('../../backend/check_auth.php', { credentials: 'same-origin' })
        .then(function (res) {
            if (res.status === 401) {
                window.location.href = 'login.html';
                return null;
            }
            return res.json();
        })
        .then(function (data) {
            if (!data) return;

            if (!data.authenticated) {
                window.location.href = 'login.html';
                return;
            }

            if (data.organizer && data.organizer.name) {
                const profileName = document.querySelector('.user-profile span');
                if (profileName) {
                    profileName.textContent = data.organizer.name;
                }
            }
        })
        .catch(function (err) {
            console.warn('Auth guard check skipped (backend unreachable):', err);
        });
});
