const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
    addToCart,
    getCart,
    updateCartItem,
    removeCartItem,
    clearCart
} = require("../controllers/cartController");

// Add an item
router.post("/add", authMiddleware, addToCart);

// Get the logged-in user's cart
router.get("/", authMiddleware, getCart);

// Update a cart item's quantity
router.patch("/item/:itemId", authMiddleware, updateCartItem);

// Remove an item
router.delete("/item/:itemId", authMiddleware, removeCartItem);

// Clear entire cart
router.delete("/clear", authMiddleware, clearCart);

module.exports = router;
