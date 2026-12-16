import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Badge from './Badge';
import Footer from './Footer';

export default function Header() {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="brand-link">
            <span aria-hidden="true">&#x1F4A7;</span>
            <span>Water Outage Reporting Board</span>
          </Link>

          <nav aria-label="Primary navigation">
            <ul className="nav-links">
              <li>
                <NavLink to="/" end>Board</NavLink>
              </li>
              <li>
                <NavLink to="/summary">Summary</NavLink>
              </li>
              {isAuthenticated && (
                <li>
                  <NavLink to="/report/new">Report Outage</NavLink>
                </li>
              )}
              {user?.role === 'admin' && (
                <li>
                  <NavLink to="/admin">Admin</NavLink>
                </li>
              )}
            </ul>
          </nav>

          <div className="auth-bar">
            {isAuthenticated && user ? (
              <>
                <span>{user.display_name}</span>
                <Badge variant={user.role === 'admin' ? 'admin' : 'resident'}>{user.role}</Badge>
                <button type="button" className="btn btn-sm btn-light" onClick={logout}>
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-sm btn-light">Log in</Link>
                <Link to="/register" className="btn btn-sm btn-secondary">Register</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="main-container">
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}
