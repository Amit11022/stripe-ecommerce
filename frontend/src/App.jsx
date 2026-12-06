import { useEffect, useState, useCallback } from "react";
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Products from "./pages/Products";
import Cart from "./pages/Cart";
import PaymentSuccess from "./pages/PaymentSuccess";
import PaymentFailure from "./pages/PaymentFailure";
import InvoicePage from "./pages/InvoicePage";
import CheckoutModal from "./components/CheckoutModal";
import OrdersModal from "./components/OrdersModal";
import AuthModal from "./components/AuthModal";
import Toast from "./components/Toast";

import { getProducts } from "./services/productService";
import { getCart, addToCart, updateCartItem, removeCartItem, clearCart } from "./services/cartService";
import { getMe, logoutUser } from "./services/authService";
import { getStripeConfig, createCheckoutSession } from "./services/orderService";
import "./App.css";

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  // App State
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({ items: [], total: 0 });
  const [stripeConfig, setStripeConfig] = useState(null);

  // UI Modals & Drawers
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // Loading & Action States
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [cartLoading, setCartLoading] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [addingSku, setAddingSku] = useState("");
  const [productsError, setProductsError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Toasts
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = "info") => {
    const id = Date.now() + Math.random().toString(36).substring(2, 5);
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // 1. Fetch Cart for Authenticated User
  const refreshCart = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setCart({ items: [], total: 0 });
      return;
    }

    try {
      setCartLoading(true);
      const data = await getCart();
      setCart({
        items: data.items || [],
        total: data.total || 0
      });
    } catch (err) {
      console.error("Cart fetch error:", err);
    } finally {
      setCartLoading(false);
    }
  }, []);

  // 2. Initial Setup: Check Auth, Load Products & Stripe Config
  useEffect(() => {
    const initializeApp = async () => {
      try {
        const currentUser = await getMe();
        if (currentUser) {
          setUser(currentUser);
        }
      } catch (err) {
        console.error("Auth check failed:", err);
      }

      try {
        setLoadingProducts(true);
        const productList = await getProducts();
        setProducts(productList);
      } catch {
        setProductsError("Unable to load store catalog. Please check backend connection.");
      } finally {
        setLoadingProducts(false);
      }

      try {
        const config = await getStripeConfig();
        setStripeConfig(config);
      } catch (err) {
        console.warn("Stripe config check warning:", err);
      }
    };

    initializeApp();
  }, []);

  // Refresh cart when user changes
  useEffect(() => {
    if (!user) return;
    getCart()
      .then((data) => {
        setCart({
          items: data.items || [],
          total: data.total || 0
        });
      })
      .catch((err) => {
        console.error("Cart fetch error:", err);
      });
  }, [user]);

  // Support legacy query-param redirects (/?payment_status=success|cancel)
  useEffect(() => {
    if (location.pathname !== "/") return;
    const params = new URLSearchParams(location.search);
    const paymentStatus = params.get("payment_status");
    const sessionId = params.get("session_id");
    const orderId = params.get("order_id");

    if (paymentStatus === "success" && orderId) {
      navigate(
        `/payment-success?order_id=${encodeURIComponent(orderId)}${
          sessionId ? `&session_id=${encodeURIComponent(sessionId)}` : ""
        }`,
        { replace: true }
      );
    } else if (paymentStatus === "cancel") {
      navigate(
        `/payment-failure?reason=cancelled${
          orderId ? `&order_id=${encodeURIComponent(orderId)}` : ""
        }`,
        { replace: true }
      );
    }
  }, [location.pathname, location.search, navigate]);

  // ========================================
  // CART ACTIONS
  // ========================================
  const handleAddToCart = async (product, variant, quantity) => {
    if (!user) {
      addToast("Please sign in or use 1-click Demo Login to add items to your cart.", "info");
      setIsAuthOpen(true);
      return;
    }

    if (!variant) {
      addToast("Please choose a product variant first.", "error");
      return;
    }

    setAddingSku(variant.sku);

    try {
      await addToCart(product._id, variant.sku, quantity);
      await refreshCart();
      addToast(`Added ${quantity}× ${product.name} (${variant.color}) to cart!`, "success");
    } catch (err) {
      console.error("Add to cart error:", err);
      if (err.response?.status === 401) {
        logoutUser();
        setUser(null);
        setIsAuthOpen(true);
        addToast("Your session expired. Please sign in again.", "error");
      } else {
        addToast(err.response?.data?.message || "Failed to add item to cart.", "error");
      }
    } finally {
      setAddingSku("");
    }
  };

  const handleUpdateQuantity = async (cartItemId, newQty) => {
    try {
      await updateCartItem(cartItemId, newQty);
      await refreshCart();
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to update item quantity.", "error");
    }
  };

  const handleRemoveItem = async (cartItemId) => {
    try {
      await removeCartItem(cartItemId);
      await refreshCart();
      addToast("Item removed from cart.", "info");
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to remove item.", "error");
    }
  };

  const handleClearCart = async () => {
    try {
      await clearCart();
      await refreshCart();
      addToast("Cart has been cleared.", "info");
    } catch {
      addToast("Failed to clear cart.", "error");
    }
  };

  // ========================================
  // CHECKOUT ACTIONS
  // ========================================
  const handleProceedToCheckout = () => {
    setIsCartOpen(false);
    if (!user) {
      setIsAuthOpen(true);
    } else {
      setIsCheckoutOpen(true);
    }
  };

  const handleProcessCheckout = async (shippingAddress, useDemoMode, simulateFailure = false) => {
    setCheckoutLoading(true);

    try {
      const response = await createCheckoutSession(
        shippingAddress,
        useDemoMode,
        simulateFailure
      );

      if (response.isPaymentFailed && response.order) {
        setIsCheckoutOpen(false);
        addToast("Payment declined in test simulation.", "error");
        navigate(`/payment-failure?order_id=${response.order._id}&reason=declined`);
        return;
      }

      if (response.isStripeRedirect && response.url) {
        addToast("Redirecting to Stripe Hosted Checkout...", "info");
        window.location.href = response.url;
        return;
      }

      // Demo/Instant Checkout Mode
      setCart({ items: [], total: 0 });
      setIsCheckoutOpen(false);
      navigate(`/payment-success?order_id=${response.order._id}&mode=demo`);
    } catch (err) {
      console.error("Checkout processing error:", err);
      addToast(err.response?.data?.message || "Checkout failed. Please try again.", "error");
    } finally {
      setCheckoutLoading(false);
    }
  };

  // ========================================
  // AUTH ACTIONS
  // ========================================
  const handleAuthSuccess = (userData) => {
    setUser(userData);
    addToast(`Welcome, ${userData.name || "Customer"}!`, "success");
  };

  const handleLogout = () => {
    logoutUser();
    setUser(null);
    setCart({ items: [], total: 0 });
    addToast("You have been signed out.", "info");
  };

  const cartCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="app-container">
      {/* Toast Notifications */}
      <Toast toasts={toasts} onDismiss={dismissToast} />

      {/* Top Navigation */}
      <div className="no-print">
        <Navbar
          cartCount={cartCount}
          onOpenCart={() => setIsCartOpen(true)}
          onOpenOrders={() => setIsOrdersOpen(true)}
          onOpenAuth={() => setIsAuthOpen(true)}
          user={user}
          onLogout={handleLogout}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          stripeConfig={stripeConfig}
        />
      </div>

      {/* Main Routed Content */}
      <main className="main-content">
        <Routes>
          <Route
            path="/"
            element={
              <Products
                products={products}
                loading={loadingProducts}
                error={productsError}
                onAddToCart={handleAddToCart}
                searchQuery={searchQuery}
                addingSku={addingSku}
              />
            }
          />
          <Route
            path="/payment-success"
            element={
              <PaymentSuccess
                onRefreshCart={refreshCart}
                onOpenOrders={() => setIsOrdersOpen(true)}
                addToast={addToast}
              />
            }
          />
          <Route
            path="/payment-failure"
            element={
              <PaymentFailure
                onRetryCheckout={() => setIsCheckoutOpen(true)}
                onOpenOrders={() => setIsOrdersOpen(true)}
              />
            }
          />
          <Route
            path="/invoice/:id"
            element={<InvoicePage addToast={addToast} />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Cart Slide-Over Drawer */}
      {isCartOpen && (
        <Cart
          cartItems={cart.items}
          cartTotal={cart.total}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onProceedToCheckout={handleProceedToCheckout}
          onClose={() => setIsCartOpen(false)}
          loading={cartLoading}
        />
      )}

      {/* Checkout Modal */}
      {isCheckoutOpen && (
        <CheckoutModal
          isOpen={isCheckoutOpen}
          onClose={() => setIsCheckoutOpen(false)}
          cartItems={cart.items}
          cartTotal={cart.total}
          user={user}
          onOpenAuth={() => setIsAuthOpen(true)}
          onProcessCheckout={handleProcessCheckout}
          stripeConfig={stripeConfig}
          loading={checkoutLoading}
        />
      )}

      {/* Orders History Modal */}
      {isOrdersOpen && (
        <OrdersModal
          isOpen={isOrdersOpen}
          onClose={() => setIsOrdersOpen(false)}
          addToast={addToast}
        />
      )}

      {/* Auth / Login / Register Modal */}
      {isAuthOpen && (
        <AuthModal
          isOpen={isAuthOpen}
          onClose={() => setIsAuthOpen(false)}
          onAuthSuccess={handleAuthSuccess}
        />
      )}

      {/* Footer */}
      <footer className="footer-container no-print">
        <div className="footer-inner">
          <div className="footer-brand">
            <span className="footer-logo">⚡ ShopEase</span>
            <p>Next-generation commerce with instantaneous Stripe payment integration.</p>
          </div>

          <div className="footer-columns">
            <div className="footer-col">
              <h4>Quick Links</h4>
              <a href="#catalog" onClick={() => navigate("/")}>Catalog</a>
              <button onClick={() => setIsCartOpen(true)}>Shopping Cart</button>
              {user && <button onClick={() => setIsOrdersOpen(true)}>My Orders</button>}
            </div>

            <div className="footer-col">
              <h4>Security &amp; Payments</h4>
              <span>Stripe Checkout Verified</span>
              <span>256-Bit SSL Secured</span>
              <span>PCI-DSS Level 1 Compliant</span>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} ShopEase Platform. Built with React &amp; Stripe API.</p>
        </div>
      </footer>
    </div>
  );
}
