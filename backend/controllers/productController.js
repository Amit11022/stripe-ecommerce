const Product = require("../models/Product");

// GET ALL PRODUCTS
exports.getProducts = async (req, res) => {
    try {
        const products = await Product.find().lean();

        return res.status(200).json({
            success: true,
            count: products.length,
            products
        });

    } catch (error) {
        console.error("Product error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch products."
        });
    }
};