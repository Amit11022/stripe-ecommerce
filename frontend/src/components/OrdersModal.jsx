import React, { useEffect, useState } from "react";
import { getUserOrders } from "../services/orderService";

export default function OrdersModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setLoading(true);
        const data = await getUserOrders();
        setOrders(data);
      } catch (err) {
        console.error("Failed to load orders:", err);
        setError("Unable to load orders. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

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

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog orders-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">📦 Your Order History</h2>
            <p className="modal-subtitle">Track and review all your purchases</p>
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
              <p>When you complete a purchase, your receipt and tracking will appear here.</p>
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
                        {order.payment_status === "paid" ? "✓ Paid" : order.payment_status}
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

                  <div className="order-footer-row">
                    <div className="order-shipping-summary">
                      {order.shipping_address?.city && (
                        <span>
                          📍 Delivered to {order.shipping_address.name}, {order.shipping_address.city}
                        </span>
                      )}
                    </div>
                    <div className="order-total-amount">
                      <span>Total Paid:</span>
                      <strong>₹{order.total_amount}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
