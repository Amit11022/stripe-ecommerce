export default function EmailPreviewModal({ isOpen, onClose, emailData, onResend, resending = false }) {
  if (!isOpen || !emailData) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog email-preview-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">✉️ Confirmation Email Preview</h2>
            <p className="modal-subtitle">
              To: {emailData.recipient} • Mode: {emailData.mode === "smtp" ? "SMTP Live" : "Local Preview"}
            </p>
          </div>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="email-preview-body">
          <div className="email-meta-bar">
            <div><strong>Subject:</strong> {emailData.subject}</div>
            {emailData.sent_at && (
              <div><strong>Sent:</strong> {new Date(emailData.sent_at).toLocaleString("en-IN")}</div>
            )}
          </div>

          <div className="email-frame-wrapper">
            <iframe
              title="Confirmation Email Preview"
              className="email-preview-iframe"
              sandbox=""
              srcDoc={emailData.preview_html || "<p>No email preview available.</p>"}
            />
          </div>

          <div className="email-preview-actions">
            {onResend && (
              <button
                className="secondary-btn"
                onClick={onResend}
                disabled={resending}
              >
                {resending ? "Sending..." : "🔄 Resend Email"}
              </button>
            )}
            <button className="primary-btn" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
