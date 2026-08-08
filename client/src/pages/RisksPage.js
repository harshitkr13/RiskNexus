// src/pages/RisksPage.js
// Protected page — shows all risks created by the logged-in user.
//
// Flow:
//   1. On load, fetch GET /api/risks with the JWT token.
//   2. Display each risk in a list with View, Edit, Delete buttons.
//   3. Delete uses window.confirm() for a confirmation dialog.
//   4. "Report New Risk" button navigates to /risks/new.

import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import './RisksPage.css';

function RisksPage() {
  const [risks, setRisks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const navigate = useNavigate();

  // Runs once when the page loads
  useEffect(() => {
    // Fetch all risks for the logged-in user
    // Defined inside useEffect so the empty [] dependency array is valid —
    // the function only ever needs to run once on mount.
    const fetchRisks = async () => {
      const token = localStorage.getItem('token');

      if (!token) {
        navigate('/login');
        return;
      }

      try {
        const response = await fetch('http://localhost:5000/api/risks', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          setError(data.message || 'Failed to fetch risks.');
          setLoading(false);
          return;
        }

        setRisks(data);
        setLoading(false);
      } catch (err) {
        setError('Could not connect to the server.');
        setLoading(false);
      }
    };

    fetchRisks();
  }, [navigate]); // navigate is stable (never changes), so this still runs only once

  // Handle delete button click
  const handleDelete = async (riskId) => {
    // Ask the user for confirmation before deleting
    const confirmed = window.confirm('Are you sure you want to delete this risk?');
    if (!confirmed) return;

    const token = localStorage.getItem('token');

    try {
      const response = await fetch(`http://localhost:5000/api/risks/${riskId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || 'Failed to delete risk.');
        return;
      }

      // Remove the deleted risk from the list without refetching
      setRisks(risks.filter((risk) => risk._id !== riskId));
    } catch (err) {
      alert('Could not connect to the server.');
    }
  };

  // Format the date stored in MongoDB into a readable string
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

      {risks.length === 0 ? (
        <div className="risks-empty">
          <p>No risks reported yet.</p>
          <Link to="/risks/new">Report your first risk</Link>
        </div>
      ) : (
        <div className="risks-table-wrapper">
          <table className="risks-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Likelihood</th>
                <th>Impact</th>
                <th>Score</th>
                <th>Level</th>
                <th>Status</th>
                <th>Reported On</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {risks.map((risk) => (
                <tr key={risk._id}>
                  <td>{risk.title}</td>
                  <td>{risk.category}</td>
                  <td>{risk.likelihood}</td>
                  <td>{risk.impact}</td>
                  <td><strong>{risk.score !== undefined ? risk.score : '—'}</strong></td>
                  <td>
                    {risk.level ? (
                      <span className={`level-badge level-${risk.level.toLowerCase()}`}>
                        {risk.level}
                      </span>
                    ) : '—'}
                  </td>
                  <td>
                    <span className="status-badge">{risk.status}</span>
                  </td>
                  <td>{formatDate(risk.createdAt)}</td>
                  <td className="action-buttons">
                    <button
                      onClick={() => navigate(`/risks/${risk._id}`)}
                      className="btn-view"
                    >
                      View
                    </button>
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default RisksPage;
