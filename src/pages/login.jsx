import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Login() {
  const navigate = useNavigate();
  const [role, setRole] = useState("Freelancer");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const form = event.currentTarget;
    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Login failed. Please try again.");
        return;
      }

      if (data.user.role !== role) {
        setError(`This account is registered as ${data.user.role}. Please select ${data.user.role} to continue.`);
        return;
      }

      localStorage.setItem("currentUser", JSON.stringify(data.user));
      if (data.user.role === "Admin") {
        if (data.token) localStorage.setItem("skillbridge-admin-token", data.token);
        navigate("/admin");
      } else if (data.user.role === "Freelancer") {
        navigate("/freelancer");
      } else {
        navigate("/client");
      }
    } catch {
      setError("Server connection failed. Please check that the backend is running.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="sb-login-page">
      <section className="sb-login-card">
        <Link to="/" className="sb-login-brand" aria-label="SkillBridge home">
          <span className="sb-login-logo">SB</span>
          <span><strong>SkillBridge</strong><small>Connect skills. Create opportunities.</small></span>
        </Link>

        <div className="sb-login-heading">
          <p className="sb-login-eyebrow">YOUR NEXT OPPORTUNITY STARTS HERE</p>
          <h1>Welcome back</h1>
          <p>Select your role and sign in to continue.</p>
        </div>

        <div className="sb-role-switch" aria-label="Select your role">
          {["Admin", "Client", "Freelancer"].map((item) => (
            <button
              key={item}
              type="button"
              className={role === item ? "active" : ""}
              onClick={() => { setRole(item); setError(""); }}
            >
              {item}
            </button>
          ))}
        </div>

        <form className="sb-login-form" onSubmit={handleLogin}>
          <label htmlFor="login-email">Username / Email</label>
          <input id="login-email" type="email" name="email" placeholder="Enter your email" autoComplete="username" required />

          <div className="sb-password-label">
            <label htmlFor="login-password">Password</label>
            <Link to="/forgot-password">Forgot Password?</Link>
          </div>
          <div className="sb-password-input">
            <input id="login-password" type={showPassword ? "text" : "password"} name="password" placeholder="Enter your password" autoComplete="current-password" required />
            <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          {error && <p className="sb-login-error" role="alert">{error}</p>}
          <button className="sb-login-submit" type="submit" disabled={loading}>
            {loading ? "Signing in…" : "Sign In  →"}
          </button>
        </form>

        <p className="sb-login-register">New to SkillBridge? <Link to="/register">Register now</Link></p>
        <p className="sb-login-footer">SkillBridge · Smart Freelance Marketplace</p>
      </section>
    </main>
  );
}

export default Login;
