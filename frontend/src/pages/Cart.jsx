import React from "react";

export default function Cart({
  cartItems = [],
  cartTotal = 0,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onProceedToCheckout,
  onClose,
  loading = false
}) {
  const FREE_SHIPPING_THRESHOLD = 999;
  const isFreeShipping = cartTotal >= FREE_SHIPPING_THRESHOLD;
  const amountNeeded = Math.max(0, FREE_SHIPPING_THRESHOLD - cartTotal);
  const progressPercent = Math.min(100, Math.round((cartTotal / FREE_SHIPPING_THRESHOLD) * 100));

  const shippingCost = isFreeShipping ? 0 : 99;
  const taxAmount = Math.round(cartTotal * 0.10);
  const finalTotal = cartTotal + shippingCost + taxAmount;

  return (
    <div className="cart-drawer-overlay" onClick={onClose}>
      <div className="cart-drawer" onClick={(e) => e.stopPropagation()}>
        {/* Drawer Header */}
        <div className="cart-drawer-header">
          <div className="cart-header-title">
            <h2>Your Shopping Cart</h2>
            <span className="cart-items-count">({cartItems.length} items)</span>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="Close cart">
            ✕
          </button>
        </div>

        {/* Free Shipping Progress */}
        <div className="free-shipping-card">
          <div className="free-shipping-text">
            {isFreeShipping ? (
              <span className="shipping-unlocked">🎉 You unlocked <strong>FREE Shipping!</strong></span>
            ) : (
              <span>Add <strong>₹{amountNeeded}</strong> more for <strong>FREE Shipping</strong></span>
            )}
            <span className="shipping-percent">{progressPercent}%</span>
          </div>
          <div className="progress-bar-track">
            <div
              className={`progress-bar-fill ${isFreeShipping ? 'progress-complete' : ''}`}
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>
        </div>

        {/* Items List */}
        <div className="cart-items-scroll">
          {cartItems.length === 0 ? (
            <div className="cart-empty-state">
              <div className="empty-cart-icon">🛒</div>
              <h3>Your cart is empty</h3>
              <p>Looks like you haven't added anything to your cart yet.</p>
              <button className="primary-btn pulse" onClick={onClose}>
                Explore Trending Products
              </button>
            </div>
          ) : (
            cartItems.map((item) => (
              <div className="cart-item-card" key={item.cart_item_id}>
                <div className="cart-item-image">
                  {item.image_url ? (
                    <img src={item.image_url} alt={item.name} />
                  ) : (
                    <div className="item-placeholder-icon">🛍️</div>
                  )}
                </div>

                <div className="cart-item-info">
                  <div className="item-title-row">
                    <h4 className="item-name">{item.name}</h4>
                    <button
                      className="item-remove-btn"
                      onClick={() => onRemoveItem(item.cart_item_id)}
                      title="Remove item"
                      disabled={loading}
                    >
                      🗑️
                    </button>
                  </div>

                  <div className="item-variant-tag">
                    <span className="color-swatch-mini"></span>
                    <span>{item.color}</span>
                    <span className="sku-dim">({item.variant_sku})</span>
                  </div>

                  <div className="item-pricing-row">
                    <div className="item-quantity-stepper">
                      <button
                        className="stepper-btn"
                        onClick={() => onUpdateQuantity(item.cart_item_id, item.quantity - 1)}
                        disabled={item.quantity <= 1 || loading}
                      >
                        -
                      </button>
                      <span className="stepper-val">{item.quantity}</span>
                      <button
                        className="stepper-btn"
                        onClick={() => onUpdateQuantity(item.cart_item_id, item.quantity + 1)}
                        disabled={item.quantity >= item.stock_qty || loading}
                      >
                        +
                      </button>
                    </div>

                    <div className="item-total-price">
                      ₹{item.subtotal}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Drawer Footer / Summary */}
        {cartItems.length > 0 && (
          <div className="cart-drawer-footer">
            <div className="cart-summary-breakdown">
              <div className="summary-row">
                <span>Subtotal</span>
                <span>₹{cartTotal}</span>
              </div>
              <div className="summary-row">
                <span>Estimated Tax (10%)</span>
                <span>₹{taxAmount}</span>
              </div>
              <div className="summary-row">
                <span>Shipping</span>
                <span>{isFreeShipping ? <strong className="free-tag">FREE</strong> : `₹${shippingCost}`}</span>
              </div>
              <div className="summary-row summary-total">
                <span>Total Amount</span>
                <span>₹{finalTotal}</span>
              </div>
            </div>

            <div className="cart-actions-column">
              <button
                className="checkout-btn pulse-glow"
                onClick={onProceedToCheckout}
                disabled={loading}
              >
                <span>⚡ Proceed to Stripe Checkout</span>
                <span className="checkout-total-tag">₹{finalTotal}</span>
              </button>

              <div className="cart-secondary-actions">
                <button
                  className="clear-cart-btn"
                  onClick={onClearCart}
                  disabled={loading}
                >
                  Clear Cart
                </button>
                <span className="secure-badge">🔒 256-Bit Encrypted</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
