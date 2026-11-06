import { useState } from "react";
import { Link } from "react-router-dom";
import SiteHeader from "../components/SiteHeader";

function formatBudget(budget) {
  const amount = Number(budget);
  if (budget === "" || budget === null || budget === undefined) return "Not specified";
  if (!Number.isFinite(amount)) return `₹${budget}`;
  return `₹${amount.toLocaleString("en-IN")}`;
}

function SavedProjects() {
  const [savedProjects, setSavedProjects] = useState(() => {
    return JSON.parse(localStorage.getItem("savedProjects") || "[]");
  });

  function removeSavedProject(projectId) {
    const updatedProjects = savedProjects.filter(
      (project) => project.id !== projectId
    );

    setSavedProjects(updatedProjects);
    localStorage.setItem("savedProjects", JSON.stringify(updatedProjects));
  }

  return (
    <div>
      <SiteHeader />
      <div className="explore-container">
        <div className="page-header">
          <div>
            <span className="eyebrow">Your shortlist</span>
            <h1>Saved Projects</h1>
            <p>Your favourite projects in one place.</p>
          </div>
        </div>

        {savedProjects.length > 0 ? (
          <div className="project-cards">
            {savedProjects.map((project) => (
              <article className="project-card" key={project.id}>
                <div className="card-top">
                  <span className="category-pill">
                    {project.category || "General"}
                  </span>
                </div>
                <h3>{project.title}</h3>
                <p className="card-desc">{project.description}</p>
                <div className="card-footer">
                  <div>
                    <div className="budget-label">Budget</div>
                    <div className="budget-value">{formatBudget(project.budget)}</div>
                  </div>
                </div>
                <div className="project-actions">
                  <button type="button" className="secondary-btn" onClick={() => removeSavedProject(project.id)}>
                    Remove from Saved
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <strong>No saved projects yet</strong>
            Explore projects and save your favourites.
          </div>
        )}

        <div className="saved-page-actions">
          <Link className="btn" to="/explore">Explore More Projects</Link>
          <Link className="secondary-btn" to="/freelancer">Back to Dashboard</Link>
        </div>
      </div>
    </div>
  );
}

export default SavedProjects;
