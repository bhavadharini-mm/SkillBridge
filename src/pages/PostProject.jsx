import { useState } from "react";
import { Link } from "react-router-dom";
import SiteHeader from "../components/SiteHeader";

function PostProject() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Web Development");
  const [budget, setBudget] = useState("");
  const [message, setMessage] = useState("");
  const currentUser = JSON.parse(localStorage.getItem("currentUser") || "null");

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title,
          description,
          category,
          budget,
          clientId: currentUser?.id,
          clientName: currentUser?.name,
          clientEmail: currentUser?.email,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not post project.");
      }

      setMessage("Project posted successfully!");
      setTitle("");
      setDescription("");
      setCategory("Web Development");
      setBudget("");
    } catch (error) {
      console.error("Project posting error:", error);
      setMessage("Unable to post your project. Please check your connection and try again.");
    }
  }

  return (
    <div>
      <SiteHeader />
      <div className="dashboard-container">
        <div className="page-header">
          <div>
            <span className="eyebrow">Client brief</span>
            <h1>Post a Project</h1>
            <p>Share your requirements and find the right freelancer.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="project-form">
          <label htmlFor="project-title">Project Title</label>
          <input
            id="project-title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Create a business website"
            required
          />

          <label htmlFor="project-description">Project Description</label>
          <textarea
            id="project-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Explain your project requirements"
            required
          />

          <label htmlFor="project-category">Category</label>
          <select
            id="project-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option>Web Development</option>
            <option>UI/UX Design</option>
            <option>Mobile App Development</option>
            <option>Content Writing</option>
          </select>

          <label htmlFor="project-budget">Budget (₹)</label>
          <input
            id="project-budget"
            type="number"
            min="1"
            value={budget}
            onChange={(event) => setBudget(event.target.value)}
            placeholder="e.g. 5000"
            required
          />

          <button type="submit" className="primary-btn">Submit Project</button>
        </form>

        {message && <p className="form-message" role="status">{message}</p>}

        <div style={{ marginTop: 20 }}>
          <Link className="secondary-btn" to="/client">← Back to Dashboard</Link>
        </div>
      </div>
    </div>
  );
}

export default PostProject;
