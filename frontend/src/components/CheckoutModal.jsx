import { useState } from "react";
import { calculateOrderSummary } from "../utils/pricing";

export default function CheckoutModal({
  isOpen,
  onClose,
  cartItems = [],
  cartTotal = 0,
  user,
  onOpenAuth,
  onProcessCheckout,
  stripeConfig,
  loading = false
}) {
  const [address, setAddress] = useState({
    name: user?.name || "Alex Johnson",
    street: "742 Evergreen Terrace",
    city: "Bengaluru",
    state: "Karnataka",
    postal_code: "560001",
    country: "IN"
  });

  const [paymentOptionOverride, setPaymentOptionOverride] = useState(null);
  const paymentOption =
    paymentOptionOverride ?? (stripeConfig?.isConfigured ? "stripe" : "demo");
  const useDemoMode = paymentOption === "demo";
  const simulateFailure = paymentOption === "fail";

  if (!isOpen) return null;

  const { isFreeShipping, shippingCost, taxAmount, finalTotal } = calculateOrderSummary(cartTotal);

  const handleFillDemo = () => {
    setAddress({
      name: user?.name || "Demo Shopper",
      street: "42 Tech Innovation Blvd, Suite 100",
      city: "Bengaluru",
      state: "Karnataka",
      postal_code: "560100",
      country: "IN"
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onProcessCheckout(address, useDemoMode, simulateFailure);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog checkout-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div>
            <h2 className="modal-title">⚡ Checkout & Payment</h2>
            <p className="modal-subtitle">Fast, encrypted checkout powered by Stripe</p>
          </div>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        {!user ? (
          <div className="checkout-auth-required">
            <div className="auth-prompt-icon">🔐</div>
            <h3>Authentication Required</h3>
            <p>Please log in or create an account to finalize your order.</p>
            <button
              className="primary-btn glow-btn"
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
            >
              Sign In / Quick Demo Login
            </button>
          </div>
        ) : (
          <form className="checkout-form" onSubmit={handleSubmit}>
            <div className="checkout-grid">
              {/* Shipping Address Column */}
              <div className="checkout-section">
                <div className="section-title-row">
                  <h3>1. Delivery Address</h3>
                  <button
                    type="button"
                    className="auto-fill-btn"
                    onClick={handleFillDemo}
                  >
                    ⚡ Auto-Fill Demo
                  </button>
                </div>

                <div className="input-field">
                  <label>Recipient Name</label>
                  <input
                    type="text"
                    required
                    value={address.name}
                    onChange={(e) => setAddress({ ...address, name: e.target.value })}
                  />
                </div>

                <div className="input-field">
                  <label>Street Address</label>
                  <input
                    type="text"
                    required
                    value={address.street}
                    onChange={(e) => setAddress({ ...address, street: e.target.value })}
                  />
                </div>

                <div className="input-row">
                  <div className="input-field">
                    <label>City</label>
                    <input
                      type="text"
                      required
                      value={address.city}
                      onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    />
                  </div>
                  <div className="input-field">
                    <label>State</label>
                    <input
                      type="text"
                      required
                      value={address.state}
                      onChange={(e) => setAddress({ ...address, state: e.target.value })}
                    />
                  </div>
                </div>

                <div className="input-row">
                  <div className="input-field">
                    <label>Postal Code</label>
                    <input
                      type="text"
                      required
                      value={address.postal_code}
                      onChange={(e) => setAddress({ ...address, postal_code: e.target.value })}
                    />
                  </div>
                  <div className="input-field">
                    <label>Country</label>
                    <input
                      type="text"
                      disabled
                      value="India (IN)"
                    />
                  </div>
                </div>
              </div>

              {/* Order Summary & Payment Mode Column */}
              <div className="checkout-section">
                <h3>2. Order Summary</h3>
                <div className="checkout-items-preview">
                  {cartItems.map((item) => (
                    <div className="mini-item-row" key={item.cart_item_id}>
                      <span className="mini-item-name">
                        {item.name} <small>({item.color} × {item.quantity})</small>
                      </span>
                      <span className="mini-item-price">₹{item.subtotal}</span>
                    </div>
                  ))}
                </div>

                <div className="checkout-totals-card">
                  <div className="summary-row">
                    <span>Subtotal</span>
                    <span>₹{cartTotal}</span>
                  </div>
                  <div className="summary-row">
                    <span>Tax (10%)</span>
                    <span>₹{taxAmount}</span>
                  </div>
                  <div className="summary-row">
                    <span>Shipping</span>
                    <span>{isFreeShipping ? "FREE" : `₹${shippingCost}`}</span>
                  </div>
                  <div className="summary-row total-accent">
                    <span>Grand Total</span>
                    <span>₹{finalTotal}</span>
                  </div>
                </div>

                <div className="payment-mode-box">
                  <h4>Payment Gateway</h4>
                  <div className="gateway-choice">
                    <label className={`gateway-option ${paymentOption === "stripe" ? "active" : ""}`}>
                      <input
                        type="radio"
                        name="paymode"
                        checked={paymentOption === "stripe"}
                        onChange={() => setPaymentOptionOverride("stripe")}
                      />
                      <div className="option-label">
                        <strong>Stripe Hosted Checkout</strong>
                        <span className="option-desc">
                          {stripeConfig?.isConfigured
                            ? "Redirects to official Stripe Checkout session"
                            : "Stripe key not configured: runs automatic simulator fallback"}
                        </span>
                      </div>
                    </label>

                    <label className={`gateway-option ${paymentOption === "demo" ? "active" : ""}`}>
                      <input
                        type="radio"
                        name="paymode"
                        checked={paymentOption === "demo"}
                        onChange={() => setPaymentOptionOverride("demo")}
                      />
                      <div className="option-label">
                        <strong>Instant Test Simulator</strong>
                        <span className="option-desc">
                          1-Click simulated checkout with immediate order confirmation &amp; email
                        </span>
                      </div>
                    </label>

                    <label className={`gateway-option ${paymentOption === "fail" ? "active" : ""}`}>
                      <input
                        type="radio"
                        name="paymode"
                        checked={paymentOption === "fail"}
                        onChange={() => setPaymentOptionOverride("fail")}
                      />
                      <div className="option-label">
                        <strong>Simulate Payment Failure</strong>
                        <span className="option-desc">
                          Tests card decline handling and Payment Failure page (cart stays intact)
                        </span>
                      </div>
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  className="pay-now-btn pulse-glow"
                  disabled={loading}
                >
                  {loading ? (
                    <span className="loading-spinner">Processing payment...</span>
                  ) : (
                    <span>💳 Complete Payment (₹{finalTotal})</span>
                  )}
                </button>

                <div className="security-badges-row">
                  <span>🔒 256-Bit SSL</span>
                  <span>🛡️ Stripe Verified</span>
                  <span>⚡ PCI-DSS Level 1</span>
                </div>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
