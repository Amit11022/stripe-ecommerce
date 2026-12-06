const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
    getStripeConfig,
    createCheckoutSession,
    verifySession,
    markOrderFailed,
    getOrderInvoice,
    resendOrderEmail,
    requestRefund,
    getUserOrders,
    getOrderById
} = require("../controllers/orderController");

// Note: POST /api/orders/webhook is registered in server.js with express.raw() before express.json()

// Public Stripe config status
router.get("/config", getStripeConfig);

// Create checkout session / order
router.post("/checkout", authMiddleware, createCheckoutSession);

// Verify Stripe session / payment
router.post("/verify", authMiddleware, verifySession);

// Mark pending order as failed / cancelled
router.post("/fail", authMiddleware, markOrderFailed);

// Get user orders list
router.get("/", authMiddleware, getUserOrders);

// Get specific order invoice (JSON or HTML)
router.get("/:id/invoice", authMiddleware, getOrderInvoice);

// Resend confirmation email
router.post("/:id/resend-email", authMiddleware, resendOrderEmail);

// Request refund for paid order
router.post("/:id/refund", authMiddleware, requestRefund);

// Get specific order details
router.get("/:id", authMiddleware, getOrderById);

module.exports = router;
