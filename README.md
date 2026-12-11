# CareerCraft — Resume & Career Builder

CareerCraft is a React + Vite website that uses Supabase Auth and Postgres directly from the browser. Row-level security restricts every account to its own data. The frontend uses only the Supabase publishable key; no service-role key is used.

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
3. In **Authentication → URL Configuration**, add `http://localhost:5173` to the redirect URLs. The GitHub Pages deployment also needs `https://msaicharan756-a11y.github.io/CareerCraft/`.
4. Copy the Project URL and anon/public key from **Project Settings → API**. The anon/public key is expected to be used by the browser; never put a `service_role` or secret key in frontend code.

## 2. Run locally

```powershell
cd client
copy .env.example .env
npm install
npm run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `client/.env`. The browser communicates directly with Supabase; the database policies enforce account ownership.

## Public deployment

The `main` branch deploys automatically to GitHub Pages through `.github/workflows/deploy-pages.yml`. In the repository's **Settings → Pages**, set the source to **GitHub Actions**. The public site URL is `https://msaicharan756-a11y.github.io/CareerCraft/`.

The workflow contains the Supabase URL and publishable key because Vite embeds them in the browser bundle. The publishable key is public by design and relies on the database's row-level security; never place a service-role or secret key in the workflow or frontend.

## Existing MySQL data

This migration changes the application schema and authentication provider; it does not copy existing MySQL rows or password hashes. Existing users should register again through Supabase Auth. If the previous MySQL database contains resume data, migrate those rows separately and map each `user_id` to the corresponding new Supabase Auth user ID. The previous schema is retained as [`database/mysql_legacy_schema.sql`](./database/mysql_legacy_schema.sql) for reference.

## Notes

- The resume analyzer and cover-letter generator use transparent rule-based/demo logic, not an AI model.
- The `server/` folder contains an optional Express API implementation and is not required for the GitHub Pages deployment.
- Do not commit local `.env` files or Supabase secret/service-role keys.
