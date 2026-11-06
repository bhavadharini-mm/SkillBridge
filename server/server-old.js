import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";

import "dotenv/config";
import crypto from "node:crypto";
import nodemailer from "nodemailer";
import rateLimit from "express-rate-limit";
// env configuration
const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
});

const mailTransporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const app = express();
const PORT = 5000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const projectsFile = path.join(__dirname, "projects.json");
const proposalsFile = path.join(__dirname, "proposals.json");
const reviewsFile = path.join(__dirname, "reviews.json");
const profilesFile = path.join(__dirname, "profiles.json");
const usersFile = path.join(__dirname, "user.json");
const kycFile = path.join(__dirname, "kyc.json");

app.use(express.json());
app.use(cors());
// ---------- Admin Authentication ----------

function createAdminToken() {
  const secret = process.env.ADMIN_TOKEN_SECRET;

  if (!secret) {
    throw new Error("ADMIN_TOKEN_SECRET is not configured.");
  }

  const payload = Buffer.from(
    JSON.stringify({
      role: "Admin",
      exp: Date.now() + 60 * 60 * 1000,
    }),
  ).toString("base64url");

  const signature = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

function requireAdmin(req, res, next) {
  try {
    const secret = process.env.ADMIN_TOKEN_SECRET;
    const authorization = req.headers.authorization || "";
    const [scheme, token] = authorization.split(" ");

    if (!secret || scheme !== "Bearer" || !token) {
      return res.status(401).json({
        message: "Admin authentication required.",
      });
    }

    const parts = token.split(".");
    if (parts.length !== 2) {
      return res.status(401).json({ message: "Invalid admin token." });
    }

    const [payload, signature] = parts;

    const expected = crypto
      .createHmac("sha256", secret)
      .update(payload)
      .digest();

    const received = Buffer.from(signature, "base64url");

    if (
      received.length !== expected.length ||
      !crypto.timingSafeEqual(received, expected)
    ) {
      return res.status(401).json({ message: "Invalid admin token." });
    }

    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));

    if (
      data.role !== "Admin" ||
      !Number.isFinite(data.exp) ||
      data.exp <= Date.now()
    ) {
      return res.status(401).json({
        message: "Admin token expired. Please log in again.",
      });
    }

    next();
  } catch {
    return res.status(401).json({ message: "Invalid admin token." });
  }
}

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
});

app.post("/api/admin/login", adminLoginLimiter, (req, res) => {
  const email = req.body.email?.trim().toLowerCase();
  const password = req.body.password;

  if (
    !process.env.ADMIN_EMAIL ||
    !process.env.ADMIN_PASSWORD ||
    !process.env.ADMIN_TOKEN_SECRET
  ) {
    return res.status(503).json({
      message: "Admin login is not configured on the server.",
    });
  }

  if (
    !email ||
    typeof password !== "string" ||
    email !== process.env.ADMIN_EMAIL.trim().toLowerCase() ||
    password !== process.env.ADMIN_PASSWORD
  ) {
    return res.status(401).json({
      message: "Invalid admin email or password.",
    });
  }

  try {
    return res.json({
      message: "Admin login successful.",
      token: createAdminToken(),
    });
  } catch (error) {
    console.error("Admin token error:", error.message);
    return res.status(500).json({
      message: "Unable to create admin session.",
    });
  }
});

// ---------- File Helpers ----------

function readJSON(filePath) {
  try {
    const data = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error(`Error reading ${path.basename(filePath)}:`, error);
    return [];
  }
}

function saveJSON(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}
function readUsers() {
  return readJSON(usersFile);
}

function saveUsers(users) {
  saveJSON(usersFile, users);
}

function createResetToken() {
  const token = crypto.randomBytes(32).toString("hex");

  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const expiresAt = Date.now() + 15 * 60 * 1000;

  return { token, tokenHash, expiresAt };
}

function readProjects() {
  return readJSON(projectsFile);
}

function saveProjects(projects) {
  saveJSON(projectsFile, projects);
}

function readProposals() {
  return readJSON(proposalsFile);
}
function readReviews() {
  return readJSON(reviewsFile);
}

