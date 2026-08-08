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

  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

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
        const response = await fetch(`http://localhost:5000/api/risks/${id}`, {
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

        // Pre-fill each form field with the current values
        setTitle(data.title);
        setDescription(data.description);
        setCategory(data.category);
        setLikelihood(data.likelihood);
        setImpact(data.impact);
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
    setError('');

    if (!title || !description || !category || !likelihood || !impact) {
      setError('Please fill in all fields.');
      return;
    }

    setSaving(true);
    const token = localStorage.getItem('token');

    try {
      const response = await fetch(`http://localhost:5000/api/risks/${id}`, {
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
          // Do NOT send status or createdBy
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || 'Failed to update risk.');
        setSaving(false);
        return;
      }

      // Navigate to the detail page of the updated risk
      navigate(`/risks/${id}`);
    } catch (err) {
      setError('Could not connect to the server.');
      setSaving(false);
    }
  };

  if (loadingData) {
    return <div className="risk-form-container"><p>Loading risk data...</p></div>;
  }

  return (
    <div className="risk-form-container">
      <div className="risk-form-card">
        <div className="risk-form-header">
          <h1>Edit Risk</h1>
          <Link to={`/risks/${id}`} className="back-link">← Back to Details</Link>
        </div>

        {error && <p className="risk-form-error">{error}</p>}

        <form onSubmit={handleSubmit}>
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

          <button type="submit" className="btn-submit" disabled={saving}>
            {saving ? 'Saving...' : 'Update Risk'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default EditRiskPage;
