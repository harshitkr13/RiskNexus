// src/pages/NewRiskPage.js
// Protected page — form for reporting a new risk.
//
// Flow:
//   1. User fills in: Title, Description, Category, Likelihood, Impact.
//   2. On submit, POST /api/risks with the JWT token.
//   3. Backend sets createdBy automatically from the token.
//   4. On success, navigate to /risks to see the new risk in the list.

import React, { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API_BASE_URL from '../config/api';
import './RiskFormPage.css';

// Dropdown options — matches the Risk model enum on the backend
const CATEGORIES = [
  'Data Security',
  'Financial',
  'Operational',
  'Compliance',
  'Access Control',
  'Process',
  'Other',
];

const LIKELIHOOD_OPTIONS = [
  { value: 1, label: '1 - Rare' },
  { value: 2, label: '2 - Unlikely' },
  { value: 3, label: '3 - Possible' },
  { value: 4, label: '4 - Likely' },
  { value: 5, label: '5 - Almost Certain' },
];

const IMPACT_OPTIONS = [
  { value: 1, label: '1 - Negligible' },
  { value: 2, label: '2 - Minor' },
  { value: 3, label: '3 - Moderate' },
  { value: 4, label: '4 - Major' },
  { value: 5, label: '5 - Critical' },
];

function NewRiskPage() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [likelihood, setLikelihood] = useState('');
  const [impact, setImpact] = useState('');

  // Phase 7C: ML feature fields
  const [affectedUsers, setAffectedUsers] = useState('');
  const [financialImpact, setFinancialImpact] = useState('');
  const [regulatoryImpact, setRegulatoryImpact] = useState('');
  const [detectionDifficulty, setDetectionDifficulty] = useState('');
  const [previousIncidents, setPreviousIncidents] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const submission = useRef(null);
  const pending = useRef(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (pending.current) return;
    setError('');

    // Simple frontend validation
    if (!title.trim() || !description.trim() || !category || !likelihood || !impact ||
        !affectedUsers || financialImpact === '' || regulatoryImpact === '' ||
        !detectionDifficulty || previousIncidents === '') {
      setError('Please fill in all fields, including the ML assessment fields.');
      return;
    }

    const body = JSON.stringify({
      title,
      description,
      category,
      likelihood: Number(likelihood), // convert string from select to number
      impact: Number(impact),
      affectedUsers: Number(affectedUsers),
      financialImpact: Number(financialImpact),
      regulatoryImpact: Number(regulatoryImpact),
      detectionDifficulty: Number(detectionDifficulty),
      previousIncidents: Number(previousIncidents),
      // Do NOT send createdBy — the backend sets it from the JWT token
    });
    if (submission.current?.body !== body) {
      const words = window.crypto.getRandomValues(new Uint32Array(4));
      const key = Array.from(words, word => word.toString(16).padStart(8, '0')).join('');
      submission.current = { body, key };
    }
    pending.current = true;
    setLoading(true);
    const token = localStorage.getItem('token');

    try {
      const response = await fetch(`${API_BASE_URL}/api/risks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': submission.current.key,
          'Authorization': `Bearer ${token}`,
        },
        body,
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Failed to create risk.');
        return;
      }

      navigate(`/risks/${data._id}`, { state: { notice: 'Risk submitted.' } });
    } catch (err) {
      setError('Could not connect to the server.');
    } finally {
      pending.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="risk-form-container">
      <div className="risk-form-card">
        <div className="risk-form-header">
          <h1>Report New Risk</h1>
          <Link to="/risks" className="back-link">← Back to My Risks</Link>
        </div>

        {error && <p role="alert" className="risk-form-error">{error}</p>}

        <form onSubmit={handleSubmit}>
          <p className="form-help">All fields are required.</p>
          <fieldset>
            <legend>Risk description</legend>
            <div className="form-group">
              <label htmlFor="title">Title</label>
              <input
                id="title"
                type="text"
                placeholder="Brief title of the risk"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                rows="4"
                placeholder="Describe the risk in detail"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
              >
                <option value="">-- Select Category --</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

          </fieldset>
          <fieldset>
            <legend>Scoring factors</legend>
            <p className="form-help">The risk score is likelihood × impact.</p>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="likelihood">Likelihood</label>
                <select
                  id="likelihood"
                  value={likelihood}
                  onChange={(e) => setLikelihood(e.target.value)}
                  required
                >
                  <option value="">-- Select --</option>
                  {LIKELIHOOD_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="impact">Impact</label>
                <select
                  id="impact"
                  value={impact}
                  onChange={(e) => setImpact(e.target.value)}
                  required
                >
                  <option value="">-- Select --</option>
                  {IMPACT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>

          </fieldset>
          <fieldset>
            <legend>Additional assessment factors</legend>
            <p className="form-help">Use zero when there is no financial or regulatory impact and when no prior incidents occurred.</p>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="affectedUsers">Affected Users</label>
                <select
                  id="affectedUsers"
                  value={affectedUsers}
                  onChange={(e) => setAffectedUsers(e.target.value)}
                  required
                >
                  <option value="">-- Select 1-5 --</option>
                  <option value="1">1 - Very Few</option>
                  <option value="2">2 - Few</option>
                  <option value="3">3 - Moderate</option>
                  <option value="4">4 - Many</option>
                  <option value="5">5 - Very Many</option>
                </select>
                <p className="form-info-note">How many users could be affected? Use the 1–5 scale.</p>
              </div>

              <div className="form-group">
                <label htmlFor="financialImpact">Financial Impact</label>
                <select
                  id="financialImpact"
                  value={financialImpact}
                  onChange={(e) => setFinancialImpact(e.target.value)}
                  required
                >
                  <option value="">-- Select 0-5 --</option>
                  <option value="0">0 - None</option>
                  <option value="1">1 - Very Low</option>
                  <option value="2">2 - Low</option>
                  <option value="3">3 - Medium</option>
                  <option value="4">4 - High</option>
                  <option value="5">5 - Severe</option>
                </select>
                <p className="form-info-note">Potential financial impact from 0–5.</p>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="regulatoryImpact">Regulatory Impact</label>
                <select
                  id="regulatoryImpact"
                  value={regulatoryImpact}
                  onChange={(e) => setRegulatoryImpact(e.target.value)}
                  required
                >
                  <option value="">-- Select 0-5 --</option>
                  <option value="0">0 - None</option>
                  <option value="1">1 - Very Low</option>
                  <option value="2">2 - Low</option>
                  <option value="3">3 - Medium</option>
                  <option value="4">4 - High</option>
                  <option value="5">5 - Severe</option>
                </select>
                <p className="form-info-note">Potential regulatory/compliance impact from 0–5.</p>
              </div>

              <div className="form-group">
                <label htmlFor="detectionDifficulty">Detection Difficulty</label>
                <select
                  id="detectionDifficulty"
                  value={detectionDifficulty}
                  onChange={(e) => setDetectionDifficulty(e.target.value)}
                  required
                >
                  <option value="">-- Select 1-5 --</option>
                  <option value="1">1 - Very Easy</option>
                  <option value="2">2 - Easy</option>
                  <option value="3">3 - Moderate</option>
                  <option value="4">4 - Difficult</option>
                  <option value="5">5 - Very Difficult</option>
                </select>
                <p className="form-info-note">How difficult would the issue be to detect? 1–5.</p>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="previousIncidents">Previous Incidents</label>
              <input
                id="previousIncidents"
                type="number"
                min="0"
                placeholder="e.g., 0, 1, 2"
                value={previousIncidents}
                onChange={(e) => setPreviousIncidents(e.target.value)}
                required
              />
              <p className="form-info-note">Number of similar incidents previously observed.</p>
            </div>


          </fieldset>
          <div className="form-actions">
            <button type="submit" className="btn-submit" disabled={loading}>
            {loading ? 'Submitting...' : 'Report Risk'}
            </button>
            <Link to="/risks" className="btn-secondary">Cancel</Link>
          </div>
        </form>
      </div>
    </div>
  );
}

export default NewRiskPage;
