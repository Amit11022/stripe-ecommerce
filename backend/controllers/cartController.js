const Cart = require("../models/Cart");
const Product = require("../models/Product");

// ========================================
// ADD ITEM TO CART
// ========================================
exports.addToCart = async (req, res) => {
    try {
        const { product_id, variant_sku, quantity } = req.body;

        if (!product_id || !variant_sku) {
            return res.status(400).json({
                success: false,
                message: "Product ID and variant SKU are required."
            });
        }

        if (!/^[0-9a-fA-F]{24}$/.test(product_id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID."
            });
        }

        const qty = quantity === undefined ? 1 : quantity;

        if (!Number.isInteger(qty) || qty < 1) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a positive integer."
            });
        }

        const product = await Product.findById(product_id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        const variant = product.variants.find(
            item => item.sku === variant_sku
        );

        if (!variant) {
            return res.status(404).json({
                success: false,
                message: "Product variant not found."
            });
        }

        let cart = await Cart.findOne({
            user_id: req.user.userId
        });

        let isNewCart = false;

        if (!cart) {
            cart = new Cart({
                user_id: req.user.userId,
                items: []
            });

            isNewCart = true;
        }

        const existingItem = cart.items.find(
            item =>
                item.product_id.toString() === product._id.toString() &&
                item.variant_sku === variant_sku
        );

        const newQuantity = existingItem
            ? existingItem.quantity + qty
            : qty;

        if (newQuantity > variant.stock_qty) {
            return res.status(400).json({
                success: false,
                message: "Requested quantity exceeds available stock."
            });
        }

        if (existingItem) {
            existingItem.quantity = newQuantity;
        } else {
            cart.items.push({
                product_id: product._id,
                variant_sku,
                quantity: qty
            });
        }

        await cart.save();

        return res.status(isNewCart ? 201 : 200).json({
            success: true,
            message: "Item added to cart successfully.",
            cart
        });

    } catch (error) {
        console.error("Add to cart error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to add item to cart."
        });
    }
};


// ========================================
// GET LOGGED-IN USER'S CART
// ========================================
exports.getCart = async (req, res) => {
    try {
        const cart = await Cart.findOne({
            user_id: req.user.userId
        }).populate({
            path: "items.product_id",
            select: "name slug base_price variants image_url category"
        });

        if (!cart) {
            return res.status(200).json({
                success: true,
                items: [],
                total: 0
            });
        }

        let total = 0;

        const items = cart.items
            .map(item => {
                const product = item.product_id;

                // Skip items whose products no longer exist
                if (!product) {
                    return null;
                }

                const variant = product.variants.find(
                    v => v.sku === item.variant_sku
                );

                // Skip items whose variants no longer exist
                if (!variant) {
                    return null;
                }

                const price = Number(variant.price);
                const subtotal = price * item.quantity;

                total += subtotal;

                return {
                    cart_item_id: item._id,
                    product_id: product._id,
                    name: product.name,
                    slug: product.slug,
                    image_url: variant.image_url || product.image_url || "",
                    category: product.category || "General",
                    variant_sku: variant.sku,
                    color: variant.color,
                    price,
                    quantity: item.quantity,
                    stock_qty: variant.stock_qty,
                    subtotal
                };
            })
            .filter(Boolean);

        return res.status(200).json({
            success: true,
            items,
            total
        });

    } catch (error) {
        console.error("Get cart error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve cart."
        });
    }
};


// ========================================
// UPDATE CART ITEM QUANTITY
// ========================================
exports.updateCartItem = async (req, res) => {
    try {
        const { quantity } = req.body;
        const { itemId } = req.params;

        if (!Number.isInteger(quantity) || quantity < 1) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a positive integer."
            });
        }

        if (!/^[0-9a-fA-F]{24}$/.test(itemId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid cart item ID."
            });
        }

        const cart = await Cart.findOne({
            user_id: req.user.userId
        });

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: "Cart not found."
            });
        }

        const item = cart.items.id(itemId);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Cart item not found."
            });
        }

        const product = await Product.findById(item.product_id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        const variant = product.variants.find(
            v => v.sku === item.variant_sku
        );

        if (!variant) {
            return res.status(404).json({
                success: false,
                message: "Product variant not found."
            });
        }

        if (quantity > variant.stock_qty) {
            return res.status(400).json({
                success: false,
                message: "Requested quantity exceeds available stock."
            });
        }

        item.quantity = quantity;

        await cart.save();

        return res.status(200).json({
            success: true,
            message: "Cart quantity updated successfully."
        });

    } catch (error) {
        console.error("Update cart error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to update cart item."
        });
    }
};


// ========================================
// REMOVE ITEM FROM CART
// ========================================
exports.removeCartItem = async (req, res) => {
    try {
        const { itemId } = req.params;

        if (!/^[0-9a-fA-F]{24}$/.test(itemId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid cart item ID."
            });
        }

        const cart = await Cart.findOne({
            user_id: req.user.userId
        });

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: "Cart not found."
            });
        }

        const item = cart.items.id(itemId);

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Cart item not found."
            });
        }

        item.deleteOne();

        await cart.save();

        return res.status(200).json({
            success: true,
            message: "Item removed from cart successfully."
        });

    } catch (error) {
        console.error("Remove cart item error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to remove cart item."
        });
    }
};


// ========================================
// CLEAR ENTIRE CART
// ========================================
exports.clearCart = async (req, res) => {
    try {
        const cart = await Cart.findOne({
            user_id: req.user.userId
        });

        if (cart) {
            cart.items = [];
            await cart.save();
        }

        return res.status(200).json({
            success: true,
            message: "Cart cleared successfully."
        });

    } catch (error) {
        console.error("Clear cart error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to clear cart."
        });
    }
};
