# Convention & Partnership Management System

Full‑stack web application for managing institutional conventions and partnership agreements with external partners (companies, universities, associations). Built with Node.js, Express, and MySQL, it provides role‑based access, analytics, and automated deadline alerts.

## Features

- **Role‑based access**
  - **Admin**: full CRUD for conventions and contacts, dashboard with stats, deadline alerts, analytics.
  - **User**: read‑only browse/search with filters and autocomplete.

- **Convention management**
  - Store partner details, domains, goals, dates, and observations.
  - Multiple contacts per convention.
  - Normalized domains list to avoid duplicates.

- **Status logic**
  - Convention status (active / expired) is computed from dates, not stored manually.
  - Active = not archived and current date between start and end dates.

- **Analytics dashboard (Admin)**
  - Usage by domain.
  - Usage by user role (student, teacher, admin).
  - Usage by city (e.g., Sfax vs other).
  - Visualized with Chart.js.

- **Deadline alerts**
  - Daily scheduled job checks conventions ending in 30 days.
  - Creates in‑app notifications for upcoming expirations.

- **Security**
  - Passwords hashed with bcrypt.
  - Session/JWT‑based auth with server‑side role checks.
  - Parameterized SQL queries to prevent injection.
  - Input validation on all write endpoints.

## Tech Stack

- **Backend**: Node.js, Express
- **Database**: MySQL (mysql2, promise‑based)
- **Frontend**: Vanilla HTML/CSS/JS
- **Charts**: Chart.js
- **Scheduled jobs**: node-cron
- **Auth**: express-session or JWT + bcrypt
- **Environment**: dotenv for `.env` configuration

## Project Structure

```text
/config          # DB connection, env loader
/models          # Data access (Convention, Contact, Domain, User, etc.)
/controllers     # Request handlers (admin, user, auth, analytics)
/routes          # Express routers mounted under /api/*
/middleware      # Auth, admin check, input validation
/jobs            # Cron jobs (deadline checker)
/public          # Static assets (HTML, CSS, JS)
```

## Getting Started

### Requirements

- Node.js ( LTS )
- MySQL Server
- Git

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/trabelsimedaziz/convention-manager.git
   cd convention-manager
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env` file in the root (do not commit it):

   ```env
   PORT=3000
   DB_HOST=localhost
   DB_USER=your_mysql_user
   DB_PASSWORD=your_mysql_password
   DB_NAME=conventions
   SESSION_SECRET=your_strong_random_secret
   ```

4. Import the database schema:

   ```bash
   mysql -u your_mysql_user -p < convention_manager.sql
   ```

5. Start the server:

   ```bash
   npm start
   ```

6. Open in browser:

   - User interface: `http://localhost:3000`
   - Admin interface: `http://localhost:3000/admin.html` (after logging in as admin)

## API Overview

Base URL: `http://localhost:3000/api`

### Auth

- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/register` (admin‑only)

### Admin (requires admin role)

- `GET /admin/conventions`
- `POST /admin/conventions`
- `PUT /admin/conventions/:id`
- `DELETE /admin/conventions/:id` (soft delete)
- `GET /admin/conventions/stats`
- `GET /admin/domains`
- `POST /admin/domains`
- `GET /admin/audit-logs`

### Analytics (Admin)

- `GET /analytics/usage/by-domain`
- `GET /analytics/usage/by-role`
- `GET /analytics/usage/by-city`

### User‑facing

- `GET /conventions` (with filters & pagination)
- `GET /conventions/suggest?q=` (autocomplete)
- `GET /conventions/:id` (logs usage entry)

All responses follow the shape:

```json
{
  "success": true,
  "data": { ... },
  "error": null
}
```

## Security Notes

- Never commit `.env`.
- Rotate secrets if they were ever exposed.
- All admin/analytics routes re‑verify role on the server.
- Passwords are hashed with bcrypt (cost 10–12).
- SQL uses parameterized queries only.

## License

MIT License — see [LICENSE](LICENSE) file.

## Author

**Aziz Trabelsi**  
IT Student & Freelance Graphic Designer, Sfax, Tunisia  
[GitHub](https://github.com/trabelsimedaziz)