
import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import SiteHeader from "../components/SiteHeader";

function statusSlug(status) {
  return String(status || "Open")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function formatBudget(budget) {
  const amount = Number(budget);
  if (budget === "" || budget === null || budget === undefined) return "Not specified";
  if (!Number.isFinite(amount)) return `₹${budget}`;
  return `₹${amount.toLocaleString("en-IN")}`;
}

function skillList(skills) {
  if (!skills) return [];
  if (Array.isArray(skills)) return skills.map(String);
  return String(skills)
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);
}

function ExploreProjects() {
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(
    searchParams.get("category") || "All"
  );
  const [statusFilter, setStatusFilter] = useState("All");

  const currentUser = JSON.parse(
    localStorage.getItem("currentUser") || "null"
  );

  const dashboardPath =
    currentUser?.role === "Client" ? "/client" : "/freelancer";

  const [projects, setProjects] = useState([]);

  const [savedProjects, setSavedProjects] = useState(() => {
    return JSON.parse(localStorage.getItem("savedProjects") || "[]");
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedProject, setSelectedProject] = useState(null);

  const [freelancerName, setFreelancerName] = useState(
    currentUser?.name || ""
  );
  const [message, setMessage] = useState("");
  const [proposedBudget, setProposedBudget] = useState("");
  const [proposalMessage, setProposalMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function fetchProjects() {
      try {
      const url =
        currentUser?.role === "Client"
          ? `/api/projects?clientEmail=${encodeURIComponent(currentUser.email)}`
          : "/api/projects";
const response = await fetch(url);

        if (!response.ok) {
          throw new Error("Unable to load projects.");
        }

        const data = await response.json();
        setProjects(data);
      } catch (error) {
        console.error("Error fetching projects:", error);
        setError("Unable to load projects. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    fetchProjects();
  }, [currentUser?.role, currentUser?.email]);

  function toggleSavedProject(project) {
    const alreadySaved = savedProjects.some(
      (saved) => saved.id === project.id
    );

    const updatedProjects = alreadySaved
      ? savedProjects.filter((saved) => saved.id !== project.id)
      : [...savedProjects, project];

    setSavedProjects(updatedProjects);

    localStorage.setItem(
      "savedProjects",
      JSON.stringify(updatedProjects)
    );
  }

  const categories = [
    ...new Set(projects.map((project) => project.category).filter(Boolean)),
  ];

  const filteredProjects = projects.filter((project) => {
    const searchableText = [
      project.title,
      project.category,
      project.description,
      project.skills,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const matchesSearch = searchableText.includes(searchTerm.toLowerCase());
    const matchesCategory =
      categoryFilter === "All" || project.category === categoryFilter;
    const matchesStatus =
      statusFilter === "All" ||
      (project.status || "Open").trim().toLowerCase() === statusFilter.trim().toLowerCase();

    return matchesSearch && matchesCategory && matchesStatus;
  });

  async function handleProposalSubmit(event) {
    event.preventDefault();
    setProposalMessage("");

    if ((selectedProject?.status || "Open").toLowerCase() !== "open") {
      setProposalMessage("This project is no longer accepting proposals.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch("/api/proposals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          projectId: selectedProject.id,
          freelancerName: currentUser?.name || freelancerName,
          freelancerEmail: currentUser?.email,
          freelancerId: currentUser?.id,
          message,
          proposedBudget
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit proposal.");
      }

      setProposalMessage("Proposal submitted successfully!");
      setFreelancerName(currentUser?.name || "");
      setMessage("");
      setProposedBudget("");
      setSelectedProject(null);
    } catch (error) {
      console.error("Proposal submission error:", error);
      setProposalMessage(
        error.message || "Unable to submit your proposal. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="marketplace-page">
      <SiteHeader />
      <div className="explore-container">
      <div className="page-header">
        <div>
          <span className="eyebrow">Marketplace</span>
          <h1>Explore Projects</h1>
          <p>Find projects that match your skills.</p>
        </div>
      </div>

      <div className="filter-bar">
        <label htmlFor="project-search">Search projects</label>
        <input
          id="project-search"
          className="search-input"
          type="search"
          placeholder="Search by title, skill, or description"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
        <div className="filter-row" aria-label="Filter by category">
          <button
            type="button"
            className={`chip ${categoryFilter === "All" ? "active" : ""}`}
            onClick={() => setCategoryFilter("All")}
          >
            All categories
          </button>
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className={`chip ${categoryFilter === category ? "active" : ""}`}
              onClick={() => setCategoryFilter(category)}
            >
              {category}
            </button>
          ))}
        </div>
        <div className="filter-row" aria-label="Filter by status">
          {["All", "Open", "In Progress", "Completed"].map((status) => (
            <button
              key={status}
              type="button"
              className={`chip ${statusFilter === status ? "active" : ""}`}
              onClick={() => setStatusFilter(status)}
            >
              {status === "All" ? "All statuses" : status}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p>Loading projects...</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : (
        <>
          <p className="results-count">
            {filteredProjects.length} project{filteredProjects.length === 1 ? "" : "s"}
          </p>
          {filteredProjects.length > 0 ? (
            <div className="project-cards">
              {filteredProjects.map((project) => {
                const status = project.status || "Open";
                const isOpen = status.toLowerCase() === "open";
                const isCompleted = status.toLowerCase() === "completed";
                const skills = skillList(project.skills);
                const saved = savedProjects.some((item) => item.id === project.id);

                return (
                  <article className="project-card" key={project.id}>
                    <div className="card-top">
                      <span className="category-pill">
                        {project.category || "General"}
                      </span>
                      <span className={`status-badge ${statusSlug(status)}`}>
                        {status}
                      </span>
                    </div>
                    <h3>{project.title}</h3>
                    <p className="card-desc">{project.description}</p>
                    {skills.length > 0 && (
                      <div className="skill-row">
                        {skills.map((skill) => (
                          <span className="skill-chip" key={skill}>{skill}</span>
                        ))}
                      </div>
                    )}
                    <div className="card-footer">
                      <div>
                        <div className="budget-label">Budget</div>
                        <div className="budget-value">{formatBudget(project.budget)}</div>
                      </div>
                    </div>
                    <div className="project-actions">
                      {currentUser?.role === "Freelancer" && isOpen && (
                        <button
                          type="button"
                          className="primary-btn"
                          onClick={() => {
                            setSelectedProject(project);
                            setProposalMessage("");
                          }}
                        >
                          Submit Proposal
                        </button>
                      )}
                      {currentUser?.role === "Freelancer" && !isOpen && (
                        <span className={`project-status-note ${isCompleted ? "completed" : "in-progress"}`}>
                          {isCompleted
                            ? "✓ Completed Project"
                            : "⏳ Currently in progress"}
                        </span>
                      )}
                      <button
                        type="button"
                        className={`save-btn ${saved ? "saved" : ""}`}
                        onClick={() => toggleSavedProject(project)}
                      >
                        {saved ? "★ Saved" : "☆ Save Project"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              {statusFilter === "Completed" ? (
                <>
                  <strong>No completed projects found</strong>
                  <p>There are currently no completed projects in the marketplace matching your criteria.</p>
                </>
              ) : statusFilter === "In Progress" ? (
                <>
                  <strong>No in-progress projects found</strong>
                  <p>There are currently no projects actively under development matching your criteria.</p>
                </>
              ) : (
                <>
                  <strong>
                    {searchTerm || categoryFilter !== "All" || statusFilter !== "All"
                      ? "No matching projects found."
                      : "No projects available yet."}
                  </strong>
                  <p>Try searching for different keywords or clearing your active filters.</p>
                </>
              )}
            </div>
          )}
        </>
      )}

      {selectedProject &&
        (selectedProject.status || "Open").toLowerCase() === "open" && (
          <div
            className="modal-backdrop"
            role="presentation"
            onClick={() => setSelectedProject(null)}
          >
            <section
              className="proposal-form modal-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="proposal-title"
              onClick={(event) => event.stopPropagation()}
            >
              <h2 id="proposal-title">Submit a Proposal</h2>
              <p>
                Project: <strong>{selectedProject.title}</strong>
              </p>
              <form onSubmit={handleProposalSubmit}>
                <label htmlFor="freelancerName">Your Name</label>
                <input
                  id="freelancerName"
                  type="text"
                  value={freelancerName}
                  onChange={(event) => setFreelancerName(event.target.value)}
                  required
                />
                <label htmlFor="proposalMessage">Proposal Message</label>
                <textarea
                  id="proposalMessage"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Explain how you can complete this project."
                  required
                />
                <label htmlFor="proposedBudget">Your Proposed Budget (₹)</label>
                <input
                  id="proposedBudget"
                  type="number"
                  min="1"
                  value={proposedBudget}
                  onChange={(event) => setProposedBudget(event.target.value)}
                  required
                />
                <div className="form-buttons">
                  <button type="submit" disabled={submitting}>
                    {submitting ? "Submitting..." : "Send Proposal"}
                  </button>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => setSelectedProject(null)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
              {proposalMessage && <p role="status">{proposalMessage}</p>}
            </section>
          </div>
        )}

      {!selectedProject && proposalMessage && (
        <p className="form-message" role="status">{proposalMessage}</p>
      )}

      <div className="saved-page-actions">
        <Link className="secondary-btn" to={dashboardPath}>
          Back to Dashboard
        </Link>
      </div>
      </div>
    </div>
  );
}

export default ExploreProjects;
