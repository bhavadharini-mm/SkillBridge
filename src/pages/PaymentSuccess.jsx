import { Link, useParams } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";

function PaymentSuccess() {
  const { projectId } = useParams();

  const payment = JSON.parse(
    sessionStorage.getItem(`skillbridge-payment-${projectId}`) || "null"
  );

  return (
    <DashboardLayout role="Client">
      <section className="panel receipt">
        <div className="receipt-center">
          <div className="success-mark" aria-hidden="true">✓</div>
          <h1>Payment Successful</h1>
          <p>Your payment has been recorded successfully.</p>
        </div>

        {payment ? (
          <div>
            <p className="meta-line"><strong>Project:</strong> {payment.projectTitle}</p>
            <p className="meta-line"><strong>Transaction ID:</strong> {payment.transactionId}</p>
            <p className="meta-line">
              <strong>Payment Method:</strong> {payment.paymentMethod || "Not specified"}
            </p>
            <div className="amount-row">
              <span>Project amount</span>
              <strong>₹{Number(payment.amount).toLocaleString("en-IN")}</strong>
            </div>
            <div className="amount-row">
              <span>Platform commission (10%)</span>
              <strong>₹{Number(payment.commission).toLocaleString("en-IN")}</strong>
            </div>
            <div className="amount-row">
              <span>Freelancer payout (90%)</span>
              <strong>₹{Number(payment.payout).toLocaleString("en-IN")}</strong>
            </div>
            <div className="total-row">
              <span>Total paid</span>
              <span>₹{Number(payment.amount).toLocaleString("en-IN")}</span>
            </div>
          </div>
        ) : (
          <p className="muted">
            Payment status is available in your project workspace.
          </p>
        )}

        <p className="muted">
          Your project payment status has been updated successfully.
        </p>

        <div className="receipt-center">
          <Link to={`/workspace/${projectId}`} className="primary-btn">
            Continue to Project Workspace
          </Link>
        </div>
      </section>
    </DashboardLayout>
  );
}

export default PaymentSuccess;
