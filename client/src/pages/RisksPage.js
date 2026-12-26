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
    return <div className="risks-container"><p>Loading risks...</p></div>;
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
        <table className="risks-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Category</th>
              <th>Score</th>
              <th>Level</th>
              <th>Status</th>
              <th>Reported On</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((risk) => (
              <tr key={risk._id}>
                <td>{risk.title}</td>
                <td>{risk.category}</td>
                <td><strong>{risk.score !== undefined ? risk.score : '—'}</strong></td>
                <td>
                  {risk.level ? (
                    <span className={`level-badge level-${risk.level.toLowerCase()}`}>
                      {risk.level}
                    </span>
                  ) : '—'}
                </td>
                <td>
                  <span className={`status-badge status-${risk.status.toLowerCase().replace(' ', '-')}`}>
                    {risk.status}
                  </span>
                </td>
                <td>{formatDate(risk.createdAt)}</td>
                <td className="action-buttons">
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
          <button onClick={() => navigate('/dashboard')} className="btn-secondary">
            Dashboard
          </button>
          <button onClick={() => navigate('/risks/new')} className="btn-primary">
            + Report New Risk
          </button>
        </div>
      </div>

      {error && <p className="risks-error">{error}</p>}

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
    </div>
  );
}

export default RisksPage;
