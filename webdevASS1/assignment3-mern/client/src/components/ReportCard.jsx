import { Link } from 'react-router-dom';
import Badge from './Badge';
import { ISSUE_TYPES, STATUSES } from '../constants';

export default function ReportCard({
  report,
  isAuthenticated,
  isAdmin,
  confirmingId,
  deletingId,
  onConfirm,
  onDelete,
}) {
  const canEditOrDelete = report.can_edit && (isAdmin || report.status === 'reported');
  const canConfirm = isAuthenticated && report.status !== 'resolved';

  return (
    <article className={`report-card status-${report.stale ? 'stale' : report.status}`}>
      <div className="card-badges">
        <Badge variant={report.status}>{STATUSES[report.status] || report.status}</Badge>
        <Badge variant={report.verified ? 'confirmed' : 'unverified'}>
          {report.verified ? `Confirmed (${report.report_count})` : `Unverified (${report.report_count})`}
        </Badge>
        {report.stale && <Badge variant="stale">Stale (&gt;24h)</Badge>}
      </div>

      <h3 className="card-title">{report.area}</h3>
      <div className="card-subtitle">Issue: {ISSUE_TYPES[report.issue_type] || report.issue_type}</div>
      <p style={{ fontSize: '0.9rem', color: 'var(--grey-700)' }}>{report.description}</p>

      <div className="card-meta">
        <span>Noticed: {new Date(report.time_noticed).toLocaleString()}</span>
        <span>Source: {report.source}</span>
        <span>Reports: {report.report_count}</span>
      </div>

      {report.contact && (
        <p style={{ fontSize: '0.8rem', color: 'var(--grey-600)' }}>Contact: {report.contact}</p>
      )}

      <div className="card-actions" style={{ marginTop: '0.35rem' }}>
        <Link to={`/report/${report.id}`} className="btn btn-sm btn-secondary">
          Details &amp; History
        </Link>

        {canConfirm && (
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={report.confirmed_by_me || confirmingId === report.id}
            onClick={() => onConfirm(report)}
          >
            {confirmingId === report.id
              ? 'Saving...'
              : report.confirmed_by_me
                ? 'You confirmed this'
                : "I'm affected too"}
          </button>
        )}

        {canEditOrDelete && (
          <>
            <Link to={`/report/${report.id}/edit`} className="btn btn-sm btn-secondary">
              Edit
            </Link>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              disabled={deletingId === report.id}
              onClick={() => onDelete(report)}
            >
              {deletingId === report.id ? 'Deleting...' : 'Delete'}
            </button>
          </>
        )}
      </div>
    </article>
  );
}
