import React, { useState } from "react";
import { loginUser, registerUser } from "../services/authService";

export default function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  if (!isOpen) return null;

  const [mode, setMode] = useState("login"); // "login" or "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const resetForm = () => {
    setError("");
    setMessage("");
    setPassword("");
  };

  const handleDemoLogin = async () => {
    setError("");
    setLoading(true);
    try {
      // Try logging in with demo account
      const demoEmail = "demo@shopease.io";
      const demoPass = "DemoSecure123!";

      try {
        const data = await loginUser({ email: demoEmail, password: demoPass });
        onAuthSuccess(data.user);
        onClose();
        return;
      } catch (e) {
        // If demo user doesn't exist yet, automatically register and login!
        await registerUser({ name: "Demo Shopper", email: demoEmail, password: demoPass });
        const data = await loginUser({ email: demoEmail, password: demoPass });
        onAuthSuccess(data.user);
        onClose();
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to sign in with demo account.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      if (mode === "login") {
        const data = await loginUser({ email, password });
        onAuthSuccess(data.user);
        onClose();
      } else {
        if (password.length < 8) {
          setError("Password must be at least 8 characters long.");
          setLoading(false);
          return;
        }

        await registerUser({ name, email, password });
        setMessage("Account created successfully! Logging you in...");
        
        // Auto login after registration
        const data = await loginUser({ email, password });
        onAuthSuccess(data.user);
        setTimeout(() => {
          onClose();
        }, 600);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        (mode === "login" ? "Invalid email or password." : "Registration failed.")
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog auth-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">
              {mode === "login" ? "👋 Welcome Back" : "✨ Create Your Account"}
            </h2>
            <p className="modal-subtitle">
              {mode === "login"
                ? "Sign in to manage your cart and checkout with Stripe"
                : "Join ShopEase for seamless shopping and fast orders"}
            </p>
          </div>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        {/* Tab Switcher */}
        <div className="auth-tabs">
          <button
            className={`auth-tab ${mode === "login" ? "active" : ""}`}
            onClick={() => { setMode("login"); resetForm(); }}
          >
            Sign In
          </button>
          <button
            className={`auth-tab ${mode === "register" ? "active" : ""}`}
            onClick={() => { setMode("register"); resetForm(); }}
          >
            Register
          </button>
        </div>

        {/* 1-Click Demo Login Helper */}
        <div className="demo-login-banner">
          <div className="demo-info">
            <span className="demo-pill">Quick Test</span>
            <span>Instant access without manual signup</span>
          </div>
          <button
            type="button"
            className="demo-btn"
            onClick={handleDemoLogin}
            disabled={loading}
          >
            ⚡ 1-Click Demo Sign In
          </button>
        </div>

        {error && <div className="alert-box alert-error">{error}</div>}
        {message && <div className="alert-box alert-success">{message}</div>}

        <form onSubmit={handleSubmit} className="auth-modal-form">
          {mode === "register" && (
            <div className="input-field">
              <label>Full Name</label>
              <input
                type="text"
                placeholder="e.g. Maya Lin"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div className="input-field">
            <label>Email Address</label>
            <input
              type="email"
              placeholder="you@example.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="input-field">
            <label>Password</label>
            <input
              type="password"
              placeholder={mode === "register" ? "At least 8 characters" : "Enter your password"}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="auth-submit-btn glow-btn"
            disabled={loading}
          >
            {loading ? (
              <span className="spinner-text">Processing...</span>
            ) : mode === "login" ? (
              "Sign In to ShopEase"
            ) : (
              "Create Account & Start Shopping"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
