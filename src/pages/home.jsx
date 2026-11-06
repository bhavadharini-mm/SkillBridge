import { Link } from "react-router-dom";
import SiteHeader from "../components/SiteHeader";

const categories = [
  ["Web Development", "Sites, dashboards, and frontend builds"],
  ["UI/UX Design", "Interfaces, flows, and product screens"],
  ["Mobile App Development", "Android and iOS project work"],
  ["Content Writing", "Pages, articles, and clear copy"],
];

function Home() {
  const user = JSON.parse(localStorage.getItem("currentUser") || "null");
  const dashboard = user?.role === "Client" ? "/client" : "/freelancer";

  return (
    <div>
      <SiteHeader />

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">Freelance marketplace</span>
          <h1>
            Connect skills with <span>opportunities.</span>
          </h1>
          <p>
            SkillBridge brings talented freelancers and ambitious clients together
            to build meaningful projects — with clear proposals, transparent
            progress, and trusted profiles.
          </p>
          <div className="hero-actions">
            <Link className="btn" to="/explore">
              Explore projects
            </Link>
            <Link className="btn btn-outline" to={user ? dashboard : "/register"}>
              {user ? "Open workspace" : "Join SkillBridge"}
            </Link>
          </div>
          <div className="hero-trust">
            <span>Project discovery</span>
            <span>Proposal tracking</span>
            <span>Profile verification</span>
          </div>
        </div>
        <div className="hero-visual" aria-label="Illustration of the SkillBridge workspace">
          <div className="mock-window">
            <div className="mock-top">
              <span></span>
              <span></span>
              <span></span>
              <b>Workspace overview</b>
            </div>
            <div className="mock-body">
              <div className="mock-welcome">
                <div>
                  <small>YOUR WORKSPACE</small>
                  <strong>Opportunities, organized.</strong>
                </div>
                <div className="mock-avatar">SB</div>
              </div>
              <div className="mock-stats">
                <div>
                  <small>Proposals</small>
                  <strong>08</strong>
                  <i className="mock-line"></i>
                </div>
                <div>
                  <small>In review</small>
                  <strong>03</strong>
                  <i className="mock-line short"></i>
                </div>
              </div>
              <div className="mock-list-title">
                Recent activity <span>Preview</span>
              </div>
              <div className="mock-list-row">
                <span className="mock-symbol">W</span>
                <div>
                  <strong>Website redesign</strong>
                  <small>Web development</small>
                </div>
                <em>Pending</em>
              </div>
              <div className="mock-list-row">
                <span className="mock-symbol lilac">UI</span>
                <div>
                  <strong>Mobile app UI</strong>
                  <small>Product design</small>
                </div>
                <em className="approved">Accepted</em>
              </div>
            </div>
          </div>
          <div className="floating-note">
            <span className="floating-check">✓</span>
            <div>
              <strong>One clear workflow</strong>
              <small>From project to proposal</small>
            </div>
          </div>
        </div>
      </section>

      <section className="home-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Browse by skill</span>
            <h2>Work across the categories clients post most</h2>
            <p>Open the marketplace and search live project listings.</p>
          </div>
        </div>
        <div className="category-grid">
          {categories.map(([title, text]) => (
            <Link
              className="category-card"
              key={title}
              to={`/explore?category=${encodeURIComponent(title)}`}
            >
              <strong>{title}</strong>
              <span>{text}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">How SkillBridge works</span>
            <h2>A straightforward path from brief to delivery</h2>
          </div>
        </div>
        <div className="feature-grid">
          <article className="feature-card">
            <div className="step-number">1</div>
            <h3>Post or discover work</h3>
            <p>Clients share a brief and budget. Freelancers search by title, category, and skills.</p>
          </article>
          <article className="feature-card">
            <div className="step-number">2</div>
            <h3>Review proposals</h3>
            <p>Freelancers send a proposal. Clients open the profile, then accept or decline.</p>
          </article>
          <article className="feature-card">
            <div className="step-number">3</div>
            <h3>Finish in the workspace</h3>
            <p>Track delivery, payment status, completion, and the client review in one place.</p>
          </article>
        </div>
      </section>

      <section className="home-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Built for both sides</span>
            <h2>Everything you need to move work forward</h2>
            <p>A simple workspace for finding talent, sharing opportunities, and managing proposals.</p>
          </div>
        </div>
        <div className="feature-grid">
          <article className="feature-card">
            <div className="feature-icon">01</div>
            <h3>Discover projects</h3>
            <p>Search open opportunities by title, category, and skills, then save the projects that interest you.</p>
          </article>
          <article className="feature-card">
            <div className="feature-icon">02</div>
            <h3>Manage proposals</h3>
            <p>Freelancers can submit a proposal and clients can review it and update its status.</p>
          </article>
          <article className="feature-card">
            <div className="feature-icon">03</div>
            <h3>Build trust</h3>
            <p>Maintain a clear profile and track verification progress as the marketplace grows.</p>
          </article>
        </div>
      </section>

      <section className="home-section">
        <div className="panel">
          <div className="section-heading">
            <div>
              <h2>Ready to get started?</h2>
              <p>Create an account to explore projects or find the right freelancer.</p>
            </div>
            <Link className="btn" to={user ? dashboard : "/register"}>
              {user ? "Go to your workspace" : "Create your account"}
            </Link>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <nav aria-label="Footer">
          <Link to="/explore">Explore</Link>
          <Link to="/login">Log in</Link>
          <Link to="/register">Register</Link>
        </nav>
        © {new Date().getFullYear()} SkillBridge · Connecting skills with opportunities
      </footer>
    </div>
  );
}

export default Home;
