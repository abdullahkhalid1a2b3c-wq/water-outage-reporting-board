import { Link, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import StateMessage from './StateMessage';

export default function AdminRoute({ children }) {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return <StateMessage type="loading" message="Checking permissions..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== 'admin') {
    return (
      <section className="panel" aria-labelledby="forbidden-heading">
        <h2 id="forbidden-heading">403 — Forbidden</h2>
        <p style={{ marginBottom: '1rem', color: 'var(--red-700)' }}>
          Administrator privileges are required to access the Moderator Dashboard.
        </p>
        <Link to="/" className="btn btn-sm btn-primary">
          Back to Board
        </Link>
      </section>
    );
  }

  return children || <Outlet />;
}
