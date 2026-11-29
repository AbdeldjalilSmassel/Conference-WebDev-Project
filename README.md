# Conference Website

Web Development Mini-Project built with HTML, CSS, JavaScript, jQuery, PHP (PDO), MySQL, Docker, and Git.

## Project Structure

- `frontend/` — Public pages, organizer UI pages, and static assets (`css/`, `js/`, `images/gallery/`)
- `backend/` — Server-side PHP logic, database config (`config/`), shared helpers (`includes/`), API endpoints (`api/`), and uploaded student certificates (`uploads/certificates/`)
- `database/` — SQL schema (`schema.sql`) auto-loaded by MySQL on first startup
- `docker/` — Apache VirtualHost and PHP configuration files

## Getting Started with Docker

1. Ensure `.env` exists (already initialized from `.env.example`).
2. Start the containers:
   ```bash
   docker compose up -d --build
   ```
3. Access the services:
   - **Website:** http://localhost:8080
   - **API Health Check:** http://localhost:8080/api/health.php
   - **phpMyAdmin:** http://localhost:8081