function saveReviews(reviews) {
  saveJSON(reviewsFile, reviews);
}
function saveProposals(proposals) {
  saveJSON(proposalsFile, proposals);
}

function readProfiles() {
  return readJSON(profilesFile);
}

function saveProfiles(profiles) {
  saveJSON(profilesFile, profiles);
}

function readKyc() {
  return readJSON(kycFile);
}
function saveKyc(items) {
  saveJSON(kycFile, items);
}

// ---------- Home Route ----------

// ---------- Login API ----------
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email?.trim() || !password) {
    return res.status(400).json({
      message: "Please enter email and password.",
    });
  }

  try {
    const users = readUsers();
    const normalizedEmail = email.trim().toLowerCase();
    if (
      process.env.ADMIN_EMAIL &&
      process.env.ADMIN_PASSWORD &&
      process.env.ADMIN_TOKEN_SECRET &&
      normalizedEmail === process.env.ADMIN_EMAIL.trim().toLowerCase()
    ) {
      if (password !== process.env.ADMIN_PASSWORD) {
        return res.status(401).json({
          message: "Invalid email or password.",
        });
      }

      return res.status(200).json({
        message: "Login successful!",
        user: {
          name: "Admin",
          email: normalizedEmail,
          role: "Admin",
        },
        token: createAdminToken(),
      });
    }

    const user = users.find((item) => item.email === normalizedEmail);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    return res.status(200).json({
      message: "Login successful!",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Unable to log in.",
    });
  }
});

// ---------- Registration API ----------

app.post("/api/register", async (req, res) => {
  const { name, email, password, role } = req.body;

  if (
    !name?.trim() ||
    !email?.trim() ||
    !password ||
    !["Client", "Freelancer"].includes(role)
  ) {
    return res.status(400).json({
      message: "Please provide all required details.",
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      message: "Password must be at least 6 characters.",
    });
  }

  const users = readUsers();
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = users.find((user) => user.email === normalizedEmail);

  if (existingUser) {
    return res.status(409).json({
      message: "This email is already registered.",
    });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = {
      id: Date.now(),
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role,
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);
    saveUsers(users);

    return res.status(201).json({
      message: "Account created successfully!",
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);

    return res.status(500).json({
      message: "Unable to create account.",
    });
  }
});

app.post("/api/forgot-password", resetLimiter, async (req, res) => {
  const email = req.body.email?.trim().toLowerCase();

  if (!email) {
    return res.status(400).json({
      message: "Please enter your email address.",
    });
  }

  const genericMessage =
    "If an account exists for this email, reset instructions will be sent.";

  try {
    const users = readUsers();
    const user = users.find((item) => item.email?.toLowerCase() === email);

    if (user) {
      const { token, tokenHash, expiresAt } = createResetToken();

      user.passwordResetTokenHash = tokenHash;
      user.passwordResetExpiresAt = expiresAt;
      saveUsers(users);

      const baseUrl = process.env.APP_BASE_URL;

      if (!baseUrl || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
        delete user.passwordResetTokenHash;
        delete user.passwordResetExpiresAt;
        saveUsers(users);

        console.error("Password reset email configuration is missing.");

        return res.status(503).json({
          message: "Password reset email service is not configured yet.",
        });
      }

      const resetLink = `${baseUrl.replace(/\/$/, "")}/reset-password?token=${encodeURIComponent(token)}`;

      try {
        await mailTransporter.sendMail({
          from: process.env.MAIL_FROM || process.env.SMTP_USER,
          to: user.email,
          subject: "SkillBridge Password Reset",
          text: `We received a request to reset your SkillBridge password.

Open this link to reset your password:
${resetLink}

This link expires in 15 minutes. If you did not request this, ignore this email.`,
          html: `
            <h2>Reset Your SkillBridge Password</h2>
            <p>We received a request to reset your password.</p>
            <p>
              <a href="${resetLink}">Reset Password</a>
            </p>
            <p>This link expires in 15 minutes.</p>
            <p>If you did not request this, ignore this email.</p>
          `,
        });
      } catch (emailError) {
        console.error("Password reset email failed:", emailError);

        delete user.passwordResetTokenHash;
        delete user.passwordResetExpiresAt;
        saveUsers(users);
      }
    }

    return res.status(200).json({
      message: genericMessage,
    });
  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      message: "Unable to process the request right now.",
    });
  }
});

