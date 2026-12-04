/**
 * Organizer Auth Guard, Account Dropdown & Mobile Drawer (frontend/assets/js/auth_guard.js)
 * 1. Checks PHP session via check_auth.php on protected organizer pages.
 * 2. Redirects to login.html if the backend responds 401 or unauthenticated.
 * 3. Wires the .user-profile pill into a working account dropdown (Switch Account / Logout).
 * 4. Injects a mobile Menu button & backdrop so the sidebar works cleanly on small screens.
 */
document.addEventListener('DOMContentLoaded', function () {
    const profileBox = document.querySelector('.user-profile');
    let dropdownNameEl = null;
    let dropdownMetaEl = null;

    // --- 1. Build Account Dropdown inside .user-profile ---
    if (profileBox) {
        profileBox.setAttribute('tabindex', '0');
        profileBox.setAttribute('role', 'button');
        profileBox.setAttribute('aria-expanded', 'false');

        const dropdown = document.createElement('div');
        dropdown.className = 'profile-dropdown';
        dropdown.innerHTML = `
            <div class="profile-dropdown-header">
                <div class="profile-dropdown-name">Organizer</div>
                <div class="profile-dropdown-meta">Signed in</div>
            </div>
            <a href="../index.html" class="profile-dropdown-item">View Public Site</a>
            <a href="../../backend/logout.php" class="profile-dropdown-item">Switch Account</a>
            <a href="../../backend/logout.php" class="profile-dropdown-item danger">Logout</a>
        `;

        // Prevent clicking inside the menu links from toggling the closed state weirdly
        dropdown.addEventListener('click', function (e) {
            e.stopPropagation();
        });

        profileBox.appendChild(dropdown);
        dropdownNameEl = dropdown.querySelector('.profile-dropdown-name');
        dropdownMetaEl = dropdown.querySelector('.profile-dropdown-meta');

        function toggleProfileMenu(forceClose) {
            const shouldOpen = forceClose === true ? false : !profileBox.classList.contains('open');
            profileBox.classList.toggle('open', shouldOpen);
            profileBox.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
        }

        profileBox.addEventListener('click', function (e) {
            e.stopPropagation();
            toggleProfileMenu();
        });

        profileBox.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggleProfileMenu();
            } else if (e.key === 'Escape') {
                toggleProfileMenu(true);
            }
        });

        document.addEventListener('click', function () {
            toggleProfileMenu(true);
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') toggleProfileMenu(true);
        });
    }

    // --- 2. Auth Session Check ---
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

            if (data.organizer) {
                if (data.organizer.name) {
                    const profileName = document.querySelector('.user-profile > span');
                    if (profileName) profileName.textContent = data.organizer.name;
                    if (dropdownNameEl) dropdownNameEl.textContent = data.organizer.name;
                }
                if (dropdownMetaEl) {
                    const parts = [];
                    if (data.organizer.role) parts.push(data.organizer.role);
                    if (data.organizer.email) parts.push(data.organizer.email);
                    if (parts.length > 0) dropdownMetaEl.textContent = parts.join(' • ');
                }
            }
        })
        .catch(function (err) {
            console.warn('Auth guard check skipped (backend unreachable):', err);
        });

    // --- 3. Mobile Sidebar Drawer Setup ---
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
