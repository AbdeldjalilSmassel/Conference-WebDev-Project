// Inside your $('#registration-form').on('submit', function(e) { ... })

if (isValid) {
    $('#submit-btn').prop('disabled', true).text('PROCESSING...');

    // Create a FormData object to handle the text fields and the file
    let formData = new FormData(this);

    $.ajax({
        url: '../backend/register.php', // The path to your friend's PHP file
        /*It should return { "success": true } or { "success": false, "message": "Failed" }*/
        type: 'POST',
        data: formData,
        processData: false, // Required for FormData
        contentType: false, // Required for FormData
        dataType: 'json',   // Tell JS to expect a JSON response from PHP
        success: function(response) {
            if (response.success) {
                // Hide form, show success
                $('#registration-form').hide();
                $('.capacity-badge').hide();
                $('#success-message').fadeIn();

                // Update capacity dynamically
                let remaining = parseInt($('#spots-remaining').text());
                if(remaining > 0) { $('#spots-remaining').text(remaining - 1); }
            } else {
                // Show server-side error (e.g., "Email already exists")
                $('#submit-btn').prop('disabled', false).text('SUBMIT REGISTRATION');
                alert(response.message); // Or display it in a nice div
            }
        },
        error: function() {
            $('#submit-btn').prop('disabled', false).text('SUBMIT REGISTRATION');
            alert('Server error. Please try again.');
        }
    });
}