app.post("/api/reset-password", async (req, res) => {
  const { token, password, confirmPassword } = req.body;

  if (!token || !password || !confirmPassword) {
    return res.status(400).json({
      message: "Please fill in all fields.",
    });
  }

  if (password.length < 8) {
    return res.status(400).json({
      message: "Password must be at least 8 characters.",
    });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({
      message: "Passwords do not match.",
    });
  }

  try {
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const users = readUsers();

    const user = users.find(
      (item) =>
        item.passwordResetTokenHash === tokenHash &&
        Number(item.passwordResetExpiresAt) > Date.now(),
    );

    if (!user) {
      return res.status(400).json({
        message: "Reset link is invalid or expired. Please request a new one.",
      });
    }

    user.password = await bcrypt.hash(password, 10);

    // Make the reset token single-use.
    delete user.passwordResetTokenHash;
    delete user.passwordResetExpiresAt;

    saveUsers(users);

    return res.status(200).json({
      message: "Password reset successfully. Please log in.",
    });
  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      message: "Unable to reset password right now.",
    });
  }
});

app.get("/", (req, res) => {
  res.send("SkillBridge backend is running!");
});

// ---------- Projects API ----------

app.get("/api/projects", (req, res) => {
  const hasClientFilter = typeof req.query.clientEmail === "string";
  const clientEmail = hasClientFilter
    ? req.query.clientEmail.trim().toLowerCase()
    : null;
  const projects = readProjects();
  // Clients see only projects owned by their account. The public marketplace
  // (no clientEmail query) continues to show all open projects.
  if (hasClientFilter) {
    return res.json(
      projects.filter(
        (project) => (project.clientEmail || "").toLowerCase() === clientEmail,
      ),
    );
  }
res.json(projects.filter((project) => ["Open", "In Progress"].includes(project.status || "Open")));
});

app.post("/api/projects", (req, res) => {
  const {
    title,
    description,
    category,
    budget,
    clientEmail,
    clientName,
    clientId,
  } = req.body;

  if (
    !title?.trim() ||
    !description?.trim() ||
    !category?.trim() ||
    budget === undefined ||
    budget === null ||
    budget === "" ||
    !Number.isFinite(Number(budget)) ||
    Number(budget) <= 0 ||
    !clientEmail?.trim()
  ) {
    return res
      .status(400)
      .json({
        message: "Please provide valid project details and log in as a client.",
      });
  }

  const normalizedEmail = clientEmail.trim().toLowerCase();
  const owner = readUsers().find(
    (user) => user.email === normalizedEmail && user.role === "Client",
  );
  if (!owner)
    return res
      .status(403)
      .json({ message: "Only a registered client can post a project." });

  const projects = readProjects();
  const newProject = {
    id: Date.now(),
    title: title.trim(),
    description: description.trim(),
    category: category.trim(),
    budget: Number(budget),
    status: "Open",
    clientId: owner.id ?? clientId ?? null,
    clientName: owner.name || clientName || "Client",
    clientEmail: normalizedEmail,
    createdAt: new Date().toISOString(),
  };

  try {
    projects.push(newProject);
    saveProjects(projects);
    return res
      .status(201)
      .json({ message: "Project posted successfully!", project: newProject });
  } catch (error) {
    console.error("Error saving project:", error);
    return res.status(500).json({ message: "Unable to save the project." });
  }
});

