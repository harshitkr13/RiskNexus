// src/pages/EditRiskPage.js
// Protected page — pre-fills a form with existing risk data for editing.
//
// Flow:
//   1. Read the risk ID from the URL (/risks/:id/edit).
//   2. Fetch GET /api/risks/:id to pre-fill the form fields.
//   3. User edits fields and submits.
//   4. PUT /api/risks/:id with only the editable fields.
//   5. On success, navigate to /risks/:id (the detail page for this risk).

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import API_BASE_URL from '../config/api';
import './RiskFormPage.css';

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

function EditRiskPage() {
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

  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadedRisk, setLoadedRisk] = useState(null);
  const [conflict, setConflict] = useState(false);

  const { id } = useParams();
  const navigate = useNavigate();

  // Load existing risk data to pre-fill the form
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
          setError(data.message || 'Could not load risk.');
          setLoadingData(false);
          return;
        }

        const session = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        if (data.createdBy?._id !== session.id) {
          setError('Only the reporter can edit this risk.');
          setLoadingData(false);
          return;
        }
        setLoadedRisk(data);
        setTitle(data.title);
        setDescription(data.description);
        setCategory(data.category);
        setLikelihood(data.likelihood);
        setImpact(data.impact);
        setAffectedUsers(data.affectedUsers ?? '');
        setFinancialImpact(data.financialImpact ?? '');
        setRegulatoryImpact(data.regulatoryImpact ?? '');
        setDetectionDifficulty(data.detectionDifficulty ?? '');
        setPreviousIncidents(data.previousIncidents ?? '');
        setLoadingData(false);
      } catch (err) {
        setError('Could not connect to the server.');
        setLoadingData(false);
      }
    };

    fetchRisk();
  }, [id, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || conflict || !loadedRisk) return;
    setError('');

    if (!title.trim() || !description.trim() || !category || !likelihood || !impact ||
        !affectedUsers || financialImpact === '' || regulatoryImpact === '' ||
        !detectionDifficulty || previousIncidents === '') {
      setError('Please fill in all fields, including the ML assessment fields.');
      return;
    }

    setSaving(true);
    const token = localStorage.getItem('token');

    try {
      const response = await fetch(`${API_BASE_URL}/api/risks/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          description,
          category,
          likelihood: Number(likelihood),
          impact: Number(impact),
          affectedUsers: Number(affectedUsers),
          financialImpact: Number(financialImpact),
          regulatoryImpact: Number(regulatoryImpact),
          detectionDifficulty: Number(detectionDifficulty),
          previousIncidents: Number(previousIncidents),
          version: loadedRisk.__v,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Failed to update risk.');
        setConflict(response.status === 409);
        setSaving(false);
        return;
      }

      // Navigate to the detail page of the updated risk
      navigate(`/risks/${id}`, { state: { notice: 'Risk updated.' } });
    } catch (err) {
      setError('Could not connect to the server.');
      setSaving(false);
    }
  };

  if (loadingData) {
    return <div className="risk-form-container"><p role="status">Loading risk details…</p></div>;
  }

  return (
    <div className="risk-form-container">
      <div className="risk-form-card">
        <div className="risk-form-header">
          <h1>Edit Risk</h1>
          <Link to={`/risks/${id}`} className="back-link">← Back to Details</Link>
        </div>

        {error && <p role="alert" className="risk-form-error">{error}</p>}

        {conflict && <p><Link to={`/risks/${id}`}>Open the latest version. Copy any unsaved text you want to keep first.</Link></p>}
        {loadedRisk && <form onSubmit={handleSubmit}>
          <p className="form-help">All fields are required.</p>
          <fieldset>
            <legend>Risk description</legend>
            <div className="form-group">
              <label htmlFor="title">Title</label>
              <input
                id="title"
                type="text"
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
            <button type="submit" className="btn-submit" disabled={saving || conflict}>
            {saving ? 'Saving...' : 'Update Risk'}
            </button>
            <Link to={`/risks/${id}`} className="btn-secondary">Cancel</Link>
          </div>
        </form>}
      </div>
    </div>
  );
}

export default EditRiskPage;
