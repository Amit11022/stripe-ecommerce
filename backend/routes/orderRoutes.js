const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
    getStripeConfig,
    createCheckoutSession,
    verifySession,
    getUserOrders,
    getOrderById
} = require("../controllers/orderController");

// Public Stripe config status
router.get("/config", getStripeConfig);

// Create checkout session / order
router.post("/checkout", authMiddleware, createCheckoutSession);

// Verify Stripe session / payment
router.post("/verify", authMiddleware, verifySession);

// Get user orders list
router.get("/", authMiddleware, getUserOrders);

// Get specific order details
router.get("/:id", authMiddleware, getOrderById);

module.exports = router;