// ---------- Project Workspace API ----------
// Workspace access is limited to the project owner and the freelancer whose
// proposal was accepted. Email is checked against registered accounts.
app.get("/api/projects/:id/workspace", (req, res) => {
  const email = String(req.query.email || "").trim().toLowerCase();
  if (!email) return res.status(400).json({ message: "Account email is required." });

  const user = readUsers().find((item) => item.email === email);
  if (!user) return res.status(403).json({ message: "Please log in with a registered account." });

  const project = readProjects().find((item) => String(item.id) === String(req.params.id));
  if (!project) return res.status(404).json({ message: "Project not found." });

  const acceptedProposal = readProposals().find(
    (item) => String(item.projectId) === String(project.id) && item.status === "Accepted"
  );
  const isClient = user.role === "Client" && (project.clientEmail || "").toLowerCase() === email;
  const isFreelancer = user.role === "Freelancer" && acceptedProposal &&
    (acceptedProposal.freelancerEmail || "").toLowerCase() === email;

  if (!isClient && !isFreelancer) {
    return res.status(403).json({ message: "Workspace access is limited to the client and accepted freelancer." });
  }

  const review = readReviews().find((item) => String(item.projectId) === String(project.id)) || null;
  return res.json({ project, acceptedProposal: acceptedProposal || null, review, viewerRole: user.role });
});

app.patch("/api/projects/:id/delivery", (req, res) => {
  const { freelancerEmail, repositoryUrl, liveDemoUrl, deliveryNote } = req.body;
  const email = String(freelancerEmail || "").trim().toLowerCase();
  if (!email || !repositoryUrl?.trim()) {
    return res.status(400).json({ message: "Freelancer email and GitHub/repository URL are required." });
  }

  const freelancer = readUsers().find((item) => item.email === email && item.role === "Freelancer");
  if (!freelancer) return res.status(403).json({ message: "A registered freelancer account is required." });

  const projects = readProjects();
  const project = projects.find((item) => String(item.id) === String(req.params.id));
  if (!project) return res.status(404).json({ message: "Project not found." });
  if (project.status !== "In Progress") {
    return res.status(409).json({ message: "Only an in-progress project can receive a delivery." });
  }

  const acceptedProposal = readProposals().find(
    (item) => String(item.projectId) === String(project.id) &&
      item.status === "Accepted" && (item.freelancerEmail || "").toLowerCase() === email
  );
  if (!acceptedProposal) return res.status(403).json({ message: "Only the accepted freelancer can submit project work." });

  const isUrl = (value) => {
    if (!value) return true;
    try { const parsed = new URL(value); return ["http:", "https:"].includes(parsed.protocol); }
    catch { return false; }
  };
  if (!isUrl(repositoryUrl.trim()) || !isUrl((liveDemoUrl || "").trim())) {
    return res.status(400).json({ message: "Please enter valid http or https links." });
  }

  project.repositoryUrl = repositoryUrl.trim();
  project.liveDemoUrl = (liveDemoUrl || "").trim();
  project.deliveryNote = (deliveryNote || "").trim().slice(0, 2000);
  project.deliveryStatus = "Submitted";
  project.deliverySubmittedAt = new Date().toISOString();
  project.updatedAt = new Date().toISOString();

  try {
    saveProjects(projects);
    return res.json({ message: "Project delivery submitted to the client.", project });
  } catch (error) {
    console.error("Delivery submission error:", error);
    return res.status(500).json({ message: "Unable to save project delivery." });
  }
});

app.patch("/api/projects/:id/payment", (req, res) => {
  const email = String(req.body.clientEmail || "").trim().toLowerCase();
  if (!email) return res.status(400).json({ message: "Client email is required." });

  const client = readUsers().find((item) => item.email === email && item.role === "Client");
  if (!client) return res.status(403).json({ message: "A registered client account is required." });

  const projects = readProjects();
  const project = projects.find((item) => String(item.id) === String(req.params.id));
  if (!project) return res.status(404).json({ message: "Project not found." });
  if ((project.clientEmail || "").toLowerCase() !== email) {
    return res.status(403).json({ message: "You can only manage payment status for your own project." });
  }
  if (project.status !== "In Progress" || project.deliveryStatus !== "Submitted") {
    return res.status(409).json({ message: "The freelancer must submit project work before payment can be marked." });
  }

  // This is a college-demo status only; it does not transfer real money.
  project.paymentStatus = "Paid (Demo)";
  project.paymentMarkedAt = new Date().toISOString();
  project.updatedAt = new Date().toISOString();

  try {
    saveProjects(projects);
    return res.json({ message: "Demo payment marked as paid. No real money was transferred.", project });
  } catch (error) {
    console.error("Demo payment update error:", error);
    return res.status(500).json({ message: "Unable to update demo payment status." });
  }
});

