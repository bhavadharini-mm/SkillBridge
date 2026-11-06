
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";

function FreelancerDashboard() {
  const [proposals, setProposals] = useState([]);
  const [, setProjects] = useState([]);
  const [kyc, setKyc] = useState(null);
  const [freelancerStats, setFreelancerStats] = useState({
    completedProjects: 0,
    averageRating: 0,
    reviewCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const user = JSON.parse(
    localStorage.getItem("currentUser") || "null"
  );

  useEffect(() => {
    async function load() {
      try {
        const email = encodeURIComponent(user?.email || "");

        const [
          proposalResponse,
          projectResponse,
          kycResponse,
          statsResponse,
        ] = await Promise.all([
          fetch(`/api/proposals?freelancerEmail=${email}`),
          fetch("/api/projects"),
          fetch(`/api/kyc?email=${email}`),
          fetch(`/api/freelancer/stats?email=${email}`),
        ]);

        if (!proposalResponse.ok || !projectResponse.ok) {
          throw new Error("Unable to load dashboard data.");
        }

        const allProposals = await proposalResponse.json();
        const allProjects = await projectResponse.json();
        const kycItems = kycResponse.ok
          ? await kycResponse.json()
          : [];

        setProposals(allProposals);
        setProjects(allProjects);
        setKyc(kycItems[0] || null);

        if (statsResponse.ok) {
          const statsData = await statsResponse.json();
          setFreelancerStats(statsData);
        } else {
          setFreelancerStats({
            completedProjects: 0,
            averageRating: 0,
            reviewCount: 0,
          });
        }
      } catch (e) {
        setError(e.message || "Unable to load dashboard.");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [user?.email]);

  const stats = useMemo(
    () => ({
      total: proposals.length,
      pending: proposals.filter(
        (p) => p.status === "Pending"
      ).length,
      accepted: proposals.filter(
        (p) => p.status === "Accepted"
      ).length,
      value: proposals
        .filter((p) => p.status === "Accepted")
        .reduce(
          (sum, p) => sum + Number(p.proposedBudget || 0),
          0
        ),
    }),
    [proposals]
  );

  const recent = [...proposals]
    .sort(
      (a, b) =>
        new Date(b.createdAt || 0) -
        new Date(a.createdAt || 0)
    )
    .slice(0, 5);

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
            new Date(p.createdAt).getMonth() ===
              date.getMonth()
        )
        .reduce(
          (sum, p) =>
            sum + Number(p.proposedBudget || 0),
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
    <DashboardLayout role="Freelancer">
      <div className="page-header">
        <div>
          <span className="eyebrow">
            Freelancer workspace
          </span>
          <h1>
            Good to see you
            {user?.name ? `, ${user.name}` : ""}.
          </h1>
          <p>
            Track your proposals and discover your next
            opportunity.
          </p>
        </div>

        <Link className="btn" to="/explore">
          Explore projects →
        </Link>
      </div>

      {error && <p role="alert">{error}</p>}

      <div className="stats-grid">
        <Stat
          label="My proposals"
          value={loading ? "—" : stats.total}
          icon="↗"
          note="All submitted proposals"
        />

        <Stat
          label="Awaiting response"
          value={loading ? "—" : stats.pending}
          icon="◷"
          note="Pending client review"
        />

        <Stat
          label="Accepted proposals"
          value={loading ? "—" : stats.accepted}
          icon="✓"
          note="Ready for next steps"
        />

        <Stat
          label="Accepted proposal value"
          value={
            loading
              ? "—"
              : `₹${stats.value.toLocaleString("en-IN")}`
          }
          icon="₹"
          note="Not confirmed earnings"
        />

        <Stat
          label="My Rating"
          value={
            loading
              ? "—"
              : freelancerStats.reviewCount > 0
                ? `★ ${Number(
                    freelancerStats.averageRating
                  ).toFixed(1)} / 5`
                : "Not rated"
          }
          icon="★"
          note={
            freelancerStats.reviewCount === 1
              ? "Based on 1 client review"
              : `Based on ${freelancerStats.reviewCount} client reviews`
          }
        />

        <Stat
          label="Completed Projects"
          value={
            loading
              ? "—"
              : freelancerStats.completedProjects
          }
          icon="🏆"
          note="Successfully completed projects"
        />

        <Stat
          label="Reviews Received"
          value={
            loading ? "—" : freelancerStats.reviewCount
          }
          icon="💬"
          note="Reviews from clients"
        />
      </div>

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h2>Proposal value overview</h2>
            <p>
              Illustrative trend based on your currently
              accepted proposal value; not payment/profit data.
            </p>
          </div>
          <span className="status-badge">Overview</span>
        </div>

        <div className="chart-bars">
          {bars.map((b, index) => (
            <div
              className="chart-column"
              key={`${b.month}-${index}`}
            >
              <div
                className="chart-bar"
                title={`₹${b.value.toLocaleString("en-IN")}`}
                style={{
                  height: `${Math.max(
                    4,
                    (b.value / max) * 82
                  )}%`,
                }}
              />
              <span className="chart-label">
                {b.month}
              </span>
            </div>
          ))}
        </div>

        <div className="chart-legend">
          The application does not yet track completed
          payments, so this graph is a proposal-value
          illustration.
        </div>
      </div>

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h2>Recent proposals</h2>
            <p>
              Follow the latest status of your applications.
            </p>
          </div>

          <Link to="/explore">
            Find more projects →
          </Link>
        </div>

        {loading ? (
          <p>Loading proposals…</p>
        ) : recent.length === 0 ? (
          <div className="empty-state">
            <strong>No proposals yet</strong>
            <p>
              Explore projects and submit your first proposal.
            </p>
            <Link
              className="btn"
              style={{ marginTop: 14 }}
              to="/explore"
            >
              Browse projects
            </Link>
          </div>
        ) : (
          <div className="data-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Project ID</th>
                  <th>Proposal</th>
                  <th>Budget</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Workspace</th>
                </tr>
              </thead>

              <tbody>
                {recent.map((p) => (
                  <tr key={p.id}>
                    <td>
                      #{String(p.projectId).slice(-6)}
                    </td>
                    <td>{p.message}</td>
                    <td>
                      ₹
                      {Number(
                        p.proposedBudget
                      ).toLocaleString("en-IN")}
                    </td>
                    <td>
                      {p.createdAt
                        ? new Date(
                            p.createdAt
                          ).toLocaleDateString("en-IN")
                        : "—"}
                    </td>
                    <td>
                      <span
                        className={`status-badge ${String(
                          p.status
                        ).toLowerCase()}`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td>
                      {p.status === "Accepted" ? (
                        <Link
                          className="secondary-btn btn-sm"
                          to={`/workspace/${p.projectId}`}
                        >
                          Open workspace →
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="feature-grid">
        <QuickCard
          title="Complete your profile"
          text="Help clients understand your skills and experience."
          to="/profile"
          link="Edit profile"
        />

        <QuickCard
          title="Verification status"
          text={
            kyc
              ? `Your KYC request is ${String(
                  kyc.status
                ).toLowerCase()}.`
              : "Submit verification details to request review."
          }
          to="/kyc"
          link={kyc ? "View status" : "Start verification"}
        />

        <QuickCard
          title="Saved projects"
          text="Keep interesting opportunities together for later."
          to="/saved-projects"
          link="View saved projects"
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

export default FreelancerDashboard;
