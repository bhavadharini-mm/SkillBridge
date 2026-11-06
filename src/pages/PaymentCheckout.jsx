
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";

function PaymentCheckout() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("currentUser") || "null");

  const [workspace, setWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [selectedUpi, setSelectedUpi] = useState("Google Pay");
const [upiId, setUpiId] = useState("");

  useEffect(() => {
    async function loadProject() {
      try {
        const response = await fetch(
          `/api/projects/${encodeURIComponent(projectId)}/workspace?email=${encodeURIComponent(user?.email || "")}`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load payment details.");
        }

        if (data.viewerRole !== "Client") {
          throw new Error("Only the project client can make payment.");
        }

        if (data.project.deliveryStatus !== "Submitted") {
          throw new Error("Payment is available after work delivery.");
        }

       if (data.project.paymentStatus === "Paid") {
  navigate(`/payment-success/${projectId}`, { replace: true });
  return;
}

        setWorkspace(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadProject();
  }, [projectId, user?.email, navigate]);

  
async function handlePayment() {
  const cleanUpiId = upiId.trim();

  if (
    selectedUpi === "UPI ID" &&
    !/^[\w.-]+@[A-Za-z0-9.-]+$/.test(cleanUpiId)
  ) {
    setError("Enter a valid UPI ID.");
    return;
  }

  setBusy(true);
  setError("");

  try {
    const response = await fetch(
      `/api/projects/${encodeURIComponent(projectId)}/payment`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientEmail: user?.email,
          paymentMethod: selectedUpi,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Payment could not be completed.");
    }

    const amount = Number(
      workspace.acceptedProposal?.proposedBudget ??
      workspace.project.budget ??
      0
    );

    const commission = amount * 0.10;
    const payout = amount - commission;

    const paymentDetails = {
      projectTitle: workspace.project.title,
      transactionId: `SB-${Date.now()}`,
      amount,
      commission,
      payout,
      paymentMethod: selectedUpi,
    };

    sessionStorage.setItem(
      `skillbridge-payment-${projectId}`,
      JSON.stringify(paymentDetails)
    );

    navigate(`/payment-success/${projectId}`, { replace: true });

  } catch (err) {
    setError(err.message);
  } finally {
    setBusy(false);
  }
}


  if (loading) {
    return (
      <DashboardLayout role="Client">
        <p>Loading checkout...</p>
      </DashboardLayout>
    );
  }

  if (error && !workspace) {
    return (
      <DashboardLayout role="Client">
        <div className="panel">
          <h2>Checkout unavailable</h2>
          <p role="alert">{error}</p>
          <div style={{ marginTop: 14 }}>
            <Link className="secondary-btn" to={`/workspace/${projectId}`}>← Back to workspace</Link>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!workspace) return null;

  const project = workspace.project;
  const amount = Number(
    workspace.acceptedProposal?.proposedBudget ?? project.budget ?? 0
  );
  const commission = amount * 0.10;
  const payout = amount - commission;

  return (
    <DashboardLayout role="Client">
      <div className="page-header">
        <div>
          <span className="eyebrow">Checkout</span>
          <h1>Complete your payment</h1>
          <p>Review the project amount before confirming. This records payment status for the project.</p>
        </div>
      </div>

      <div className="checkout-grid">
        <section className="panel">
          <h2>Payment method</h2>
          <p>Choose how you want this payment status to be recorded.</p>
          <div className="pay-grid">
            {[
              ["Google Pay", "UPI app"],
              ["PhonePe", "UPI app"],
              ["Paytm", "UPI app"],
              ["UPI ID", "Enter an ID only"],
            ].map(([method, hint]) => (
              <button
                key={method}
                type="button"
                className={`pay-option ${selectedUpi === method ? "active" : ""}`}
                onClick={() => setSelectedUpi(method)}
              >
                {method}
                <small>{hint}</small>
              </button>
            ))}
          </div>

          {selectedUpi === "UPI ID" && (
            <div>
              <label htmlFor="upiId">Enter UPI ID</label>
              <input
                id="upiId"
                type="text"
                value={upiId}
                onChange={(event) => setUpiId(event.target.value)}
                placeholder="name@upi"
                autoComplete="off"
              />
              <p className="muted">Do not enter your UPI PIN or OTP.</p>
            </div>
          )}
          {error && <p role="alert">{error}</p>}
        </section>

        <aside className="panel checkout-summary">
          <h2>Order summary</h2>
          <p className="meta-line"><strong>Project:</strong> {project.title}</p>
          <p className="meta-line"><strong>Category:</strong> {project.category}</p>
          <div className="amount-row"><span>Project amount</span><strong>₹{amount.toLocaleString("en-IN")}</strong></div>
          <div className="amount-row"><span>Platform commission (10%)</span><strong>₹{commission.toLocaleString("en-IN")}</strong></div>
          <div className="amount-row"><span>Freelancer payout (90%)</span><strong>₹{payout.toLocaleString("en-IN")}</strong></div>
          <div className="total-row"><span>Total payable</span><span>₹{amount.toLocaleString("en-IN")}</span></div>
          <button
            type="button"
            className="primary-btn"
            disabled={busy || amount <= 0}
            onClick={handlePayment}
          >
            {busy ? "Processing..." : "Pay Now"}
          </button>
          <p className="muted">Payment confirmation will update the project payment status. No bank transfer is processed on this page.</p>
          <div style={{ marginTop: 12 }}>
            <Link className="secondary-btn" style={{ width: "100%" }} to={`/workspace/${projectId}`}>← Back to workspace</Link>
          </div>
        </aside>
      </div>
    </DashboardLayout>
  );
}

export default PaymentCheckout;
