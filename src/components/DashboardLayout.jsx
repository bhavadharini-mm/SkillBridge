import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

const roleLinks = {
  Freelancer: [
    ["/freelancer", "grid", "Overview"],
    ["/explore", "search", "Explore projects"],
    ["/saved-projects", "heart", "Saved projects"],
    ["/profile", "user", "My profile"],
    ["/kyc", "shield", "Verification"],
  ],
  Client: [
    ["/client", "grid", "Overview"],
    ["/post-project", "plus", "Post a project"],
    ["/explore", "search", "Explore projects"],
    ["/kyc", "shield", "Verification"],
  ],
  Admin: [
    ["/admin", "grid", "Overview"],
    ["/admin", "shield", "KYC reviews"],
    ["/explore", "layers", "Projects"],
  ],
};

function NavIcon({ name }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "1.8",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    className: "nav-icon",
  };

  if (name === "search") {
    return (
      <svg {...common}>
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </svg>
    );
  }
  if (name === "heart") {
    return (
      <svg {...common}>
        <path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z" />
      </svg>
    );
  }
  if (name === "user") {
    return (
      <svg {...common}>
        <circle cx="12" cy="8" r="3.2" />
        <path d="M5 19.2c1.4-2.8 3.8-4.2 7-4.2s5.6 1.4 7 4.2" />
      </svg>
    );
  }
  if (name === "shield") {
    return (
      <svg {...common}>
        <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    );
  }
  if (name === "plus") {
    return (
      <svg {...common}>
        <rect x="4" y="4" width="16" height="16" rx="4" />
        <path d="M12 8v8M8 12h8" />
      </svg>
    );
  }
  if (name === "layers") {
    return (
      <svg {...common}>
        <path d="M12 4l8 4-8 4-8-4 8-4z" />
        <path d="M4 12l8 4 8-4" />
        <path d="M4 16l8 4 8-4" />
      </svg>
    );
  }
  if (name === "external") {
    return (
      <svg {...common}>
        <path d="M8 16l8-8" />
        <path d="M10 8h6v6" />
        <path d="M7 7H5v12h12v-2" />
      </svg>
    );
  }
  if (name === "logout") {
    return (
      <svg {...common}>
        <path d="M10 7V5h9v14h-9v-2" />
        <path d="M13 12H4" />
        <path d="M7 9l-3 3 3 3" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </svg>
  );
}

export default function DashboardLayout({ children, role = "Freelancer" }) {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const user = JSON.parse(localStorage.getItem("currentUser") || "null");
  const name = user?.name || (role === "Admin" ? "SkillBridge Admin" : `${role} account`);
  const initials = name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const links = roleLinks[role] || roleLinks.Freelancer;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [location.pathname]);

  return (
    <div className="app-shell">
      <header className="dash-topbar">
        <button
          type="button"
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="dashboard-sidebar"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="menu-bars" aria-hidden="true" />
          {open ? "Close" : "Menu"}
        </button>
        <Link className="brand" to="/">
          <span className="brand-mark">SB</span>
          <span className="brand-text">
            <strong>SkillBridge</strong>
            <small>{role}</small>
          </span>
        </Link>
      </header>

      {open && (
        <button
          type="button"
          className="nav-backdrop"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="dashboard-layout">
        <aside
          id="dashboard-sidebar"
          className={`dashboard-sidebar ${open ? "open" : ""}`}
        >
          <div className="sidebar-top-row">
            <Link className="sidebar-brand" to="/" onClick={() => setOpen(false)}>
              <span className="brand-mark">SB</span>
              <span className="brand-text">
                <strong>SkillBridge</strong>
                <small>Marketplace</small>
              </span>
            </Link>
            <button
              type="button"
              className="sidebar-close-btn"
              aria-label="Close sidebar"
              onClick={() => setOpen(false)}
            >
              ✕
            </button>
          </div>
          <div className="sidebar-user">
            <div className="avatar">{initials}</div>
            <div>
              <strong>{name}</strong>
              <small>{role} workspace</small>
            </div>
          </div>
          <div className="sidebar-label">Workspace</div>
          <nav className="sidebar-nav" aria-label="Dashboard navigation">
            {links.map(([to, icon, label]) => (
              <Link
                key={`${to}-${label}`}
                className={`sidebar-link ${location.pathname === to ? "active" : ""}`}
                to={to}
                onClick={() => setOpen(false)}
              >
                <NavIcon name={icon} />
                {label}
              </Link>
            ))}
            <Link className="sidebar-link" to="/" onClick={() => setOpen(false)}>
              <NavIcon name="external" />
              View marketplace
            </Link>
            <Link
              className="sidebar-link"
              to="/login"
              onClick={() => {
                localStorage.removeItem("currentUser");
                setOpen(false);
              }}
            >
              <NavIcon name="logout" />
              Log out
            </Link>
          </nav>
        </aside>
        <main className="dashboard-main">{children}</main>
      </div>
    </div>
  );
}
