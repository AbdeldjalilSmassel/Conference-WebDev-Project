document.addEventListener("DOMContentLoaded", function() {

    const apiEndpoint = '../backend/get_conference_info.php'; //add ur php file here
    /* Make sure ur php file returns a json file exactly like this as an example:
    {
    "theme": "TECHNOLOGY & INNOVATION",
    "date_text": "26 December",
    "location_text": "Zenith Constantine",
    "title_main": "Build Your Future With",
    "title_highlight": "INNOVEX 2026",
    "description": "Step Into A World Of Innovation Where Bold Ideas Meet Emerging Technologies...",
    "target_date": "2026-12-26T09:00:00"
}
     */
    // 2. Fetch the data from the backend
    fetch(apiEndpoint)
        .then(response => response.json())
        .then(data => {
            // 3. Update the HTML with the new data
            if (data.theme) document.getElementById('conf-theme').textContent = `| ${data.theme} |`;
            if (data.date_text) document.getElementById('conf-date').innerHTML = `<svg viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zM5 8V6h14v2H5z"/></svg> ${data.date_text}`;
            if (data.location_text) document.getElementById('conf-location').innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg> ${data.location_text}`;

            if (data.title_main) document.getElementById('conf-title-main').textContent = data.title_main;
            if (data.title_highlight) document.getElementById('conf-title-highlight').textContent = data.title_highlight;

            if (data.description) document.getElementById('conf-description').textContent = data.description;

            // 4. Optional: Update the countdown timer target if you want it dynamic
            if (data.target_date) {
                // You can pass data.target_date to your countdown logic here
                console.log("New countdown target date:", data.target_date);
            }
        })
        .catch(error => {
            console.error('Error fetching conference info:', error);
        });
});