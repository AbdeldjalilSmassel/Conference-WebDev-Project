/**
 * Organizer Auth Guard & Mobile Navigation Drawer (frontend/assets/js/auth_guard.js)
 * 1. Checks PHP session via check_auth.php on protected organizer pages.
 * 2. Redirects to login.html if the backend responds 401 or unauthenticated.
 * 3. Injects a mobile Menu button & backdrop so the sidebar works cleanly on small screens.
 */
document.addEventListener('DOMContentLoaded', function () {
    // --- 1. Auth Session Check ---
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

    // --- 2. Mobile Sidebar Drawer Setup ---
    const sidebar = document.querySelector('.sidebar');
    const topHeader = document.querySelector('.top-header');
    if (sidebar && topHeader) {
        const menuBtn = document.createElement('button');
        menuBtn.type = 'button';
        menuBtn.className = 'mobile-menu-btn';
        menuBtn.setAttribute('aria-label', 'Open organizer menu');
        menuBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg> Menu';

        const backdrop = document.createElement('div');
        backdrop.className = 'sidebar-backdrop';

        topHeader.insertBefore(menuBtn, topHeader.firstChild);
        document.body.appendChild(backdrop);

        function closeDrawer() {
            sidebar.classList.remove('mobile-open');
            backdrop.classList.remove('open');
        }

        menuBtn.addEventListener('click', function () {
            sidebar.classList.toggle('mobile-open');
            backdrop.classList.toggle('open');
        });

        backdrop.addEventListener('click', closeDrawer);
        sidebar.querySelectorAll('a').forEach(function (link) {
            link.addEventListener('click', closeDrawer);
        });
    }
});
