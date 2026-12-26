// src/pages/RisksPage.js
// Protected page — Employee's risk view.
// Phase 5: Shows two sections:
//   1. My Reported Risks (createdBy = me)
//   2. Risks Assigned To Me (assignedTo = me)
//
// The backend already applies this filter — both sets come back in one GET /api/risks call.
// We split them in the component using the createdBy field.

import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API_BASE_URL from '../config/api';
import './RisksPage.css';

function RisksPage() {
  const [risks, setRisks] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('token');

      if (!token) {
        navigate('/login');
        return;
      }

      try {
        // Fetch both current user info and risks in parallel
        const [userRes, risksRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/auth/me`, {
            headers: { 'Authorization': `Bearer ${token}` },
          }),
          fetch(`${API_BASE_URL}/api/risks`, {
            headers: { 'Authorization': `Bearer ${token}` },
          }),
        ]);

        const userData = await userRes.json();
        const risksData = await risksRes.json();

        if (!userRes.ok || !risksRes.ok) {
          setError((!userRes.ok ? userData.message : risksData.message) || 'Failed to fetch risks.');
          setLoading(false);
          return;
        }

        // Store the current user's ID so we can split risks into two groups
        setCurrentUserId(userData._id);
        setRisks(risksData);
        setLoading(false);
      } catch (err) {
        setError('Could not connect to the server.');
        setLoading(false);
      }
    };

    fetchData();
  }, [navigate]);

  // Handle delete
  const handleDelete = async (riskId) => {
    const confirmed = window.confirm('Are you sure you want to delete this risk?');
    if (!confirmed) return;

    const token = localStorage.getItem('token');

    try {
      const response = await fetch(`${API_BASE_URL}/api/risks/${riskId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || 'Failed to delete risk.');
        return;
      }

      setRisks(prev => prev.filter(risk => risk._id !== riskId));
    } catch (err) {
      alert('Could not connect to the server.');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return <div className="risks-container"><p role="status">Loading risks…</p></div>;
  }

  // Split into two groups based on whether the current user created the risk
  const myReported = risks.filter(
    (r) => r.createdBy && r.createdBy._id === currentUserId
  );
  const assignedToMe = risks.filter(
    (r) => r.assignedTo && r.assignedTo._id === currentUserId
  );

  // Renders a table of risks; canEdit controls whether Edit/Delete buttons appear
  const renderTable = (list, canEdit) => {
    if (list.length === 0) {
      return <p className="risks-empty-msg">None yet.</p>;
    }

    return (
      <div className="risks-table-wrapper">
        <table role="table" className="data-table risks-table" aria-label={canEdit ? "Reported risks" : "Assigned risks"}>
          <thead>
            <tr role="row">
              <th scope="col" role="columnheader">Risk</th>
              <th scope="col" role="columnheader">Category</th>
              <th scope="col" role="columnheader">Score</th>
              <th scope="col" role="columnheader">Severity</th>
              <th scope="col" role="columnheader">Status</th>
              <th scope="col" role="columnheader">Reported</th>
              <th scope="col" role="columnheader">Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((risk) => (
              <tr role="row" key={risk._id}>
                <td role="cell"><span className="cell-label" aria-hidden="true">Risk</span>{risk.title}</td>
                <td role="cell"><span className="cell-label" aria-hidden="true">Category</span>{risk.category}</td>
                <td role="cell"><span className="cell-label" aria-hidden="true">Score</span><strong>{risk.score !== undefined ? risk.score : '—'}</strong></td>
                <td role="cell"><span className="cell-label" aria-hidden="true">Severity</span>
                  {risk.level ? (
                    <span className={`level-badge level-${risk.level.toLowerCase()}`}>
                      {risk.level}
                    </span>
                  ) : '—'}
                </td>
                <td role="cell"><span className="cell-label" aria-hidden="true">Status</span>
                  <span className={`status-badge status-${risk.status.toLowerCase().replace(' ', '-')}`}>
                    {risk.status}
                  </span>
                </td>
                <td role="cell"><span className="cell-label" aria-hidden="true">Reported</span>{formatDate(risk.createdAt)}</td>
                <td role="cell" className="action-buttons"><span className="cell-label" aria-hidden="true">Actions</span>
                  <button
                    onClick={() => navigate(`/risks/${risk._id}`)}
                    className="btn-view"
                  >
                    View
                  </button>
                  {canEdit && (
                    <>
                      <button
                        onClick={() => navigate(`/risks/${risk._id}/edit`)}
                        className="btn-edit"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(risk._id)}
                        className="btn-delete"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="risks-container">
      <div className="risks-header">
        <h1>My Risks</h1>
        <div className="risks-header-actions">
          <button onClick={() => navigate('/risks/new')} className="btn-primary">
            Report a risk
          </button>
        </div>
      </div>

      {error && <p role="alert" className="risks-error">{error}</p>}

      {!error && <>
      {/* Section 1: Risks I reported */}
      <section className="risks-section">
        <h2 className="risks-section-title">My Reported Risks</h2>
        {myReported.length === 0 ? (
          <div className="risks-empty">
            <p>You haven't reported any risks yet.</p>
            <Link to="/risks/new">Report your first risk</Link>
          </div>
        ) : (
          renderTable(myReported, true) // canEdit = true
        )}
      </section>

      {/* Section 2: Risks assigned to me */}
      <section className="risks-section">
        <h2 className="risks-section-title">Risks Assigned To Me</h2>
        {renderTable(assignedToMe, false)} {/* canEdit = false — can only View */}
      </section>
      </>}
    </div>
  );
}

export default RisksPage;
