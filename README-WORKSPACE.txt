SkillBridge Project Workspace additions
======================================

New route
---------
/workspace/:projectId

After a client accepts a freelancer proposal:
- The project status changes to In Progress.
- The client can open the project workspace from the Client Dashboard.
- The accepted freelancer can open the workspace from their Freelancer Dashboard.
- The workspace shows the project brief, accepted proposal, agreed proposal budget, delivery state, and payment state.

Freelancer delivery
-------------------
The accepted freelancer can submit:
- GitHub/repository URL (required)
- Live demo URL (optional)
- Delivery notes

The submission is saved in server/projects.json and appears to the client in the same workspace.

Client review and completion
----------------------------
The client reviews the submitted repository/demo, marks the payment status as "Paid (Demo)", and then approves project completion. The client can submit a star rating and written review from the Client Dashboard after completion.

Important payment limitation
----------------------------
"Paid (Demo)" is only a project-status simulation for the college demonstration. It does not collect money, charge a card, or transfer funds. Real payments require a payment provider integration and its server-side verification/webhooks.

Run locally
-----------
1. Open a terminal in the skillbridge folder.
2. Run npm install (if dependencies are not installed).
3. Start the backend in one terminal: npm run start:server
4. Start the frontend in another terminal: npm run dev
5. Use a registered Client account to post a project, a registered Freelancer account to submit a proposal, then accept the proposal as the client and open the workspace.
