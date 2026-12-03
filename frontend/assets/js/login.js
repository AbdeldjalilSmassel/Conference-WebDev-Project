document.addEventListener("DOMContentLoaded", function() {
    const loginForm = document.getElementById('login-form');
    const loginBtn = document.getElementById('login-btn');
    const errorMsg = document.getElementById('error-message');

    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();

        // Reset states
        errorMsg.style.display = 'none';
        loginBtn.disabled = true;
        loginBtn.innerHTML = 'Authenticating...';

        // Get form data
        const formData = new FormData(this);

        // Send to backend
        // FIX: Organizer pages are inside frontend/organizer/, so root backend/ is ../../backend/ (not ../backend/)
        fetch('../../backend/login.php', {
            method: 'POST',
            body: formData
        })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    // Success! Redirect to the dashboard
                    // Make sure your dashboard file is actually named index.html or dashboard.html
                    window.location.href = 'index.html';
                } else {
                    // Show error
                    loginBtn.disabled = false;
                    loginBtn.innerHTML = 'Sign In <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>';

                    errorMsg.textContent = data.message || 'Invalid email or password.';
                    errorMsg.style.display = 'block';
                }
            })
            .catch(error => {
                console.error('Error:', error);
                loginBtn.disabled = false;
                loginBtn.innerHTML = 'Sign In';
                errorMsg.textContent = 'Server error. Please try again later.';
                errorMsg.style.display = 'block';
            });
    });
});