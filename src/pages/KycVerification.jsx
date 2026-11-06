
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";

export default function KycVerification() {
  const user = JSON.parse(
    localStorage.getItem("currentUser") || "null"
  );

  const [documentType, setDocumentType] = useState(
    "College / Student ID"
  );
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [request, setRequest] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const role = user?.role === "Client" ? "Client" : "Freelancer";

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch(
          `/api/kyc?email=${encodeURIComponent(user?.email || "")}`
        );

        if (response.ok) {
          const items = await response.json();
          const own = items[0];

          if (own) {
            setRequest(own);
            setDocumentType(
              own.documentType || "College / Student ID"
            );
            setPhoneNumber(own.phoneNumber || "");
          }
        }
      } catch {
        setMessage(
          "Could not load verification status. Check that the backend is running."
        );
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [user?.email]);

  async function sendOtp() {
    setMessage("");

    if (!user?.email) {
      setMessage("Please log in before requesting OTP.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(phoneNumber)) {
      setMessage("Enter a valid 10-digit mobile number.");
      return;
    }

    setOtpLoading(true);

    try {
      const response = await fetch("/api/kyc/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: user.name,
          email: user.email,
          documentType,
          phoneNumber,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not send OTP.");
      }

      setOtpSent(true);
      setOtpVerified(false);
      setOtp("");
      setMessage(
        data.message || "OTP sent to your registered email."
      );
    } catch (error) {
      setMessage(error.message || "Could not send OTP.");
    } finally {
      setOtpLoading(false);
    }
  }

  async function verifyOtp() {
    setMessage("");

    if (!/^\d{6}$/.test(otp)) {
      setMessage("Enter the 6-digit OTP.");
      return;
    }

    setOtpLoading(true);

    try {
      const response = await fetch("/api/kyc/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          phoneNumber,
          otp,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "OTP verification failed."
        );
      }

      setOtpVerified(true);
      setMessage(
        data.message || "Email OTP verified successfully."
      );
    } catch (error) {
      setOtpVerified(false);
      setMessage(error.message || "OTP verification failed.");
    } finally {
      setOtpLoading(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setMessage("");

    if (!user?.email) {
      setMessage("Please log in before submitting KYC.");
      return;
    }

    if (!otpVerified) {
      setMessage(
        "Please verify your email OTP before submitting KYC."
      );
      return;
    }

    try {
      const response = await fetch("/api/kyc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: user.name,
          email: user.email,
          documentType,
          phoneNumber,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to submit request."
        );
      }

      setRequest(data.request);
      setMessage(data.message || "KYC request submitted.");
    } catch (error) {
      setMessage(error.message || "Unable to submit request.");
    }
  }

  return (
    <DashboardLayout role={role}>
      <div className="page-header">
        <div>
          <span className="eyebrow">Trust &amp; safety</span>
          <h1>Identity verification</h1>
          <p>
            Submit a verification request and track its review status.
          </p>
        </div>

        <Link
          className="btn btn-outline"
          to={role === "Client" ? "/client" : "/freelancer"}
        >
          ← Back to dashboard
        </Link>
      </div>

      <div className="verification-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Verification request</h2>
              <p>
                Do not enter your full government ID number.
              </p>
            </div>
          </div>

          {loading ? (
            <p>Loading verification details...</p>
          ) : request?.status === "Approved" ? (
            <div className="empty-state">
              <strong>✓ Your account is verified</strong>
              Your verification request has been approved.
            </div>
          ) : (
            <form
              className="project-form"
              style={{
                padding: 0,
                border: 0,
                boxShadow: "none",
              }}
              onSubmit={submit}
            >
              <label>Full name</label>
              <input value={user?.name || ""} readOnly />

              <label>Account email</label>
              <input value={user?.email || ""} readOnly />

              <label>Phone number (WhatsApp)</label>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(event) => {
                  setPhoneNumber(
                    event.target.value.replace(/\D/g, "").slice(0, 10)
                  );
                  setOtp("");
                  setOtpSent(false);
                  setOtpVerified(false);
                }}
                inputMode="numeric"
                maxLength={10}
                pattern="[6-9][0-9]{9}"
                placeholder="Enter 10-digit mobile number"
                required
              />

              <button
                type="button"
                onClick={sendOtp}
                disabled={otpLoading || otpVerified}
              >
                {otpLoading
                  ? "Sending OTP..."
                  : otpVerified
                    ? "Email Verified ✓"
                    : otpSent
                      ? "Resend Email OTP"
                      : "Send Email OTP"}
              </button>

              {otpSent && !otpVerified && (
                <>
                  <label>Enter 6-digit Email OTP</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(event) =>
                      setOtp(
                        event.target.value.replace(/\D/g, "").slice(0, 6)
                      )
                    }
                    placeholder="Enter OTP received by email"
                    required
                  />

                  <button
                    type="button"
                    onClick={verifyOtp}
                    disabled={otpLoading || otp.length !== 6}
                  >
                    {otpLoading ? "Verifying..." : "Verify OTP"}
                  </button>
                </>
              )}

              {otpVerified && (
                <p className="muted">
                  ✓ Email OTP verified successfully.
                </p>
              )}

              <label>Document type</label>
              <select
                value={documentType}
                onChange={(event) =>
                  setDocumentType(event.target.value)
                }
              >
                <option>College / Student ID</option>
                <option>Government ID</option>
                <option>Business registration</option>
              </select>

              <p
                className="muted"
                style={{ fontSize: ".82rem", margin: 0 }}
              >
                Never upload or enter your full government ID number
                on this page.
              </p>

              <button
                type="submit"
                disabled={!otpVerified || otpLoading}
              >
                {request
                  ? "Resubmit for review"
                  : "Submit for verification"}
              </button>
            </form>
          )}

          {message && (
            <p
              role="status"
              className="form-message"
              style={{ marginTop: 14 }}
            >
              {message}
            </p>
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Current status</h2>
              <p>Review progress for this account.</p>
            </div>
          </div>

          {request ? (
            <>
              <span
                className={`status-badge ${
                  request.status === "Approved"
                    ? "verified"
                    : request.status === "Rejected"
                      ? "rejected"
                      : "pending"
                }`}
              >
                {request.status}
              </span>

              <p style={{ marginTop: 16 }}>
                <strong>Document type:</strong>{" "}
                {request.documentType}
              </p>

              <p>
                <strong>Submitted:</strong>{" "}
                {request.createdAt
                  ? new Date(request.createdAt).toLocaleString("en-IN")
                  : "—"}
              </p>

              {request.reviewNote && (
                <p>
                  <strong>Admin note:</strong>{" "}
                  {request.reviewNote}
                </p>
              )}
            </>
          ) : (
            <div className="empty-state">
              <strong>Not submitted yet</strong>
              Complete the request form to start verification.
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