app.patch("/api/projects/:id/status", (req, res) => {
  const { status, clientEmail } = req.body;

  const allowedStatuses = ["In Progress", "Completed"];

  if (!allowedStatuses.includes(status) || !clientEmail?.trim()) {
    return res.status(400).json({
      message: "Valid status and client email are required.",
    });
  }

  const normalizedEmail = clientEmail.trim().toLowerCase();

  const client = readUsers().find(
    (user) =>
      user.email?.trim().toLowerCase() === normalizedEmail &&
      user.role === "Client"
  );

  if (!client) {
    return res.status(403).json({
      message: "Only a registered client can update project status.",
    });
  }

  const projects = readProjects();

  const project = projects.find(
    (item) => String(item.id) === String(req.params.id)
  );

  if (!project) {
    return res.status(404).json({
      message: "Project not found.",
    });
  }

  if (
    (project.clientEmail || "").trim().toLowerCase() !== normalizedEmail
  ) {
    return res.status(403).json({
      message: "You can update only your own projects.",
    });
  }

  if (project.status !== "In Progress" && status !== "In Progress") {
    return res.status(409).json({
      message: "Project must be In Progress before completion.",
    });
  }

  if (status === "Completed" && project.deliveryStatus !== "Submitted") {
    return res.status(409).json({
      message: "The freelancer must submit project work before completion.",
    });
  }
  if (status === "Completed" && project.paymentStatus !== "Paid (Demo)") {
    return res.status(409).json({
      message: "Mark the demo payment status before completing this project.",
    });
  }

  project.status = status;
  project.updatedAt = new Date().toISOString();

  try {
    saveProjects(projects);
    return res.json({
      message: `Project status updated to ${status}.`,
      project,
    });
  } catch (error) {
    console.error("Project status update error:", error);
    return res.status(500).json({
      message: "Unable to update project status.",
    });
  }
});

// ---------- Proposals API ----------
// A freelancer's dashboard is scoped to their registered email. A client's
// inbox is scoped to projects owned by that client.
app.get("/api/proposals", (req, res) => {
  const hasFreelancerFilter = typeof req.query.freelancerEmail === "string";
  const hasClientFilter = typeof req.query.clientEmail === "string";
  const freelancerEmail = hasFreelancerFilter
    ? req.query.freelancerEmail.trim().toLowerCase()
    : null;
  const clientEmail = hasClientFilter
    ? req.query.clientEmail.trim().toLowerCase()
    : null;
  const proposals = readProposals();

  if (hasFreelancerFilter) {
    return res.json(
      proposals.filter(
        (proposal) =>
          (proposal.freelancerEmail || "").toLowerCase() === freelancerEmail,
      ),
    );
  }
  if (hasClientFilter) {
    const ownedProjectIds = new Set(
      readProjects()
        .filter(
          (project) =>
            (project.clientEmail || "").toLowerCase() === clientEmail,
        )
        .map((project) => String(project.id)),
    );
    return res.json(
      proposals.filter((proposal) =>
        ownedProjectIds.has(String(proposal.projectId)),
      ),
    );
  }
  return res
    .status(400)
    .json({
      message:
        "Specify freelancerEmail or clientEmail to retrieve scoped proposals.",
    });
});

