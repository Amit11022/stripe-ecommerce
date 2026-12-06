import api from "../api/axios";

// Check Stripe config & status
export const getStripeConfig = async () => {
    const response = await api.get("/orders/config");
    return response.data;
};

// Create a checkout session, demo order, or simulated failure
export const createCheckoutSession = async (
    shippingAddress,
    useDemoMode = false,
    simulateFailure = false
) => {
    const response = await api.post("/orders/checkout", {
        shipping_address: shippingAddress,
        use_demo_mode: useDemoMode,
        simulate_failure: simulateFailure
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

// Mark a pending order as failed / cancelled
export const markOrderFailed = async (orderId, reason) => {
    const response = await api.post("/orders/fail", {
        order_id: orderId,
        reason
    });
    return response.data;
};

// Get all orders for the current user
export const getUserOrders = async () => {
    const response = await api.get("/orders");
    return response.data.orders || [];
};

// Get structured invoice JSON
export const getOrderInvoice = async (orderId) => {
    const response = await api.get(`/orders/${orderId}/invoice`);
    return response.data.invoice;
};

// Download HTML invoice using authenticated axios request
export const downloadOrderInvoiceHtml = async (orderId, invoiceNumber) => {
    const response = await api.get(`/orders/${orderId}/invoice`, {
        params: { format: "html", download: "1" },
        responseType: "blob"
    });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: "text/html" }));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `invoice-${invoiceNumber || orderId}.html`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
};

// Resend confirmation email
export const resendOrderEmail = async (orderId) => {
    const response = await api.post(`/orders/${orderId}/resend-email`);
    return response.data;
};

// Request a refund for a paid order
export const requestOrderRefund = async (orderId, reason) => {
    const response = await api.post(`/orders/${orderId}/refund`, { reason });
    return response.data;
};
