export default function DuplicateDialog({ duplicate, busy, onMerge, onSubmitNew, onCancel }) {
  if (!duplicate) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="dup-dialog-title">
      <div className="modal-box">
        <h3 id="dup-dialog-title" style={{ marginBottom: '0.5rem', color: 'var(--amber-800)' }}>
          Similar Outage Already Reported
        </h3>
        <p style={{ marginBottom: '0.75rem', fontSize: '0.92rem', color: 'var(--grey-700)' }}>
          An unresolved <strong>{duplicate.issue_type}</strong> report for{' '}
          <strong>{duplicate.area}</strong> was submitted within the last 2 hours (
          {duplicate.report_count} report{duplicate.report_count === 1 ? '' : 's'}).
        </p>
        <p style={{ marginBottom: '1rem', fontSize: '0.85rem', color: 'var(--grey-600)', background: 'var(--amber-50)', padding: '0.6rem', borderRadius: 'var(--radius)' }}>
          {duplicate.description}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-sm btn-secondary" disabled={busy} onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn btn-sm btn-secondary" disabled={busy} onClick={onSubmitNew}>
            {busy ? 'Saving...' : 'Submit as new'}
          </button>
          <button type="button" className="btn btn-sm btn-primary" disabled={busy} onClick={onMerge}>
            {busy ? 'Saving...' : `Merge (${duplicate.report_count} reports)`}
          </button>
        </div>
      </div>
    </div>
  );
}
