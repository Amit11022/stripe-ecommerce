const mongoose = require("mongoose");

// Order Item Schema
const orderItemSchema = new mongoose.Schema(
    {
        product_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true
        },

        product_name: {
            type: String,
            required: true,
            trim: true
        },

        variant_sku: {
            type: String,
            required: true,
            trim: true
        },

        color: {
            type: String,
            required: true,
            trim: true
        },

        quantity: {
            type: Number,
            required: true,
            min: 1,
            validate: {
                validator: Number.isInteger,
                message: "Quantity must be an integer."
            }
        },

        unit_price: {
            type: Number,
            required: true,
            min: 0
        },

        subtotal: {
            type: Number,
            required: true,
            min: 0
        }
    },
    { _id: true }
);

// Order Schema
const orderSchema = new mongoose.Schema(
    {
        order_number: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        user_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        items: {
            type: [orderItemSchema],
            required: true,
            validate: {
                validator: function (items) {
                    return items.length > 0;
                },
                message: "An order must contain at least one item."
            }
        },

        subtotal: {
            type: Number,
            required: true,
            min: 0
        },

        tax_amount: {
            type: Number,
            default: 0,
            min: 0
        },

        shipping_amount: {
            type: Number,
            default: 0,
            min: 0
        },

        discount_amount: {
            type: Number,
            default: 0,
            min: 0
        },

        total_amount: {
            type: Number,
            required: true,
            min: 0
        },

        payment_status: {
            type: String,
            enum: [
                "pending",
                "paid",
                "failed",
                "refunded"
            ],
            default: "pending"
        },

        payment_method: {
            type: String,
            enum: [
                "cod",
                "card",
                "stripe",
                "upi",
                "netbanking",
                "other"
            ],
            default: "stripe"
        },

        stripe_session_id: {
            type: String,
            default: ""
        },

        stripe_payment_intent_id: {
            type: String,
            default: ""
        },

        shipping_address: {
            name: { type: String, default: "" },
            street: { type: String, default: "" },
            city: { type: String, default: "" },
            state: { type: String, default: "" },
            postal_code: { type: String, default: "" },
            country: { type: String, default: "IN" }
        },

        order_status: {
            type: String,
            enum: [
                "pending",
                "confirmed",
                "processing",
                "shipped",
                "delivered",
                "cancelled"
            ],
            default: "pending"
        },

        invoice_number: {
            type: String,
            default: ""
        },

        failure_reason: {
            type: String,
            default: ""
        },

        email_confirmation: {
            sent: { type: Boolean, default: false },
            sent_at: { type: Date, default: null },
            recipient: { type: String, default: "" },
            subject: { type: String, default: "" },
            message_id: { type: String, default: "" },
            mode: { type: String, default: "" },
            preview_html: { type: String, default: "" }
        },

        refund_status: {
            type: String,
            enum: ["none", "requested", "approved", "processed", "rejected"],
            default: "none"
        },

        refund_reason: {
            type: String,
            default: ""
        },

        refund_amount: {
            type: Number,
            default: 0,
            min: 0
        },

        stripe_refund_id: {
            type: String,
            default: ""
        },

        refund_requested_at: {
            type: Date,
            default: null
        },

        refunded_at: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// Export Order Model
module.exports = mongoose.model("Order", orderSchema);
