import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";

function ProjectWorkspace() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("currentUser") || "null");
  const [workspace, setWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [repositoryUrl, setRepositoryUrl] = useState("");
  const [liveDemoUrl, setLiveDemoUrl] = useState("");
  const [deliveryNote, setDeliveryNote] = useState("");
  const [busy, setBusy] = useState(false);

  const loadWorkspace = useCallback(async () => {
    if (!user?.email) {
      setError("Please log in to open a project workspace.");
      setLoading(false);
      return;
    }
    try {
      const response = await fetch(
        `/api/projects/${encodeURIComponent(projectId)}/workspace?email=${encodeURIComponent(user.email)}`,
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message || "Unable to load workspace.");
      setWorkspace(data);
      setRepositoryUrl(data.project.repositoryUrl || "");
      setLiveDemoUrl(data.project.liveDemoUrl || "");
      setDeliveryNote(data.project.deliveryNote || "");
      setError("");
    } catch (e) {
      setError(e.message || "Unable to load workspace.");
    } finally {
      setLoading(false);
    }
  }, [projectId, user?.email]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialWorkspace() {
      await Promise.resolve();

      if (!user?.email) {
        if (!cancelled) {
          setError("Please log in to open a project workspace.");
          setLoading(false);
        }
        return;
      }

      try {
        const response = await fetch(
          `/api/projects/${encodeURIComponent(projectId)}/workspace?email=${encodeURIComponent(user.email)}`,
        );
        const data = await response.json();
        if (!response.ok)
          throw new Error(data.message || "Unable to load workspace.");
        if (cancelled) return;

        setWorkspace(data);
        setRepositoryUrl(data.project.repositoryUrl || "");
        setLiveDemoUrl(data.project.liveDemoUrl || "");
        setDeliveryNote(data.project.deliveryNote || "");
        setError("");
      } catch (e) {
        if (!cancelled) setError(e.message || "Unable to load workspace.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadInitialWorkspace();
    return () => {
      cancelled = true;
    };
  }, [projectId, user?.email]);

  async function submitDelivery(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(
        `/api/projects/${encodeURIComponent(projectId)}/delivery`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            freelancerEmail: user?.email,
            repositoryUrl,
            liveDemoUrl,
            deliveryNote,
          }),
        },
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message || "Unable to submit delivery.");
      setMessage(data.message);
      await loadWorkspace();
    } catch (e) {
      setMessage(e.message || "Unable to submit delivery.");
    } finally {
      setBusy(false);
    }
  }

 function goToCheckout() {
  navigate(`/checkout/${projectId}`);
}

  async function completeProject() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(
        `/api/projects/${encodeURIComponent(projectId)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "Completed",
            clientEmail: user?.email,
          }),
        },
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message || "Unable to complete project.");
      setMessage(data.message);
      await loadWorkspace();
    } catch (e) {
      setMessage(e.message || "Unable to complete project.");
    } finally {
      setBusy(false);
    }
  }

  if (loading)
    return (
      <DashboardLayout role={user?.role || "Freelancer"}>
        <p>Loading project workspace…</p>
      </DashboardLayout>
    );
  if (error || !workspace)
    return (
      <DashboardLayout role={user?.role || "Freelancer"}>
        <div className="panel">
          <h1>Workspace unavailable</h1>
          <p role="alert">
            {error || "Project workspace could not be loaded."}
          </p>
          <Link to={user?.role === "Client" ? "/client" : "/freelancer"}>
            ← Back to dashboard
          </Link>
        </div>
      </DashboardLayout>
    );

  const { project, acceptedProposal } = workspace;
  const isClient = workspace.viewerRole === "Client";
  const isFreelancer = workspace.viewerRole === "Freelancer";
  const status = String(project.status || "Open").trim();

// Normalize payment status: "Paid (Demo)" and any "Paid*" value → display as "Paid"
function normalizePaymentLabel(raw) {
  const s = String(raw || "").trim();
  return s.toLowerCase().startsWith("paid") ? "Paid" : s || "Pending";
}

const paymentStatus = String(
  project.paymentStatus || ""
).trim().toLowerCase();

// isPaid: treat "paid (demo)" and any "paid*" variant as paid
const isPaid = paymentStatus.startsWith("paid");
const isCompleted = status.toLowerCase() === "completed";

  return (
    <DashboardLayout role={workspace.viewerRole}>
      <div className="page-header">
        <div>
          <span className="eyebrow">SkillBridge · Project workspace</span>
          <h1>{project.title}</h1>
          <p>
            Coordinate delivery, repository links, and project status in one
            place.
          </p>
        </div>
        <span
          className={`status-badge ${status.toLowerCase().replaceAll(" ", "-")}`}
        >
          {status}
        </span>
      </div>

      {message && (
        <p role="status" className="form-message">
          {message}
        </p>
      )}

      <div className="stats-grid">
        <Stat
          label="Agreed amount"
          value={`₹${Number(acceptedProposal?.proposedBudget ?? project.budget ?? 0).toLocaleString("en-IN")}`}
          note="Accepted proposal budget"
          icon="₹"
        />
        <Stat
          label="Delivery"
          value={project.deliveryStatus || "Not submitted"}
          note={
            project.deliverySubmittedAt
              ? `Submitted ${new Date(project.deliverySubmittedAt).toLocaleDateString("en-IN")}`
              : "Waiting for freelancer"
          }
          icon="↗"
        />
        <Stat
          label="Payment status"
          value={normalizePaymentLabel(project.paymentStatus)}
          note="Checkout confirmation"
          icon="▣"
        />
        <Stat
          label="Project status"
          value={status}
          note={
            project.updatedAt
              ? `Updated ${new Date(project.updatedAt).toLocaleDateString("en-IN")}`
              : "Project timeline"
          }
          icon="✓"
        />
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Project brief</h2>
            <p>Original requirements posted by the client.</p>
          </div>
        </div>
        <p>
          <strong>Category:</strong> {project.category}
        </p>
        <p style={{ whiteSpace: "pre-wrap" }}>{project.description}</p>
       <p>
  <strong>Client:</strong> {project.clientName || project.clientEmail}

  {isFreelancer && workspace.clientVerified && (
    <span className="verified-pill">
      ✓ Verified
    </span>
  )}
</p>
        {acceptedProposal && (
          <p>
            <strong>Accepted freelancer:</strong>{" "}
            {acceptedProposal.freelancerName} ·{" "}
            {acceptedProposal.freelancerEmail}
          </p>
        )}
        {acceptedProposal && (
          <div className="workspace-proposal">
            <strong>Accepted proposal</strong>
            <p>{acceptedProposal.message}</p>
            <small>
              Proposal budget: ₹
              {Number(acceptedProposal.proposedBudget).toLocaleString("en-IN")}
            </small>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Work delivery</h2>
            <p>
              Submit the GitHub repository and optional live for the client to
              review.
            </p>
          </div>
        </div>
        {project.deliveryStatus === "Submitted" && (
          <div className="workspace-delivery-status">
            <strong>✓ Work submitted</strong>
            <p>{project.deliveryNote || "No delivery note provided."}</p>
            <p>
              <strong>Repository:</strong>{" "}
              <a href={project.repositoryUrl} target="_blank" rel="noreferrer">
                {project.repositoryUrl}
              </a>
            </p>
            {project.liveDemoUrl && (
              <p>
                <strong>Live :</strong>{" "}
                <a href={project.liveDemoUrl} target="_blank" rel="noreferrer">
                  {project.liveDemoUrl}
                </a>
              </p>
            )}
          </div>
        )}
        {isFreelancer && status === "In Progress" ? (
          <form className="project-form" onSubmit={submitDelivery}>
            <label htmlFor="repositoryUrl">GitHub / repository URL *</label>
            <input
              id="repositoryUrl"
              type="url"
              required
              value={repositoryUrl}
              onChange={(e) => setRepositoryUrl(e.target.value)}
              placeholder="https://github.com/username/project"
            />
            <label htmlFor="liveDemoUrl">Project Preview URL (optional)</label>
            <input
              id="liveDemoUrl"
              type="url"
              value={liveDemoUrl}
              onChange={(e) => setLiveDemoUrl(e.target.value)}
            placeholder="https://your-project-link.com"
            />
            <label htmlFor="deliveryNote">Delivery notes</label>
            <textarea
              id="deliveryNote"
              rows={4}
              value={deliveryNote}
              onChange={(e) => setDeliveryNote(e.target.value)}
              placeholder="Summarize completed features and how to test the project."
            />
            <button type="submit" className="primary-btn" disabled={busy}>
              {busy
                ? "Submitting…"
                : project.deliveryStatus === "Submitted"
                  ? "Update delivery"
                  : "Submit completed work"}
            </button>
          </form>
        ) : isFreelancer ? (
          <p className="muted">
            The delivery form is available while the project is in progress.
          </p>
        ) : (
          <div>
            {project.deliveryStatus !== "Submitted" ? (
              <p className="muted">
                Waiting for the accepted freelancer to submit their work.
              </p>
            ) : (
            
<div className="workspace-actions">
  <p>
   Review the repository and project preview above.. When you are ready,
    mark the payment status and complete the project.
  </p>

 <button
  type="button"
  className="secondary-btn"
  disabled={
    busy ||
    isPaid ||
    status === "Completed"
  }
  onClick={goToCheckout}
>
  {isPaid
    ? "Payment marked as paid"
    : "Proceed to Payment"}
</button>
<button
  type="button"
  className="primary-btn"
  disabled={busy || !isPaid || isCompleted}
  onClick={completeProject}
>
  {isCompleted
    ? "Project completed"
    : "Approve & complete project"}
</button>
  

  
</div>

            )}
          </div>
        )}
      </section>

      {status === "Completed" && (
        <section className="panel">
          <h2>Project completed</h2>
          <p>
            This project has been marked completed. The client can now leave a
            rating and review from the Client Dashboard.
          </p>
         {isFreelancer && workspace.review && (
            <p>
              Client rating: {"★".repeat(Number(workspace.review.rating))} (
              {workspace.review.rating}/5) — {workspace.review.comment}
            </p>
          )}
          {isClient && (
            <Link className="btn" to="/client">
              Go to reviews in Client Dashboard →
            </Link>
          )}
        </section>
      )}

      <div style={{ marginTop: 24 }}>
        <Link className="secondary-btn" to={isClient ? "/client" : "/freelancer"}>
          ← Back to dashboard
        </Link>
      </div>
    </DashboardLayout>
  );
}

function Stat({ label, value, note, icon }) {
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

export default ProjectWorkspace;
