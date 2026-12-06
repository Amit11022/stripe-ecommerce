import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getOrderInvoice, downloadOrderInvoiceHtml } from "../services/orderService";

export default function InvoicePage({ addToast }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getOrderInvoice(id)
      .then((data) => {
        if (active) setInvoice(data);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "Unable to load invoice.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleDownload = async () => {
    if (!invoice) return;
    try {
      await downloadOrderInvoiceHtml(invoice.order_id, invoice.invoice_number);
      addToast?.("Invoice downloaded!", "success");
    } catch {
      addToast?.("Unable to download invoice.", "error");
    }
  };

  if (loading) {
    return (
      <section className="invoice-page-wrapper">
        <div className="status-card">
          <div className="spinner"></div>
          <p>Generating invoice...</p>
        </div>
      </section>
    );
  }

  if (error || !invoice) {
    return (
      <section className="invoice-page-wrapper">
        <div className="status-card status-card-error">
          <h2>Invoice Unavailable</h2>
          <p>{error || "Order invoice not found."}</p>
          <button className="primary-btn" onClick={() => navigate("/")}>
            Back to Store
          </button>
        </div>
      </section>
    );
  }

  const addr = invoice.customer?.address || {};

  return (
    <section className="invoice-page-wrapper">
      <div className="invoice-toolbar no-print">
        <button className="secondary-btn" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <div className="invoice-toolbar-actions">
          <button className="secondary-btn" onClick={handleDownload}>
            ⬇️ Download HTML
          </button>
          <button className="primary-btn glow-btn" onClick={() => window.print()}>
            🖨️ Print / Save PDF
          </button>
        </div>
      </div>

      <div className="invoice-sheet">
        <div className="invoice-header">
          <div>
            <div className="invoice-brand">⚡ {invoice.seller.name}</div>
            <p className="invoice-seller-meta">
              GSTIN: {invoice.seller.gstin}
              <br />
              {invoice.seller.address}
              <br />
              {invoice.seller.email}
            </p>
          </div>
          <div className="invoice-meta">
            <h2>TAX INVOICE</h2>
            <div><strong>Invoice #:</strong> {invoice.invoice_number}</div>
            <div><strong>Order #:</strong> {invoice.order_number}</div>
            <div>
              <strong>Date:</strong>{" "}
              {new Date(invoice.issued_at).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric"
              })}
            </div>
            <span className={`status-badge payment-${invoice.payment_status}`}>
              {invoice.payment_status}
            </span>
          </div>
        </div>

        <div className="invoice-parties">
          <div>
            <h4>Billed &amp; Shipped To</h4>
            <strong>{invoice.customer.name}</strong>
            {invoice.customer.email && <div>{invoice.customer.email}</div>}
            <div>{addr.street}</div>
            <div>
              {addr.city}, {addr.state} {addr.postal_code} ({addr.country || "IN"})
            </div>
          </div>
          <div className="invoice-payment-col">
            <h4>Payment Details</h4>
            <div>Method: {invoice.payment_method.toUpperCase()}</div>
            {invoice.stripe_session_id && <div>Ref: {invoice.stripe_session_id}</div>}
            {invoice.refund_status && invoice.refund_status !== "none" && (
              <div className="invoice-refund-note">
                Refunded ₹{invoice.refund_amount} ({invoice.stripe_refund_id})
              </div>
            )}
          </div>
        </div>

        <table className="invoice-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Item</th>
              <th>Qty</th>
              <th>Unit Price</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item, idx) => (
              <tr key={idx}>
                <td>{idx + 1}</td>
                <td>
                  <strong>{item.product_name}</strong>
                  <div className="invoice-item-sub">
                    {item.color} • SKU: {item.variant_sku}
                  </div>
                </td>
                <td>{item.quantity}</td>
                <td>₹{item.unit_price}</td>
                <td>₹{item.subtotal}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="invoice-totals">
          <div className="invoice-total-row">
            <span>Subtotal</span>
            <span>₹{invoice.subtotal}</span>
          </div>
          <div className="invoice-total-row">
            <span>Tax (10% GST)</span>
            <span>₹{invoice.tax_amount}</span>
          </div>
          <div className="invoice-total-row">
            <span>Shipping</span>
            <span>{invoice.shipping_amount === 0 ? "FREE" : `₹${invoice.shipping_amount}`}</span>
          </div>
          <div className="invoice-total-row grand">
            <span>Grand Total</span>
            <span>₹{invoice.total_amount}</span>
          </div>
        </div>

        <div className="invoice-footer">
          This is a computer-generated invoice from ShopEase Commerce Pvt. Ltd.
        </div>
      </div>
    </section>
  );
}
