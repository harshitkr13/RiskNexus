// src/pages/ManagerRisksPage.js
// Protected page — only accessible to users with role "manager".
// Phase 5: Shows ALL risks across all users.
//          Allows the manager to assign a risk to an employee.
//          Allows the manager to update the status of any risk.

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './ManagerRisksPage.css';

// Valid status options for the status dropdown
const STATUS_OPTIONS = ['Open', 'Under Review', 'In Progress', 'Resolved'];

function ManagerRisksPage() {
  const [risks, setRisks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Per-row state for the assign dropdown and status dropdown
  // assignSelections: { [riskId]: selectedUserId }
  // statusSelections: { [riskId]: selectedStatus }
  const [assignSelections, setAssignSelections] = useState({});
  const [statusSelections, setStatusSelections] = useState({});

  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('token');

      if (!token) {
        navigate('/login');
        return;
      }

      try {
        // Fetch all risks and the employee list in parallel
        const [risksRes, empRes] = await Promise.all([
          fetch('http://localhost:5000/api/risks', {
            headers: { 'Authorization': `Bearer ${token}` },
          }),
          fetch('http://localhost:5000/api/users/employees', {
            headers: { 'Authorization': `Bearer ${token}` },
          }),
        ]);

        const risksData = await risksRes.json();
        const empData = await empRes.json();

        if (!risksRes.ok) {
          // If 403, the user is not a manager — redirect to dashboard
          if (risksRes.status === 403 || empRes.status === 403) {
            navigate('/dashboard');
            return;
          }
          setError(risksData.message || 'Failed to load data.');
          setLoading(false);
          return;
        }

        setRisks(risksData);
        setEmployees(empData);

        // Pre-fill each row's assign dropdown with the current assignedTo value
        const initialAssign = {};
        const initialStatus = {};
        risksData.forEach((r) => {
          initialAssign[r._id] = r.assignedTo ? r.assignedTo._id : '';
          initialStatus[r._id] = r.status;
        });
        setAssignSelections(initialAssign);
        setStatusSelections(initialStatus);

        setLoading(false);
      } catch (err) {
        setError('Could not connect to the server.');
        setLoading(false);
      }
    };

    fetchData();
  }, [navigate]);

  // ── Assign a risk to an employee ────────────────────────────────────────────
  const handleAssign = async (riskId) => {
    const token = localStorage.getItem('token');
    const selectedUserId = assignSelections[riskId];

    if (!selectedUserId) {
      alert('Please select an employee to assign this risk to.');
      return;
    }

    try {
      const response = await fetch(`http://localhost:5000/api/risks/${riskId}/assign`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ assignedTo: selectedUserId }),
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || 'Failed to assign risk.');
        return;
      }

      // Update the risk in local state — status becomes "Under Review"
      setRisks(risks.map((r) => (r._id === riskId ? data : r)));
      setStatusSelections((prev) => ({ ...prev, [riskId]: data.status }));
    } catch (err) {
      alert('Could not connect to the server.');
    }
  };

  // ── Update the status of a risk ─────────────────────────────────────────────
  const handleStatusUpdate = async (riskId) => {
    const token = localStorage.getItem('token');
    const selectedStatus = statusSelections[riskId];

    try {
      const response = await fetch(`http://localhost:5000/api/risks/${riskId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ status: selectedStatus }),
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || 'Failed to update status.');
        return;
      }

      // Update the risk in local state
      setRisks(risks.map((r) => (r._id === riskId ? data : r)));
    } catch (err) {
      alert('Could not connect to the server.');
    }
  };

  if (loading) {
    return <div className="manager-container"><p>Loading risks...</p></div>;
  }

  return (
    <div className="manager-page">

      {/* ── Manager Navbar ──────────────────────────────────────────── */}
      <nav className="app-nav">
        <div className="app-nav-logo" onClick={() => navigate('/manager/dashboard')}>
          RiskFlow
        </div>
        <div className="app-nav-links">
          <button className="app-nav-btn" onClick={() => navigate('/manager/dashboard')}>
            Dashboard
          </button>
          <button className="app-nav-btn active" onClick={() => navigate('/manager/risks')}>
            Manage Risks
          </button>
          <button className="app-nav-btn app-nav-logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </nav>

      <div className="manager-container">
        <div className="manager-header">
          <h1>Manage Risks</h1>
        </div>

        {error && <p className="manager-error">{error}</p>}

      {risks.length === 0 ? (
        <p className="manager-empty">No risks reported yet.</p>
      ) : (
        <div className="manager-table-wrapper">
          <table className="manager-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Score</th>
                <th>Level</th>
                <th>Status</th>
                <th>Reported By</th>
                <th>Assigned To</th>
                <th>Assign</th>
                <th>Update Status</th>
              </tr>
            </thead>
            <tbody>
              {risks.map((risk) => (
                <tr key={risk._id}>
                  {/* Risk info */}
                  <td>
                    <span
                      className="manager-risk-title"
                      onClick={() => navigate(`/risks/${risk._id}`)}
                      title="View details"
                    >
                      {risk.title}
                    </span>
                  </td>
                  <td>{risk.category}</td>
                  <td><strong>{risk.score}</strong></td>
                  <td>
                    <span className={`level-badge level-${risk.level.toLowerCase()}`}>
                      {risk.level}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge status-${risk.status.toLowerCase().replace(' ', '-')}`}>
                      {risk.status}
                    </span>
                  </td>
                  <td>{risk.createdBy ? risk.createdBy.name : '—'}</td>
                  <td>{risk.assignedTo ? risk.assignedTo.name : <em>Unassigned</em>}</td>

                  {/* Assign control */}
                  <td className="manager-action-cell">
                    <select
                      value={assignSelections[risk._id] || ''}
                      onChange={(e) =>
                        setAssignSelections((prev) => ({
                          ...prev,
                          [risk._id]: e.target.value,
                        }))
                      }
                      className="manager-select"
                    >
                      <option value="">-- Select Employee --</option>
                      {employees.map((emp) => (
                        <option key={emp._id} value={emp._id}>
                          {emp.name}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => handleAssign(risk._id)}
                      className="btn-assign"
                    >
                      Assign
                    </button>
                  </td>

                  {/* Status update control */}
                  <td className="manager-action-cell">
                    <select
                      value={statusSelections[risk._id] || risk.status}
                      onChange={(e) =>
                        setStatusSelections((prev) => ({
                          ...prev,
                          [risk._id]: e.target.value,
                        }))
                      }
                      className="manager-select"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => handleStatusUpdate(risk._id)}
                      className="btn-status"
                    >
                      Update
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </div>
    </div>
  );
}

export default ManagerRisksPage;
