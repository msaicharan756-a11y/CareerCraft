# CareerCraft — Resume & Career Builder

CareerCraft uses a React + Vite frontend, Supabase Auth and Postgres, and a small Express API. Supabase owns authentication and database access; the Express API uses each caller's Supabase access token and row-level security. No Supabase service-role key is used by this app.

## Features

- Supabase email/password registration and sign-in
- Per-user resume create, edit, list and delete
- Live resume preview and browser Print / Save as PDF
- Rule-based resume feedback and cover-letter starter generator
- Responsive dashboard and career guide

## Requirements

- Node.js LTS
- A Supabase project

## 1. Configure Supabase

1. Create a Supabase project.
2. In the Supabase SQL Editor, run [`database/schema.sql`](./database/schema.sql). It creates the resume and cover-letter tables, enables row-level security, and restricts each account to its own rows.
3. In **Authentication → URL Configuration**, add `http://localhost:5173` to the redirect URLs. Add your production frontend URL after deploying.
4. Copy the Project URL and anon/public key from **Project Settings → API**. The anon/public key is expected to be used by the browser; never put a `service_role` or secret key in frontend code.

## 2. Configure and run the API

```powershell
cd server
copy .env.example .env
npm install
```

Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `server/.env`, then start the API:

```powershell
npm run dev
```

The API listens at `http://localhost:5000`. It validates Supabase access tokens and accesses rows with the user's token, so Postgres row-level security remains active.

## 3. Configure and run the frontend

In another terminal:

```powershell
cd client
copy .env.example .env
npm install
npm run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `client/.env`. The Vite development server proxies `/api` to the local Express API.

## Deployment

Supabase provides the database and authentication; deploy the Vite frontend and Express API as separate services. For example:

- Frontend: Vercel or Netlify, with the build root set to `client`, build command `npm run build`, and output directory `dist`.
- API: a Node.js host such as Render or Railway, with its root set to `server`, start command `npm start`, and environment variables from `server/.env.example`.
- Set frontend `VITE_API_URL` to the deployed API base ending in `/api`. Set API `CLIENT_URL` to the deployed frontend origin.
- Add the deployed frontend URL to Supabase's authentication redirect URLs.

Keep all environment files and secrets out of GitHub. The public anon key is designed for browser use and is protected by the database policies; never expose a service-role or secret key.

## Existing MySQL data

This migration changes the application schema and authentication provider; it does not copy existing MySQL rows or password hashes. Existing users should register again through Supabase Auth. If the previous MySQL database contains resume data, migrate those rows separately and map each `user_id` to the corresponding new Supabase Auth user ID. The previous schema is retained as [`database/mysql_legacy_schema.sql`](./database/mysql_legacy_schema.sql) for reference.

## Notes

- The resume analyzer and cover-letter generator use transparent rule-based/demo logic, not an AI model.
- The Express API health endpoint is `GET /api/health`.
- Do not commit `.env` files or Supabase secrets.
