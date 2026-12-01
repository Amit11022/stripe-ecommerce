import api from "../api/axios";

// Check Stripe config & status
export const getStripeConfig = async () => {
    const response = await api.get("/orders/config");
    return response.data;
};

// Create a checkout session or demo order
export const createCheckoutSession = async (shippingAddress, useDemoMode = false) => {
    const response = await api.post("/orders/checkout", {
        shipping_address: shippingAddress,
        use_demo_mode: useDemoMode
    });
    return response.data;
};

// Verify session or payment
export const verifySession = async (sessionId, orderId) => {
    const response = await api.post("/orders/verify", {
        session_id: sessionId,
        order_id: orderId
    });
    return response.data;
};

// Get all orders for the current user
export const getUserOrders = async () => {
    const response = await api.get("/orders");
    return response.data.orders || [];
};

// Get details for a specific order
export const getOrderById = async (orderId) => {
    const response = await api.get(`/orders/${orderId}`);
    return response.data.order;
};
