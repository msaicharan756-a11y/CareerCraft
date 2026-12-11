# CareerCraft — Resume & Career Builder

CareerCraft is a React + Vite frontend with an Express/MySQL backend.

## Included features

- Account registration and login (bcrypt password hashing + JWT sessions)
- Personal dashboard and resume statistics
- Create, edit, list and delete resumes
- Live resume preview and browser Print / Save as PDF
- Rule-based resume feedback (not a real AI model)
- Cover-letter starter generator (not a real AI model)
- Career guide and responsive layout

## Requirements

- Node.js LTS
- MySQL 8+
- VS Code (recommended)

## 1. Set up the database

Open MySQL Workbench and run `database/schema.sql`. This creates the `careercraft` database and its tables.

## 2. Configure and start the backend

Open a terminal in VS Code:

```powershell
cd CareerCraft/server
copy .env.example .env
```

Edit `server/.env` and set your MySQL credentials and a long random JWT secret. Example:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=careercraft
JWT_SECRET=replace_with_a_long_random_secret
```

Then run:

```powershell
npm install
npm run dev
```

Keep this terminal open. The API runs at `http://localhost:5000`.

## 3. Start the frontend

Open a **second** terminal:

```powershell
cd CareerCraft/client
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

The Vite development server proxies `/api` requests to `http://localhost:5000`, so the frontend and backend should both be running.

## 4. First use

1. Choose **Create account** on the sign-in screen.
2. Register with your name, email and a password of at least 6 characters.
3. Create a resume in Resume Builder.
4. Use **Analyze resume** for rule-based suggestions.
5. Use **Print / Save PDF** to export your resume.

## Troubleshooting

- **Blank page / missing stylesheet:** `client/src/main.jsx` imports `./styles.css`. Keep `styles.css` in the same `src` folder. This project does not require `index.css`.
- **API cannot be reached:** Start the backend in its own terminal and confirm it says `CareerCraft API running at http://localhost:5000`.
- **Database not connected / login fails:** Start MySQL, run `database/schema.sql`, and check the values in `server/.env`.
- **Port 5173 or 5000 is busy:** Stop the other process using that port or change the relevant port and proxy target together.

## Important

The resume analyzer and cover-letter generator use transparent rule-based/demo logic. They do not call an AI service. To add a real AI provider, implement it on the server and keep API keys in server-side environment variables.

Before public deployment, add HTTPS, rate limiting, robust validation, password reset, automated tests, privacy controls and production secret management. Do not commit `.env`.
