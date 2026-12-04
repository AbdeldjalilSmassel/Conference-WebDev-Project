

document.addEventListener("DOMContentLoaded", function() {
    const infoEndpoint = '../backend/get_contact_info.php'; //your php file here
// EXPECTED PHP JSON OUTPUT FORMAT:
    // {
    //   "email": "info@innovex.com",
    //   "phone": "+213 555 123 456",
    //   "location": "Zenith, Constantine"
    // }
    fetch(infoEndpoint)
        .then(response => response.json())
        .then(data => {
            // Check if the data exists before updating the HTML to prevent errors
            if (data.email) {
                document.getElementById('dyn-email').textContent = data.email;
            }
            if (data.phone) {
                document.getElementById('dyn-phone').textContent = data.phone;
            }
            if (data.location) {
                document.getElementById('dyn-location').textContent = data.location;
            }
        })
        .catch(error => {

            console.error('Could not load dynamic contact info:', error);
        });
    const apiEndpoint = '../backend/contact.php'; //your php file here
    // EXPECTED PHP JSON OUTPUT FORMAT ON SUCCESS:
    // {
    //   "success": true
    // }
    //
    // EXPECTED PHP JSON OUTPUT FORMAT ON ERROR (e.g., validation failed):
    // {
    //   "success": false,
    //   "message": "Please provide a valid email address."
    // }

    const contactForm = document.getElementById('contact-form');
    const sendBtn = document.getElementById('send-btn');
    const toast = document.getElementById('toast');
    const formView = document.getElementById('contact-form-view');
    const successView = document.getElementById('success-screen');



    contactForm.addEventListener('submit', function(e) {
        e.preventDefault(); // Prevent the page from reloading

        // Save original button content and show loading state
        const originalBtnContent = sendBtn.innerHTML;
        sendBtn.innerHTML = 'Sending...';
        sendBtn.disabled = true;

        // Gather all the form fields (name, email, subject, message) into a FormData object
        const formData = new FormData(this);

        // Send the data to the PHP backend
        fetch(apiEndpoint, {
            method: 'POST',
            body: formData
        })
            .then(response => response.json())
            .then(data => {
                // Restore button state
                sendBtn.innerHTML = originalBtnContent;
                sendBtn.disabled = false;

                if (data.success === true) {
                    // SUCCESS: Hide the form and show the glowing "Message Sent" screen
                    formView.style.display = 'none';
                    successView.style.display = 'flex';

                    // Scroll to the top so the user sees the success message
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                } else {
                    // ERROR: Show the error message from PHP in the toast notification
                    showToast(data.message || 'Failed to send message. Please try again.', true);
                }
            })
            .catch(error => {
                // SERVER ERROR: This catches things like a 404 Not Found or 500 Internal Server Error
                console.error('Error:', error);
                sendBtn.innerHTML = originalBtnContent;
                sendBtn.disabled = false;
                showToast('Server error. Please try again later.', true);
            });
    });


    function showToast(message, isError) {
        toast.textContent = message;

        // Change color based on whether it's an error or success
        toast.className = isError ? 'error' : '';

        // Show the toast
        toast.classList.add('show');

        // Hide it after 3 seconds
        setTimeout(function(){
            toast.classList.remove('show');
        }, 3000);
    }
});