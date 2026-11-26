# Student Portfolio Website

Responsive PHP/HTML/CSS/JavaScript client for the existing `student-portfolio-api`. The API remains the source of truth for authentication and data, so the website shares the same records as the mobile app.

## Run locally with XAMPP

1. Keep the matching backend at `C:\xampp\htdocs\student-portfolio-api`.
2. Start Apache and MySQL in XAMPP.
3. Open `http://localhost/StudentPortfolioApp/website/`.
4. Sign in with an existing student/admin account, or register a student account.

`index.php` points to the sibling backend at `/student-portfolio-api`; change `window.PORTFOLIO_CONFIG.apiBase` there if the backend is elsewhere. The API reset-token page also links to `http://<your-host>/StudentPortfolioApp/website/?token=...` for web password reset.

## Features implemented

- Student login, registration, forgot-password flow, logout, and student/admin role routing.
- Password reset using a reset link or a manually pasted token.
- Student dashboard with portfolio completion, analytics, item counts, and quick navigation.
- Profile editing and image uploads; education, experience, skills, projects, certifications, achievements, languages, and social links CRUD.
- Career opportunities, applications, equipment reservations, conversations and student directory.
- Admin overview and management for students, trades, courses, equipment, reservations, partners, jobs, applications, verifications, and settings.
- Responsive desktop/mobile layout styled around the app's blue student UI and dark admin palette.

## Backend integration notes

The site sends the API token in the `Authorization` header, matching `src/api/apiService.js`. Browser requests must be same-origin or the API must allow the website origin through CORS. Ensure the API URL resolves to the same `student-portfolio-api` folder used by the mobile app. The PHP backend's API and database must be running; this site does not include credentials, database schema, or duplicate the API.

The website's PDF export formats the API's JSON portfolio data into a printable page; use the browser print dialog's “Save as PDF.” The mobile app does not expose a public portfolio page, so links/text sharing follow its existing behavior and do not create a public profile route. Admin create/edit forms follow the API's supported methods and field allowlists; related foreign keys currently use numeric IDs.
