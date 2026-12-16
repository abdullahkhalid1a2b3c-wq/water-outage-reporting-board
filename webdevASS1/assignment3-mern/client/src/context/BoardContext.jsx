import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';

const BoardContext = createContext(null);
const API_BASE = '/api';

export function BoardProvider({ children }) {
  const [reports, setReports] = useState([]);
  const [summary, setSummary] = useState({ total: 0, confirmed: 0, unverified: 0, resolved: 0, stale: 0 });
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [noticesLoading, setNoticesLoading] = useState(false);
  const [noticesError, setNoticesError] = useState(null);
  const [filters, setFilters] = useState({
    area: '',
    issue_type: '',
    status: '',
    verified: '',
    q: '',
    page: 1,
    limit: 20,
    sort: 'newest',
  });
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, total_pages: 0 });
  const reportsAbortRef = useRef(null);

  const fetchReports = useCallback(async (customFilters = {}) => {
    if (reportsAbortRef.current) {
      reportsAbortRef.current.abort();
    }
    const controller = new AbortController();
    reportsAbortRef.current = controller;

    setLoading(true);
    setError(null);

    const merged = { ...filters, ...customFilters };
    const params = new URLSearchParams();
    Object.entries(merged).forEach(([key, value]) => {
      if (value !== '' && value !== undefined && value !== null) {
        params.set(key, String(value));
      }
    });

    try {
      const token = sessionStorage.getItem('auth_token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(`${API_BASE}/reports?${params.toString()}`, {
        headers,
        signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load outage reports.');
      setReports(Array.isArray(data.reports) ? data.reports : []);
      if (data.pagination) setPagination(data.pagination);
    } catch (e) {
      if (e.name === 'AbortError') return;
      setError(e.message || 'Unable to load outage reports.');
      setReports([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const fetchSummary = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/reports/summary`);
      const data = await res.json();
      if (res.ok) setSummary(data);
    } catch {
      // Non-blocking summary refresh
    }
  }, []);

  const fetchNotices = useCallback(async (page = 1, limit = 10) => {
    setNoticesLoading(true);
    setNoticesError(null);
    try {
      const res = await fetch(`${API_BASE}/notices?page=${page}&limit=${limit}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to load notices.');
      setNotices(Array.isArray(data.notices) ? data.notices : (Array.isArray(data) ? data : []));
    } catch (e) {
      setNoticesError(e.message || 'Unable to load notices.');
      setNotices([]);
    } finally {
      setNoticesLoading(false);
    }
  }, []);

  const createReport = useCallback(async (reportData, authHeader) => {
    const res = await fetch(`${API_BASE}/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeader },
      body: JSON.stringify(reportData),
    });
    const data = await res.json();
    if (!res.ok) {
      const err = new Error(data.error || 'Failed to create report');
      err.status = res.status;
      err.fields = data.fields || data.details || {};
      err.duplicate = data.duplicate || null;
      throw err;
    }
    return data;
  }, []);

  const updateReport = useCallback(async (id, updates, authHeader) => {
    const res = await fetch(`${API_BASE}/reports/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...authHeader },
      body: JSON.stringify(updates),
    });
    const data = await res.json();
    if (!res.ok) {
      const err = new Error(data.error || 'Failed to update report');
      err.status = res.status;
      err.fields = data.fields || data.details || {};
      throw err;
    }
    return data;
  }, []);

  const deleteReport = useCallback(async (id, authHeader) => {
    const res = await fetch(`${API_BASE}/reports/${id}`, {
      method: 'DELETE',
      headers: authHeader,
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to delete report');
    }
  }, []);

  const confirmReport = useCallback(async (id, authHeader) => {
    const res = await fetch(`${API_BASE}/reports/${id}/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeader },
      body: JSON.stringify({}),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to confirm report');
    return data;
  }, []);

  const createNotice = useCallback(async (noticeData, authHeader) => {
    const res = await fetch(`${API_BASE}/notices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeader },
      body: JSON.stringify(noticeData),
    });
    const data = await res.json();
    if (!res.ok) {
      const err = new Error(data.error || 'Failed to create notice');
      err.status = res.status;
      err.fields = data.fields || data.details || {};
      throw err;
    }
    return data;
  }, []);

  const deleteNotice = useCallback(async (id, authHeader) => {
    const res = await fetch(`${API_BASE}/notices/${id}`, {
      method: 'DELETE',
      headers: authHeader,
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to delete notice');
    }
  }, []);

  useEffect(() => {
    fetchSummary();
    fetchNotices();
  }, [fetchSummary, fetchNotices]);

  return (
    <BoardContext.Provider
      value={{
        reports,
        summary,
        notices,
        loading,
        error,
        noticesLoading,
        noticesError,
        filters,
        setFilters,
        pagination,
        fetchReports,
        fetchSummary,
        fetchNotices,
        createReport,
        updateReport,
        deleteReport,
        confirmReport,
        createNotice,
        deleteNotice,
      }}
    >
      {children}
    </BoardContext.Provider>
  );
}

export function useBoard() {
  const ctx = useContext(BoardContext);
  if (!ctx) throw new Error('useBoard must be used within a BoardProvider');
  return ctx;
}
