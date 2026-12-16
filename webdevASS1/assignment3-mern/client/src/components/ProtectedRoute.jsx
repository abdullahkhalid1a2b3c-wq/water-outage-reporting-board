import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import StateMessage from './StateMessage';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <StateMessage type="loading" message="Checking authentication..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children || <Outlet />;
}
