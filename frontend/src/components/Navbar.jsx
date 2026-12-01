import React from "react";

export default function Navbar({
  cartCount,
  onOpenCart,
  onOpenOrders,
  onOpenAuth,
  user,
  onLogout,
  searchQuery,
  setSearchQuery,
  stripeConfig
}) {
  return (
    <header className="navbar-container">
      <div className="navbar-inner">
        {/* Brand / Logo */}
        <div className="navbar-brand">
          <a href="#" className="brand-logo" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
            <span className="brand-icon">⚡</span>
            <span className="brand-text">ShopEase</span>
          </a>
          <span className="stripe-badge" title={stripeConfig?.isConfigured ? "Live Stripe Gateway Active" : "Stripe Test Simulator Active"}>
            <span className="stripe-dot"></span>
            {stripeConfig?.isConfigured ? "Stripe Live" : "Stripe Test Mode"}
          </span>
        </div>

        {/* Search Bar */}
        <div className="navbar-search">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search headphones, watches, tech..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
          {searchQuery && (
            <button className="search-clear" onClick={() => setSearchQuery("")}>
              ✕
            </button>
          )}
        </div>

        {/* Action Buttons */}
        <div className="navbar-actions">
          {/* Orders Button */}
          {user && (
            <button
              className="nav-btn nav-btn-ghost"
              onClick={onOpenOrders}
              title="View your orders"
            >
              <span className="nav-btn-icon">📦</span>
              <span className="nav-btn-text">Orders</span>
            </button>
          )}

          {/* Cart Button */}
          <button
            className="nav-btn nav-btn-cart"
            onClick={onOpenCart}
            title="View Cart"
          >
            <span className="nav-btn-icon">🛒</span>
            <span className="nav-btn-text">Cart</span>
            {cartCount > 0 && (
              <span className="cart-badge">{cartCount}</span>
            )}
          </button>

          {/* Auth Button */}
          {user ? (
            <div className="user-profile-menu">
              <div className="user-avatar" title={user.email}>
                {user.name ? user.name.charAt(0).toUpperCase() : "U"}
              </div>
              <div className="user-info">
                <span className="user-name">{user.name || "Customer"}</span>
                <button className="logout-link" onClick={onLogout}>
                  Logout
                </button>
              </div>
            </div>
          ) : (
            <button
              className="nav-btn nav-btn-primary"
              onClick={onOpenAuth}
            >
              <span className="nav-btn-icon">👤</span>
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
