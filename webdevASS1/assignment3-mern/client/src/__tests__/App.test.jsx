import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import StateMessage from '../components/StateMessage';
import HistoryTimeline from '../components/HistoryTimeline';
import DuplicateDialog from '../components/DuplicateDialog';
import Footer from '../components/Footer';
import ReportCard from '../components/ReportCard';
import AdminRoute from '../components/AdminRoute';
import { AuthProvider } from '../context/AuthContext';

describe('Assignment 3 Client Components', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('StateMessage renders loading, empty, and error states with Retry', () => {
    const { rerender } = render(<StateMessage type="loading" message="Loading reports..." />);
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');

    rerender(<StateMessage type="empty" message="No reports match." />);
    expect(screen.getByText('No reports match.')).toBeInTheDocument();

    const onRetry = vi.fn();
    rerender(<StateMessage type="error" message="Network error" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('HistoryTimeline renders status audit trail entries', () => {
    render(
      <HistoryTimeline
        history={[
          {
            status: 'reported',
            verified: false,
            changed_by: 'u1',
            changed_at: '2026-12-16T08:00:00.000Z',
            reason: 'Initial report',
          },
          {
            status: 'verified',
            verified: true,
            changed_by: 'adm1',
            changed_at: '2026-12-16T09:00:00.000Z',
            reason: 'Verified by admin',
          },
        ]}
      />
    );
    expect(screen.getByText('Initial report')).toBeInTheDocument();
    expect(screen.getByText('Verified by admin')).toBeInTheDocument();
  });

  it('DuplicateDialog triggers merge and submit-as-new handlers', () => {
    const onMerge = vi.fn();
    const onSubmitNew = vi.fn();
    const onCancel = vi.fn();

    render(
      <DuplicateDialog
        duplicate={{
          area: 'Block B',
          issue_type: 'low-pressure',
          description: 'Weak flow on upper floors.',
          report_count: 2,
        }}
        busy={false}
        onMerge={onMerge}
        onSubmitNew={onSubmitNew}
        onCancel={onCancel}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Merge/i }));
    expect(onMerge).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Submit as new/i }));
    expect(onSubmitNew).toHaveBeenCalledTimes(1);
  });

  it('ReportCard shows Edit/Delete only when can_edit is true and status is reported for resident', () => {
    const baseReport = {
      id: 'rep1',
      area: 'Block A',
      issue_type: 'no-water',
      description: 'Complete outage since morning in Block A.',
      time_noticed: '2026-12-16T08:00:00.000Z',
      status: 'reported',
      verified: false,
      source: 'resident',
      report_count: 1,
      stale: false,
      can_edit: true,
      confirmed_by_me: false,
    };

    const { rerender } = render(
      <MemoryRouter>
        <ReportCard
          report={baseReport}
          isAuthenticated={true}
          isAdmin={false}
          onConfirm={vi.fn()}
          onDelete={vi.fn()}
        />
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <ReportCard
          report={{ ...baseReport, can_edit: false }}
          isAuthenticated={true}
          isAdmin={false}
          onConfirm={vi.fn()}
          onDelete={vi.fn()}
        />
      </MemoryRouter>
    );
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  });

  it('AdminRoute renders 403 Forbidden guard for resident users', () => {
    sessionStorage.setItem('auth_token', 'fake-jwt');
    sessionStorage.setItem('auth_user', JSON.stringify({ id: '1', role: 'resident', display_name: 'Ayesha' }));

    render(
      <MemoryRouter>
        <AuthProvider>
          <AdminRoute>
            <div>Secret Admin Panel</div>
          </AdminRoute>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/403 — Forbidden/i)).toBeInTheDocument();
    expect(screen.queryByText('Secret Admin Panel')).not.toBeInTheDocument();
  });

  it('Footer renders AI-assistance disclosure', () => {
    render(<Footer />);
    expect(screen.getByText(/AI-based tools/i)).toBeInTheDocument();
  });
});