app.post("/api/reviews", (req, res) => {
  const { projectId, clientEmail, rating, comment } = req.body;

  if (
    !projectId ||
    !clientEmail?.trim() ||
    !Number.isInteger(Number(rating)) ||
    Number(rating) < 1 ||
    Number(rating) > 5
  ) {
    return res.status(400).json({
      message: "Project, client email, and rating from 1 to 5 are required.",
    });
  }

  const normalizedEmail = clientEmail.trim().toLowerCase();
  const client = readUsers().find(
    (user) =>
      user.email?.trim().toLowerCase() === normalizedEmail &&
      user.role === "Client"
  );

  if (!client) {
    return res.status(403).json({
      message: "Only a registered client can submit a review.",
    });
  }

  const projects = readProjects();
  const project = projects.find(
    (item) => String(item.id) === String(projectId)
  );

  if (!project) {
    return res.status(404).json({ message: "Project not found." });
  }

  if (
    (project.clientEmail || "").trim().toLowerCase() !== normalizedEmail
  ) {
    return res.status(403).json({
      message: "You can review only your own projects.",
    });
  }

  if (project.status !== "Completed") {
    return res.status(409).json({
      message: "Only completed projects can be reviewed.",
    });
  }

  const acceptedProposal = readProposals().find(
    (proposal) =>
      String(proposal.projectId) === String(projectId) &&
      proposal.status === "Accepted"
  );

  if (!acceptedProposal) {
    return res.status(409).json({
      message: "No accepted freelancer was found for this project.",
    });
  }

  const reviews = readReviews();

  if (
    reviews.some(
      (review) => String(review.projectId) === String(projectId)
    )
  ) {
    return res.status(409).json({
      message: "This project has already been reviewed.",
    });
  }

  const review = {
    id: Date.now().toString(),
    projectId: String(projectId),
    clientEmail: normalizedEmail,
    freelancerEmail: acceptedProposal.freelancerEmail,
    rating: Number(rating),
    comment: typeof comment === "string" ? comment.trim().slice(0, 1000) : "",
    createdAt: new Date().toISOString(),
  };

  try {
    reviews.push(review);
    saveReviews(reviews);

    return res.status(201).json({
      message: "Review submitted successfully.",
      review,
    });
  } catch (error) {
    console.error("Review submission error:", error);
    return res.status(500).json({
      message: "Unable to save review.",
    });
  }
});


// Admin overview endpoint for the college demo. Protect with authenticated
// admin role checks before any public deployment.
app.get("/api/admin/proposals", requireAdmin, (req, res) => {
  res.json(readProposals());
});

app.post("/api/proposals", (req, res) => {
  const {
    projectId,
    freelancerName,
    freelancerEmail,
    freelancerId,
    message,
    proposedBudget,
  } = req.body;
  if (
    !projectId ||
    !freelancerEmail?.trim() ||
    !message?.trim() ||
    proposedBudget === undefined ||
    proposedBudget === null ||
    proposedBudget === "" ||
    !Number.isFinite(Number(proposedBudget)) ||
    Number(proposedBudget) <= 0
  ) {
    return res
      .status(400)
      .json({
        message:
          "Please log in as a freelancer and provide valid proposal details.",
      });
  }

  const normalizedEmail = freelancerEmail.trim().toLowerCase();
  const freelancer = readUsers().find(
    (user) => user.email === normalizedEmail && user.role === "Freelancer",
  );
  if (!freelancer)
    return res
      .status(403)
      .json({ message: "Only a registered freelancer can submit a proposal." });

  const projects = readProjects();
  const project = projects.find(
    (item) => String(item.id) === String(projectId),
  );
  if (!project || (project.status || "Open") !== "Open") {
    return res
      .status(404)
      .json({ message: "Project not found or no longer accepting proposals." });
  }

  const proposals = readProposals();
  const alreadySubmitted = proposals.some(
    (proposal) =>
      String(proposal.projectId) === String(projectId) &&
      (proposal.freelancerEmail || "").toLowerCase() === normalizedEmail,
  );
  if (alreadySubmitted)
    return res
      .status(409)
      .json({
        message: "You have already submitted a proposal for this project.",
      });

  const newProposal = {
    id: Date.now(),
    projectId: project.id,
    freelancerId: freelancer.id ?? freelancerId ?? null,
    freelancerEmail: normalizedEmail,
    freelancerName: freelancer.name || freelancerName?.trim() || "Freelancer",
    clientEmail: project.clientEmail || "",
    message: message.trim(),
    proposedBudget: Number(proposedBudget),
    status: "Pending",
    createdAt: new Date().toISOString(),
  };
  try {
    proposals.push(newProposal);
    saveProposals(proposals);
    return res
      .status(201)
      .json({
        message: "Proposal submitted successfully!",
        proposal: newProposal,
      });
  } catch (error) {
    console.error("Error saving proposal:", error);
    return res.status(500).json({ message: "Unable to save proposal." });
  }
});

