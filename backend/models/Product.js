const mongoose = require("mongoose");

// Product Variant Schema
const variantSchema = new mongoose.Schema(
    {
        sku: {
            type: String,
            required: true,
            trim: true,
            unique: true
        },

        color: {
            type: String,
            required: true,
            trim: true
        },

        price: {
            type: Number,
            required: true,
            min: 0
        },

        stock_qty: {
            type: Number,
            required: true,
            default: 0,
            min: 0,
            validate: {
                validator: Number.isInteger,
                message: "Stock quantity must be an integer."
            }
        },

        image_url: {
            type: String,
            default: ""
        }
    },
    { _id: true }
);

// Product Schema
const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        slug: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        description: {
            type: String,
            default: "",
            trim: true
        },

        category: {
            type: String,
            default: "General",
            trim: true
        },

        image_url: {
            type: String,
            default: ""
        },

        rating: {
            type: Number,
            default: 4.8,
            min: 0,
            max: 5
        },

        reviews_count: {
            type: Number,
            default: 0,
            min: 0
        },

        base_price: {
            type: Number,
            required: true,
            min: 0
        },

        variants: {
            type: [variantSchema],
            default: []
        }
    },
    {
        timestamps: true
    }
);

// Export Product Model
module.exports = mongoose.model("Product", productSchema);