// src/pages/RegisterPage.js
// Allows a new user to create an account.
//
// Flow:
//   1. User fills in Name, Email, and Password.
//   2. On submit, POST to /api/auth/register using the Fetch API.
//   3. If successful, redirect to /login.
//   4. If the server returns an error (e.g. duplicate email), show it.
//
// SECURITY: Role is always set to "employee" by the backend.
//           The public registration form does not allow choosing a role.

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API_BASE_URL from '../config/api';
import './AuthPage.css';

function RegisterPage() {
  // Form field state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // UI state
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // useNavigate lets us programmatically redirect to another page
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault(); // prevent the browser from refreshing the page
    setError('');
    setLoading(true);

    try {
      // Send a POST request to the backend register endpoint
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json', // tell the server we're sending JSON
        },
        body: JSON.stringify({ name, email, password }),
        // NOTE: role is NOT sent — the backend always creates employees
      });

      const data = await response.json();

      if (!response.ok) {
        // The server rejected the registration details.
        setError(data.message || 'Registration failed.');
        setLoading(false);
        return;
      }

      // Registration was successful — redirect to the login page
      navigate('/login', { state: { notice: data.message } });
    } catch (err) {
      // Network error (server is not running, etc.)
      setError('Could not connect to the server. Is it running?');
      setLoading(false);
    }
  };

  return (
    <main className="auth-container">
      <div className="auth-card">
        <div className="auth-brand"><span className="wordmark"><span aria-hidden="true" />RiskNexus</span></div>
        <h1 className="auth-title">Create an account</h1>
        <p className="auth-description">Create an employee account to start reporting risks.</p>

        {/* Show error message if any */}
        {error && <p role="alert" className="auth-error">{error}</p>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Name</label>
            <input
              id="name"
              autoComplete="name"
              type="text"
              placeholder="Your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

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
              autoComplete="new-password"
              type="password"
              placeholder="Enter a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? 'Registering...' : 'Register'}
          </button>
        </form>

        <p className="auth-link">
          Already have an account? <Link to="/login">Login</Link>
        </p>
        <Link to="/" className="auth-home">Back to home</Link>
      </div>
    </main>
  );
}

export default RegisterPage;
