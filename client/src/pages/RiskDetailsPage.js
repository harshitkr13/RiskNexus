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

  // Determine if user is a manager based on JWT token
  const token = localStorage.getItem('token');
  let isManager = false;
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      isManager = payload.role === 'manager';
    } catch (e) {
      // ignore
    }
  }

  const handleGenerateMLAssessment = async () => {
    setMlLoading(true);
    setMlError('');
    setMlPrediction(null);
    
    try {
      const response = await fetch(`http://localhost:5000/api/risks/${id}/ml-prediction`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        setMlError(data.message || 'ML prediction is currently unavailable.');
        setMlLoading(false);
        return;
      }

      setMlPrediction(data);
      setMlLoading(false);
    } catch (err) {
      setMlError('ML prediction is currently unavailable.');
      setMlLoading(false);
    }
  };

  // Phase 8: AI Assessment handler
  const handleGenerateAIAssessment = async () => {
    setAiLoading(true);
    setAiError('');
    setAiAssessment(null);

    try {
      const response = await fetch(`http://localhost:5000/api/risks/${id}/ai-assessment`, {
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

        {isManager && (
          <div className="ml-assessment-section" style={{ marginTop: '30px', padding: '20px', backgroundColor: '#f8f9fa', borderRadius: '8px', border: '1px solid #e9ecef' }}>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '10px', color: '#2c3e50' }}>ML Risk Assessment</h2>
            <p style={{ fontSize: '0.9rem', color: '#6c757d', marginBottom: '15px' }}>
              The ML model can estimate whether this risk should be treated as a high-priority escalation.
            </p>
            
            {!mlPrediction && !mlLoading && !mlError && (
              <button 
                onClick={handleGenerateMLAssessment} 
                style={{ padding: '8px 16px', backgroundColor: '#4a90e2', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
              >
                Generate ML Assessment
              </button>
            )}

            {mlLoading && <p style={{ color: '#4a90e2', fontWeight: 'bold' }}>Generating ML assessment...</p>}
            
            {mlError && <p style={{ color: '#dc3545', fontWeight: 'bold' }}>{mlError}</p>}

            {mlPrediction && (
              <div style={{ marginTop: '15px', padding: '15px', backgroundColor: 'white', border: '1px solid #dee2e6', borderRadius: '4px' }}>
                <div style={{ marginBottom: '10px' }}>
                  <span style={{ fontWeight: 'bold', display: 'block', color: '#495057', fontSize: '0.9rem' }}>ML Priority</span>
                  <span style={{ fontSize: '1.1rem', color: mlPrediction.prediction === 1 ? '#dc3545' : '#28a745', fontWeight: 'bold' }}>
                    {mlPrediction.priority}
                  </span>
                </div>
                <div>
                  <span style={{ fontWeight: 'bold', display: 'block', color: '#495057', fontSize: '0.9rem' }}>Escalation Probability</span>
                  <span style={{ fontSize: '1.1rem' }}>{mlPrediction.escalationProbability}%</span>
                </div>
              </div>
            )}
          </div>
        )}

        {isManager && (
          <div className="ai-assessment-section" style={{ marginTop: '20px', padding: '20px', backgroundColor: '#f0f7ff', borderRadius: '8px', border: '1px solid #c8ddf5' }}>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '10px', color: '#2c3e50' }}>AI Risk Assessment</h2>
            <p style={{ fontSize: '0.9rem', color: '#6c757d', marginBottom: '15px' }}>
              Generative AI can provide a plain-language summary, potential impact analysis, and recommended mitigation actions.
            </p>

            {!aiAssessment && !aiLoading && !aiError && (
              <button
                onClick={handleGenerateAIAssessment}
                style={{ padding: '8px 16px', backgroundColor: '#6f42c1', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
              >
                Generate AI Assessment
              </button>
            )}

            {aiLoading && <p style={{ color: '#6f42c1', fontWeight: 'bold' }}>Generating AI assessment...</p>}

            {aiError && <p style={{ color: '#dc3545', fontWeight: 'bold' }}>{aiError}</p>}

            {aiAssessment && (
              <div style={{ marginTop: '15px', padding: '15px', backgroundColor: 'white', border: '1px solid #dee2e6', borderRadius: '4px' }}>
                <div style={{ marginBottom: '14px' }}>
                  <span style={{ fontWeight: 'bold', display: 'block', color: '#495057', fontSize: '0.9rem', marginBottom: '4px' }}>AI Risk Summary</span>
                  <span style={{ fontSize: '0.95rem', color: '#333', lineHeight: '1.5' }}>{aiAssessment.summary}</span>
                </div>
                <div style={{ marginBottom: '14px' }}>
                  <span style={{ fontWeight: 'bold', display: 'block', color: '#495057', fontSize: '0.9rem', marginBottom: '4px' }}>Potential Impact</span>
                  <span style={{ fontSize: '0.95rem', color: '#333', lineHeight: '1.5' }}>{aiAssessment.potentialImpact}</span>
                </div>
                <div>
                  <span style={{ fontWeight: 'bold', display: 'block', color: '#495057', fontSize: '0.9rem', marginBottom: '6px' }}>Recommended Mitigation</span>
                  <ol style={{ margin: '0', paddingLeft: '20px', fontSize: '0.95rem', color: '#333', lineHeight: '1.7' }}>
                    {aiAssessment.mitigation.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ol>
                </div>
              </div>
            )}
          </div>
        )}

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
