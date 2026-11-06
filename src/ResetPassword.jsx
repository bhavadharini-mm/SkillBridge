import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!token) {
      setError("Reset link is missing or invalid. Request a new link.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token,
          password,
          confirmPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Unable to reset password.");
        return;
      }

      setMessage(data.message);
      setPassword("");
      setConfirmPassword("");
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
            <small>Choose a new password</small>
          </span>
        </Link>
        <div className="sb-login-heading">
          <p className="sb-login-eyebrow">ACCOUNT RECOVERY</p>
          <h1>Reset Password</h1>
          <p>Enter your new password below.</p>
        </div>

      <form className="sb-login-form" onSubmit={handleSubmit}>
        <label htmlFor="new-password">New Password</label>
        <input
          id="new-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter new password"
          minLength={8}
          autoComplete="new-password"
          required
        />

        <label htmlFor="confirm-password">
          Confirm New Password
        </label>
        <input
          id="confirm-password"
          type="password"
          value={confirmPassword}
          onChange={(event) =>
            setConfirmPassword(event.target.value)
          }
          placeholder="Confirm new password"
          minLength={8}
          autoComplete="new-password"
          required
        />

        {message && <p className="form-message" role="status">{message}</p>}
        {error && <p className="sb-login-error" role="alert">{error}</p>}

        <button className="sb-login-submit" type="submit" disabled={loading}>
          {loading ? "Resetting..." : "Reset Password"}
        </button>
      </form>

      <p className="sb-login-register">
        Remember your password? <Link to="/login">Log in</Link>
      </p>
      </section>
    </main>
  );
}

export default ResetPassword;
