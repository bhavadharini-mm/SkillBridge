
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

function Register() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleRegister(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    const form = event.currentTarget;

    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;
    const role = form.elements.role.value;

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Registration failed.");
        return;
      }

      localStorage.setItem(
        "currentUser",
        JSON.stringify(data.user)
      );

      if (data.user.role === "Freelancer") {
        navigate("/freelancer");
      } else {
        navigate("/client");
      }
    } catch {
      setError("Server connection failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="sb-login-page">
      <section className="sb-login-card">
        <Link to="/" className="sb-login-brand">
          <span className="sb-login-logo">SB</span>
          <span>
            <strong>SkillBridge</strong>
            <small>Create your marketplace account</small>
          </span>
        </Link>
        <div className="sb-login-heading">
          <p className="sb-login-eyebrow">GET STARTED</p>
          <h1>Join SkillBridge</h1>
          <p>Create your account and get started.</p>
        </div>

      <form className="sb-login-form" onSubmit={handleRegister}>
        <label>Full Name</label>
        <input
          type="text"
          name="name"
          placeholder="Enter your full name"
          required
        />

        <label>Email Address</label>
        <input
          type="email"
          name="email"
          placeholder="Enter your email"
          required
        />

        <label htmlFor="reg-password">Password</label>
        <div className="sb-password-input">
          <input
            id="reg-password"
            type={showPassword ? "text" : "password"}
            name="password"
            placeholder="Create a password (minimum 6 characters)"
            minLength={6}
            autoComplete="new-password"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
<label htmlFor="reg-role">Choose Your Role</label>

<select
  id="reg-role"
  name="role"
  className="sb-register-role-select"
  defaultValue="Freelancer"
  required
>
  <option value="Freelancer">
    Freelancer — I want to find work & submit proposals
  </option>
  <option value="Client">
    Client — I want to post projects & hire talent
  </option>
</select>

        {error && <p className="sb-login-error" role="alert">{error}</p>}

        <button className="sb-login-submit" type="submit" disabled={loading}>
          {loading ? "Creating Account..." : "Create Account  →"}
        </button>
      </form>

      <p className="sb-login-register">
        Already have an account? <Link to="/login">Log In</Link>
      </p>
      <p className="sb-login-footer">
        <Link to="/">Back to Home</Link>
      </p>
      </section>
    </main>
  );
}

export default Register;
