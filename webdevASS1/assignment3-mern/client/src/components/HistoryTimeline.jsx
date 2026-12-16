import Badge from './Badge';
import { STATUSES } from '../constants';

export default function HistoryTimeline({ history = [] }) {
  if (!history.length) {
    return <p style={{ color: 'var(--grey-600)', fontSize: '0.9rem' }}>No status history recorded yet.</p>;
  }

  return (
    <ol className="timeline" aria-label="Report audit trail">
      {history.map((entry, idx) => (
        <li key={`${entry.changed_at}-${idx}`} className="timeline-item">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
            <Badge variant={entry.status}>{STATUSES[entry.status] || entry.status}</Badge>
            <Badge variant={entry.verified ? 'confirmed' : 'unverified'}>
              {entry.verified ? 'Verified' : 'Unverified'}
            </Badge>
            <time style={{ fontSize: '0.78rem', color: 'var(--grey-600)' }}>
              {new Date(entry.changed_at).toLocaleString()}
            </time>
          </div>
          {entry.reason && (
            <p style={{ marginTop: '0.25rem', fontSize: '0.88rem', color: 'var(--grey-700)' }}>
              {entry.reason}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
