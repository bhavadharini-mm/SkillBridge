
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";

const COMMISSION_RATE = 10;

function ClientDashboard() {
  const [proposals, setProposals] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
 const [reviewRatings, setReviewRatings] = useState({});
const [reviewComments, setReviewComments] = useState({});
const [reviewedProjectIds, setReviewedProjectIds] = useState([]);



  const currentUser = JSON.parse(
    localStorage.getItem("currentUser") || "null"
  );

  const loadData = useCallback(async () => {
    try {
      setError("");
      const email = encodeURIComponent(currentUser?.email || "");

      const [pr, pj] = await Promise.all([
        fetch(`/api/proposals?clientEmail=${email}`),
        fetch(`/api/projects?clientEmail=${email}`),
      ]);
      const reviewsResponse = await fetch(
  `/api/reviews?clientEmail=${email}`
);

if (reviewsResponse.ok) {
  const reviewsData = await reviewsResponse.json();

  setReviewedProjectIds(
    (reviewsData.reviewedProjectIds || []).map(String)
  );
}

      if (!pr.ok || !pj.ok) {
        throw new Error("Unable to load dashboard data.");
      }

      setProposals(await pr.json());
      setProjects(await pj.json());
    } catch (e) {
      setError(e.message || "Unable to load data.");
    } finally {
      setLoading(false);
    }
  }, [currentUser?.email]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadData]);

  const handleDeleteProject = async (project) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.title}"?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `/api/projects/${encodeURIComponent(project.id)}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            clientEmail: currentUser?.email || "",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete project.");
      }

      await loadData();
      window.alert(data.message || "Project deleted successfully!");
    } catch (error) {
      window.alert(error.message || "Unable to delete project.");
    }
  };

  async function updateProposalStatus(id, status) {
    setMessage("");

    try {
      const response = await fetch(`/api/proposals/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          clientEmail: currentUser?.email,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update proposal.");
      }

      setProposals((current) =>
        current.map((p) =>
          String(p.id) === String(id) ? data.proposal : p
        )
      );

      setMessage(data.message || "Proposal status updated.");
    } catch (e) {
      setMessage(e.message || "Unable to update proposal.");
    }
  }

 async function handleSubmitReview(projectId) {
  setMessage("");

  if (reviewedProjectIds.includes(String(projectId))) {
    return;
  }

  if (!reviewRatings[projectId]) {
    setMessage("Please select a rating.");
    return;
  }

  if (!reviewComments[projectId]?.trim()) {
    setMessage("Please enter your feedback.");
    return;
  }

  try {
    const response = await fetch("/api/reviews", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        projectId,
        clientEmail: currentUser?.email,
        rating: Number(reviewRatings[projectId]),
        comment: reviewComments[projectId].trim(),
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to submit review.");
    }

    setReviewedProjectIds((prev) => [
      ...prev,
      String(projectId),
    ]);

    setMessage("");
  } catch (error) {
    setMessage(error.message || "Unable to submit review.");
  }
}

  // Demo calculations only. No actual payment or bank transfer occurs.
  const paymentSummary = useMemo(() => {
    const completedProjects = projects.filter(
      (project) => project.status === "Completed"
    );

    const rows = completedProjects.map((project) => {
      const acceptedProposal = proposals.find(
        (proposal) =>
          String(proposal.projectId) === String(project.id) &&
          proposal.status === "Accepted"
      );

      const amount = Number(
        acceptedProposal?.proposedBudget ?? project.budget ?? 0
      );

      const validAmount =
        Number.isFinite(amount) && amount > 0 ? amount : 0;

      const commission = Math.round(
        (validAmount * COMMISSION_RATE) / 100
      );

      return {
        id: project.id,
        title: project.title,
        freelancerName:
          acceptedProposal?.freelancerName || "Freelancer",
        amount: validAmount,
        commission,
        payout: validAmount - commission,
      };
    });

    return rows.reduce(
      (summary, row) => ({
        rows: [...summary.rows, row],
        totalAmount: summary.totalAmount + row.amount,
        totalCommission: summary.totalCommission + row.commission,
        totalPayout: summary.totalPayout + row.payout,
      }),
      {
        rows: [],
        totalAmount: 0,
        totalCommission: 0,
        totalPayout: 0,
      }
    );
  }, [projects, proposals]);

  const stats = useMemo(
    () => ({
      projects: projects.length,
      open: projects.filter(
        (p) => (p.status || "Open") === "Open"
      ).length,
      pending: proposals.filter(
        (p) => p.status === "Pending"
      ).length,
      accepted: proposals.filter(
        (p) => p.status === "Accepted"
      ).length,
      spend: proposals
        .filter((p) => p.status === "Accepted")
        .reduce(
          (sum, p) => sum + Number(p.proposedBudget || 0),
          0
        ),
    }),
    [projects, proposals]
  );

  const bars = useMemo(() => {
    const now = new Date();

    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - 5 + index,
        1
      );

      const value = proposals
        .filter(
          (p) =>
            p.status === "Accepted" &&
            p.createdAt &&
            new Date(p.createdAt).getFullYear() ===
              date.getFullYear() &&
            new Date(p.createdAt).getMonth() === date.getMonth()
        )
        .reduce(
          (sum, p) => sum + Number(p.proposedBudget || 0),
          0
        );

      return {
        month: date.toLocaleDateString("en-IN", {
          month: "short",
        }),
        value,
      };
    });
  }, [proposals]);

  const max = Math.max(1, ...bars.map((b) => b.value));

  return (
    <DashboardLayout role="Client">
      <div className="page-header">
        <div>
          <span className="eyebrow">Client workspace</span>
          <h1>Your project overview</h1>
          <p>
            Manage opportunities and review freelancer proposals in one place.
          </p>
        </div>

        <Link className="btn" to="/post-project">
          ＋ Post a project
        </Link>
      </div>

      {error && <p role="alert">{error}</p>}

      <div className="stats-grid">
        <Stat
          label="Projects listed"
          value={loading ? "—" : stats.projects}
          icon="▤"
          note="Projects in the marketplace"
        />
        <Stat
          label="Open projects"
          value={loading ? "—" : stats.open}
          icon="◷"
          note="Currently accepting proposals"
        />
        <Stat
          label="Pending proposals"
          value={loading ? "—" : stats.pending}
          icon="↗"
          note="Waiting for your decision"
        />
        <Stat
          label="Accepted proposal value"
          value={
            loading
              ? "—"
              : `₹${stats.spend.toLocaleString("en-IN")}`
          }
          icon="₹"
          note="Not confirmed spend"
        />
      </div>

<div className="panel client-projects-panel">
  <div className="panel-heading">
    <div>
      <h2>Your Projects</h2>
      <p>Track project budgets, progress and payments.</p>
    </div>
    <span className="status-badge">
      {projects.length} Projects
    </span>
  </div>

  {loading ? (
    <p>Loading projects...</p>
  ) : projects.length === 0 ? (
    <div className="empty-state">
      <strong>No projects posted yet</strong>
      Start by creating your first project.
      <Link className="client-project-action" to="/post-project">
        + Post a Project
      </Link>
    </div>
  ) : (
    <div className="client-projects-grid">
      {projects.map((project) => {
        const projectStatus = String(
          project.status || "Open"
        ).trim();

        const statusKey = projectStatus.toLowerCase();

        const isPaid = String(
          project.paymentStatus || ""
        ).trim().toLowerCase().startsWith("paid");

const acceptedProposal = proposals.find(
  (proposal) =>
    String(proposal.projectId) === String(project.id) &&
    proposal.status === "Accepted"
);

const paidAmountValue =
  project.paymentAmount ?? acceptedProposal?.proposedBudget;

const paidAmount = Number(paidAmountValue);

const hasPaidAmount =
  isPaid &&
  paidAmountValue !== undefined &&
  paidAmountValue !== null &&
  paidAmountValue !== "" &&
  Number.isFinite(paidAmount) &&
  paidAmount > 0;
        const canOpenWorkspace = [
          "in progress",
          "completed",
        ].includes(statusKey);

        return (
          <article
            className="client-project-card"
            key={project.id}
          >
            <div className="client-project-card-header">
              <div>
                <span className="client-project-label">
                  PROJECT
                </span>

                <h3>{project.title}</h3>

                <span className="client-project-category">
                  {project.category || "General"}
                </span>
              </div>

              <span
                className={`client-project-status status-${statusKey.replace(/\s+/g, "-")}`}
              >
                {projectStatus}
              </span>
            </div>

            <div className="client-project-details">
              <div className="client-project-detail">
                <span>Project Budget</span>
                <strong>
                  ₹{Number(project.budget || 0).toLocaleString("en-IN")}
                </strong>
              </div>

              <div className="client-project-detail">
                <span>Payment Status</span>
                <strong
                  className={
                    isPaid
                      ? "client-payment-paid"
                      : "client-payment-pending"
                  }
                >
                  {isPaid ? "✓ Paid" : "Pending"}
                </strong>
              </div>

{isPaid && hasPaidAmount && (
                <div className="client-project-detail client-paid-amount">
                  <span>Paid Amount</span>

                  <strong>
                   ₹{paidAmount.toLocaleString("en-IN")}
                  </strong>
                </div>
              )}
            </div>

            <div className="client-project-actions">
              {canOpenWorkspace && (
                <Link
                  className="client-project-action client-project-action-primary"
                  to={`/workspace/${project.id}`}
                >
                  Open Workspace →
                </Link>
              )}

              <button
                type="button"
                className="client-project-action client-project-action-delete"
                onClick={() => handleDeleteProject(project)}
              >
                Delete Project
              </button>
            </div>

            {statusKey === "completed" && (
              <div className="client-project-review">
                {reviewedProjectIds.includes(String(project.id)) ? (
                  <div className="empty-state">
                    <strong>
                      ✓ Feedback submitted successfully!
                    </strong>
                    Thank you for sharing your feedback.
                  </div>
                ) : (
                  <div className="review-form">
                    <h4>⭐ Review & Rating</h4>

                    <label>Rating</label>

                    <select
                      value={reviewRatings[project.id] || ""}
                      onChange={(e) =>
                        setReviewRatings((current) => ({
                          ...current,
                          [project.id]: e.target.value,
                        }))
                      }
                    >
                      <option value="">Select rating</option>
                      <option value="5">⭐⭐⭐⭐⭐ - Excellent</option>
                      <option value="4">⭐⭐⭐⭐ - Very Good</option>
                      <option value="3">⭐⭐⭐ - Good</option>
                      <option value="2">⭐⭐ - Fair</option>
                      <option value="1">⭐ - Poor</option>
                    </select>

                    <label>Feedback</label>

                    <textarea
                      value={reviewComments[project.id] || ""}
                      onChange={(e) =>
                        setReviewComments((current) => ({
                          ...current,
                          [project.id]: e.target.value,
                        }))
                      }
                      placeholder="Share your feedback..."
                      rows={3}
                    />

                    <button
                      type="button"
                      disabled={
                        !reviewRatings[project.id] ||
                        !reviewComments[project.id]?.trim()
                      }
                      onClick={() =>
                        handleSubmitReview(project.id)
                      }
                    >
                      Submit Review
                    </button>
                  </div>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  )}
</div>
      {/* Demo commission and simulated payout */}
      <div className="panel">
        <div className="panel-heading">
          <div>
            <h2>Commission & Freelancer Payout</h2>
            <p>
              Illustrative calculation for completed projects only.
            </p>
          </div>
          <span className="status-badge"></span>
        </div>

        <div className="stats-grid">
          <Stat
            label="Completed project value"
            value={
              loading
                ? "—"
                : `₹${paymentSummary.totalAmount.toLocaleString("en-IN")}`
            }
            icon="₹"
            note="Accepted proposal amounts"
          />

          <Stat
            label="Platform commission"
            value={
              loading
                ? "—"
                : `₹${paymentSummary.totalCommission.toLocaleString("en-IN")}`
            }
            icon="%"
           note={`${COMMISSION_RATE}% commission calculation`}
          />

          <Stat
            label="Simulated freelancer payout"
            value={
              loading
                ? "—"
                : `₹${paymentSummary.totalPayout.toLocaleString("en-IN")}`
            }
            icon="↗"
            note="After platform commission"
          />
        </div>

        {loading ? (
          <p>Calculating  amounts...</p>
        ) : paymentSummary.rows.length === 0 ? (
          <p className="muted">
            No completed projects yet. Complete a project to see the
            commission and payout calculation.
          </p>
        ) : (
          <div className="data-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Freelancer</th>
                  <th>Project value</th>
                  <th>Commission (10%)</th>
                  <th>Simulated payout</th>
                </tr>
              </thead>

              <tbody>
                {paymentSummary.rows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.title}</td>
                    <td>{row.freelancerName}</td>
                    <td>
                      ₹{row.amount.toLocaleString("en-IN")}
                    </td>
                    <td>
                      ₹{row.commission.toLocaleString("en-IN")}
                    </td>
                    <td>
                      ₹{row.payout.toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="muted">
           formula: project value × 10% = platform commission.
          Remaining 90% = simulated freelancer payout. Actual fees,
          taxes, payment verification and bank transfers are not included.
        </p>
      </div>

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h2>Spending overview</h2>
            <p>
              Illustrative value of accepted proposals, not completed payments.
            </p>
          </div>
          <span className="status-badge">Overview</span>
        </div>

        <div className="chart-bars">
          {bars.map((b) => (
            <div className="chart-column" key={b.month}>
              <div
                className="chart-bar"
                title={`₹${b.value.toLocaleString("en-IN")}`}
                style={{
                  height: `${Math.max(4, (b.value / max) * 82)}%`,
                }}
              />
              <span className="chart-label">{b.month}</span>
            </div>
          ))}
        </div>

        <div className="chart-legend">
          Payment tracking is not configured yet; the graph uses accepted
          proposal budgets as an estimate.
        </div>
      </div>

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h2>Proposal inbox</h2>
            <p>Review applicants and choose the next step.</p>
          </div>
          <span className="status-badge pending">
            {stats.pending} pending
          </span>
        </div>

        {loading ? (
          <p>Loading proposals…</p>
        ) : proposals.length === 0 ? (
          <div className="empty-state">
            <strong>No proposals yet</strong>
            Once freelancers apply, their proposals will appear here.
          </div>
        ) : (
          <div className="data-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Freelancer</th>
                  <th>Project</th>
                  <th>Proposal</th>
                  <th>Budget</th>
                  <th>Status / actions</th>
                </tr>
              </thead>

              <tbody>
                {proposals.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.freelancerName}</strong>
                      <br />
                      <span className="muted">Marketplace applicant</span>
                      <br />

                      {p.freelancerEmail ? (
                    <Link
  to={`/view-freelancer?email=${encodeURIComponent(
    p.freelancerEmail
  )}&proposalId=${p.id}`}
  className="secondary-btn"
  style={{
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    whiteSpace: "nowrap",
    width: "max-content",
    minWidth: "190px",
    minHeight: "44px",
    padding: "10px 16px",
    marginTop: "10px",
    borderRadius: "10px",
    fontSize: "13px",
    fontWeight: 700,
    textDecoration: "none",
  }}
>
  View Freelancer Profile →
</Link>
                      ) : (
                        <span className="muted">Email unavailable</span>
                      )}
                    </td>

                    <td>#{String(p.projectId).slice(-6)}</td>
                    <td>{p.message}</td>
                    <td>
                      ₹{Number(p.proposedBudget).toLocaleString("en-IN")}
                    </td>

                    <td>
<span
  className={`status-badge ${String(
    p.status
  ).toLowerCase()}`}
  style={{
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    whiteSpace: "nowrap",
    minWidth: "100px",
    padding: "8px 14px",
    lineHeight: "1.2",
    flexShrink: 0,
  }}
>
  {p.status}
</span>

                      {p.status === "Pending" &&
                      localStorage.getItem(
                        `skillbridge-viewed-proposal-${p.id}`
                      ) === "true" ? (
                        <div
                          className="table-actions"
                          style={{ marginTop: 8 }}
                        >
                         <div className="table-actions proposal-actions">
 <div
  style={{
    display: "flex",
    flexWrap: "wrap",
    gap: "12px",
    marginTop: "14px",
    alignItems: "center",
  }}
>
  <button
    type="button"
    onClick={() => updateProposalStatus(p.id, "Accepted")}
    style={{
      minWidth: "120px",
      minHeight: "46px",
      padding: "12px 22px",
      borderRadius: "10px",
      background: "#0d8276",
      color: "#ffffff",
      border: "1px solid #0d8276",
      fontSize: "14px",
      fontWeight: 700,
      cursor: "pointer",
      boxShadow: "0 4px 10px rgba(13,130,118,0.18)",
    }}
  >
    ✓ Accept
  </button>

  <button
    type="button"
    onClick={() => updateProposalStatus(p.id, "Rejected")}
    style={{
      minWidth: "120px",
      minHeight: "46px",
      padding: "12px 22px",
      borderRadius: "10px",
      background: "#fff1ef",
      color: "#c4493d",
      border: "1px solid #f0d0ca",
      fontSize: "14px",
      fontWeight: 700,
      cursor: "pointer",
    }}
  >
    ✕ Reject
  </button>
</div>
</div>
                        </div>
                      ) : p.status === "Pending" ? (
                        <p className="muted">
                          View freelancer profile before accepting or rejecting.
                        </p>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {message && (
          <p
            role="status"
            className="form-message"
            style={{ marginTop: 14 }}
          >
            {message}
          </p>
        )}
      </div>

      <div className="feature-grid">
        <QuickCard
          title="Post a new project"
          text="Describe the work, category, and budget to reach freelancers."
          to="/post-project"
          link="Create project"
        />

        <QuickCard
          title="Review your profile"
          text="Keep your client details current and request verification."
          to="/kyc"
          link="Verification center"
        />

        <QuickCard
          title="Explore marketplace"
          text="See available project listings and marketplace activity."
          to="/explore"
          link="Browse projects"
        />
      </div>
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

function QuickCard({ title, text, to, link }) {
  return (
    <div className="feature-card">
      <h3>{title}</h3>
      <p>{text}</p>
      <Link to={to}>{link} →</Link>
    </div>
  );
}

export default ClientDashboard;
