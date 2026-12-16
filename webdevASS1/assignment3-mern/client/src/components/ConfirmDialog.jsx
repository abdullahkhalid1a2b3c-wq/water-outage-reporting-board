export default function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', onConfirm, onCancel }) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title">
      <div className="modal-box">
        <h3 id="confirm-dialog-title" style={{ marginBottom: '0.5rem', color: 'var(--blue-900)' }}>
          {title}
        </h3>
        <p style={{ marginBottom: '1rem', color: 'var(--grey-700)', fontSize: '0.92rem' }}>
          {message}
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
          <button type="button" className="btn btn-sm btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn btn-sm btn-danger" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
