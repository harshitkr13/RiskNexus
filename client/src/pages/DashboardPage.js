// src/pages/DashboardPage.js
// Protected page — only accessible after login.
//
// Phase 5: Role-based navigation.
//   Employee → My Risks / Report Risk
//   Manager  → Manage Risks
//
// Logout redirects to / (landing page).

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API_BASE_URL from '../config/api';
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
        const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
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

        // Phase 6: managers get their own dedicated dashboard
        if (data.role === 'manager') {
          navigate('/manager/dashboard');
          return;
        }
      } catch (err) {
        setError('Could not connect to the server.');
      }
    };

    fetchUser();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  if (!user && !error) {
    return (
      <div className="dashboard-page">
        <p className="dashboard-loading">Loading...</p>
      </div>
    );
  }

  const isManager = user && user.role === 'manager';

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

          {/* Employee nav links */}
          {!isManager && (
            <>
              <button className="app-nav-btn" onClick={() => navigate('/risks')}>
                My Risks
              </button>
              <button className="app-nav-btn" onClick={() => navigate('/risks/new')}>
                Report Risk
              </button>
            </>
          )}

          {/* Manager nav link */}
          {isManager && (
            <button className="app-nav-btn" onClick={() => navigate('/manager/risks')}>
              Manage Risks
            </button>
          )}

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
                {/* Employee quick-action buttons */}
                {!isManager && (
                  <>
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
                  </>
                )}

                {/* Manager quick-action button */}
                {isManager && (
                  <button
                    className="dashboard-nav-btn"
                    onClick={() => navigate('/manager/risks')}
                  >
                    Manage Risks
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default DashboardPage;
