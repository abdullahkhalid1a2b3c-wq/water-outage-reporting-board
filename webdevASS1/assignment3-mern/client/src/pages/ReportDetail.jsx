import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBoard } from '../context/BoardContext';
import { useToast } from '../components/Toast';
import Badge from '../components/Badge';
import StateMessage from '../components/StateMessage';
import HistoryTimeline from '../components/HistoryTimeline';
import ConfirmDialog from '../components/ConfirmDialog';
import { ISSUE_TYPES, STATUSES, ALLOWED_TRANSITIONS } from '../constants';

export default function ReportDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, getAuthHeader } = useAuth();
  const { confirmReport, updateReport, deleteReport, fetchReports, fetchSummary } = useBoard();
  const { showToast } = useToast();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/reports/${id}`, { headers: getAuthHeader() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load report');
      setReport(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [id, getAuthHeader]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleConfirm = async () => {
    setBusy(true);
    try {
      const updated = await confirmReport(report.id, getAuthHeader());
      setReport(updated);
      showToast('Confirmation recorded.', 'success');
      fetchSummary();
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleTransition = async (nextStatus) => {
    setBusy(true);
    try {
      const res = await updateReport(report.id, { status: nextStatus }, getAuthHeader());
      setReport(res.report || res);
      showToast(`Status updated to ${STATUSES[nextStatus]}.`, 'success');
      fetchSummary();
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await deleteReport(report.id, getAuthHeader());
      showToast('Report deleted.', 'info');
      fetchReports();
      fetchSummary();
      navigate('/');
    } catch (e) {
      showToast(e.message, 'error');
      setBusy(false);
      setConfirmOpen(false);
    }
  };

  if (loading) return <StateMessage type="loading" message="Loading report details..." />;
  if (error) return <StateMessage type="error" message={error} onRetry={loadReport} />;
  if (!report) return <StateMessage type="empty" message="Report not found." />;

  const isAdmin = user?.role === 'admin';
  const canEditOrDelete = report.can_edit && (isAdmin || report.status === 'reported');

  return (
    <div>
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/" className="btn btn-sm btn-secondary">&larr; Back to Board</Link>
      </div>

      <section className="panel" aria-labelledby="detail-heading">
        <div className="card-badges" style={{ marginBottom: '0.6rem' }}>
          <Badge variant={report.status}>{STATUSES[report.status] || report.status}</Badge>
          <Badge variant={report.verified ? 'confirmed' : 'unverified'}>
            {report.verified ? `Confirmed (${report.report_count})` : `Unverified (${report.report_count})`}
          </Badge>
          {report.stale && <Badge variant="stale">Stale (&gt;24h)</Badge>}
        </div>

        <h2 id="detail-heading">{report.area} &mdash; {ISSUE_TYPES[report.issue_type] || report.issue_type}</h2>
        <p style={{ marginBottom: '0.8rem', fontSize: '1rem' }}>{report.description}</p>

        <div className="card-meta" style={{ marginBottom: '1rem' }}>
          <span>Submitted by: {report.owner_name || 'Resident'}</span>
          <span>Source: {report.source}</span>
          <span>Noticed: {new Date(report.time_noticed).toLocaleString()}</span>
          <span>Updated: {new Date(report.updated_at).toLocaleString()}</span>
          {report.contact && <span>Contact: {report.contact}</span>}
        </div>

        <div className="card-actions" style={{ marginBottom: '1.25rem' }}>
          {isAuthenticated && report.status !== 'resolved' && (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              disabled={report.confirmed_by_me || busy}
              onClick={handleConfirm}
            >
              {report.confirmed_by_me ? 'You confirmed this' : "I'm affected too"}
            </button>
          )}

          {canEditOrDelete && (
            <>
              <Link to={`/report/${report.id}/edit`} className="btn btn-sm btn-secondary">Edit</Link>
              <button type="button" className="btn btn-sm btn-danger" disabled={busy} onClick={() => setConfirmOpen(true)}>
                Delete
              </button>
            </>
          )}

          {isAdmin && (ALLOWED_TRANSITIONS[report.status] || []).map((nextStatus) => (
            <button
              key={nextStatus}
              type="button"
              className="btn btn-sm btn-secondary"
              disabled={busy}
              onClick={() => handleTransition(nextStatus)}
            >
              Mark {STATUSES[nextStatus]}
            </button>
          ))}
        </div>

        <h3 style={{ fontSize: '1rem', color: 'var(--blue-900)', marginBottom: '0.75rem' }}>
          Status &amp; Audit History
        </h3>
        <HistoryTimeline history={report.history} />
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete Outage Report"
        message={`Delete the outage report for ${report.area}?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
