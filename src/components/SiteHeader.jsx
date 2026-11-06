import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const user = JSON.parse(localStorage.getItem("currentUser") || "null");
  const dashboard =
    user?.role === "Admin"
      ? "/admin"
      : user?.role === "Client"
        ? "/client"
        : "/freelancer";

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [location.pathname]);

  return (
    <header className="site-nav">
      <div className="nav-inner">
        <Link className="brand" to="/" aria-label="SkillBridge home">
          <span className="brand-mark">SB</span>
          <span className="brand-text">
            <strong>SkillBridge</strong>
            <small>Freelance marketplace</small>
          </span>
        </Link>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="menu-bars" aria-hidden="true" />
          {open ? "Close" : "Menu"}
        </button>

        <div id="site-menu" className={`nav-panel ${open ? "open" : ""}`}>
          <nav className="nav-links" aria-label="Main navigation">
            <Link className={location.pathname === "/" ? "active" : ""} to="/">
              Home
            </Link>
            <Link
              className={location.pathname === "/explore" ? "active" : ""}
              to="/explore"
            >
              Explore Projects
            </Link>
            {user && (
              <Link
                className={location.pathname.startsWith(dashboard) ? "active" : ""}
                to={dashboard}
              >
                Dashboard
              </Link>
            )}
          </nav>
          <div className="nav-actions">
            {user ? (
              <Link className="btn" to={dashboard}>
                My workspace
              </Link>
            ) : (
              <>
                <Link className="btn btn-outline" to="/login">
                  Log in
                </Link>
                <Link className="btn" to="/register">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
