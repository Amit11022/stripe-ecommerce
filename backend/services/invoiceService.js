const { escapeHtml } = require("../utils/html");

/**
 * Build structured invoice payload from an Order and User document.
 */
exports.buildInvoiceData = (order, user) => {
    const invoiceNumber = order.invoice_number || `INV-${order.order_number}`;
    return {
        invoice_number: invoiceNumber,
        issued_at: order.createdAt || new Date(),
        order_id: order._id,
        order_number: order.order_number,
        payment_status: order.payment_status,
        payment_method: order.payment_method,
        order_status: order.order_status,
        stripe_session_id: order.stripe_session_id || "",
        stripe_payment_intent_id: order.stripe_payment_intent_id || "",
        refund_status: order.refund_status || "none",
        refund_amount: order.refund_amount || 0,
        refund_reason: order.refund_reason || "",
        stripe_refund_id: order.stripe_refund_id || "",
        seller: {
            name: "ShopEase Commerce Pvt. Ltd.",
            gstin: "29AABCS1429B1Z5",
            address: "100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038, India",
            email: "billing@shopease.io"
        },
        customer: {
            name: order.shipping_address?.name || user?.name || "Customer",
            email: user?.email || "",
            address: order.shipping_address || {}
        },
        items: (order.items || []).map((item) => ({
            product_name: item.product_name,
            variant_sku: item.variant_sku,
            color: item.color,
            quantity: item.quantity,
            unit_price: item.unit_price,
            subtotal: item.subtotal
        })),
        subtotal: order.subtotal,
        tax_amount: order.tax_amount,
        shipping_amount: order.shipping_amount,
        discount_amount: order.discount_amount || 0,
        total_amount: order.total_amount,
        currency: "INR"
    };
};

/**
 * Render a standalone printable/downloadable HTML invoice document.
 */
exports.buildInvoiceHtml = (invoice) => {
    const addr = invoice.customer.address || {};
    const issuedDate = new Date(invoice.issued_at).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

    const itemRows = invoice.items
        .map(
            (item, idx) => `
            <tr>
                <td>${idx + 1}</td>
                <td><strong>${escapeHtml(item.product_name)}</strong><br><small style="color:#64748b;">${escapeHtml(item.color)} • SKU: ${escapeHtml(item.variant_sku)}</small></td>
                <td style="text-align:center;">${item.quantity}</td>
                <td style="text-align:right;">₹${item.unit_price}</td>
                <td style="text-align:right;">₹${item.subtotal}</td>
            </tr>`
        )
        .join("");

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Invoice ${escapeHtml(invoice.invoice_number)}</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #f8fafc; }
  .sheet { max-width: 820px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 36px; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 24px; }
  .brand { font-size: 24px; font-weight: 800; color: #4f46e5; }
  .meta { text-align: right; font-size: 13px; color: #475569; }
  .grid { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 24px; font-size: 13px; }
  .box h4 { margin: 0 0 6px; font-size: 12px; text-transform: uppercase; color: #64748b; }
  table { width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px; }
  th { background: #f1f5f9; text-align: left; padding: 10px; border-bottom: 2px solid #cbd5e1; font-size: 12px; text-transform: uppercase; color: #475569; }
  td { padding: 12px 10px; border-bottom: 1px solid #e2e8f0; }
  .totals { width: 280px; margin-left: auto; font-size: 14px; }
  .totals-row { display: flex; justify-content: space-between; padding: 6px 0; }
  .totals-grand { border-top: 2px solid #0f172a; margin-top: 8px; padding-top: 10px; font-weight: 800; font-size: 16px; color: #4f46e5; }
  .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; text-transform: uppercase; background: #dcfce7; color: #166534; }
  .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; text-align: center; }
</style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <div class="brand">⚡ ${escapeHtml(invoice.seller.name)}</div>
        <div style="font-size:12px;color:#64748b;margin-top:4px;">GSTIN: ${escapeHtml(invoice.seller.gstin)}<br>${escapeHtml(invoice.seller.address)}</div>
      </div>
      <div class="meta">
        <div style="font-size:18px;font-weight:700;color:#0f172a;">TAX INVOICE</div>
        <div><strong>Invoice #:</strong> ${escapeHtml(invoice.invoice_number)}</div>
        <div><strong>Order #:</strong> ${escapeHtml(invoice.order_number)}</div>
        <div><strong>Date:</strong> ${escapeHtml(issuedDate)}</div>
        <div style="margin-top:6px;"><span class="badge">${escapeHtml(invoice.payment_status)}</span></div>
      </div>
    </div>
    <div class="grid">
      <div class="box">
        <h4>Billed &amp; Shipped To</h4>
        <div><strong>${escapeHtml(invoice.customer.name)}</strong></div>
        ${invoice.customer.email ? `<div>${escapeHtml(invoice.customer.email)}</div>` : ""}
        <div>${escapeHtml(addr.street)}</div>
        <div>${escapeHtml(addr.city)}, ${escapeHtml(addr.state)} ${escapeHtml(addr.postal_code)} (${escapeHtml(addr.country || "IN")})</div>
      </div>
      <div class="box" style="text-align:right;">
        <h4>Payment Information</h4>
        <div>Method: ${escapeHtml(invoice.payment_method.toUpperCase())}</div>
        ${invoice.stripe_session_id ? `<div>Session: ${escapeHtml(invoice.stripe_session_id)}</div>` : ""}
        ${invoice.refund_status && invoice.refund_status !== "none" ? `<div style="color:#b91c1c;">Refund: ${escapeHtml(invoice.refund_status)} (₹${invoice.refund_amount})</div>` : ""}
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Product Description</th>
          <th style="text-align:center;">Qty</th>
          <th style="text-align:right;">Unit Price</th>
          <th style="text-align:right;">Amount</th>
        </tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>
    <div class="totals">
      <div class="totals-row"><span>Subtotal</span><span>₹${invoice.subtotal}</span></div>
      <div class="totals-row"><span>Tax (10%)</span><span>₹${invoice.tax_amount}</span></div>
      <div class="totals-row"><span>Shipping</span><span>${invoice.shipping_amount === 0 ? "FREE" : `₹${invoice.shipping_amount}`}</span></div>
      <div class="totals-row totals-grand"><span>Grand Total</span><span>₹${invoice.total_amount}</span></div>
    </div>
    <div class="footer">Thank you for shopping with ShopEase! This is a computer-generated invoice.</div>
  </div>
</body>
</html>`;
};
