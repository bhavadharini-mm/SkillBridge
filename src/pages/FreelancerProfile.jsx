
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import SiteHeader from "../components/SiteHeader";

function FreelancerProfile() {
  const currentUser = JSON.parse(
  localStorage.getItem("currentUser") || "null"
);
  const [name, setName] = useState("");
  const [skills, setSkills] = useState("");
  const [portfolio, setPortfolio] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [verificationStatus, setVerificationStatus] =
    useState("Pending");

  useEffect(() => {
    async function loadProfile() {
      try {
        const email = encodeURIComponent(currentUser?.email || "");
const response = await fetch(`/api/profiles?email=${email}`);

        if (!response.ok) {
          throw new Error("Unable to load profiles");
        }

        const profiles = await response.json();

        // Temporary: load the most recently saved profile
        if (profiles.length > 0) {
          const profile = profiles[profiles.length - 1];

          setName(profile.name || "");
          setSkills(profile.skills || "");
          setPortfolio(profile.portfolio || "");
          setVerificationStatus(
            profile.verificationStatus || "Pending"
          );
          setSaved(true);
        }
      } catch (error) {
        console.error("Profile loading error:", error);
        setMessage("Unable to load profile. Check the backend.");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [currentUser?.email]);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    try {
      const response = await fetch("/api/profiles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
  name,
  skills,
  portfolio,
  email: currentUser?.email,
})
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save profile");
      }

      setVerificationStatus(data.profile.verificationStatus);
      setSaved(true);
      setMessage("Profile saved successfully!");
    } catch (error) {
      console.error("Profile saving error:", error);
      setMessage("Unable to save profile. Check the backend.");
    }
  }

  const initials = (name || "SB").split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const skillChips = skills.split(",").map((skill) => skill.trim()).filter(Boolean);

  return (
    <div>
      <SiteHeader />
      <div className="page-container">
        <div className="page-header">
          <div>
            <span className="eyebrow">Public profile</span>
            <h1>Freelancer Profile</h1>
            <p>Show clients your skills and portfolio.</p>
          </div>
          <Link className="btn btn-outline" to="/freelancer">Back to Dashboard</Link>
        </div>

        <div className="profile-layout">
          <section className="panel">
            {loading ? (
              <p>Loading profile...</p>
            ) : (
              <form onSubmit={handleSubmit}>
                <label htmlFor="profile-name">Full Name</label>
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter your name"
                  required
                />

                <label htmlFor="profile-skills">Your Skills</label>
                <input
                  id="profile-skills"
                  type="text"
                  value={skills}
                  onChange={(event) => setSkills(event.target.value)}
                  placeholder="e.g. HTML, CSS, React"
                  required
                />

                <label htmlFor="profile-portfolio">Portfolio URL (optional)</label>
                <input
                  id="profile-portfolio"
                  type="url"
                  value={portfolio}
                  onChange={(event) => setPortfolio(event.target.value)}
                  placeholder="https://example.com"
                />

                <button type="submit">Save Profile</button>
              </form>
            )}
            {message && <p className="form-message" role="status">{message}</p>}
          </section>

          <aside className="panel">
            <div className="profile-hero">
              <div className="avatar">{initials}</div>
              <div>
                <h2>{name || "Your name"}</h2>
                <span className={`status-badge ${String(verificationStatus).toLowerCase()}`}>
                  {verificationStatus}
                </span>
              </div>
            </div>
            {saved ? (
              <div className="profile-result">
                <p><strong>Name:</strong> {name}</p>
                <p><strong>Skills:</strong> {skills}</p>
                {skillChips.length > 0 && (
                  <div className="skill-row">
                    {skillChips.map((skill) => (
                      <span className="skill-chip" key={skill}>{skill}</span>
                    ))}
                  </div>
                )}
                {portfolio && (
                  <p>
                    <strong>Portfolio:</strong>{" "}
                    <a href={portfolio} target="_blank" rel="noreferrer">View Portfolio</a>
                  </p>
                )}
                <p><strong>Verification Status:</strong> {verificationStatus}</p>
              </div>
            ) : (
              <div className="empty-state">
                <strong>Preview appears after you save</strong>
                Add your skills so clients can understand your work.
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

export default FreelancerProfile;
