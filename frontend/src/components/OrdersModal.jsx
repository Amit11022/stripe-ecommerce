import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getUserOrders,
  requestOrderRefund,
  resendOrderEmail,
  downloadOrderInvoiceHtml
} from "../services/orderService";
import EmailPreviewModal from "./EmailPreviewModal";

const REFUND_REASONS = [
  "Damaged or defective item",
  "Wrong item or variant received",
  "Item no longer needed",
  "Duplicate order",
  "Other"
];

export default function OrdersModal({ isOpen, onClose, addToast }) {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refundOrderId, setRefundOrderId] = useState(null);
  const [refundReason, setRefundReason] = useState(REFUND_REASONS[0]);
  const [refundNotes, setRefundNotes] = useState("");
  const [refundSubmitting, setRefundSubmitting] = useState(false);
  const [emailModalOrder, setEmailModalOrder] = useState(null);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    getUserOrders()
      .then((data) => {
        if (active) {
          setOrders(data);
          setError("");
        }
      })
      .catch((err) => {
        console.error("Failed to load orders:", err);
        if (active) {
          setError("Unable to load orders. Please try again.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const handleOpenInvoice = (orderId) => {
    onClose();
    navigate(`/invoice/${orderId}`);
  };

  const handleDownloadInvoice = async (order) => {
    try {
      await downloadOrderInvoiceHtml(order._id, order.invoice_number || `INV-${order.order_number}`);
      addToast?.("Invoice downloaded!", "success");
    } catch {
      addToast?.("Failed to download invoice.", "error");
    }
  };

  const handleViewOrSendEmail = async (order) => {
    if (order.email_confirmation?.preview_html) {
      setEmailModalOrder(order);
      return;
    }
    try {
      setResending(true);
      const res = await resendOrderEmail(order._id);
      const updated = { ...order, email_confirmation: res.email_confirmation };
      setOrders((prev) => prev.map((o) => (o._id === order._id ? updated : o)));
      setEmailModalOrder(updated);
      addToast?.(res.message || "Confirmation email generated!", "success");
    } catch (err) {
      addToast?.(err.response?.data?.message || "Failed to send confirmation email.", "error");
    } finally {
      setResending(false);
    }
  };

  const handleResendInsideModal = async () => {
    if (!emailModalOrder) return;
    try {
      setResending(true);
      const res = await resendOrderEmail(emailModalOrder._id);
      const updated = { ...emailModalOrder, email_confirmation: res.email_confirmation };
      setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
      setEmailModalOrder(updated);
      addToast?.(res.message || "Email resent!", "success");
    } catch (err) {
      addToast?.(err.response?.data?.message || "Failed to resend email.", "error");
    } finally {
      setResending(false);
    }
  };

  const handleSubmitRefund = async (e, orderId) => {
    e.preventDefault();
    const combinedReason =
      refundReason === "Other" && refundNotes.trim()
        ? refundNotes.trim()
        : refundNotes.trim()
        ? `${refundReason}: ${refundNotes.trim()}`
        : refundReason;

    try {
      setRefundSubmitting(true);
      const res = await requestOrderRefund(orderId, combinedReason);
      setOrders((prev) => prev.map((o) => (o._id === orderId ? res.order : o)));
      setRefundOrderId(null);
      setRefundNotes("");
      addToast?.(res.message || "Refund processed successfully!", "success");
    } catch (err) {
      addToast?.(err.response?.data?.message || "Refund request failed.", "error");
    } finally {
      setRefundSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog orders-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">📦 Your Order History</h2>
            <p className="modal-subtitle">Track purchases, download invoices, and manage refunds</p>
          </div>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="orders-content-scroll">
          {loading ? (
            <div className="orders-loading">
              <div className="spinner"></div>
              <p>Loading your orders...</p>
            </div>
          ) : error ? (
            <div className="orders-error">
              <p>{error}</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="orders-empty">
              <div className="empty-icon">📦</div>
              <h3>No orders yet</h3>
              <p>When you complete a purchase, your receipt, invoice, and tracking will appear here.</p>
              <button className="primary-btn glow-btn" onClick={onClose}>
                Browse Catalog
              </button>
            </div>
          ) : (
            <div className="orders-list">
              {orders.map((order) => (
                <div className="order-card" key={order._id}>
                  <div className="order-header-row">
                    <div className="order-id-col">
                      <span className="order-number-label">Order Number</span>
                      <strong className="order-number-val">{order.order_number}</strong>
                      <span className="order-date">{formatDate(order.createdAt)}</span>
                    </div>

                    <div className="order-badges-col">
                      <span className={`status-badge payment-${order.payment_status}`}>
                        {order.payment_status === "paid"
                          ? "✓ Paid"
                          : order.payment_status === "refunded"
                          ? "↩ Refunded"
                          : order.payment_status === "failed"
                          ? "✕ Failed"
                          : order.payment_status}
                      </span>
                      <span className={`status-badge order-${order.order_status}`}>
                        {order.order_status}
                      </span>
                    </div>
                  </div>

                  <div className="order-items-table">
                    {order.items.map((item, idx) => (
                      <div className="order-item-row" key={idx}>
                        <div className="order-item-desc">
                          <span className="order-item-name">{item.product_name}</span>
                          <span className="order-item-variant">
                            {item.color} • SKU: {item.variant_sku}
                          </span>
                        </div>
                        <div className="order-item-qty">Qty: {item.quantity}</div>
                        <div className="order-item-amount">₹{item.subtotal}</div>
                      </div>
                    ))}
                  </div>

                  {order.payment_status === "failed" && order.failure_reason && (
                    <div className="order-banner order-banner-error">
                      <strong>Payment Failed:</strong> {order.failure_reason}
                    </div>
                  )}

                  {order.refund_status && order.refund_status !== "none" && (
                    <div className="order-banner order-banner-refund">
                      <div>
                        <strong>Refund {order.refund_status}:</strong> ₹{order.refund_amount} • Ref:{" "}
                        <code>{order.stripe_refund_id}</code>
                      </div>
                      <div className="refund-reason-sub">Reason: {order.refund_reason}</div>
                    </div>
                  )}

                  <div className="order-footer-row">
                    <div className="order-shipping-summary">
                      {order.shipping_address?.city && (
                        <span>
                          📍 {order.shipping_address.name}, {order.shipping_address.city}
                        </span>
                      )}
                    </div>
                    <div className="order-total-amount">
                      <span>Total:</span>
                      <strong>₹{order.total_amount}</strong>
                    </div>
                  </div>

                  <div className="order-actions-row">
                    <button
                      type="button"
                      className="order-action-btn"
                      onClick={() => handleOpenInvoice(order._id)}
                    >
                      📄 View Invoice
                    </button>
                    <button
                      type="button"
                      className="order-action-btn"
                      onClick={() => handleDownloadInvoice(order)}
                    >
                      ⬇️ Download
                    </button>
                    {(order.payment_status === "paid" || order.payment_status === "refunded") && (
                      <button
                        type="button"
                        className="order-action-btn"
                        onClick={() => handleViewOrSendEmail(order)}
                        disabled={resending}
                      >
                        ✉️ {order.email_confirmation?.sent ? "Confirmation Email" : "Send Email"}
                      </button>
                    )}
                    {order.payment_status === "paid" &&
                      (!order.refund_status || order.refund_status === "none") && (
                        <button
                          type="button"
                          className="order-action-btn danger"
                          onClick={() =>
                            setRefundOrderId((curr) => (curr === order._id ? null : order._id))
                          }
                        >
                          ↩️ Request Refund
                        </button>
                      )}
                  </div>

                  {refundOrderId === order._id && (
                    <form
                      className="refund-form-box"
                      onSubmit={(e) => handleSubmitRefund(e, order._id)}
                    >
                      <h4>Request Refund for {order.order_number}</h4>
                      <div className="input-field">
                        <label>Reason</label>
                        <select
                          value={refundReason}
                          onChange={(e) => setRefundReason(e.target.value)}
                        >
                          {REFUND_REASONS.map((reason) => (
                            <option key={reason} value={reason}>
                              {reason}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="input-field">
                        <label>Additional Details (optional)</label>
                        <input
                          type="text"
                          placeholder="Describe the issue..."
                          value={refundNotes}
                          onChange={(e) => setRefundNotes(e.target.value)}
                        />
                      </div>
                      <div className="refund-form-actions">
                        <button
                          type="button"
                          className="secondary-btn"
                          onClick={() => setRefundOrderId(null)}
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="primary-btn"
                          disabled={refundSubmitting}
                        >
                          {refundSubmitting ? "Processing..." : `Confirm Refund (₹${order.total_amount})`}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <EmailPreviewModal
        isOpen={Boolean(emailModalOrder)}
        onClose={() => setEmailModalOrder(null)}
        emailData={emailModalOrder?.email_confirmation}
        onResend={handleResendInsideModal}
        resending={resending}
      />
    </div>
  );
}
