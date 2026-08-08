// src/pages/RegisterPage.js
// Allows a new user to create an account.
//
// Flow:
//   1. User fills in Name, Email, Password, and Role.
//   2. On submit, we POST to /api/auth/register using the Fetch API.
//   3. If successful, we redirect to /login.
//   4. If the server returns an error (e.g. duplicate email), we show it.

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import './AuthPage.css';

function RegisterPage() {
  // Form field state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('employee');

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
      const response = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json', // tell the server we're sending JSON
        },
        body: JSON.stringify({ name, email, password, role }),
      });

      const data = await response.json();

      if (!response.ok) {
        // The server returned an error (e.g. email already exists)
        setError(data.message || 'Registration failed.');
        setLoading(false);
        return;
      }

      // Registration was successful — redirect to the login page
      navigate('/login');
    } catch (err) {
      // Network error (server is not running, etc.)
      setError('Could not connect to the server. Is it running?');
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1 className="auth-title">RiskFlow</h1>
        <h2 className="auth-subtitle">Create Account</h2>

        {/* Show error message if any */}
        {error && <p className="auth-error">{error}</p>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Name</label>
            <input
              id="name"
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
              type="password"
              placeholder="Enter a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="role">Role</label>
            <select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="employee">Employee</option>
              <option value="manager">Manager</option>
            </select>
          </div>

          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? 'Registering...' : 'Register'}
          </button>
        </form>

        <p className="auth-link">
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}

export default RegisterPage;
