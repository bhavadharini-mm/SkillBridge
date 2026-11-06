
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import SiteHeader from "../components/SiteHeader";

function ViewFreelancerProfile() {
  const [searchParams] = useSearchParams();
  const email = searchParams.get("email") || "";
  const proposalId = searchParams.get("proposalId") || "";

  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({
    completedProjects: 0,
    averageRating: 0,
    reviewCount: 0,
  });
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");

  useEffect(() => {
    async function loadProfile() {
      if (!email) {
        setMessage("Freelancer email is missing.");
        setLoading(false);
        return;
      }

      try {
        // Load freelancer profile
        const profileResponse = await fetch(
          `/api/profiles?email=${encodeURIComponent(email)}`
        );

        const profileData = await profileResponse.json();

        if (!profileResponse.ok) {
          throw new Error(
            profileData.message || "Unable to load profile."
          );
        }

        if (profileData.length > 0) {
          setProfile(profileData[0]);
        } else {
          setMessage("This freelancer has not saved a profile yet.");
        }

        // Preserve the existing proposal-view tracking
        if (proposalId) {
          localStorage.setItem(
            `skillbridge-viewed-proposal-${proposalId}`,
            "true"
          );
        }

        // Load freelancer statistics
        const statsResponse = await fetch(
          `/api/freelancer/stats?email=${encodeURIComponent(email)}`
        );

        if (statsResponse.ok) {
          const statsData = await statsResponse.json();

          setStats({
            completedProjects: Number(statsData.completedProjects || 0),
            averageRating: Number(statsData.averageRating || 0),
            reviewCount: Number(statsData.reviewCount || 0),
          });
        }

        // Load individual client reviews
        const reviewsResponse = await fetch(
          `/api/reviews?freelancerEmail=${encodeURIComponent(email)}`
        );

        if (reviewsResponse.ok) {
          const reviewsData = await reviewsResponse.json();

          setReviews(
            Array.isArray(reviewsData.reviews)
              ? reviewsData.reviews
              : []
          );

          setReviewMessage("");
        } else {
          setReviewMessage("Unable to load client reviews.");
        }
      } catch (error) {
        setMessage(error.message || "Unable to load profile.");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [email, proposalId]);

  if (loading) {
    return (
      <div>
        <SiteHeader />
        <div className="page-container"><p>Loading freelancer profile...</p></div>
      </div>
    );
  }

  const initials = (profile?.name || "SB")
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const skillChips = String(profile?.skills || "")
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);

  return (
    <div>
      <SiteHeader />
      <div className="page-container">
        <div className="page-header">
          <div>
            <span className="eyebrow">Freelancer</span>
            <h1>Freelancer Profile</h1>
          </div>
          <Link className="btn btn-outline" to="/client">Back to Client Dashboard</Link>
        </div>

        {message && <p role="status">{message}</p>}

        {profile && (
          <>
            <section className="panel">
              <div className="profile-hero">
                <div className="avatar">{initials}</div>
                <div>
                  <h2>{profile.name}</h2>
                  <p>{profile.email}</p>
                  <span className={`status-badge ${String(profile.verificationStatus || "pending").toLowerCase()}`}>
                    {profile.verificationStatus || "Pending"}
                  </span>
                </div>
              </div>
              {skillChips.length > 0 && (
                <div className="skill-row">
                  {skillChips.map((skill) => (
                    <span className="skill-chip" key={skill}>{skill}</span>
                  ))}
                </div>
              )}
              {profile.portfolio && (
                <p>
                  <strong>Portfolio:</strong>{" "}
                  <a href={profile.portfolio} target="_blank" rel="noreferrer">View Portfolio</a>
                </p>
              )}
            </section>

            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-top"><span>Average rating</span><span className="stat-icon">★</span></div>
                <div className="stat-value">
                  {stats.reviewCount > 0 ? `${stats.averageRating.toFixed(1)} / 5` : "No ratings yet"}
                </div>
                <div className="stat-note">From client reviews</div>
              </div>
              <div className="stat-card">
                <div className="stat-top"><span>Completed projects</span><span className="stat-icon">✓</span></div>
                <div className="stat-value">{stats.completedProjects}</div>
                <div className="stat-note">Finished work</div>
              </div>
              <div className="stat-card">
                <div className="stat-top"><span>Reviews received</span><span className="stat-icon">✎</span></div>
                <div className="stat-value">{stats.reviewCount}</div>
                <div className="stat-note">Written feedback</div>
              </div>
            </div>

            <section className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Client Reviews</h2>
                  <p>Feedback left after completed projects.</p>
                </div>
              </div>
              {reviewMessage && <p role="status">{reviewMessage}</p>}
              {reviews.length === 0 && !reviewMessage && (
                <div className="empty-state"><strong>No client reviews yet.</strong></div>
              )}
              <div className="proposal-list">
                {reviews.map((review, index) => (
                  <article className="proposal-card" key={review.projectId || index}>
                    <p className="rating">
                      {"★".repeat(Math.max(0, Math.min(5, Math.round(Number(review.rating) || 0))))}
                      <span className="rating-number"> ({review.rating}/5)</span>
                    </p>
                    <p>{review.comment || "No written feedback provided."}</p>
                    {review.createdAt && (
                      <p className="muted">{new Date(review.createdAt).toLocaleDateString()}</p>
                    )}
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export default ViewFreelancerProfile;
