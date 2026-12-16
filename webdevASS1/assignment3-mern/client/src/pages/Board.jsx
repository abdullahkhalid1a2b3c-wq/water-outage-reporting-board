import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBoard } from '../context/BoardContext';
import { useToast } from '../components/Toast';
import StateMessage from '../components/StateMessage';
import ReportCard from '../components/ReportCard';
import NoticesPanel from '../components/NoticesPanel';
import ConfirmDialog from '../components/ConfirmDialog';
import { AREAS, STATUSES, SORT_OPTIONS } from '../constants';

export default function Board() {
  const { user, isAuthenticated, getAuthHeader } = useAuth();
  const { showToast } = useToast();
  const {
    reports,
    summary,
    loading,
    error,
    filters,
    setFilters,
    fetchReports,
    fetchSummary,
    confirmReport,
    deleteReport,
  } = useBoard();

  const [confirmingId, setConfirmingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchReports();
    }, filters.q ? 250 : 0);
    return () => clearTimeout(timer);
  }, [filters, fetchReports]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const handleClearFilters = () => {
    setFilters({
      area: '',
      issue_type: '',
      status: '',
      verified: '',
      q: '',
      page: 1,
      limit: 20,
      sort: 'newest',
    });
  };

  const handleConfirm = async (report) => {
    setConfirmingId(report.id);
    try {
      await confirmReport(report.id, getAuthHeader());
      showToast(`Confirmation recorded for ${report.area}.`, 'success');
      fetchReports();
      fetchSummary();
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setConfirmingId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeletingId(deleteTarget.id);
    try {
      await deleteReport(deleteTarget.id, getAuthHeader());
      showToast(`Report for ${deleteTarget.area} deleted.`, 'info');
      setDeleteTarget(null);
      fetchReports();
      fetchSummary();
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      {!isAuthenticated && (
        <div
          className="panel"
          style={{ background: 'var(--amber-50)', borderColor: 'var(--amber-600)', color: 'var(--amber-800)' }}
        >
          <strong>Viewing as guest:</strong>{' '}
          <Link to="/login" style={{ color: 'var(--blue-900)', fontWeight: 700 }}>
            Log in
          </Link>{' '}
          or{' '}
          <Link to="/register" style={{ color: 'var(--blue-900)', fontWeight: 700 }}>
            Register
          </Link>{' '}
          to submit, confirm, or manage outage reports.
        </div>
      )}

      {/* Filter Bar */}
      <section className="panel" aria-labelledby="filter-heading">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <h2 id="filter-heading" style={{ marginBottom: 0, borderBottom: 'none', paddingBottom: 0 }}>
            Filter Reports
          </h2>
          {isAuthenticated && (
            <Link to="/report/new" className="btn btn-sm btn-primary">
              + Report Outage
            </Link>
          )}
        </div>

        <div className="filter-bar">
          <div className="form-group">
            <label htmlFor="filter-area">Area</label>
            <select
              id="filter-area"
              className="form-control"
              value={filters.area}
              onChange={(e) => handleFilterChange('area', e.target.value)}
            >
              <option value="">All Areas</option>
              {AREAS.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-status">Status</label>
            <select
              id="filter-status"
              className="form-control"
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All Statuses</option>
              {Object.entries(STATUSES).map(([val, label]) => (
                <option key={val} value={val}>{label}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-verified">Verification</label>
            <select
              id="filter-verified"
              className="form-control"
              value={filters.verified}
              onChange={(e) => handleFilterChange('verified', e.target.value)}
            >
              <option value="">All</option>
              <option value="confirmed">Confirmed</option>
              <option value="unverified">Unverified</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="filter-search">Search</label>
            <input
              id="filter-search"
              type="search"
              className="form-control"
              placeholder="Search keyword..."
              value={filters.q}
              onChange={(e) => handleFilterChange('q', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="filter-sort">Sort By</label>
            <select
              id="filter-sort"
              className="form-control"
              value={filters.sort}
              onChange={(e) => handleFilterChange('sort', e.target.value)}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <button type="button" className="btn btn-secondary" onClick={handleClearFilters}>
            Clear Filters
          </button>
        </div>
      </section>

      {/* Summary Strip */}
      <section className="summary-strip" aria-label="Board Statistics">
        <span>Total: <strong>{summary.total}</strong></span>
        <span>Confirmed: <strong>{summary.confirmed}</strong></span>
        <span>Unverified: <strong>{summary.unverified}</strong></span>
        <span>Resolved: <strong>{summary.resolved}</strong></span>
        <span>Stale: <strong>{summary.stale}</strong></span>
      </section>

      <div className="board-layout">
        {/* Outage Reports List */}
        <section className="panel" aria-labelledby="reports-heading">
          <h2 id="reports-heading">Outage Reports</h2>

          {loading && <StateMessage type="loading" message="Loading outage reports..." />}

          {!loading && error && (
            <StateMessage type="error" message={error} onRetry={() => fetchReports()} />
          )}

          {!loading && !error && reports.length === 0 && (
            <StateMessage type="empty" message="No reports match your filters." />
          )}

          {!loading && !error && reports.length > 0 && (
            <div className="cards-grid">
              {reports.map((report) => (
                <ReportCard
                  key={report.id}
                  report={report}
                  isAuthenticated={isAuthenticated}
                  isAdmin={user?.role === 'admin'}
                  confirmingId={confirmingId}
                  deletingId={deletingId}
                  onConfirm={handleConfirm}
                  onDelete={(r) => setDeleteTarget(r)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Official Notices */}
        <NoticesPanel />
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Outage Report"
        message={deleteTarget ? `Delete the outage report for ${deleteTarget.area}? This action cannot be undone.` : ''}
        confirmLabel="Delete"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
