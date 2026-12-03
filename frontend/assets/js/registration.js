// FIX: Rebuilt registration.js as a complete jQuery module.
// Previously it was an incomplete snippet starting with `if (isValid)` outside any handler,
// which threw ReferenceError on load and broke validation, student file toggle, and AJAX submission.

$(document).ready(function () {
    const API_CONFERENCE_INFO = '../backend/get_conference_info.php';
    const API_REGISTER = '../backend/register.php';

    // 1. FIX: Load remaining places dynamically from the backend (previously hardcoded to 0)
    $.ajax({
        url: API_CONFERENCE_INFO,
        method: 'GET',
        dataType: 'json',
        success: function (data) {
            if (typeof data.remaining_places !== 'undefined') {
                const remaining = parseInt(data.remaining_places, 10);
                $('#spots-remaining').text(remaining);

                if (remaining <= 0) {
                    $('#submit-btn').prop('disabled', true).text('REGISTRATION FULL');
                }
            }
            if (data.date_text) {
                $('#badge-dates').text(data.date_text);
            }
            if (data.location_text) {
                $('#badge-venue').text(data.location_text);
            }
        },
        error: function () {
            console.warn('Could not fetch conference capacity (backend not running yet).');
        }
    });

    // 2. FIX: Restored dynamic show/hide of Student Enrollment Certificate upload
    $('#category').on('change', function () {
        if ($(this).val() === 'student') {
            $('#student-upload-group').slideDown();
            $('#certificate').prop('required', true);
        } else {
            $('#student-upload-group').slideUp();
            $('#certificate').prop('required', false).val('');
            $('#error-certificate').hide();
        }
    });

    // 3. FIX: Restored form submit listener, client-side validation, AJAX submission, and dynamic badge
    $('#registration-form').on('submit', function (e) {
        e.preventDefault();
        let isValid = true;

        // Reset previous error messages and border highlights
        $('.error-msg').hide();
        $('input, select').css('border-color', 'rgba(200, 100, 255, 0.2)');

        const lastname = $('#lastname').val().trim();
        const firstname = $('#firstname').val().trim();
        const email = $('#email').val().trim();
        const phone = $('#phone').val().trim();
        const organization = $('#organization').val().trim();
        const category = $('#category').val();

        if (lastname === '') {
            $('#error-lastname').show();
            $('#lastname').css('border-color', 'var(--error-red)');
            isValid = false;
        }
        if (firstname === '') {
            $('#error-firstname').show();
            $('#firstname').css('border-color', 'var(--error-red)');
            isValid = false;
        }
        if (!/^\S+@\S+\.\S+$/.test(email)) {
            $('#error-email').show();
            $('#email').css('border-color', 'var(--error-red)');
            isValid = false;
        }
        if (phone === '') {
            $('#error-phone').show();
            $('#phone').css('border-color', 'var(--error-red)');
            isValid = false;
        }
        if (organization === '') {
            $('#error-organization').show();
            $('#organization').css('border-color', 'var(--error-red)');
            isValid = false;
        }
        if (!category) {
            $('#error-category').show();
            $('#category').css('border-color', 'var(--error-red)');
            isValid = false;
        }

        // Validate student certificate upload when "student" is selected
        if (category === 'student') {
            const fileInput = $('#certificate')[0];
            if (!fileInput || fileInput.files.length === 0) {
                $('#error-certificate').text('Enrollment certificate is required for students.').show();
                $('#certificate').css('border-color', 'var(--error-red)');
                isValid = false;
            } else {
                const file = fileInput.files[0];
                const fileSizeMB = file.size / (1024 * 1024);
                const isAllowedType = file.type === 'application/pdf' || file.type.startsWith('image/');

                if (!isAllowedType) {
                    $('#error-certificate').text('Only PDF or image files are allowed.').show();
                    isValid = false;
                } else if (fileSizeMB > 5) {
                    $('#error-certificate').text('File size must be 5MB or smaller.').show();
                    isValid = false;
                }
            }
        }

        if (!$('#terms').is(':checked')) {
            $('#error-terms').show();
            isValid = false;
        }

        if (!isValid) return;

        $('#submit-btn').prop('disabled', true).text('PROCESSING...');

        // Pack all fields + file into FormData for backend PHP submission
        const formData = new FormData(this);

        $.ajax({
            url: API_REGISTER,
            /* Expected JSON: { "success": true, "registration_id": 123 } or { "success": false, "message": "..." } */
            type: 'POST',
            data: formData,
            processData: false,
            contentType: false,
            dataType: 'json',
            success: function (response) {
                if (response.success) {
                    // FIX: Dynamically populate the attendee badge instead of hardcoded John Doe
                    const fullName = `${firstname} ${lastname}`;
                    const categoryLabel = $('#category option:selected').text();
                    const regCode = `INNOVEX2026-${response.registration_id || Date.now()}-${encodeURIComponent(fullName)}`;

                    $('#badge-name').text(fullName);
                    $('#badge-org').text(organization);
                    $('#badge-email').text(email);
                    $('#badge-phone').text(phone);
                    $('#badge-category').text(categoryLabel);
                    $('#badge-qr').attr('src', `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${regCode}`);

                    $('#registration-form').hide();
                    $('.capacity-badge').hide();
                    $('#success-message').fadeIn();

                    const remaining = parseInt($('#spots-remaining').text(), 10);
                    if (!isNaN(remaining) && remaining > 0) {
                        $('#spots-remaining').text(remaining - 1);
                    }
                } else {
                    $('#submit-btn').prop('disabled', false).text('SUBMIT REGISTRATION');
                    alert(response.message || 'Registration failed. Please check your details.');
                }
            },
            error: function () {
                $('#submit-btn').prop('disabled', false).text('SUBMIT REGISTRATION');
                alert('Server error. Please try again later.');
            }
        });
    });

    // 4. FIX: Wired badge action buttons (previously dead # links)
    $('#btn-download-badge').on('click', function () {
        window.print();
    });

    $('#btn-add-calendar').on('click', function () {
        const icsContent = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'BEGIN:VEVENT',
            'SUMMARY:INNOVEX 2026 Conference',
            'DTSTART:20261226T090000Z',
            'DTEND:20261228T170000Z',
            'LOCATION:Zenith, Constantine',
            'DESCRIPTION:INNOVEX 2026 Technology & Innovation Conference',
            'END:VEVENT',
            'END:VCALENDAR'
        ].join('\r\n');

        const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'INNOVEX-2026.ics';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    });
});
