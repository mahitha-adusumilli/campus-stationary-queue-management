import { useState } from 'react';
import { Lock } from 'lucide-react';
import { DEMO_ADMIN_CREDENTIALS } from '../data/sampleQueue';

export default function AdminLogin({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedUser = username.trim();

    if (
      trimmedUser === DEMO_ADMIN_CREDENTIALS.username &&
      password === DEMO_ADMIN_CREDENTIALS.password
    ) {
      setError('');
      onLoginSuccess();
    } else {
      setError('Invalid username or password.');
    }
  };

  return (
    <div className="page-section admin-login-wrap">
      <div className="card admin-login-card">
        <div className="admin-login-header">
          <div className="serving-banner-icon">
            <Lock size={20} aria-hidden="true" />
          </div>
          <div>
            <h1>Admin Login</h1>
            <p className="page-subtitle">
              Sign in to manage the stationery shop queue.
            </p>
          </div>
        </div>

        <div className="notice notice-info">
          Demo gate (client-side only — not backed by a server).
        </div>

        {error && (
          <div className="notice notice-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="admin-username">Username</label>
            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          <button type="submit" className="btn-primary login-submit-btn">
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
}
