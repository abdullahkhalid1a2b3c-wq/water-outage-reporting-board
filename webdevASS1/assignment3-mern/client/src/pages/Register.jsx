import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import FormField from '../components/FormField';

export default function Register() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await register(email.trim(), password, displayName.trim());
      showToast(`Account created for ${data.user.display_name}!`, 'success');
      navigate('/');
    } catch (err) {
      setError(err.message || 'Registration failed');
      showToast(err.message || 'Registration failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel" style={{ maxWidth: '460px', margin: '1rem auto' }} aria-labelledby="register-heading">
      <h2 id="register-heading">Register Resident Account</h2>

      {error && (
        <div className="state-error" role="alert" style={{ marginBottom: '1rem' }}>
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-stack">
        <FormField id="reg-name" label="Display Name" required>
          <input
            id="reg-name"
            type="text"
            className="form-control"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
            minLength={2}
            placeholder="Ayesha Khan"
          />
        </FormField>

        <FormField id="reg-email" label="Email" required>
          <input
            id="reg-email"
            type="email"
            className="form-control"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="you@example.com"
          />
        </FormField>

        <FormField id="reg-password" label="Password" required hint="Minimum 8 characters">
          <input
            id="reg-password"
            type="password"
            className="form-control"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="At least 8 characters"
          />
        </FormField>

        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Creating account...' : 'Register'}
        </button>
      </form>

      <p style={{ marginTop: '0.85rem', fontSize: '0.88rem' }}>
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </section>
  );
}
