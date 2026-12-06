const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const { handleStripeWebhook } = require("./controllers/orderController");

let connectPromise = null;

async function connectDB() {
    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
        throw new Error("MONGO_URI and JWT_SECRET must be configured.");
    }

    if (!connectPromise) {
        connectPromise = mongoose
            .connect(process.env.MONGO_URI, {
                serverSelectionTimeoutMS: 5000
            })
            .catch((err) => {
                connectPromise = null;
                throw err;
            });
    }

    await connectPromise;
    return mongoose.connection;
}

const ensureDB = async (req, res, next) => {
    try {
        await connectDB();
        return next();
    } catch (error) {
        console.error("Database connection error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Database connection failed. Verify MONGO_URI configuration."
        });
    }
};

const app = express();

app.use(cors());

// Stripe webhook requires the raw request body for signature verification
app.post(
    "/api/orders/webhook",
    express.raw({ type: "application/json" }),
    ensureDB,
    handleStripeWebhook
);

app.use(express.json());

// Health checks (do not require DB)
app.get(["/", "/api", "/api/health"], (req, res) => {
    res.status(200).json({
        success: true,
        message: "E-commerce API is running."
    });
});

// API routes
app.use("/api/auth", ensureDB, require("./routes/authRoutes"));
app.use("/api/products", ensureDB, require("./routes/productRoutes"));
app.use("/api/cart", ensureDB, require("./routes/cartRoutes"));
app.use("/api/orders", ensureDB, require("./routes/orderRoutes"));

module.exports = { app, connectDB };
