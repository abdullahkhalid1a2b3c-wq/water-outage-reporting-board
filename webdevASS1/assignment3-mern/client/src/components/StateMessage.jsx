export default function StateMessage({ type = 'empty', message, onRetry }) {
  if (type === 'loading') {
    return (
      <div className="state-loading" role="status" aria-busy="true">
        {message || 'Loading...'}
      </div>
    );
  }

  if (type === 'error') {
    return (
      <div className="state-error" role="alert">
        <span>{message || 'Something went wrong.'}</span>
        {onRetry && (
          <button type="button" className="btn btn-sm btn-secondary" onClick={onRetry}>
            Retry
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="state-empty">
      {message || 'No items found.'}
    </div>
  );
}