app.patch("/api/proposals/:id", (req, res) => {
  const { status, clientEmail } = req.body;
  if (!["Accepted", "Rejected"].includes(status) || !clientEmail?.trim()) {
    return res
      .status(400)
      .json({ message: "A valid status and client account are required." });
  }
  const normalizedEmail = clientEmail.trim().toLowerCase();
  const client = readUsers().find(
    (user) => user.email === normalizedEmail && user.role === "Client",
  );
  if (!client)
    return res
      .status(403)
      .json({ message: "Only a registered client can review proposals." });

  const proposals = readProposals();
  const proposalIndex = proposals.findIndex(
    (proposal) => String(proposal.id) === req.params.id,
  );
  if (proposalIndex === -1)
    return res.status(404).json({ message: "Proposal not found." });

  const proposal = proposals[proposalIndex];
  const project = readProjects().find(
    (item) => String(item.id) === String(proposal.projectId),
  );
  if (
    !project ||
    (project.clientEmail || "").toLowerCase() !== normalizedEmail
  ) {
    return res
      .status(403)
      .json({
        message: "You can only review proposals for your own projects.",
      });
  }
  if (proposal.status !== "Pending")
    return res
      .status(409)
      .json({ message: "This proposal has already been reviewed." });

  proposal.status = status;
  proposal.reviewedAt = new Date().toISOString();
  try {
  if (status === "Accepted") {
    const projects = readProjects();

    const projectToUpdate = projects.find(
      (item) => String(item.id) === String(proposal.projectId)
    );

    if (!projectToUpdate || projectToUpdate.status !== "Open") {
      return res.status(409).json({
        message: "This project is no longer accepting proposals.",
      });
    }

    projectToUpdate.status = "In Progress";
    projectToUpdate.updatedAt = new Date().toISOString();

    proposals.forEach((item) => {
      if (
        String(item.projectId) === String(proposal.projectId) &&
        String(item.id) !== String(proposal.id) &&
        item.status === "Pending"
      ) {
        item.status = "Rejected";
        item.reviewedAt = new Date().toISOString();
      }
    });

    saveProjects(projects);
  }

  saveProposals(proposals);

  return res.json({
    message: `Proposal ${status.toLowerCase()} successfully.`,
    proposal,
  });
} catch (error) {
  console.error("Error updating proposal:", error);
  return res
    .status(500)
    .json({ message: "Unable to update proposal status." });
}
});

// ---------- Freelancer Profiles API ----------

app.get("/api/profiles", (req, res) => {
  const email = String(req.query.email || "")
    .trim()
    .toLowerCase();

  if (!email) {
    return res.status(400).json({
      message: "Email is required.",
    });
  }

  const profile = readProfiles().find(
    (item) => item.email?.toLowerCase() === email
  );

  return res.json(profile ? [profile] : []);
});

app.get("/api/admin/profiles", requireAdmin, (req, res) => {
  return res.json(readProfiles());
});

