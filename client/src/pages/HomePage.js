import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import './HomePage.css';

const scale = [1, 2, 3, 4, 5];
const severity = score => score >= 20 ? 'critical' : score >= 12 ? 'high' : score >= 6 ? 'medium' : 'low';

export default function HomePage() {
  if (localStorage.getItem('token')) return <Navigate to="/dashboard" replace />;

  return (
    <div className="landing-page">
      <header className="landing-header">
        <div className="landing-nav">
          <span className="wordmark"><span aria-hidden="true" />RiskNexus</span>
          <nav aria-label="Public" className="landing-actions">
            <Link className="btn-secondary" to="/login">Sign in</Link>
            <Link className="btn-primary" to="/register">Create account</Link>
          </nav>
        </div>
      </header>
      <main>
        <section className="hero-section">
          <div className="hero-inner">
            <div className="hero-content">
              <h1>RiskNexus</h1>
              <p className="hero-promise">A shared workspace for operational risk.</p>
              <p className="hero-description">Report risks, assess severity with a consistent scoring rule, and track who owns the next step.</p>
              <div className="landing-actions">
                <Link className="btn-primary" to="/register">Start reporting</Link>
                <a className="hero-workflow" href="#how-it-works">How it works</a>
              </div>
            </div>
            <figure className="hero-matrix">
              <table>
                <caption>Risk scoring matrix</caption>
                <thead><tr><th scope="col">Impact</th>{scale.map(n => <th scope="col" key={n}>{n}</th>)}</tr></thead>
                <tbody>{[...scale].reverse().map(impact => (
                  <tr key={impact}>
                    <th scope="row">{impact}</th>
                    {scale.map(likelihood => {
                      const score = impact * likelihood;
                      const level = severity(score);
                      return <td key={likelihood} className={`level-${level}`} aria-label={`${score}, ${level}`}>{score}</td>;
                    })}
                  </tr>
                ))}</tbody>
              </table>
              <figcaption>Columns show likelihood (1–5). Each cell is likelihood × impact.</figcaption>
              <ul className="matrix-legend">
                {['low', 'medium', 'high', 'critical'].map(level => <li key={level} className={`level-${level}`}>{level}</li>)}
              </ul>
            </figure>
          </div>
        </section>
        <section className="landing-workflow" id="how-it-works" aria-labelledby="workflow-heading">
          <h2 id="workflow-heading">From report to resolution</h2>
          <ol>
            <li><h3>Report</h3><p>Describe the risk and record the factors that matter to your assessment.</p></li>
            <li><h3>Prioritize</h3><p>Compare scores and focus the review queue on unresolved high-severity risks.</p></li>
            <li><h3>Assign and track</h3><p>Choose an owner and keep the status visible through resolution.</p></li>
          </ol>
        </section>
      </main>
    </div>
  );
}
