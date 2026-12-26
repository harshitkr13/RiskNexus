// src/pages/DashboardPage.js
// Protected page — only accessible after login.
//
// Phase 5: Role-based navigation.
//   Employee → My Risks / Report Risk
//   Manager  → Manage Risks
//
// Logout redirects to / (landing page).

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API_BASE_URL from '../config/api';
import { readSession } from '../config/session';
import './DashboardPage.css';

function DashboardPage() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    const fetchUser = async () => {
      const token = localStorage.getItem('token');

      if (!token) {
        navigate('/login');
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
          method: 'GET',
          signal: controller.signal,
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        const data = await response.json();
        if (controller.signal.aborted) return;

        if (response.status === 401 || (response.ok && data.role !== readSession(token)?.role)) {
          localStorage.removeItem('token');
          navigate('/login', { replace: true, state: { notice: 'Please sign in again to refresh your session.' } });
          return;
        }
        if (!response.ok) {
          setError(data.message || 'Unable to load your account. Refresh to try again.');
          return;
        }

        setUser(data);

        // Phase 6: managers get their own dedicated dashboard
        if (data.role === 'manager') {
          navigate('/manager/dashboard');
          return;
        }
      } catch (err) {
        if (!controller.signal.aborted) setError('Could not connect to the server.');
      }
    };

    fetchUser();
    return () => controller.abort();
  }, [navigate]);


  if (!user && !error) {
    return (
      <div className="dashboard-page">
        <p role="status" className="dashboard-loading">Loading your account…</p>
      </div>
    );
  }

  return (
    <div className="dashboard-main">
      <header className="employee-heading">
        <h1>Overview</h1>
        {user && <p>{user.name} <span aria-hidden="true">·</span> {user.email}</p>}
      </header>
      {error ? <p role="alert" className="dashboard-error">{error}</p> : (
        <section className="employee-work">
          <h2>Your risk work</h2>
          <div className="employee-actions">
            <div>
              <h3>My risks</h3>
              <p>Review your reports and the risks assigned to you.</p>
              <Link className="btn-secondary" to="/risks">Open my risks</Link>
            </div>
            <div>
              <h3>Report a risk</h3>
              <p>Document the issue and assess its likelihood and impact.</p>
              <Link className="btn-primary" to="/risks/new">Report a risk</Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default DashboardPage;
