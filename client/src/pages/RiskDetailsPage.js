// src/pages/RiskDetailsPage.js
// Protected page — displays all details of a single risk.
//
// Flow:
//   1. Read the risk ID from the URL (/risks/:id).
//   2. Fetch GET /api/risks/:id with JWT.
//   3. Display all fields.
//   4. Provide "Edit Risk" and "Back to My Risks" buttons.

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import './RiskDetailsPage.css';

function RiskDetailsPage() {
  const [risk, setRisk] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // useParams() reads the :id from the URL
  const { id } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchRisk = async () => {
      const token = localStorage.getItem('token');

      if (!token) {
        navigate('/login');
        return;
      }

      try {
        const response = await fetch(`http://localhost:5000/api/risks/${id}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          setError(data.message || 'Risk not found.');
          setLoading(false);
          return;
        }

        setRisk(data);
        setLoading(false);
      } catch (err) {
        setError('Could not connect to the server.');
        setLoading(false);
      }
    };

    fetchRisk();
  }, [id, navigate]);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loading) {
    return <div className="details-container"><p>Loading risk...</p></div>;
  }

  if (error) {
    return (
      <div className="details-container">
        <p className="details-error">{error}</p>
        <Link to="/risks">← Back to My Risks</Link>
      </div>
    );
  }

  return (
    <div className="details-container">
      <div className="details-card">
        <div className="details-header">
          <h1>{risk.title}</h1>
          <span className="status-badge">{risk.status}</span>
        </div>

        <div className="details-body">
          <div className="detail-row">
            <span className="detail-label">Description</span>
            <span className="detail-value">{risk.description}</span>
          </div>

          <div className="detail-row">
            <span className="detail-label">Category</span>
            <span className="detail-value">{risk.category}</span>
          </div>

          <div className="detail-row">
            <span className="detail-label">Likelihood</span>
            <span className="detail-value">{risk.likelihood} / 5</span>
          </div>

          <div className="detail-row">
            <span className="detail-label">Impact</span>
            <span className="detail-value">{risk.impact} / 5</span>
          </div>

          <div className="detail-row">
            <span className="detail-label">Risk Score</span>
            <span className="detail-value">
              <strong>{risk.score !== undefined ? risk.score : '—'}</strong>
              <span className="detail-score-note"> (Likelihood × Impact)</span>
            </span>
          </div>

          <div className="detail-row">
            <span className="detail-label">Risk Level</span>
            <span className="detail-value">
              {risk.level ? (
                <span className={`level-badge level-${risk.level.toLowerCase()}`}>
                  {risk.level}
                </span>
              ) : '—'}
            </span>
          </div>

          <div className="detail-row">
            <span className="detail-label">Reported On</span>
            <span className="detail-value">{formatDate(risk.createdAt)}</span>
          </div>

          <div className="detail-row">
            <span className="detail-label">Assigned To</span>
            <span className="detail-value">
              {risk.assignedTo ? risk.assignedTo.name : 'Unassigned'}
            </span>
          </div>
        </div>

        <div className="details-actions">
          <button
            onClick={() => navigate(`/risks/${risk._id}/edit`)}
            className="btn-primary"
          >
            Edit Risk
          </button>
          <Link to="/risks" className="btn-secondary">
            Back to My Risks
          </Link>
        </div>
      </div>
    </div>
  );
}

export default RiskDetailsPage;
