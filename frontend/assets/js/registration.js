$(document).ready(function() {
    // 1. Dynamic display of Student Upload field
    $('#category').change(function() {
        if ($(this).val() === 'student') {
            $('#student-upload-group').slideDown();
            $('#certificate').attr('required', true);
        } else {
            $('#student-upload-group').slideUp();
            $('#certificate').removeAttr('required');
        }
    });

    // 2. Form Submission and Validation
    $('#registration-form').on('submit', function(e) {
        e.preventDefault();
        let isValid = true;

        // Reset errors
        $('.error-msg').hide();
        $('input, select').css('border-color', 'rgba(255, 255, 255, 0.1)');

        // Validate Text Fields
        if ($('#lastname').val().trim() === '') {
            $('#error-lastname').show();
            $('#lastname').css('border-color', 'var(--error-red)');
            isValid = false;
        }
        if ($('#firstname').val().trim() === '') {
            $('#error-firstname').show();
            $('#firstname').css('border-color', 'var(--error-red)');
            isValid = false;
        }
        if (!/^\S+@\S+\.\S+$/.test($('#email').val().trim())) {
            $('#error-email').show();
            $('#email').css('border-color', 'var(--error-red)');
            isValid = false;
        }
        if ($('#phone').val().trim() === '') {
            $('#error-phone').show();
            $('#phone').css('border-color', 'var(--error-red)');
            isValid = false;
        }
        if ($('#organization').val().trim() === '') {
            $('#error-organization').show();
            $('#organization').css('border-color', 'var(--error-red)');
            isValid = false;
        }
        if ($('#category').val() === null) {
            $('#error-category').show();
            $('#category').css('border-color', 'var(--error-red)');
            isValid = false;
        }

        // Validate Student Upload if applicable
        if ($('#category').val() === 'student') {
            const fileInput = $('#certificate')[0];
            if (fileInput.files.length === 0) {
                $('#error-certificate').text('Certificate is required for students.').show();
                $('#certificate').css('border-color', 'var(--error-red)');
                isValid = false;
            } else {
                const file = fileInput.files[0];
                const fileType = file.type;
                const fileSize = file.size / 1024 / 1024; // in MB

                if (!(fileType === 'application/pdf' || fileType.startsWith('image/'))) {
                    $('#error-certificate').text('Only PDF or Image files are allowed.').show();
                    isValid = false;
                } else if (fileSize > 5) {
                    $('#error-certificate').text('File size must be less than 5MB.').show();
                    isValid = false;
                }
            }
        }

        // Validate Sessions
        if ($('input[name="sessions[]"]:checked').length === 0) {
            $('#error-sessions').show();
            isValid = false;
        }

        // Validate Terms
        if (!$('#terms').is(':checked')) {
            $('#error-terms').show();
            isValid = false;
        }

        // If valid, simulate submission
        if (isValid) {
            // Disable button to prevent multiple submits
            $('#submit-btn').prop('disabled', true).text('Processing...');

            // Simulate AJAX request (setTimeout for demonstration)
            setTimeout(function() {
                // Hide form, show success
                $('#registration-form').hide();
                $('.capacity-badge').hide();
                $('#success-message').fadeIn();

                // Update capacity dynamically (frontend simulation)
                let remaining = parseInt($('#spots-remaining').text());
                if(remaining > 0) {
                    $('#spots-remaining').text(remaining - 1);
                }
            }, 1500);
        }
    });
});