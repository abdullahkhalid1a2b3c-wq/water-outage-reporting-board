import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useBoard } from '../context/BoardContext';
import { useToast } from '../components/Toast';
import FormField from '../components/FormField';
import Badge from '../components/Badge';
import { AREAS, ISSUE_TYPES, ALLOWED_TRANSITIONS, STATUSES } from '../constants';

export default function AdminPage() {
  const { getAuthHeader } = useAuth();
  const { showToast } = useToast();
  const {
    reports,
    notices,
    fetchReports,
    fetchSummary,
    fetchNotices,
    updateReport,
    createNotice,
    deleteNotice,
  } = useBoard();

  const [noticeForm, setNoticeForm] = useState({ title: '', message: '' });
  const [noticeErrors, setNoticeErrors] = useState({});
  const [savingNotice, setSavingNotice] = useState(false);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    fetchReports({ limit: 100 });
    fetchNotices();
  }, [fetchReports, fetchNotices]);

  const unverified = reports.filter((r) => !r.verified && r.status !== 'resolved');
  const staleReports = reports.filter((r) => r.stale);

  const handleVerify = async (report) => {
    setBusyId(report.id);
    try {
      await updateReport(report.id, { verified: true, reason: 'Verified by admin' }, getAuthHeader());
      showToast(`Verified report for ${report.area}.`, 'success');
      fetchReports({ limit: 100 });
      fetchSummary();
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleTransition = async (report, nextStatus) => {
    setBusyId(report.id);
    try {
      await updateReport(report.id, { status: nextStatus }, getAuthHeader());
      showToast(`Updated ${report.area} to ${STATUSES[nextStatus]}.`, 'success');
      fetchReports({ limit: 100 });
      fetchSummary();
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleReconfirm = async (report) => {
    setBusyId(report.id);
    try {
      await updateReport(report.id, { reconfirm: true }, getAuthHeader());
      showToast(`Re-confirmed outage for ${report.area}.`, 'success');
      fetchReports({ limit: 100 });
      fetchSummary();
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleNoticeSubmit = async (e) => {
    e.preventDefault();
    setNoticeErrors({});
    setSavingNotice(true);
    try {
      await createNotice(noticeForm, getAuthHeader());
      setNoticeForm({ title: '', message: '' });
      showToast('Notice published.', 'success');
      fetchNotices();
    } catch (err) {
      if (err.fields) {
        const mapped = {};
        Object.entries(err.fields).forEach(([k, v]) => {
          mapped[k] = Array.isArray(v) ? v[0] : v;
        });
        setNoticeErrors(mapped);
      }
      showToast(err.message, 'error');
    } finally {
      setSavingNotice(false);
    }
  };

  const handleDeleteNotice = async (id) => {
    try {
      await deleteNotice(id, getAuthHeader());
      showToast('Notice deleted.', 'info');
      fetchNotices();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <section className="panel" aria-labelledby="admin-dash-heading">
        <h2 id="admin-dash-heading">Admin Moderator Dashboard</h2>

        <div className="cards-grid" style={{ marginBottom: '1.25rem' }}>
          <div className="panel" style={{ marginBottom: 0 }}>
            <h3 style={{ fontSize: '1rem', marginBottom: '0.6rem', color: 'var(--blue-900)' }}>
              Needs Moderation ({unverified.length})
            </h3>
            {unverified.length === 0 ? (
              <p style={{ fontSize: '0.88rem', color: 'var(--grey-600)' }}>All active reports are verified.</p>
            ) : (
              <ul className="notices-list">
                {unverified.map((r) => (
                  <li key={r.id} className="notice-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.86rem' }}>
                      <strong>{r.area}</strong> &mdash; {ISSUE_TYPES[r.issue_type] || r.issue_type} ({r.report_count} rpt)
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      disabled={busyId === r.id}
                      onClick={() => handleVerify(r)}
                    >
                      Verify
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="panel" style={{ marginBottom: 0 }}>
            <h3 style={{ fontSize: '1rem', marginBottom: '0.6rem', color: 'var(--blue-900)' }}>
              Stale Reports ({staleReports.length})
            </h3>
            {staleReports.length === 0 ? (
              <p style={{ fontSize: '0.88rem', color: 'var(--grey-600)' }}>No stale reports detected.</p>
            ) : (
              <ul className="notices-list">
                {staleReports.map((r) => (
                  <li key={r.id} className="notice-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.86rem' }}>
                      <strong>{r.area}</strong> &mdash; {STATUSES[r.status]}
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      disabled={busyId === r.id}
                      onClick={() => handleReconfirm(r)}
                    >
                      Re-confirm
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <h3 style={{ fontSize: '1rem', marginBottom: '0.6rem', color: 'var(--blue-900)' }}>
          Manage Report Statuses &amp; Area Breakdown
        </h3>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Area</th>
                <th>Issue</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.area}</strong></td>
                  <td>{ISSUE_TYPES[r.issue_type] || r.issue_type}</td>
                  <td><Badge variant={r.status}>{STATUSES[r.status] || r.status}</Badge></td>
                  <td>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                      {(ALLOWED_TRANSITIONS[r.status] || []).map((nextStatus) => (
                        <button
                          key={nextStatus}
                          type="button"
                          className="btn btn-sm btn-secondary"
                          disabled={busyId === r.id}
                          onClick={() => handleTransition(r, nextStatus)}
                        >
                          Mark {STATUSES[nextStatus]}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Notices Management */}
      <section className="panel" aria-labelledby="admin-notices-heading">
        <h2 id="admin-notices-heading">Manage Official Notices</h2>

        <form onSubmit={handleNoticeSubmit} className="form-stack" style={{ marginBottom: '1.25rem' }} noValidate>
          <FormField id="notice-title" label="Notice Title" required error={noticeErrors.title}>
            <input
              id="notice-title"
              type="text"
              className={`form-control ${noticeErrors.title ? 'has-error' : ''}`}
              value={noticeForm.title}
              onChange={(e) => setNoticeForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Short title (3-80 characters)"
            />
          </FormField>

          <FormField id="notice-message" label="Notice Message" required error={noticeErrors.message}>
            <textarea
              id="notice-message"
              rows={2}
              className={`form-control ${noticeErrors.message ? 'has-error' : ''}`}
              value={noticeForm.message}
              onChange={(e) => setNoticeForm((p) => ({ ...p, message: e.target.value }))}
              placeholder="Details of the notice (5-500 characters)"
            />
          </FormField>

          <div>
            <button type="submit" className="btn btn-primary" disabled={savingNotice}>
              {savingNotice ? 'Saving...' : 'Post Notice'}
            </button>
          </div>
        </form>

        <ul className="notices-list">
          {notices.map((n) => (
            <li key={n.id} className="notice-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
              <div>
                <strong>{n.title}</strong>
                <p style={{ fontSize: '0.86rem', color: 'var(--grey-700)' }}>{n.message}</p>
              </div>
              <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDeleteNotice(n.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
