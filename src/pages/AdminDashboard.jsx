import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";

const TOKEN_KEY = "skillbridge-admin-token";

export default function AdminDashboard() {
  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_KEY) || ""
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [kyc, setKyc] = useState([]);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);

  async function adminLogin(event) {
    event.preventDefault();
    setLoggingIn(true);
    setNote("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Admin login failed.");
      }

      if (!data.token) {
        throw new Error("The server did not return an admin token.");
      }

      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setPassword("");
      setNote("Admin login successful.");
    } catch (error) {
      setNote(error.message || "Unable to log in.");
    } finally {
      setLoggingIn(false);
    }
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    setToken("");
    setUsers([]);
    setProjects([]);
    setProposals([]);
    setKyc([]);
    setNote("You have logged out.");
  }

  async function adminFetch(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401 || response.status === 403) {
      logout();
      throw new Error("Admin session is invalid or expired. Please log in again.");
    }

    if (!response.ok) {
      throw new Error(data.message || "Request failed.");
    }

    return data;
  }

  async function load() {
    if (!token) return;

    setLoading(true);
    setNote("");

    try {
      const [u, p, pr, k] = await Promise.all([
        adminFetch("/api/admin/users"),
        adminFetch("/api/projects"),
        adminFetch("/api/admin/proposals"),
        adminFetch("/api/admin/kyc"),
      ]);

      setUsers(u);
      setProjects(p);
      setProposals(pr);
      setKyc(k);
    } catch (error) {
      setNote(error.message || "Unable to load admin data.");
    } finally {
      setLoading(false);
    }
  }

 useEffect(() => {
  if (!token) return;

  const timer = setTimeout(() => {
    void load();
  }, 0);

  return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [token]);

  async function review(id, status) {
    try {
      const data = await adminFetch(`/api/kyc/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          reviewNote:
            status === "Rejected"
              ? "Please check the submitted details and resubmit."
              : status === "Resubmission Required"
                ? "Please update the submitted details and resubmit."
                : "Reviewed by SkillBridge admin.",
        }),
      });

      setKyc((old) =>
        old.map((item) =>
          String(item.id) === String(id) ? data.request : item
        )
      );

      setNote(data.message);
    } catch (error) {
      setNote(error.message || "Unable to update verification.");
    }
  }

  const stats = useMemo(
    () => ({
      clients: users.filter((user) => user.role === "Client").length,
      freelancers: users.filter(
        (user) => user.role === "Freelancer"
      ).length,
      pending: kyc.filter((item) => item.status === "Pending").length,
      accepted: proposals.filter(
        (proposal) => proposal.status === "Accepted"
      ).length,
      pendingProposals: proposals.filter(
        (proposal) => proposal.status === "Pending"
      ).length,
    }),
    [users, kyc, proposals]
  );

  if (!token) {
    return (
      <main className="sb-login-page">
        <section className="sb-login-card">
        <div className="sb-login-heading">
          <p className="sb-login-eyebrow">OPERATIONS</p>
          <h1>Admin sign in</h1>
          <p>Sign in with your administrator credentials.</p>
        </div>

        {note && (
          <p role="status" className="form-message">
            {note}
          </p>
        )}

        <form className="sb-login-form" onSubmit={adminLogin}>
          <label htmlFor="admin-email">Admin email</label>
          <input
            id="admin-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter admin email"
            autoComplete="username"
            required
          />

          <label htmlFor="admin-password">Password</label>
          <input
            id="admin-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter admin password"
            autoComplete="current-password"
            required
          />

          <button className="sb-login-submit" type="submit" disabled={loggingIn}>
            {loggingIn ? "Signing in..." : "Admin Login"}
          </button>
        </form>
        </section>
      </main>
    );
  }

  return (
    <DashboardLayout role="Admin">
      <div className="page-header">
        <div>
          <span className="eyebrow">Marketplace operations</span>
          <h1>Admin overview</h1>
          <p>Monitor marketplace activity and verify user requests.</p>
        </div>

        <div className="table-actions">
          <button
            className="btn btn-outline"
            onClick={load}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "↻ Refresh data"}
          </button>
          <button className="secondary-btn" onClick={logout}>
            Logout
          </button>
        </div>
      </div>

      {note && (
        <p role="status" className="form-message">
          {note}
        </p>
      )}

      <div className="stats-grid">
        <Stat label="Total accounts" value={loading ? "—" : users.length}
          icon="♙" note="Registered users" />
        <Stat label="Clients" value={loading ? "—" : stats.clients}
          icon="▣" note="Client accounts" />
        <Stat label="Freelancers" value={loading ? "—" : stats.freelancers}
          icon="✦" note="Freelancer accounts" />
        <Stat label="Pending KYC" value={loading ? "—" : stats.pending}
          icon="✓" note="Awaiting admin review" />
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>KYC verification queue</h2>
            <p>Review requests and update verification status.</p>
          </div>
          <span className="status-badge pending">
            {stats.pending} pending
          </span>
        </div>

        {loading ? (
          <p>Loading verification requests...</p>
        ) : kyc.length === 0 ? (
          <div className="empty-state">
            <strong>No verification requests</strong>
            <p>New requests will appear here.</p>
          </div>
        ) : (
          <div className="data-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Document</th>
                  <th>Reference</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Review</th>
                </tr>
              </thead>

              <tbody>
                {kyc.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.name}</strong>
                      <br />
                      <span className="muted">{item.email}</span>
                    </td>
                    <td>{item.documentType}</td>
                    <td>•••• {item.lastFour}</td>
                    <td>
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleDateString("en-IN")
                        : "—"}
                    </td>
                    <td>
                      <span
                        className={`status-badge ${
                          item.status === "Approved"
                            ? "verified"
                            : item.status === "Rejected"
                              ? "rejected"
                              : "pending"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td>
                      {item.status === "Pending" ? (
                        <div className="table-actions">
                          <button
                            onClick={() => review(item.id, "Approved")}
                          >
                            Approve
                          </button>
                          <button
                            className="secondary-btn"
                            onClick={() => review(item.id, "Rejected")}
                          >
                            Reject
                          </button>
                          <button
                            className="secondary-btn"
                            onClick={() =>
                              review(item.id, "Resubmission Required")
                            }
                          >
                            Request update
                          </button>
                        </div>
                      ) : (
                        <span className="muted">Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Marketplace snapshot</h2>
            <p>Current project and proposal records.</p>
          </div>
        </div>

        <div className="stats-grid">
          <Stat label="Projects" value={loading ? "—" : projects.length}
            icon="▤" note="Project listings" />
          <Stat label="Proposals" value={loading ? "—" : proposals.length}
            icon="↗" note="Submitted applications" />
          <Stat label="Accepted proposals"
            value={loading ? "—" : stats.accepted}
            icon="✓" note="Accepted by clients" />
          <Stat label="Pending proposals"
            value={loading ? "—" : stats.pendingProposals}
            icon="◷" note="Awaiting decision" />
        </div>
      </section>
    </DashboardLayout>
  );
}

function Stat({ label, value, icon, note }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className="stat-icon">{icon}</span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-note">{note}</div>
    </div>
  );
}