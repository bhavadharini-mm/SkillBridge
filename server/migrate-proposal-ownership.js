// One-time migration for old SkillBridge JSON records that were created before
// clientEmail/freelancerEmail ownership fields existed. It preserves all records.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const usersPath = path.join(__dirname, "user.json");
const projectsPath = path.join(__dirname, "projects.json");
const proposalsPath = path.join(__dirname, "proposals.json");

function read(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}
function write(file, value) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + "\n", "utf8");
}

const users = read(usersPath);
const projects = read(projectsPath);
const proposals = read(proposalsPath);
const clients = users.filter((user) => user.role === "Client");
const freelancers = users.filter((user) => user.role === "Freelancer");
let projectOwnersAdded = 0;
let proposalOwnersAdded = 0;

// Only infer legacy project ownership when there is exactly one registered
// client. If there are multiple clients, the script refuses to guess.
if (clients.length === 1) {
  const client = clients[0];
  for (const project of projects) {
    if (!project.clientEmail) {
      project.clientId = client.id ?? null;
      project.clientName = client.name || "Client";
      project.clientEmail = String(client.email || "").toLowerCase();
      projectOwnersAdded += 1;
    }
  }
} else if (clients.length > 1) {
  console.log("Multiple clients found; legacy projects without an owner were left unchanged to avoid assigning them to the wrong client.");
}

for (const proposal of proposals) {
  if (!proposal.freelancerEmail) {
    const matches = freelancers.filter((user) =>
      String(user.name || "").trim().toLowerCase() === String(proposal.freelancerName || "").trim().toLowerCase()
    );
    if (matches.length === 1) {
      proposal.freelancerId = matches[0].id ?? null;
      proposal.freelancerEmail = String(matches[0].email || "").toLowerCase();
      proposalOwnersAdded += 1;
    }
  }
  if (!proposal.clientEmail) {
    const project = projects.find((item) => String(item.id) === String(proposal.projectId));
    if (project?.clientEmail) proposal.clientEmail = project.clientEmail;
  }
}

write(projectsPath, projects);
write(proposalsPath, proposals);
console.log(`Migration complete. Project owners added: ${projectOwnersAdded}. Proposal freelancer owners added: ${proposalOwnersAdded}.`);
