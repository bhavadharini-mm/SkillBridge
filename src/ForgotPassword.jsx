
import { useState } from "react";
import { Link } from "react-router-dom";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Unable to process request.");
        return;
      }

      setMessage(data.message);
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
            <small>Account recovery</small>
          </span>
        </Link>
        <div className="sb-login-heading">
          <p className="sb-login-eyebrow">PASSWORD HELP</p>
          <h1>Forgot Password?</h1>
          <p>Enter the email address associated with your account.</p>
        </div>

      <form className="sb-login-form" onSubmit={handleSubmit}>
        <label htmlFor="reset-email">Email Address</label>
        <input
          id="reset-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Enter your registered email"
          required
        />

        {message && <p className="form-message" role="status">{message}</p>}
        {error && <p className="sb-login-error" role="alert">{error}</p>}

        <button className="sb-login-submit" type="submit" disabled={loading}>
          {loading ? "Processing..." : "Send Reset Instructions"}
        </button>
      </form>

      <p className="sb-login-register">
        Remember your password? <Link to="/login">Log in</Link>
      </p>
      </section>
    </main>
  );
}

export default ForgotPassword;
