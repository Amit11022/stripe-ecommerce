import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { markOrderFailed } from "../services/orderService";

export default function PaymentFailure({ onRetryCheckout, onOpenOrders }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const orderId = searchParams.get("order_id");
  const reasonCode = searchParams.get("reason") || "cancelled";

  const reasonMessage =
    reasonCode === "declined"
      ? "Your card was declined during payment processing. No amount was charged."
      : reasonCode === "unpaid"
      ? "The Stripe payment session did not complete. Your cart items are still saved."
      : "Payment was cancelled before completion. Your cart items remain safe.";

  const [order, setOrder] = useState(null);

  useEffect(() => {
    if (!orderId) return;
    markOrderFailed(orderId, reasonMessage)
      .then((res) => {
        if (res.order) setOrder(res.order);
      })
      .catch((err) => {
        console.error("Failed to record failure state:", err);
      });
  }, [orderId, reasonMessage]);

  const handleRetry = () => {
    navigate("/");
    setTimeout(() => {
      onRetryCheckout?.();
    }, 50);
  };

  return (
    <section className="status-page-wrapper">
      <div className="status-card status-card-error">
        <div className="status-icon-circle error">✕</div>
        <span className="status-pill error">Payment Failed / Cancelled</span>
        <h1>Payment Could Not Be Completed</h1>
        <p className="status-lead">{order?.failure_reason || reasonMessage}</p>

        {order && (
          <div className="status-meta-grid">
            <div className="meta-tile">
              <span>Order Reference</span>
              <strong>{order.order_number}</strong>
            </div>
            <div className="meta-tile">
              <span>Attempted Amount</span>
              <strong>₹{order.total_amount}</strong>
            </div>
            <div className="meta-tile">
              <span>Payment Status</span>
              <strong className="text-rose">{order.payment_status.toUpperCase()}</strong>
            </div>
            <div className="meta-tile">
              <span>Cart Status</span>
              <strong>Items Preserved</strong>
            </div>
          </div>
        )}

        <div className="status-actions-row">
          <button className="primary-btn glow-btn" onClick={handleRetry}>
            🔄 Retry Checkout
          </button>
          <button className="secondary-btn" onClick={() => onOpenOrders?.()}>
            📦 View Order History
          </button>
          <button className="secondary-btn" onClick={() => navigate("/")}>
            🛍️ Back to Catalog
          </button>
        </div>
      </div>
    </section>
  );
}