app.post("/api/profiles", (req, res) => {
  const { name, skills, portfolio, email } = req.body;

  if (!name?.trim() || !skills?.trim() || !email?.trim()) {
    return res.status(400).json({
      message: "Name, skills, and email are required.",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  const freelancer = readUsers().find(
    (user) =>
      user.email === normalizedEmail &&
      user.role === "Freelancer",
  );

  if (!freelancer) {
    return res.status(403).json({
      message: "Registered freelancer account required.",
    });
  }

  const profiles = readProfiles();

  const existing = profiles.find(
    (profile) =>
      profile.email?.toLowerCase() === normalizedEmail,
  );

  if (existing) {
    existing.name = name.trim();
    existing.skills = skills.trim();
    existing.portfolio = portfolio?.trim() || "";
    saveProfiles(profiles);

    return res.json({
      message: "Profile updated successfully!",
      profile: existing,
    });
  }

  const newProfile = {
    id: Date.now(),
    userId: freelancer.id,
    email: normalizedEmail,
    name: name.trim(),
    skills: skills.trim(),
    portfolio: portfolio?.trim() || "",
    verificationStatus: "Pending",
    createdAt: new Date().toISOString(),
  };

  profiles.push(newProfile);
  saveProfiles(profiles);

  return res.status(201).json({
    message: "Profile saved successfully!",
    profile: newProfile,
  });
});
// Admin user list for the college demo; never return password hashes.
app.get("/api/admin/users", requireAdmin, (req, res) => {
  const safeUsers = readUsers().map(({ id, name, email, role, createdAt }) => ({
    id,
    name,
    email,
    role,
    createdAt,
  }));
  res.json(safeUsers);
});

// ---------- Demo KYC Verification API ----------
// User endpoint returns only that user's request; never expose every user's
// verification reference details to ordinary client/freelancer dashboards.
app.get("/api/kyc", (req, res) => {
  const email = String(req.query.email || "")
    .trim()
    .toLowerCase();
  if (!email)
    return res
      .status(400)
      .json({ message: "Email is required to view verification status." });
  const user = readUsers().find((item) => item.email === email);
  if (!user) return res.status(404).json({ message: "Account not found." });
  const item = readKyc().find(
    (row) => String(row.email).toLowerCase() === email,
  );
  return res.json(item ? [item] : []);
});

// Admin-only in the intended app flow; add authenticated role authorization
// before production deployment.
app.get("/api/admin/kyc", requireAdmin, (req, res) => res.json(readKyc()));
app.patch("/api/kyc/:id", requireAdmin, (req, res) => {
  const { name, email, documentType, lastFour } = req.body;
  if (
    !name?.trim() ||
    !email?.trim() ||
    !documentType?.trim() ||
    !/^\d{4}$/.test(String(lastFour || ""))
  ) {
    return res
      .status(400)
      .json({
        message:
          "Please provide your name, email, document type, and last four digits.",
      });
  }
  const normalizedEmail = email.trim().toLowerCase();
  const account = readUsers().find((user) => user.email === normalizedEmail);
  if (!account || !["Client", "Freelancer"].includes(account.role)) {
    return res
      .status(403)
      .json({
        message: "Please use a registered client or freelancer account.",
      });
  }
  const items = readKyc();
  const existing = items.find((item) => item.email === normalizedEmail);
  if (existing) {
    if (existing.status === "Approved")
      return res
        .status(409)
        .json({ message: "This account is already verified." });
    existing.name = name.trim();
    existing.documentType = documentType.trim();
    existing.lastFour = String(lastFour);
    existing.status = "Pending";
    existing.updatedAt = new Date().toISOString();
    saveKyc(items);
    return res.json({
      message: "Verification request resubmitted.",
      request: existing,
    });
  }
  const request = {
    id: Date.now(),
    name: name.trim(),
    email: normalizedEmail,
    documentType: documentType.trim(),
    lastFour: String(lastFour),
    status: "Pending",
    createdAt: new Date().toISOString(),
  };
  items.push(request);
  saveKyc(items);
  return res
    .status(201)
    .json({ message: "Verification request submitted.", request });
});

app.patch("/api/kyc/:id", (req, res) => {
  const { status, reviewNote = "" } = req.body;
  if (!["Approved", "Rejected", "Resubmission Required"].includes(status)) {
    return res.status(400).json({ message: "Invalid verification status." });
  }
  const items = readKyc();
  const item = items.find((row) => String(row.id) === String(req.params.id));
  if (!item)
    return res.status(404).json({ message: "Verification request not found." });
  item.status = status;
  item.reviewNote = String(reviewNote).slice(0, 300);
  item.reviewedAt = new Date().toISOString();
  saveKyc(items);
  return res.json({
    message: `KYC request ${status.toLowerCase()}.`,
    request: item,
  });
});

// ---------- Start Server ----------

app.listen(PORT, () => {
  console.log(`SkillBridge server running on port ${PORT}`);
});
