$(document).ready(function() {
    // --- JQUERY ONLY CHANGES ---
    // 1. Unlock the form elements
    $('input, select, button').prop('disabled', false);

    // 2. Reset the Submit Button style and text
    $('#submit-btn').text('Submit Registration').css({
        'background-color': 'var(--accent-pink)',
        'color': '#0f061c',
        'cursor': 'pointer'
    });

    // 3. Update the capacity badge to show available spots
    $('#capacity-badge-container').html('Remaining Places: <span id="spots-remaining">50</span>');
    // ---------------------------

    // Restore Dynamic display of Student Upload field
    $('#category').change(function() {
        if ($(this).val() === 'student') {
            $('#student-upload-group').slideDown();
            $('#certificate').attr('required', true);
        } else {
            $('#student-upload-group').slideUp();
            $('#certificate').removeAttr('required');
        }
    });

    // Restore Form Submission and Validation
    $('#registration-form').on('submit', function(e) {
        e.preventDefault();
        let isValid = true;

        // Reset errors
        $('.error-msg').hide();
        $('input, select').css('border-color', 'rgba(200, 100, 255, 0.2)');

        // Validate Text Fields
        if ($('#lastname').val().trim() === '') { $('#error-lastname').show(); $('#lastname').css('border-color', 'var(--error-red)'); isValid = false; }
        if ($('#firstname').val().trim() === '') { $('#error-firstname').show(); $('#firstname').css('border-color', 'var(--error-red)'); isValid = false; }
        if (!/^\S+@\S+\.\S+$/.test($('#email').val().trim())) { $('#error-email').show(); $('#email').css('border-color', 'var(--error-red)'); isValid = false; }
        if ($('#phone').val().trim() === '') { $('#error-phone').show(); $('#phone').css('border-color', 'var(--error-red)'); isValid = false; }
        if ($('#organization').val().trim() === '') { $('#error-organization').show(); $('#organization').css('border-color', 'var(--error-red)'); isValid = false; }
        if ($('#category').val() === null) { $('#error-category').show(); $('#category').css('border-color', 'var(--error-red)'); isValid = false; }

        // Validate Student Upload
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

        // Validate Terms
        if (!$('#terms').is(':checked')) { $('#error-terms').show(); isValid = false; }

        // If valid, simulate submission
        if (isValid) {
            $('#submit-btn').prop('disabled', true).text('PROCESSING...');

            // Simulate AJAX request
            setTimeout(function() {
                $('#registration-form').hide();
                $('.capacity-badge').hide();
                $('#success-message').fadeIn();

                let remaining = parseInt($('#spots-remaining').text());
                if(remaining > 0) { $('#spots-remaining').text(remaining - 1); }
            }, 1500);
        }
    });
});