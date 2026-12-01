const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const User = require("../models/User");

// Initialize Stripe if key is present
const getStripe = () => {
    const key = process.env.STRIPE_SECRET_KEY;
    if (key && key.startsWith("sk_") && !key.includes("your_stripe")) {
        return require("stripe")(key);
    }
    return null;
};

// ========================================
// GET STRIPE CONFIG STATUS
// ========================================
exports.getStripeConfig = async (req, res) => {
    const stripe = getStripe();
    return res.status(200).json({
        success: true,
        isConfigured: Boolean(stripe),
        publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || "",
        mode: stripe ? "live_stripe" : "simulator"
    });
};

// ========================================
// CREATE CHECKOUT SESSION / ORDER
// ========================================
exports.createCheckoutSession = async (req, res) => {
    try {
        const { shipping_address, use_demo_mode } = req.body;
        const userId = req.user.userId;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        // Fetch user's cart populated with products
        const cart = await Cart.findOne({ user_id: userId }).populate("items.product_id");

        if (!cart || !cart.items || cart.items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Your cart is empty. Add items before checking out."
            });
        }

        // Build valid order items list
        const orderItems = [];
        let subtotal = 0;

        for (const item of cart.items) {
            const product = item.product_id;
            if (!product) continue;

            const variant = product.variants.find(v => v.sku === item.variant_sku);
            if (!variant) continue;

            const unitPrice = Number(variant.price);
            const lineSubtotal = unitPrice * item.quantity;
            subtotal += lineSubtotal;

            orderItems.push({
                product_id: product._id,
                product_name: product.name,
                variant_sku: variant.sku,
                color: variant.color,
                quantity: item.quantity,
                unit_price: unitPrice,
                subtotal: lineSubtotal
            });
        }

        if (orderItems.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid items found in cart."
            });
        }

        // Calculate tax and shipping
        const tax_amount = Math.round(subtotal * 0.10); // 10% standard tax
        const shipping_amount = subtotal >= 999 ? 0 : 99; // Free shipping over ₹999
        const total_amount = subtotal + tax_amount + shipping_amount;

        // Generate unique order number
        const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
        const order_number = `ORD-${Date.now().toString(36).toUpperCase()}-${randomPart}`;

        const stripe = getStripe();
        const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";

        // Check if real Stripe checkout should be used
        if (stripe && !use_demo_mode) {
            // Create pending order
            const order = new Order({
                order_number,
                user_id: userId,
                items: orderItems,
                subtotal,
                tax_amount,
                shipping_amount,
                discount_amount: 0,
                total_amount,
                payment_status: "pending",
                payment_method: "stripe",
                order_status: "pending",
                shipping_address: shipping_address || {
                    name: user.name,
                    street: "123 Main Street",
                    city: "Bengaluru",
                    state: "KA",
                    postal_code: "560001",
                    country: "IN"
                }
            });

            await order.save();

            // Prepare Stripe line items
            const stripeLineItems = orderItems.map(item => ({
                price_data: {
                    currency: "inr",
                    product_data: {
                        name: `${item.product_name} (${item.color})`,
                        description: `Variant: ${item.variant_sku}`
                    },
                    unit_amount: Math.round(item.unit_price * 100)
                },
                quantity: item.quantity
            }));

            // Add shipping as line item if applicable
            if (shipping_amount > 0) {
                stripeLineItems.push({
                    price_data: {
                        currency: "inr",
                        product_data: {
                            name: "Standard Shipping"
                        },
                        unit_amount: Math.round(shipping_amount * 100)
                    },
                    quantity: 1
                });
            }

            const session = await stripe.checkout.sessions.create({
                line_items: stripeLineItems,
                mode: "payment",
                success_url: `${clientUrl}?payment_status=success&session_id={CHECKOUT_SESSION_ID}&order_id=${order._id}`,
                cancel_url: `${clientUrl}?payment_status=cancel&order_id=${order._id}`,
                customer_email: user.email,
                client_reference_id: order._id.toString(),
                metadata: {
                    order_id: order._id.toString(),
                    order_number: order.order_number
                }
            });

            order.stripe_session_id = session.id;
            await order.save();

            return res.status(200).json({
                success: true,
                isStripeRedirect: true,
                sessionId: session.id,
                url: session.url,
                order
            });
        }

        // Test / Demo Checkout Mode:
        // Automatically creates confirmed paid order and empties cart
        const order = new Order({
            order_number,
            user_id: userId,
            items: orderItems,
            subtotal,
            tax_amount,
            shipping_amount,
            discount_amount: 0,
            total_amount,
            payment_status: "paid",
            payment_method: "stripe",
            order_status: "confirmed",
            stripe_session_id: `sim_${Date.now()}_${randomPart}`,
            shipping_address: shipping_address || {
                name: user.name,
                street: "123 Main Street",
                city: "Bengaluru",
                state: "KA",
                postal_code: "560001",
                country: "IN"
            }
        });

        await order.save();

        // Empty cart
        cart.items = [];
        await cart.save();

        return res.status(201).json({
            success: true,
            isStripeRedirect: false,
            isDemo: true,
            order,
            message: "Payment processed successfully! Your order has been placed."
        });

    } catch (error) {
        console.error("Create checkout session error:", error);
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to create checkout session."
        });
    }
};

// ========================================
// VERIFY STRIPE SESSION
// ========================================
exports.verifySession = async (req, res) => {
    try {
        const { session_id, order_id } = req.body;

        if (!order_id) {
            return res.status(400).json({ success: false, message: "Order ID is required." });
        }

        const order = await Order.findOne({
            _id: order_id,
            user_id: req.user.userId
        });

        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found." });
        }

        const stripe = getStripe();

        if (stripe && session_id && session_id.startsWith("cs_")) {
            const session = await stripe.checkout.sessions.retrieve(session_id);
            if (session.payment_status === "paid") {
                order.payment_status = "paid";
                order.order_status = "confirmed";
                order.stripe_payment_intent_id = session.payment_intent || "";
                await order.save();
            }
        } else {
            // Simulator or already paid
            order.payment_status = "paid";
            order.order_status = "confirmed";
            await order.save();
        }

        // Clear cart for the user
        const cart = await Cart.findOne({ user_id: req.user.userId });
        if (cart) {
            cart.items = [];
            await cart.save();
        }

        return res.status(200).json({
            success: true,
            order,
            message: "Order verified and confirmed successfully."
        });

    } catch (error) {
        console.error("Verify session error:", error);
        return res.status(500).json({
            success: false,
            message: error.message || "Unable to verify order payment."
        });
    }
};

// ========================================
// GET ALL ORDERS FOR LOGGED-IN USER
// ========================================
exports.getUserOrders = async (req, res) => {
    try {
        const orders = await Order.find({ user_id: req.user.userId })
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({
            success: true,
            count: orders.length,
            orders
        });

    } catch (error) {
        console.error("Get user orders error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to retrieve orders."
        });
    }
};

// ========================================
// GET SINGLE ORDER DETAILS
// ========================================
exports.getOrderById = async (req, res) => {
    try {
        const { id } = req.params;

        const order = await Order.findOne({
            _id: id,
            user_id: req.user.userId
        }).lean();

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        return res.status(200).json({
            success: true,
            order
        });

    } catch (error) {
        console.error("Get order by ID error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to retrieve order details."
        });
    }
};
