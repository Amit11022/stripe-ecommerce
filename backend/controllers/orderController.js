const mongoose = require("mongoose");
const Order = require("../models/Order");
const Cart = require("../models/Cart");
const User = require("../models/User");
const { sendOrderConfirmationEmail, sendRefundConfirmationEmail } = require("../services/emailService");
const { buildInvoiceData, buildInvoiceHtml } = require("../services/invoiceService");

const getStripe = () => {
    const key = process.env.STRIPE_SECRET_KEY;
    if (key && key.startsWith("sk_") && !key.includes("your_stripe")) {
        return require("stripe")(key);
    }
    return null;
};

const getClientUrl = (req) => {
    const origin = req.headers?.origin;
    if (origin && (origin.startsWith("http://") || origin.startsWith("https://"))) {
        return origin.replace(/\/$/, "");
    }
    const forwardedHost = req.headers?.["x-forwarded-host"];
    if (forwardedHost) {
        const proto = req.headers?.["x-forwarded-proto"] || "https";
        return `${proto}://${forwardedHost}`.replace(/\/$/, "");
    }
    return (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
};

const defaultShippingAddress = (user, shipping_address) =>
    shipping_address || {
        name: user.name,
        street: "123 Main Street",
        city: "Bengaluru",
        state: "KA",
        postal_code: "560001",
        country: "IN"
    };

function calculateTotals(subtotal) {
    const tax_amount = Math.round(subtotal * 0.10);
    const shipping_amount = subtotal >= 999 ? 0 : 99;
    return {
        subtotal,
        tax_amount,
        shipping_amount,
        total_amount: subtotal + tax_amount + shipping_amount
    };
}

function buildStripeLineItems(orderItems, taxAmount, shippingAmount) {
    const lineItems = orderItems.map((item) => ({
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

    if (taxAmount > 0) {
        lineItems.push({
            price_data: {
                currency: "inr",
                product_data: { name: "Estimated Tax (10% GST)" },
                unit_amount: Math.round(taxAmount * 100)
            },
            quantity: 1
        });
    }

    if (shippingAmount > 0) {
        lineItems.push({
            price_data: {
                currency: "inr",
                product_data: { name: "Standard Shipping" },
                unit_amount: Math.round(shippingAmount * 100)
            },
            quantity: 1
        });
    }

    return lineItems;
}

async function findUserOrder(orderId, userId, { lean = false } = {}) {
    if (!mongoose.Types.ObjectId.isValid(orderId)) return null;
    const query = Order.findOne({ _id: orderId, user_id: userId });
    return lean ? query.lean() : query;
}

async function findOrderFromSession(session) {
    const orderId = session?.metadata?.order_id || session?.client_reference_id;
    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) return null;
    return Order.findById(orderId);
}

async function finalizePaidOrder(order, paymentIntentId = "") {
    order.payment_status = "paid";
    order.order_status = "confirmed";
    order.invoice_number = order.invoice_number || `INV-${order.order_number}`;
    if (paymentIntentId) {
        order.stripe_payment_intent_id = paymentIntentId;
    }

    if (!order.email_confirmation?.sent) {
        const user = await User.findById(order.user_id);
        if (user) {
            order.email_confirmation = await sendOrderConfirmationEmail(order, user);
        }
    }

    await order.save();
    await Cart.updateOne({ user_id: order.user_id }, { $set: { items: [] } });
    return order;
}

// GET STRIPE CONFIG STATUS
exports.getStripeConfig = async (req, res) => {
    const stripe = getStripe();
    return res.status(200).json({
        success: true,
        isConfigured: Boolean(stripe),
        publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || "",
        mode: stripe ? "live_stripe" : "simulator"
    });
};

// CREATE CHECKOUT SESSION / ORDER
exports.createCheckoutSession = async (req, res) => {
    try {
        const { shipping_address, use_demo_mode, simulate_failure } = req.body;
        const userId = req.user.userId;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        const cart = await Cart.findOne({ user_id: userId }).populate("items.product_id");
        if (!cart || !cart.items || cart.items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Your cart is empty. Add items before checking out."
            });
        }

        const orderItems = [];
        let rawSubtotal = 0;

        for (const item of cart.items) {
            const product = item.product_id;
            const variant = product?.variants.find((v) => v.sku === item.variant_sku);
            if (!product || !variant) continue;

            const unitPrice = Number(variant.price);
            const lineSubtotal = unitPrice * item.quantity;
            rawSubtotal += lineSubtotal;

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
            return res.status(400).json({ success: false, message: "No valid items found in cart." });
        }

        const totals = calculateTotals(rawSubtotal);
        const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
        const order_number = `ORD-${Date.now().toString(36).toUpperCase()}-${randomPart}`;
        const baseOrderFields = {
            order_number,
            invoice_number: `INV-${order_number}`,
            user_id: userId,
            items: orderItems,
            ...totals,
            discount_amount: 0,
            payment_method: "stripe",
            shipping_address: defaultShippingAddress(user, shipping_address)
        };

        if (simulate_failure) {
            const failedOrder = await Order.create({
                ...baseOrderFields,
                payment_status: "failed",
                order_status: "cancelled",
                failure_reason: "Card declined during test payment simulation.",
                stripe_session_id: `sim_fail_${Date.now()}_${randomPart}`
            });

            return res.status(200).json({
                success: false,
                isPaymentFailed: true,
                order: failedOrder,
                message: failedOrder.failure_reason
            });
        }

        const stripe = getStripe();
        const clientUrl = getClientUrl(req);

        if (stripe && !use_demo_mode) {
            const order = await Order.create({
                ...baseOrderFields,
                payment_status: "pending",
                order_status: "pending"
            });

            const session = await stripe.checkout.sessions.create({
                line_items: buildStripeLineItems(orderItems, totals.tax_amount, totals.shipping_amount),
                mode: "payment",
                success_url: `${clientUrl}/payment-success?session_id={CHECKOUT_SESSION_ID}&order_id=${order._id}`,
                cancel_url: `${clientUrl}/payment-failure?order_id=${order._id}&reason=cancelled`,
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

        const order = new Order({
            ...baseOrderFields,
            payment_status: "paid",
            order_status: "confirmed",
            stripe_session_id: `sim_${Date.now()}_${randomPart}`
        });
        await finalizePaidOrder(order);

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

// STRIPE WEBHOOK (SOURCE OF TRUTH)
exports.handleStripeWebhook = async (req, res) => {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    const stripe = getStripe();

    if (!stripe) {
        return res.status(503).json({
            success: false,
            message: "Stripe secret key is not configured."
        });
    }

    if (!webhookSecret || webhookSecret === "whsec_...") {
        return res.status(500).json({
            success: false,
            message: "STRIPE_WEBHOOK_SECRET is not configured on the server."
        });
    }

    let event;
    try {
        event = stripe.webhooks.constructEvent(
            req.body,
            req.headers["stripe-signature"],
            webhookSecret
        );
    } catch (err) {
        console.error("Webhook signature verification failed:", err.message);
        return res.status(400).json({ success: false, message: `Webhook Error: ${err.message}` });
    }

    try {
        const session = event.data?.object;

        if (event.type === "checkout.session.completed") {
            const order = await findOrderFromSession(session);
            if (order) {
                if (order.payment_status === "paid") {
                    return res.status(200).json({ received: true });
                }
                if (session.payment_status === "paid") {
                    await finalizePaidOrder(order, session.payment_intent || "");
                }
            }
        } else if (
            event.type === "checkout.session.expired" ||
            event.type === "checkout.session.async_payment_failed"
        ) {
            const order = await findOrderFromSession(session);
            if (order && order.payment_status === "pending") {
                order.payment_status = "failed";
                order.order_status = "cancelled";
                order.failure_reason =
                    event.type === "checkout.session.expired"
                        ? "Stripe checkout session expired."
                        : "Stripe async payment failed.";
                await order.save();
            }
        }

        return res.status(200).json({ received: true });
    } catch (dbError) {
        console.error("Webhook database update failed:", dbError);
        return res.status(500).json({
            success: false,
            message: "Database error while processing webhook."
        });
    }
};

// VERIFY STRIPE SESSION (FALLBACK)
exports.verifySession = async (req, res) => {
    try {
        const { session_id, order_id } = req.body;
        if (!order_id) {
            return res.status(400).json({ success: false, message: "Order ID is required." });
        }

        const order = await findUserOrder(order_id, req.user.userId);
        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found." });
        }

        if (order.payment_status === "paid") {
            return res.status(200).json({
                success: true,
                order,
                message: "Order already verified and confirmed."
            });
        }

        if (order.payment_status === "failed") {
            return res.status(400).json({
                success: false,
                paymentFailed: true,
                order,
                message: order.failure_reason || "Payment failed."
            });
        }

        const stripe = getStripe();
        let paymentIntentId = "";

        if (stripe && session_id && session_id.startsWith("cs_")) {
            const session = await stripe.checkout.sessions.retrieve(session_id);
            if (session.payment_status !== "paid") {
                order.payment_status = "failed";
                order.order_status = "cancelled";
                order.failure_reason = "Stripe checkout session was not paid.";
                await order.save();
                return res.status(400).json({
                    success: false,
                    paymentFailed: true,
                    order,
                    message: order.failure_reason
                });
            }
            paymentIntentId = session.payment_intent || "";
        }

        await finalizePaidOrder(order, paymentIntentId);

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

// MARK PENDING ORDER AS FAILED / CANCELLED
exports.markOrderFailed = async (req, res) => {
    try {
        const { order_id, reason } = req.body;
        if (!order_id) {
            return res.status(400).json({ success: false, message: "Order ID is required." });
        }

        const order = await findUserOrder(order_id, req.user.userId);
        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found." });
        }

        if (order.payment_status === "pending") {
            order.payment_status = "failed";
            order.order_status = "cancelled";
            order.failure_reason = reason || "Payment was cancelled before completion.";
            await order.save();
        }

        return res.status(200).json({ success: true, order });
    } catch (error) {
        console.error("Mark order failed error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to update payment failure state."
        });
    }
};

// GET ORDER INVOICE (JSON OR DOWNLOADABLE HTML)
exports.getOrderInvoice = async (req, res) => {
    try {
        const order = await findUserOrder(req.params.id, req.user.userId, { lean: true });
        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found." });
        }

        const user = await User.findById(req.user.userId).lean();
        const invoice = buildInvoiceData(order, user);

        if (req.query.format === "html") {
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            if (req.query.download === "1") {
                res.setHeader(
                    "Content-Disposition",
                    `attachment; filename="invoice-${invoice.invoice_number}.html"`
                );
            }
            return res.status(200).send(buildInvoiceHtml(invoice));
        }

        return res.status(200).json({ success: true, invoice });
    } catch (error) {
        console.error("Get order invoice error:", error);
        return res.status(500).json({ success: false, message: "Unable to generate invoice." });
    }
};

// RESEND ORDER / REFUND CONFIRMATION EMAIL
exports.resendOrderEmail = async (req, res) => {
    try {
        const order = await findUserOrder(req.params.id, req.user.userId);
        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found." });
        }

        const user = await User.findById(req.user.userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        order.email_confirmation =
            order.payment_status === "refunded"
                ? await sendRefundConfirmationEmail(order, user)
                : await sendOrderConfirmationEmail(order, user);
        await order.save();

        return res.status(200).json({
            success: true,
            email_confirmation: order.email_confirmation,
            message: `Confirmation email sent to ${order.email_confirmation.recipient}.`
        });
    } catch (error) {
        console.error("Resend email error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to send confirmation email."
        });
    }
};

// REQUEST REFUND FOR PAID ORDER
exports.requestRefund = async (req, res) => {
    try {
        const reason = String(req.body?.reason || "").trim() || "Customer requested refund";

        const order = await findUserOrder(req.params.id, req.user.userId);
        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found." });
        }

        if (order.payment_status === "refunded" || order.refund_status === "processed") {
            return res.status(400).json({
                success: false,
                message: "This order has already been refunded."
            });
        }

        if (order.payment_status !== "paid") {
            return res.status(400).json({
                success: false,
                message: "Only paid orders are eligible for a refund."
            });
        }

        const stripe = getStripe();
        let refundId = `sim_re_${Date.now()}`;

        if (stripe && order.stripe_payment_intent_id?.startsWith("pi_")) {
            const refund = await stripe.refunds.create({
                payment_intent: order.stripe_payment_intent_id,
                reason: "requested_by_customer",
                metadata: {
                    order_id: order._id.toString(),
                    order_number: order.order_number,
                    customer_reason: reason.slice(0, 450)
                }
            });
            refundId = refund.id;
        }

        const now = new Date();
        order.payment_status = "refunded";
        order.order_status = "cancelled";
        order.refund_status = "processed";
        order.refund_reason = reason;
        order.refund_amount = order.total_amount;
        order.stripe_refund_id = refundId;
        order.refund_requested_at = now;
        order.refunded_at = now;

        const user = await User.findById(req.user.userId);
        if (user) {
            order.email_confirmation = await sendRefundConfirmationEmail(order, user);
        }
        await order.save();

        return res.status(200).json({
            success: true,
            order,
            message: `Refund of ₹${order.refund_amount} processed successfully.`
        });
    } catch (error) {
        console.error("Refund request error:", error);
        return res.status(500).json({
            success: false,
            message: error.message || "Unable to process refund request."
        });
    }
};

// GET ALL ORDERS FOR LOGGED-IN USER
exports.getUserOrders = async (req, res) => {
    try {
        const orders = await Order.find({ user_id: req.user.userId })
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json({ success: true, count: orders.length, orders });
    } catch (error) {
        console.error("Get user orders error:", error);
        return res.status(500).json({ success: false, message: "Unable to retrieve orders." });
    }
};

// GET SINGLE ORDER DETAILS
exports.getOrderById = async (req, res) => {
    try {
        const order = await findUserOrder(req.params.id, req.user.userId, { lean: true });
        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found." });
        }
        return res.status(200).json({ success: true, order });
    } catch (error) {
        console.error("Get order by ID error:", error);
        return res.status(500).json({ success: false, message: "Unable to retrieve order details." });
    }
};
