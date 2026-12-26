// src/pages/LoginPage.js
// Allows an existing user to log in.
//
// Flow:
//   1. User enters Email and Password.
//   2. On submit, we POST to /api/auth/login using the Fetch API.
//   3. The server returns a JWT token on success.
//   4. We store the token in localStorage.
//   5. We redirect to /dashboard.

import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import API_BASE_URL from '../config/api';
import './AuthPage.css';

function LoginPage() {
  // Form field state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // UI state
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { state } = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // POST the credentials to the backend
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Wrong email or password
        setError(data.message || 'Login failed.');
        setLoading(false);
        return;
      }

      // Store the JWT token in localStorage so we can use it on other pages
      localStorage.setItem('token', data.token);

      // Redirect to the dashboard
      navigate('/dashboard');
    } catch (err) {
      setError('Could not connect to the server. Is it running?');
      setLoading(false);
    }
  };

  return (
    <main className="auth-container">
      <div className="auth-card">
        <div className="auth-brand"><span className="wordmark"><span aria-hidden="true" />RiskNexus</span></div>
        <h1 className="auth-title">Sign in</h1>
        <p className="auth-description">Use your RiskNexus account to open your workspace.</p>

        {state?.notice && <p role="status" className="form-success">{state.notice}</p>}
        {error && <p role="alert" className="auth-error">{error}</p>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              autoComplete="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              autoComplete="current-password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <p className="auth-link">
          Don't have an account? <Link to="/register">Register</Link>
        </p>
        <Link to="/" className="auth-home">Back to home</Link>
      </div>
    </main>
  );
}

export default LoginPage;
