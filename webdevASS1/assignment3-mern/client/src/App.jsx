import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { BoardProvider } from './context/BoardContext';
import { ToastProvider } from './components/Toast';
import ErrorBoundary from './components/ErrorBoundary';
import Header from './components/Header';
import Login from './pages/Login';
import Register from './pages/Register';
import Board from './pages/Board';
import SummaryPage from './pages/SummaryPage';
import ReportForm from './pages/ReportForm';
import ReportDetail from './pages/ReportDetail';
import AdminPage from './pages/AdminPage';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';

function AppRoutes() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route element={<Header />}>
        {/* Publicly readable views */}
        <Route path="/" element={<Board />} />
        <Route path="/summary" element={<SummaryPage />} />
        <Route path="/report/:id" element={<ReportDetail />} />
        <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <Login />} />
        <Route path="/register" element={isAuthenticated ? <Navigate to="/" replace /> : <Register />} />

        {/* Authenticated resident/admin routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/report/new" element={<ReportForm />} />
          <Route path="/report/:id/edit" element={<ReportForm />} />
        </Route>

        {/* Admin-only route (403 Forbidden for residents) */}
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <BoardProvider>
            <AppRoutes />
          </BoardProvider>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;
