import api from "../api/axios";

// Fetch current user's cart
export const getCart = async () => {
    const response = await api.get("/cart");
    return response.data;
};

// Add an item to the user's cart
export const addToCart = async (productId, variantSku, quantity = 1) => {
    const response = await api.post("/cart/add", {
        product_id: productId,
        variant_sku: variantSku,
        quantity: Number(quantity)
    });
    return response.data;
};

// Update cart item quantity
export const updateCartItem = async (cartItemId, quantity) => {
    const response = await api.patch(`/cart/item/${cartItemId}`, {
        quantity: Number(quantity)
    });
    return response.data;
};

// Remove a specific cart item
export const removeCartItem = async (cartItemId) => {
    const response = await api.delete(`/cart/item/${cartItemId}`);
    return response.data;
};

// Clear all items in cart
export const clearCart = async () => {
    const response = await api.delete("/cart/clear");
    return response.data;
};