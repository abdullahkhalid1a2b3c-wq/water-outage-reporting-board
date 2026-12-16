import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import FormField from '../components/FormField';

export default function Login() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await login(email.trim(), password);
      showToast(`Welcome back, ${data.user.display_name}!`, 'success');
      navigate('/');
    } catch (err) {
      setError(err.message || 'Invalid credentials');
      showToast(err.message || 'Login failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel" style={{ maxWidth: '460px', margin: '1rem auto' }} aria-labelledby="login-heading">
      <h2 id="login-heading">Sign In</h2>

      {error && (
        <div className="state-error" role="alert" style={{ marginBottom: '1rem' }}>
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-stack">
        <FormField id="login-email" label="Email" required>
          <input
            id="login-email"
            type="email"
            className="form-control"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="resident1@waterboard.local"
          />
        </FormField>

        <FormField id="login-password" label="Password" required>
          <input
            id="login-password"
            type="password"
            className="form-control"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            placeholder="Enter your password"
          />
        </FormField>

        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Signing in...' : 'Log in'}
        </button>
      </form>

      <div style={{ marginTop: '1rem', fontSize: '0.84rem', color: 'var(--grey-600)', background: 'var(--blue-50)', padding: '0.75rem', borderRadius: 'var(--radius)' }}>
        <strong>Demo Accounts:</strong>
        <div>Admin: <code>admin@waterboard.local</code> / <code>Admin#2026</code></div>
        <div>Resident 1: <code>resident1@waterboard.local</code> / <code>Resident#2026</code></div>
        <div>Resident 2: <code>resident2@waterboard.local</code> / <code>Resident#2027</code></div>
      </div>

      <p style={{ marginTop: '0.85rem', fontSize: '0.88rem' }}>
        New resident? <Link to="/register">Create an account</Link>
      </p>
    </section>
  );
}
