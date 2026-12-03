document.addEventListener("DOMContentLoaded", function() {
    const apiEndpoint = '../backend/get_sessions.php'; //your php file
    /*Make sure it returns this json:
    [
  {
    "day_number": 1,
    "date": "26 December, 2026",
    "time_range": "09:00 AM – 05:00 PM",
    "morning_count": 2,
    "afternoon_count": 1,
    "sessions": [
      {
        "title": "Session 1",
        "time": "09:00 AM – 10:30 AM",
        "topic": "The Next Era of AI",
        "description": "Explore how artificial intelligence is evolving, its real-world applications, and what it means for businesses and society.",
        "images": [
          "assets/images/session1_img1.jpg",
          "assets/images/session1_img2.jpg"
        ],
        "speaker": {
          "name": "Dr. Adam Carter",
          "title": "AI & Innovation Researcher",
          "image": "assets/images/speaker1.jpg"
        }
      }
    ]
  },
  {
    "day_number": 2,
    "date": "27 December, 2026",
    "time_range": "09:00 AM – 05:00 PM",
    "morning_count": 2,
    "afternoon_count": 1,
    "sessions": [...]
  }
]
    */
    const sessionsContainer = document.getElementById('sessions-container');

    // --- 1. FETCH AND RENDER SESSIONS ---
    fetch(apiEndpoint)
        .then(response => response.json())
        .then(data => {
            sessionsContainer.innerHTML = ''; // Clear loading text

            if (!data || data.length === 0) {
                sessionsContainer.innerHTML = '<div style="text-align: center; color: var(--text-muted); padding: 50px;">No sessions announced yet.</div>';
                return;
            }

            data.forEach((dayData, index) => {
                const dayId = `day-${index + 1}`;
                const isFirst = index === 0 ? 'expanded' : '';
                const cardBodyDisplay = index === 0 ? 'block' : 'none'; // Auto expand first day (optional)

                // Generate inner sessions HTML
                let sessionsHtml = '';
                dayData.sessions.forEach(session => {
                    // Generate speaker image style
                    let speakerImgStyle = session.speaker.image ? `background-image: url('${session.speaker.image}');` : '';

                    // Generate session images
                    let imagesHtml = '';
                    if (session.images && session.images.length > 0) {
                        session.images.forEach(imgUrl => {
                            imagesHtml += `<div class="img-placeholder" style="background-image: url('${imgUrl}');"></div>`;
                        });
                    }

                    sessionsHtml += `
                        <div class="session-content-grid">
                            <div class="session-main">
                                <div class="session-title-num">${session.title}</div>
                                <div class="session-time">
                                    <svg viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>
                                    ${session.time}
                                </div>
                                <h3 class="session-topic">${session.topic}</h3>
                                <p class="session-desc">${session.description}</p>
                                <div class="session-images">
                                    ${imagesHtml}
                                </div>
                            </div>
                            
                            <div class="speaker-profile">
                                <div class="speaker-img" style="${speakerImgStyle}"></div>
                                <div class="speaker-name">${session.speaker.name}</div>
                                <div class="speaker-title">${session.speaker.title}</div>
                                <div class="speaker-line"></div>
                            </div>
                        </div>
                    `;
                });

                // Generate the full card
                const cardHtml = `
                    <div class="session-card ${isFirst}" id="${dayId}">
                        <div class="card-header" onclick="toggleAccordion('${dayId}')">
                            <div class="day-info-wrapper">
                                <div class="day-badge">DAY ${dayData.day_number}</div>
                                <div class="date-time-col">
                                    <div class="date-time-row">
                                        <svg viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zM5 8V6h14v2H5z"/></svg>
                                        ${dayData.date}
                                    </div>
                                    <div class="date-time-row">
                                        <svg viewBox="0 0 24 24"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>
                                        ${dayData.time_range}
                                    </div>
                                </div>
                            </div>
                            <div class="session-count-col">
                                <svg viewBox="0 0 24 24"><path d="M11.99 18.54l-7.37-5.73L3 14.07l9 7 9-7-1.63-1.27-7.38 5.74zM12 16l7.36-5.73L21 9l-9-7-9 7 1.63 1.27L12 16z"/></svg>
                                <div class="count-text">
                                    ${dayData.sessions.length} SESSIONS
                                    <small>${dayData.morning_count} Morning • ${dayData.afternoon_count} Afternoon</small>
                                </div>
                            </div>
                            <button class="btn-view-schedule">
                                VIEW SCHEDULE
                                <svg viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"></polyline></svg>
                            </button>
                        </div>
                        
                        <div class="card-body" style="display: ${cardBodyDisplay};">
                            <button class="close-btn" onclick="toggleAccordion('${dayId}')">
                                <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                            </button>
                            
                            ${sessionsHtml}
                        </div>
                    </div>
                `;

                sessionsContainer.insertAdjacentHTML('beforeend', cardHtml);
            });
        })
        .catch(error => {
            console.error('Error fetching sessions:', error);
            sessionsContainer.innerHTML = '<div style="text-align: center; color: var(--error-red); padding: 50px;">Failed to load sessions. Please try again later.</div>';
        });

    // --- 2. ACCORDION LOGIC ---
    window.toggleAccordion = function(dayId) {
        const card = document.getElementById(dayId);
        const isExpanded = card.classList.contains('expanded');
        const body = card.querySelector('.card-body');

        if (!isExpanded) {
            // Close all others
            document.querySelectorAll('.session-card').forEach(c => {
                c.classList.remove('expanded');
                c.querySelector('.card-body').style.display = 'none';
            });

            // Open clicked
            card.classList.add('expanded');
            body.style.display = 'block';
        } else {
            // Close clicked
            card.classList.remove('expanded');
            body.style.display = 'none';
        }
    };

    // --- 3. FIX: LIVE COUNTDOWN TIMER (previously #cd-days/hours/mins/secs were hardcoded) ---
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

    // Start with default date; update dynamically if conference info API responds
    startCountdown('2026-12-26T09:00:00');
    fetch('../backend/get_conference_info.php')
        .then(res => res.json())
        .then(info => {
            if (info && info.target_date) startCountdown(info.target_date);
        })
        .catch(() => { /* Keep default countdown if backend isn't reachable yet */ });
});