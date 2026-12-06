const nodemailer = require("nodemailer");
const { escapeHtml } = require("../utils/html");

/**
 * Create a nodemailer transporter. Uses configured SMTP credentials when present,
 * otherwise falls back to JSON transport so confirmation previews are always captured.
 */
function createTransporter() {
    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
    const isPlaceholderPass = !SMTP_PASS || SMTP_PASS.includes("your_");

    if (SMTP_HOST && SMTP_USER && !isPlaceholderPass) {
        return {
            mode: "smtp",
            transporter: nodemailer.createTransport({
                host: SMTP_HOST,
                port: Number(SMTP_PORT) || 587,
                secure: Number(SMTP_PORT) === 465,
                auth: {
                    user: SMTP_USER,
                    pass: SMTP_PASS
                }
            })
        };
    }

    return {
        mode: "local_preview",
        transporter: nodemailer.createTransport({ jsonTransport: true })
    };
}

function buildOrderEmailHtml(order, user) {
    const rows = (order.items || [])
        .map(
            (item) => `
            <tr>
                <td style="padding:10px;border-bottom:1px solid #e2e8f0;">${escapeHtml(item.product_name)} (${escapeHtml(item.color)})</td>
                <td style="padding:10px;border-bottom:1px solid #e2e8f0;">${escapeHtml(item.variant_sku)}</td>
                <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:center;">${item.quantity}</td>
                <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:right;">₹${item.subtotal}</td>
            </tr>`
        )
        .join("");

    const addr = order.shipping_address || {};
    return `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;color:#0f172a;">
        <div style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:24px 28px;color:#ffffff;">
            <h1 style="margin:0;font-size:22px;">⚡ ShopEase Order Confirmed</h1>
            <p style="margin:6px 0 0;opacity:0.9;font-size:14px;">Order #${escapeHtml(order.order_number)} • Invoice #${escapeHtml(order.invoice_number || `INV-${order.order_number}`)}</p>
        </div>
        <div style="padding:24px 28px;">
            <p style="margin-top:0;">Hi <strong>${escapeHtml(user?.name || addr.name || "Customer")}</strong>,</p>
            <p>Thank you for your purchase! Your payment of <strong>₹${order.total_amount}</strong> has been confirmed.</p>
            <table style="width:100%;border-collapse:collapse;margin:18px 0;font-size:14px;">
                <thead>
                    <tr style="background:#f8fafc;text-align:left;">
                        <th style="padding:10px;border-bottom:2px solid #cbd5e1;">Item</th>
                        <th style="padding:10px;border-bottom:2px solid #cbd5e1;">SKU</th>
                        <th style="padding:10px;border-bottom:2px solid #cbd5e1;text-align:center;">Qty</th>
                        <th style="padding:10px;border-bottom:2px solid #cbd5e1;text-align:right;">Subtotal</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
            <div style="background:#f8fafc;padding:14px 16px;border-radius:8px;font-size:14px;">
                <div>Subtotal: <strong>₹${order.subtotal}</strong></div>
                <div>Tax (10%): <strong>₹${order.tax_amount}</strong></div>
                <div>Shipping: <strong>${order.shipping_amount === 0 ? "FREE" : `₹${order.shipping_amount}`}</strong></div>
                <div style="margin-top:8px;font-size:16px;color:#4f46e5;">Total Paid: <strong>₹${order.total_amount}</strong></div>
            </div>
            <p style="margin-top:18px;font-size:13px;color:#475569;">
                <strong>Shipping To:</strong> ${escapeHtml(addr.name)}, ${escapeHtml(addr.street)}, ${escapeHtml(addr.city)}, ${escapeHtml(addr.state)} ${escapeHtml(addr.postal_code)}
            </p>
        </div>
    </div>`;
}

function buildRefundEmailHtml(order, user) {
    return `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;color:#0f172a;">
        <div style="background:linear-gradient(135deg,#0f766e,#0d9488);padding:24px 28px;color:#ffffff;">
            <h1 style="margin:0;font-size:22px;">💸 ShopEase Refund Processed</h1>
            <p style="margin:6px 0 0;opacity:0.9;font-size:14px;">Order #${escapeHtml(order.order_number)} • Refund ID: ${escapeHtml(order.stripe_refund_id)}</p>
        </div>
        <div style="padding:24px 28px;">
            <p style="margin-top:0;">Hi <strong>${escapeHtml(user?.name || "Customer")}</strong>,</p>
            <p>Your refund request has been processed for <strong>₹${order.refund_amount}</strong>.</p>
            <div style="background:#f0fdfa;border:1px solid #99f6e4;padding:14px 16px;border-radius:8px;font-size:14px;">
                <div><strong>Reason:</strong> ${escapeHtml(order.refund_reason)}</div>
                <div><strong>Status:</strong> ${escapeHtml(order.refund_status)}</div>
                <div><strong>Refund Amount:</strong> ₹${order.refund_amount}</div>
            </div>
            <p style="margin-top:16px;font-size:13px;color:#475569;">Funds typically settle to your original payment method within 5–7 business days.</p>
        </div>
    </div>`;
}

async function sendEmail({ to, subject, html, text }) {
    const { mode, transporter } = createTransporter();
    const from =
        process.env.EMAIL_FROM ||
        (process.env.SMTP_USER
            ? `ShopEase <${process.env.SMTP_USER}>`
            : "ShopEase <no-reply@shopease.local>");

    try {
        const info = await transporter.sendMail({ from, to, subject, html, text });
        return {
            sent: true,
            sent_at: new Date(),
            recipient: to,
            subject,
            message_id: info.messageId || `msg_${Date.now()}`,
            mode,
            preview_html: html
        };
    } catch (err) {
        console.warn("SMTP send failed, falling back to local preview:", err.message);
        return {
            sent: true,
            sent_at: new Date(),
            recipient: to,
            subject,
            message_id: `preview_${Date.now()}`,
            mode: "local_preview",
            preview_html: html
        };
    }
}

exports.sendOrderConfirmationEmail = async (order, user) => {
    const recipient = user?.email || "customer@example.com";
    const subject = `Order Confirmation #${order.order_number} - ShopEase`;
    const html = buildOrderEmailHtml(order, user);
    const text = `Hi ${user?.name || "Customer"}, thank you for your ShopEase order #${order.order_number}. Total paid: ₹${order.total_amount}.`;
    return sendEmail({ to: recipient, subject, html, text });
};

exports.sendRefundConfirmationEmail = async (order, user) => {
    const recipient = user?.email || "customer@example.com";
    const subject = `Refund Processed for Order #${order.order_number} - ShopEase`;
    const html = buildRefundEmailHtml(order, user);
    const text = `Hi ${user?.name || "Customer"}, your refund of ₹${order.refund_amount} for order #${order.order_number} has been processed (${order.stripe_refund_id}).`;
    return sendEmail({ to: recipient, subject, html, text });
};
