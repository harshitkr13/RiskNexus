// src/pages/HomePage.js
// The public landing page of RiskFlow.
//
// Behavior:
//   - If the user is already logged in (JWT in localStorage), redirect to /dashboard.
//   - If not logged in, show the landing page with Navbar, Hero, and Features.

import React from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import './HomePage.css';

function HomePage() {
  const navigate = useNavigate();

  // If the user already has a token, send them straight to the dashboard
  const token = localStorage.getItem('token');
  if (token) {
    return <Navigate to="/dashboard" />;
  }

  return (
    <div className="landing-page">

      {/* ── Navbar ──────────────────────────────────────────────────── */}
      <nav className="landing-nav">
        <div className="nav-logo">RiskFlow</div>
        <div className="nav-links">
          <button className="nav-btn-outline" onClick={() => navigate('/login')}>
            Login
          </button>
          <button className="nav-btn-solid" onClick={() => navigate('/register')}>
            Register
          </button>
        </div>
      </nav>

      {/* ── Hero Section ────────────────────────────────────────────── */}
      <section className="hero-section">
        <div className="hero-content">
          <h1 className="hero-heading">
            Enterprise Risk Management,<br />Simplified.
          </h1>
          <p className="hero-description">
            RiskFlow gives your team a central place to report, track, and resolve
            organizational risks — from data security to compliance, all in one place.
          </p>
          <div className="hero-actions">
            <button className="hero-btn-primary" onClick={() => navigate('/register')}>
              Get Started
            </button>
            <a href="#how-it-works" className="hero-btn-secondary">
              Learn More
            </a>
          </div>
        </div>
      </section>

      {/* ── Features Section ────────────────────────────────────────── */}
      <section
        className="features-section"
        id="how-it-works"
        aria-labelledby="features-heading"
      >
        <h2 id="features-heading" className="features-heading">
          How RiskFlow Works
        </h2>
        <ol className="features-grid">
          <li className="feature-card">
            <span className="feature-icon" aria-hidden="true">📝</span>
            <h3>Report Risks</h3>
            <p>
              Employees can quickly log risks with a title, description, category,
              likelihood, and impact.
            </p>
          </li>
          <li className="feature-card">
            <span className="feature-icon" aria-hidden="true">📊</span>
            <h3>Assess Risks</h3>
            <p>
              Each risk is scored automatically so the most critical issues are
              always visible and prioritized.
            </p>
          </li>
          <li className="feature-card">
            <span className="feature-icon" aria-hidden="true">🎯</span>
            <h3>Track Resolution</h3>
            <p>
              Managers assign risks, update statuses, and track every risk from
              Open all the way to Resolved.
            </p>
          </li>
        </ol>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────── */}
      <footer className="landing-footer">
        <p>© 2024 RiskFlow — Enterprise Risk Management System</p>
      </footer>

    </div>
  );
}

export default HomePage;
