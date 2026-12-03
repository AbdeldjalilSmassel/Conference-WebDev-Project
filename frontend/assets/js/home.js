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

    // FIX: Implemented real live countdown timer (previously only logged target_date to console)
    let countdownInterval = null;
    function startCountdown(targetDateStr) {
        const targetTime = new Date(targetDateStr).getTime();
        if (isNaN(targetTime)) return;

        if (countdownInterval) clearInterval(countdownInterval);

        const daysEl  = document.getElementById('cd-days');
        const hoursEl = document.getElementById('cd-hours');
        const minsEl  = document.getElementById('cd-mins');
        const secsEl  = document.getElementById('cd-secs');

        function updateTimer() {
            const diff = Math.max(0, targetTime - Date.now());
            const days  = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
            const mins  = Math.floor((diff / (1000 * 60)) % 60);
            const secs  = Math.floor((diff / 1000) % 60);

            if (daysEl)  daysEl.textContent  = String(days).padStart(2, '0');
            if (hoursEl) hoursEl.textContent = String(hours).padStart(2, '0');
            if (minsEl)  minsEl.textContent  = String(mins).padStart(2, '0');
            if (secsEl)  secsEl.textContent  = String(secs).padStart(2, '0');
        }

        updateTimer();
        countdownInterval = setInterval(updateTimer, 1000);
    }

    // Start with default conference date immediately; will update if API returns target_date
    startCountdown('2026-12-26T09:00:00');

    // 2. Fetch the data from the backend
    fetch(apiEndpoint)
        .then(response => response.json())
        .then(data => {
            // 3. Update the HTML safely (FIX: added null-checks on elements so missing IDs never crash)
            const themeEl = document.getElementById('conf-theme');
            const dateEl = document.getElementById('conf-date');
            const locationEl = document.getElementById('conf-location');
            const titleMainEl = document.getElementById('conf-title-main');
            const titleHighlightEl = document.getElementById('conf-title-highlight');
            const descEl = document.getElementById('conf-description');

            if (data.theme && themeEl) themeEl.textContent = `| ${data.theme} |`;
            if (data.date_text && dateEl) dateEl.innerHTML = `<svg viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zM5 8V6h14v2H5z"/></svg> ${data.date_text}`;
            if (data.location_text && locationEl) locationEl.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg> ${data.location_text}`;

            // FIX: #conf-title-main is now its own <span> in index.html, so updating it preserves #conf-title-highlight
            if (data.title_main && titleMainEl) titleMainEl.textContent = data.title_main;
            if (data.title_highlight && titleHighlightEl) titleHighlightEl.textContent = data.title_highlight;

            if (data.description && descEl) descEl.textContent = data.description;

            // 4. Update countdown target dynamically from backend
            if (data.target_date) {
                startCountdown(data.target_date);
            }
        })
        .catch(error => {
            console.error('Error fetching conference info:', error);
        });
});