// src/pages/DashboardPage.js
// Protected page — only accessible after login.
//
// Flow:
//   1. On load, read the JWT token from localStorage.
//   2. Call GET /api/auth/me with the token in the Authorization header.
//   3. Display the user's name and role.
//   4. Navbar with Dashboard / My Risks / Report Risk / Logout links.
//   5. Logout removes the token and redirects to / (landing page).

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './DashboardPage.css';

function DashboardPage() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    const fetchUser = async () => {
      const token = localStorage.getItem('token');

      if (!token) {
        navigate('/login');
        return;
      }

      try {
        const response = await fetch('http://localhost:5000/api/auth/me', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          setError(data.message || 'Session expired. Please login again.');
          localStorage.removeItem('token');
          navigate('/login');
          return;
        }

        setUser(data);
      } catch (err) {
        setError('Could not connect to the server.');
      }
    };

    fetchUser();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    // Redirect to landing page (not /login) after logout
    navigate('/');
  };

  if (!user && !error) {
    return (
      <div className="dashboard-page">
        <p className="dashboard-loading">Loading...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-page">

      {/* ── App Navbar ─────────────────────────────────────────────── */}
      <nav className="app-nav">
        <div className="app-nav-logo" onClick={() => navigate('/dashboard')}>
          RiskFlow
        </div>
        <div className="app-nav-links">
          <button className="app-nav-btn active" onClick={() => navigate('/dashboard')}>
            Dashboard
          </button>
          <button className="app-nav-btn" onClick={() => navigate('/risks')}>
            My Risks
          </button>
          <button className="app-nav-btn" onClick={() => navigate('/risks/new')}>
            Report Risk
          </button>
          <button className="app-nav-btn app-nav-logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </nav>

      {/* ── Dashboard Content ──────────────────────────────────────── */}
      <main className="dashboard-main">
        <div className="dashboard-card">
          {error && <p className="dashboard-error">{error}</p>}

          {user && (
            <>
              <h1 className="dashboard-welcome">Welcome, {user.name}</h1>
              <p className="role-badge">{user.role}</p>
              <p className="dashboard-email">{user.email}</p>

              <div className="dashboard-nav">
                <button
                  className="dashboard-nav-btn"
                  onClick={() => navigate('/risks')}
                >
                  My Risks
                </button>
                <button
                  className="dashboard-nav-btn"
                  onClick={() => navigate('/risks/new')}
                >
                  Report Risk
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default DashboardPage;
