SKILLBRIDGE PROPOSAL PRIVACY FIX

This patch fixes cross-account proposal visibility:
- Freelancer dashboard fetches proposals by the signed-in account email, not a stale global localStorage name.
- Client dashboard fetches only projects and proposals belonging to that client's email.
- New projects store their client owner.
- New proposals store their freelancer email/ID.
- A client can accept/reject only proposals for their own projects.
- The same freelancer cannot submit a second proposal for the same project.

APPLY SAFELY
1. Stop frontend and backend terminals with Ctrl+C.
2. Back up your current project folder.
3. Extract this ZIP directly into the EXISTING project root (the folder that has package.json). Allow replacing the matching code files only. Do NOT replace server/user.json, server/projects.json, server/proposals.json, or other data files with anything from an older ZIP.
4. In the project root terminal, run once:
   node server/migrate-proposal-ownership.js
5. Start backend in one terminal:
   node server/server.js
6. Start frontend in another terminal:
   npm run dev
7. Test with two freelancer accounts and one client account.

The migration assigns old unowned projects only if exactly one client account exists. If multiple clients exist, it leaves those old projects unassigned rather than guessing. In that case, create/repost the demo project while logged in as the intended client.

Note: this is a college-demo ownership filter, not production authentication. Production needs authenticated sessions/tokens and server-side role authorization.
