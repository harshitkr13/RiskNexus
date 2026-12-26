// src/pages/ManagerDashboardPage.js
// Protected page — only accessible to users with role "manager".
// Phase 6: Displays an overview of all organizational risks.
//
// Data flow:
//   1. Call GET /api/risks/summary → backend counts by status and level
//   2. Call GET /api/risks         → get the 5 most recent risks for the table
//   3. Display stat cards and severity bars using plain CSS

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API_BASE_URL from '../config/api';
import './ManagerDashboardPage.css';

function ManagerDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [allRisks, setAllRisks] = useState([]);
  const [recentRisks, setRecentRisks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const navigate = useNavigate();


  useEffect(() => {
    const fetchDashboardData = async () => {
      const token = localStorage.getItem('token');

      if (!token) {
        navigate('/login');
        return;
      }

      try {
        // Fetch summary counts and all risks in parallel
        const [summaryRes, risksRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/risks/summary`, {
            headers: { 'Authorization': `Bearer ${token}` },
          }),
          fetch(`${API_BASE_URL}/api/risks`, {
            headers: { 'Authorization': `Bearer ${token}` },
          }),
        ]);

        // If the user is not a manager, redirect away
        if (summaryRes.status === 403) {
          navigate('/dashboard');
          return;
        }

        if (!summaryRes.ok || !risksRes.ok) {
          setError('Unable to load dashboard data.');
          setLoading(false);
          return;
        }

        const summaryData = await summaryRes.json();
        const risksData = await risksRes.json();

        setSummary(summaryData);
        setAllRisks(risksData);
        // Show only the 5 most recent risks (API already sorts by newest first)
        setRecentRisks(risksData.slice(0, 5));
        setLoading(false);
      } catch (err) {
        setError('Unable to load dashboard data.');
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [navigate]);

  if (loading) {
    return (
      <div className="mgr-dash-page">
        <p role="status" className="mgr-dash-loading">Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mgr-dash-page">
        <p role="alert" className="mgr-dash-error">{error}</p>
      </div>
    );
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  // Calculate bar width percentage relative to total (capped at 100%)
  const barWidth = (count) => {
    if (!summary.total || summary.total === 0) return 0;
    return Math.round((count / summary.total) * 100);
  };

  const formatDate = (dateString) =>
    new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

  // Show up to five unresolved risks that need the most attention.
  const highPriorityRisks = [...allRisks]
    .filter(r => r.status !== 'Resolved' && (r.level === 'Critical' || r.level === 'High'))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  // Feature 2: Risk Distribution by Category
  const CATEGORIES = [
    'Data Security',
    'Financial',
    'Operational',
    'Compliance',
    'Access Control',
    'Process',
    'Other',
  ];

  const categoryDistribution = CATEGORIES.map((cat) => ({
    category: cat,
    count: allRisks.filter((r) => r.category === cat).length,
  }));

  return (
    <div className="mgr-dash-page">



      <div className="mgr-dash-main">

        {/* Page heading */}
        <header className="mgr-dash-heading">
          <h1>Risk overview</h1>
          <p className="mgr-dash-subtitle">Monitor open work and review risk across the organization.</p>
          <Link className="btn-primary" to="/manager/risks">Open risk register</Link>
        </header>

        <dl className="mgr-stat-grid" aria-label="Risk totals">
          {[
            ['All risks', summary.total],
            ['Unresolved', summary.status.open + summary.status.underReview + summary.status.inProgress],
            ['Open', summary.status.open],
            ['Under review', summary.status.underReview],
            ['In progress', summary.status.inProgress],
            ['Resolved', summary.status.resolved],
          ].map(([label, value]) => (
            <div className="mgr-stat-card" key={label}>
              <dt className="mgr-stat-label">{label}</dt>
              <dd className="mgr-stat-number">{value}</dd>
            </div>
          ))}
        </dl>

        {/* ── 3. High Priority Risks (Feature 1) ─────────────────────── */}
        <section className="mgr-dashboard-section">
          <h2 id="priority-risks" className="mgr-section-title">Unresolved High Priority Risks</h2>

          {highPriorityRisks.length === 0 ? (
            <p className="mgr-empty">No unresolved high priority risks.</p>
          ) : (
            <div className="mgr-recent-table-wrapper">
              <table role="table" aria-labelledby="priority-risks" className="data-table mgr-recent-table">
                <thead>
                  <tr role="row">
                    <th scope="col" role="columnheader">Risk</th>
                    <th scope="col" role="columnheader">Category</th>
                    <th scope="col" role="columnheader">Score</th>
                    <th scope="col" role="columnheader">Severity</th>
                    <th scope="col" role="columnheader">Status</th>
                    <th scope="col" role="columnheader">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {highPriorityRisks.map((risk) => (
                    <tr role="row" key={risk._id} className="mgr-recent-row">
                      <td role="cell" className="mgr-recent-title"><span className="cell-label" aria-hidden="true">Risk</span>{risk.title}</td>
                      <td role="cell"><span className="cell-label" aria-hidden="true">Category</span>{risk.category}</td>
                      <td role="cell"><span className="cell-label" aria-hidden="true">Score</span><strong>{risk.score}</strong></td>
                      <td role="cell"><span className="cell-label" aria-hidden="true">Severity</span>
                        <span className={`level-badge level-${risk.level.toLowerCase()}`}>
                          {risk.level}
                        </span>
                      </td>
                      <td role="cell"><span className="cell-label" aria-hidden="true">Status</span>
                        <span className={`status-badge status-${risk.status.toLowerCase().replace(' ', '-')}`}>
                          {risk.status}
                        </span>
                      </td>
                      <td role="cell"><span className="cell-label" aria-hidden="true">Actions</span>
                        <button
                          aria-label={`View ${risk.title}`}
                          className="mgr-action-view-btn"
                          onClick={() => navigate(`/risks/${risk._id}`)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* ── 2. Risk Severity Overview ─────────────────────────────── */}
        <section className="mgr-dashboard-section">
          <h2 className="mgr-section-title">Risk Severity Overview</h2>
          <div className="mgr-severity-list">

            <div className="mgr-severity-row">
              <span className="mgr-severity-label level-critical-text">Critical</span>
              <div aria-hidden="true" className="mgr-bar-track">
                <div
                  className="mgr-bar mgr-bar-critical"
                  style={{ width: `${barWidth(summary.level.critical)}%` }}
                />
              </div>
              <span className="mgr-severity-count">{summary.level.critical}</span>
            </div>

            <div className="mgr-severity-row">
              <span className="mgr-severity-label level-high-text">High</span>
              <div aria-hidden="true" className="mgr-bar-track">
                <div
                  className="mgr-bar mgr-bar-high"
                  style={{ width: `${barWidth(summary.level.high)}%` }}
                />
              </div>
              <span className="mgr-severity-count">{summary.level.high}</span>
            </div>

            <div className="mgr-severity-row">
              <span className="mgr-severity-label level-medium-text">Medium</span>
              <div aria-hidden="true" className="mgr-bar-track">
                <div
                  className="mgr-bar mgr-bar-medium"
                  style={{ width: `${barWidth(summary.level.medium)}%` }}
                />
              </div>
              <span className="mgr-severity-count">{summary.level.medium}</span>
            </div>

            <div className="mgr-severity-row">
              <span className="mgr-severity-label level-low-text">Low</span>
              <div aria-hidden="true" className="mgr-bar-track">
                <div
                  className="mgr-bar mgr-bar-low"
                  style={{ width: `${barWidth(summary.level.low)}%` }}
                />
              </div>
              <span className="mgr-severity-count">{summary.level.low}</span>
            </div>

          </div>
        </section>

        {/* ── 4. Risk Distribution by Category (Feature 2) ───────────── */}
        <section className="mgr-dashboard-section">
          <h2 className="mgr-section-title">Risk Distribution by Category</h2>
          <div className="mgr-severity-list">
            {categoryDistribution.map((cat) => (
              <div className="mgr-severity-row" key={cat.category}>
                <span className="mgr-category-label">{cat.category}</span>
                <div aria-hidden="true" className="mgr-bar-track">
                  <div
                    className="mgr-bar mgr-bar-category"
                    style={{ width: `${barWidth(cat.count)}%` }}
                  />
                </div>
                <span className="mgr-severity-count">{cat.count}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ── 5. Recent Risks ─────────────────────────────────────────── */}
        <section className="mgr-dashboard-section">
          <h2 id="recent-risks" className="mgr-section-title">Recent Risks</h2>

          {recentRisks.length === 0 ? (
            <p className="mgr-empty">No risks reported yet.</p>
          ) : (
            <div className="mgr-recent-table-wrapper">
              <table role="table" aria-labelledby="recent-risks" className="data-table mgr-recent-table">
                <thead>
                  <tr role="row">
                    <th scope="col" role="columnheader">Risk</th>
                    <th scope="col" role="columnheader">Category</th>
                    <th scope="col" role="columnheader">Score</th>
                    <th scope="col" role="columnheader">Severity</th>
                    <th scope="col" role="columnheader">Status</th>
                    <th scope="col" role="columnheader">Reported</th>
                  </tr>
                </thead>
                <tbody>
                  {recentRisks.map((risk) => (
                    <tr role="row"
                      key={risk._id}
                      className="mgr-recent-row"
                    >
                      <td role="cell" className="mgr-recent-title"><span className="cell-label" aria-hidden="true">Risk</span><Link to={`/risks/${risk._id}`}>{risk.title}</Link></td>
                      <td role="cell"><span className="cell-label" aria-hidden="true">Category</span>{risk.category}</td>
                      <td role="cell"><span className="cell-label" aria-hidden="true">Score</span><strong>{risk.score}</strong></td>
                      <td role="cell"><span className="cell-label" aria-hidden="true">Severity</span>
                        <span className={`level-badge level-${risk.level.toLowerCase()}`}>
                          {risk.level}
                        </span>
                      </td>
                      <td role="cell"><span className="cell-label" aria-hidden="true">Status</span>
                        <span className={`status-badge status-${risk.status.toLowerCase().replace(' ', '-')}`}>
                          {risk.status}
                        </span>
                      </td>
                      <td role="cell"><span className="cell-label" aria-hidden="true">Reported</span>{formatDate(risk.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        </section>

      </div>
    </div>
  );
}

export default ManagerDashboardPage;
