// src/pages/RiskDetailsPage.js
// Protected page — displays all details of a single risk.
//
// Flow:
//   1. Read the risk ID from the URL (/risks/:id).
//   2. Fetch GET /api/risks/:id with JWT.
//   3. Display all fields.
//   4. Provide "Edit Risk" and "Back to My Risks" buttons.

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import API_BASE_URL from '../config/api';
import './RiskDetailsPage.css';

function RiskDetailsPage() {
  const [risk, setRisk] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Phase 7C: ML Assessment states
  const [mlPrediction, setMlPrediction] = useState(null);
  const [mlLoading, setMlLoading] = useState(false);
  const [mlError, setMlError] = useState('');

  // Phase 8: AI Assessment states
  const [aiAssessment, setAiAssessment] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  // useParams() reads the :id from the URL
  const { id } = useParams();
  const navigate = useNavigate();
  const { state } = useLocation();

  useEffect(() => {
    const fetchRisk = async () => {
      const token = localStorage.getItem('token');

      if (!token) {
        navigate('/login');
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/api/risks/${id}`, {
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

  // Determine if user is a manager based on JWT token
  const token = localStorage.getItem('token');
  let isManager = false;
  let userId;
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      isManager = payload.role === 'manager';
      userId = payload.id;
    } catch (e) {
      // ignore
    }
  }

  const [mlRetrying, setMlRetrying] = useState(false);

  const handleGenerateMLAssessment = async () => {
    setMlLoading(true);
    setMlError('');
    setMlPrediction(null);
    setMlRetrying(false);

    const executePrediction = async (isRetry = false) => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/risks/${id}/ml-prediction`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          // Retry once on temporary 503 or 500 service unavailability
          if (!isRetry && (response.status === 503 || response.status >= 500)) {
            setMlRetrying(true);
            setTimeout(() => {
              executePrediction(true);
            }, 3000);
            return;
          }

          setMlError(
            isRetry
              ? 'ML prediction service is currently unavailable. Please try again shortly.'
              : (data.message || 'ML prediction service is currently unavailable.')
          );
          setMlLoading(false);
          setMlRetrying(false);
          return;
        }

        setMlPrediction(data);
        setMlLoading(false);
        setMlRetrying(false);
      } catch (err) {
        if (!isRetry) {
          setMlRetrying(true);
          setTimeout(() => {
            executePrediction(true);
          }, 3000);
          return;
        }
        setMlError('ML prediction service is currently unavailable. Please try again shortly.');
        setMlLoading(false);
        setMlRetrying(false);
      }
    };

    executePrediction(false);
  };

  // Phase 8: AI Assessment handler
  const handleGenerateAIAssessment = async () => {
    setAiLoading(true);
    setAiError('');
    setAiAssessment(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/risks/${id}/ai-assessment`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        setAiError(data.message || 'AI assessment is currently unavailable.');
        setAiLoading(false);
        return;
      }

      setAiAssessment(data);
      setAiLoading(false);
    } catch (err) {
      setAiError('AI assessment is currently unavailable.');
      setAiLoading(false);
    }
  };

  if (loading) {
    return <div className="details-container"><p>Loading risk...</p></div>;
  }

  if (error) {
    return (
      <div className="details-container">
        <p className="details-error">{error}</p>
        <Link to={isManager ? "/manager/risks" : "/risks"}>Back to risks</Link>
      </div>
    );
  }

  return (
    <div className="details-container">
      <div className="details-card">
        {state?.notice && <p role="status">{state.notice}</p>}
        {/* Header */}
        <div className="details-header">
          <div>
            <h1>{risk.title}</h1>
            <span className="details-reported-date">Reported on {formatDate(risk.createdAt)}</span>
            {risk.updatedAt && <p className="details-reported-date">Last updated {formatDate(risk.updatedAt)}</p>}
          </div>
          <span className={`status-badge status-${risk.status ? risk.status.toLowerCase().replace(' ', '-') : 'open'}`}>
            {risk.status}
          </span>
        </div>

        {/* ── Section 1: Risk Information ──────────────────────────────────── */}
        <div className="details-section">
          <h2 className="section-title">Risk Information</h2>
          <div className="details-grid">
            <div className="detail-row full-width">
              <span className="detail-label">Description</span>
              <span className="detail-value">{risk.description}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Category</span>
              <span className="detail-value">{risk.category}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Status</span>
              <span className="detail-value">{risk.status}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Assigned To</span>
              <span className="detail-value">
                {risk.assignedTo ? risk.assignedTo.name : <em>Unassigned</em>}
              </span>
            </div>
          </div>
        </div>

        {/* ── Section 2: Rule-Based Risk Evaluation ───────────────────────── */}
        <div className="details-section section-rule-based">
          <div className="section-header">
            <h2 className="section-title">Rule-Based Risk Evaluation</h2>
            <span className="badge-tag tag-rule">Rule-based assessment</span>
          </div>
          <p className="section-note">
            Risk score is calculated using Likelihood × Impact.
          </p>

          <div className="details-grid grid-4">
            <div className="detail-box">
              <span className="detail-label">Likelihood</span>
              <span className="detail-box-value">{risk.likelihood} / 5</span>
            </div>

            <div className="detail-box">
              <span className="detail-label">Impact</span>
              <span className="detail-box-value">{risk.impact} / 5</span>
            </div>

            <div className="detail-box">
              <span className="detail-label">Risk Score</span>
              <span className="detail-box-value score-highlight">
                {risk.score !== undefined ? risk.score : '—'}
              </span>
            </div>

            <div className="detail-box">
              <span className="detail-label">Risk Level</span>
              <span className="detail-box-value">
                {risk.level ? (
                  <span className={`level-badge level-${risk.level.toLowerCase()}`}>
                    {risk.level}
                  </span>
                ) : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* ── Section 3: Additional Risk Factors ──────────────────────────── */}
        <div className="details-section">
          <h2 className="section-title">Additional Risk Factors</h2>
          <div className="details-grid grid-3">
            <div className="detail-row">
              <span className="detail-label">Affected Users</span>
              <span className="detail-value">
                {risk.affectedUsers !== undefined ? `${risk.affectedUsers} / 5` : '—'}
              </span>
            </div>

            <div className="detail-row">
              <span className="detail-label">Financial Impact</span>
              <span className="detail-value">
                {risk.financialImpact !== undefined ? `${risk.financialImpact} / 5` : '—'}
              </span>
            </div>

            <div className="detail-row">
              <span className="detail-label">Regulatory Impact</span>
              <span className="detail-value">
                {risk.regulatoryImpact !== undefined ? `${risk.regulatoryImpact} / 5` : '—'}
              </span>
            </div>

            <div className="detail-row">
              <span className="detail-label">Detection Difficulty</span>
              <span className="detail-value">
                {risk.detectionDifficulty !== undefined ? `${risk.detectionDifficulty} / 5` : '—'}
              </span>
            </div>

            <div className="detail-row">
              <span className="detail-label">Previous Incidents</span>
              <span className="detail-value">
                {risk.previousIncidents !== undefined ? risk.previousIncidents : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* ── Section 4: ML Risk Assessment (Manager Only) ────────────────── */}
        {isManager && (
          <div className="details-section section-ml">
            <div className="section-header">
              <h2 className="section-title">ML Risk Assessment</h2>
              <span className="badge-tag tag-ml">Model estimate</span>
            </div>
            <p className="section-note">
              Estimates escalation probability. The estimate is advisory and does not change the saved risk score or status.
            </p>
            
            {!mlPrediction && !mlLoading && (
              <button 
                onClick={handleGenerateMLAssessment} 
                className="btn-assessment btn-ml"
              >
                {mlError ? "Retry ML Assessment" : "Generate ML Assessment"}
              </button>
            )}

            {mlLoading && !mlRetrying && <p role="status" className="assessment-loading ml-text">Generating ML assessment...</p>}
            {mlLoading && mlRetrying && <p role="status" className="assessment-loading ml-text">ML service is waking up. Retrying automatically...</p>}
            
            {mlError && <p role="alert" className="assessment-error">{mlError}</p>}

            {mlPrediction && (
              <div className="assessment-result-card">
                <div className="result-item">
                  <span className="result-label">ML Priority</span>
                  <span className={`result-value ${mlPrediction.prediction === 1 ? 'priority-high' : 'priority-normal'}`}>
                    {mlPrediction.priority}
                  </span>
                </div>
                <div className="result-item">
                  <span className="result-label">Escalation Probability</span>
                  <span className="result-value">{mlPrediction.escalationProbability}%</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Section 5: AI Risk Assessment (Manager Only) ────────────────── */}
        {isManager && (
          <div className="details-section section-ai">
            <div className="section-header">
              <h2 className="section-title">AI Risk Assessment</h2>
              <span className="badge-tag tag-ai">Generative AI assessment</span>
            </div>
            <p className="section-note">
              Provides advisory mitigation suggestions for this session. Suggestions do not change the saved risk assessment.
            </p>

            {!aiAssessment && !aiLoading && (
              <button
                onClick={handleGenerateAIAssessment}
                className="btn-assessment btn-ai"
              >
                {aiError ? "Retry AI Assessment" : "Generate AI Assessment"}
              </button>
            )}

            {aiLoading && <p role="status" className="assessment-loading ai-text">Generating AI assessment...</p>}

            {aiError && <p role="alert" className="assessment-error">{aiError}</p>}

            {aiAssessment && (
              <div className="assessment-result-card">
                <div className="result-block">
                  <span className="result-label">AI Risk Summary</span>
                  <p className="result-text">{aiAssessment.summary}</p>
                </div>
                <div className="result-block">
                  <span className="result-label">Potential Impact</span>
                  <p className="result-text">{aiAssessment.potentialImpact}</p>
                </div>
                <div className="result-block">
                  <span className="result-label">Recommended Mitigation</span>
                  <ol className="mitigation-list">
                    {aiAssessment.mitigation.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ol>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="details-actions">
          {userId && userId === risk.createdBy?._id && <button
            onClick={() => navigate(`/risks/${risk._id}/edit`)}
            className="btn-primary"
          >
            Edit Risk
          </button>}
          <Link to={isManager ? "/manager/risks" : "/risks"} className="btn-secondary">
            {isManager ? "Back to Risk Register" : "Back to My Risks"}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default RiskDetailsPage;
