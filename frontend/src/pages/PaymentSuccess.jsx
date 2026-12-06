import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { verifySession, resendOrderEmail, downloadOrderInvoiceHtml } from "../services/orderService";
import EmailPreviewModal from "../components/EmailPreviewModal";

export default function PaymentSuccess({ onRefreshCart, onOpenOrders, addToast }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const sessionId = searchParams.get("session_id");
  const orderId = searchParams.get("order_id");

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(Boolean(orderId));
  const [error, setError] = useState(orderId ? "" : "Missing order reference.");
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!orderId) return;
    let active = true;

    verifySession(sessionId, orderId)
      .then((res) => {
        if (!active) return;
        setOrder(res.order);
        onRefreshCart?.();
        addToast?.("🎉 Payment confirmed! Confirmation email generated.", "success");
      })
      .catch((err) => {
        if (!active) return;
        const data = err.response?.data;
        if (data?.paymentFailed) {
          navigate(`/payment-failure?order_id=${orderId}&reason=unpaid`, { replace: true });
          return;
        }
        setError(data?.message || "Unable to verify payment status.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [orderId, sessionId, navigate, onRefreshCart, addToast]);

  const handleResendEmail = async () => {
    if (!order) return;
    try {
      setResending(true);
      const res = await resendOrderEmail(order._id);
      setOrder((prev) => ({ ...prev, email_confirmation: res.email_confirmation }));
      addToast?.(res.message || "Confirmation email resent!", "success");
    } catch (err) {
      addToast?.(err.response?.data?.message || "Failed to resend email.", "error");
    } finally {
      setResending(false);
    }
  };

  const handleDownloadInvoice = async () => {
    if (!order) return;
    try {
      await downloadOrderInvoiceHtml(order._id, order.invoice_number || `INV-${order.order_number}`);
      addToast?.("Invoice downloaded!", "success");
    } catch {
      addToast?.("Failed to download invoice.", "error");
    }
  };

  if (loading) {
    return (
      <section className="status-page-wrapper">
        <div className="status-card">
          <div className="spinner"></div>
          <h2>Verifying your Stripe payment...</h2>
          <p>Please wait while we confirm your order and generate your invoice.</p>
        </div>
      </section>
    );
  }

  if (error || !order) {
    return (
      <section className="status-page-wrapper">
        <div className="status-card status-card-error">
          <div className="status-icon-circle error">⚠️</div>
          <h1>Verification Issue</h1>
          <p>{error || "Could not load your order confirmation."}</p>
          <div className="status-actions-row">
            <button className="primary-btn" onClick={() => navigate("/")}>
              Back to Store
            </button>
          </div>
        </div>
      </section>
    );
  }

  const emailInfo = order.email_confirmation;

  return (
    <section className="status-page-wrapper">
      <div className="status-card status-card-success">
        <div className="status-icon-circle success">✓</div>
        <span className="status-pill success">Payment Successful</span>
        <h1>Thank you for your order!</h1>
        <p className="status-lead">
          Your payment of <strong>₹{order.total_amount}</strong> has been confirmed and your order is being prepared.
        </p>

        <div className="status-meta-grid">
          <div className="meta-tile">
            <span>Order Number</span>
            <strong>{order.order_number}</strong>
          </div>
          <div className="meta-tile">
            <span>Invoice Number</span>
            <strong>{order.invoice_number || `INV-${order.order_number}`}</strong>
          </div>
          <div className="meta-tile">
            <span>Payment Status</span>
            <strong className="text-emerald">{order.payment_status.toUpperCase()}</strong>
          </div>
          <div className="meta-tile">
            <span>Email Confirmation</span>
            <strong>
              {emailInfo?.sent
                ? `Sent (${emailInfo.recipient})`
                : "Pending"}
            </strong>
          </div>
        </div>

        <div className="status-items-box">
          <h3>Order Summary</h3>
          {order.items.map((item, idx) => (
            <div className="status-item-line" key={idx}>
              <span>
                {item.product_name} <small>({item.color} × {item.quantity})</small>
              </span>
              <strong>₹{item.subtotal}</strong>
            </div>
          ))}
          <div className="status-item-line muted">
            <span>Tax (10%)</span>
            <span>₹{order.tax_amount}</span>
          </div>
          <div className="status-item-line muted">
            <span>Shipping</span>
            <span>{order.shipping_amount === 0 ? "FREE" : `₹${order.shipping_amount}`}</span>
          </div>
          <div className="status-item-line total">
            <span>Total Paid</span>
            <strong>₹{order.total_amount}</strong>
          </div>
        </div>

        <div className="status-actions-row">
          <button
            className="primary-btn glow-btn"
            onClick={() => navigate(`/invoice/${order._id}`)}
          >
            📄 View / Print Invoice
          </button>
          <button className="secondary-btn" onClick={handleDownloadInvoice}>
            ⬇️ Download Invoice
          </button>
          {emailInfo?.preview_html && (
            <button className="secondary-btn" onClick={() => setEmailModalOpen(true)}>
              ✉️ View Email Confirmation
            </button>
          )}
          <button className="secondary-btn" onClick={() => onOpenOrders?.()}>
            📦 Order History
          </button>
          <button className="secondary-btn" onClick={() => navigate("/")}>
            🛍️ Continue Shopping
          </button>
        </div>
      </div>

      <EmailPreviewModal
        isOpen={emailModalOpen}
        onClose={() => setEmailModalOpen(false)}
        emailData={emailInfo}
        onResend={handleResendEmail}
        resending={resending}
      />
    </section>
  );
}
