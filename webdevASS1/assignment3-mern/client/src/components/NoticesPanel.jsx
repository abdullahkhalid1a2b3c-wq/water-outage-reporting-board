import { useBoard } from '../context/BoardContext';
import StateMessage from './StateMessage';

export default function NoticesPanel() {
  const { notices, noticesLoading, noticesError, fetchNotices } = useBoard();

  return (
    <aside className="panel" aria-labelledby="notices-heading">
      <h2 id="notices-heading">Official Notices</h2>

      {noticesLoading && <StateMessage type="loading" message="Loading notices..." />}

      {!noticesLoading && noticesError && (
        <StateMessage type="error" message={noticesError} onRetry={() => fetchNotices()} />
      )}

      {!noticesLoading && !noticesError && notices.length === 0 && (
        <StateMessage type="empty" message="No notices yet." />
      )}

      {!noticesLoading && !noticesError && notices.length > 0 && (
        <ol className="notices-list">
          {notices.map((notice) => (
            <li key={notice.id} className="notice-item">
              <h3 style={{ fontSize: '0.98rem', color: 'var(--blue-900)', marginBottom: '0.2rem' }}>
                {notice.title}
              </h3>
              <div style={{ fontSize: '0.76rem', color: 'var(--grey-600)', marginBottom: '0.25rem' }}>
                <time dateTime={notice.created_at}>{new Date(notice.created_at).toLocaleString()}</time>
                {notice.author_name && <span> &middot; {notice.author_name}</span>}
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--grey-700)' }}>{notice.message}</p>
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}
