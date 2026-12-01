const mongoose = require("mongoose");

// Address Schema (embedded inside User)
const addressSchema = new mongoose.Schema(
    {
        street: {
            type: String,
            trim: true,
            required: true
        },
        city: {
            type: String,
            trim: true,
            required: true
        },
        state: {
            type: String,
            trim: true,
            required: true
        },
        postalCode: {
            type: String,
            trim: true,
            required: true
        },
        country: {
            type: String,
            trim: true,
            required: true
        }
    },
    { _id: true }
);

// User Schema
const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password_hash: {
            type: String,
            required: true,
            select: false
        },

        addresses: {
            type: [addressSchema],
            default: []
        }
    },
    {
        timestamps: true
    }
);

// Export User Model
module.exports = mongoose.model("User", userSchema);