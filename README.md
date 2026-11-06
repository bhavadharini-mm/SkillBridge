# SkillBridge — Smart Freelance Marketplace

React + Vite frontend and Express backend using JSON files for the college demo.

## Run locally

1. Install Node.js (LTS).
2. Open a terminal in this folder and run `npm install`.
3. Start the frontend with `npm run dev`.
4. In a second terminal, run `node server/server.js`.
5. Open the URL shown by Vite (normally `http://localhost:5173`).

The Vite dev server proxies `/api` requests to `http://localhost:5000`.

## Demo routes

- `/` — marketplace home
- `/register` and `/login` — client/freelancer account flow
- `/freelancer` — freelancer dashboard
- `/client` — client dashboard
- `/explore` — project search and proposal submission
- `/saved-projects` — locally saved project list
- `/profile` — freelancer profile
- `/kyc` — verification request and status
- `/admin` — demo admin overview and KYC review queue

## Current implementation notes

- Projects, proposals, profiles, users, and KYC requests are stored in JSON files under `server/`.
- Dashboard counts use the current API data. The earnings/spending graph is explicitly an estimate based on accepted proposal budgets; the app does not yet record actual payments, expenses, or platform commission, so it must not be described as actual profit.
- KYC is a classroom-demo workflow. The form stores the selected document type and only the last four digits entered; do not submit a full government ID number or real identity document in this demo.
- The `/api/admin/*` routes are not protected with authentication/authorization in this classroom build. Add server-side role-based access control before any public deployment.
- Password reset email requires SMTP and app URL environment variables; configure those privately in a local `.env` file if demonstrating that feature. Do not commit or share secrets.

## Data files

`server/user.json`, `server/projects.json`, `server/proposals.json`, `server/profiles.json`, and `server/kyc.json` are local demo data. Back them up before resetting test data.

## Quick start (local college demo)
1. Open a terminal in this `skillbridge` folder and run `npm install`.
2. Start the backend in one terminal: `npm run start:server` (port 5000).
3. Start the frontend in a second terminal: `npm run dev` (Vite prints the local URL, usually http://localhost:5173).
4. Build check: `npm run build`.

Proposal API note: `/api/proposals` requires either `freelancerEmail` or `clientEmail`; the admin overview uses `/api/admin/proposals`. KYC status is scoped through `/api/kyc?email=...`; the admin dashboard uses `/api/admin/kyc`.

Security limitation: this is a local college-demo app. It currently relies on client-supplied email parameters/localStorage rather than authenticated server sessions and does not yet protect admin endpoints with role-based authentication. Do not deploy it publicly or use real identity documents/payments without adding server-side authentication, authorization, and secure storage.
