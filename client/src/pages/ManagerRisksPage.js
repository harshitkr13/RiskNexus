// src/pages/ManagerRisksPage.js
// Protected page — only accessible to users with role "manager".
// Phase 5: Shows ALL risks across all users.
//          Allows the manager to assign a risk to an employee.
//          Allows the manager to update the status of any risk.

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API_BASE_URL from '../config/api';
import { CATEGORIES as CATEGORY_OPTIONS } from '../config/riskOptions';
import './ManagerRisksPage.css';

// Valid status, category, and level options for filters
const STATUS_OPTIONS = ['Open', 'Under Review', 'In Progress', 'Resolved'];
const LEVEL_OPTIONS = ['Low', 'Medium', 'High', 'Critical'];

function ManagerRisksPage() {
  const [risks, setRisks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [employeeError, setEmployeeError] = useState('');
  const [rowFeedback, setRowFeedback] = useState({});
  const [pending, setPending] = useState({});
  const [sortOrder, setSortOrder] = useState('recent');

  // Per-row state for the assign dropdown and status dropdown
  // assignSelections: { [riskId]: selectedUserId }
  // statusSelections: { [riskId]: selectedStatus }
  const [assignSelections, setAssignSelections] = useState({});
  const [statusSelections, setStatusSelections] = useState({});

  // Phase 9.1: Search and Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');

  const navigate = useNavigate();


  useEffect(() => {
    const controller = new AbortController();
    const fetchData = async () => {
      const token = localStorage.getItem('token');

      if (!token) {
        navigate('/login');
        return;
      }

      try {
        // Fetch all risks and the employee list in parallel
        const [risksRes, empRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/risks?view=register`, {
            headers: { 'Authorization': `Bearer ${token}` },
            signal: controller.signal,
          }),
          fetch(`${API_BASE_URL}/api/users/employees`, {
            headers: { 'Authorization': `Bearer ${token}` },
            signal: controller.signal,
          }),
        ]);

        const register = await risksRes.json();
        const empData = await empRes.json();
        if (controller.signal.aborted) return;

        if (empRes.status === 403) {
          navigate('/dashboard');
          return;
        }
        if (!risksRes.ok) {
          // If 403, the user is not a manager — redirect to dashboard
          if (risksRes.status === 403) {
            navigate('/dashboard');
            return;
          }
          setError(register.message || 'Failed to load data.');
          setLoading(false);
          return;
        }

        const risksData = register.risks;
        setRisks(risksData);
        if (empRes.ok && Array.isArray(empData)) {
          setEmployees(empData);
        } else {
          setEmployeeError(empData?.message || 'Could not load employees. Refresh to retry.');
        }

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
      } catch {
        if (controller.signal.aborted) return;
        setError('Could not connect to the server.');
        setLoading(false);
      }
    };

    fetchData();
    return () => controller.abort();
  }, [navigate]);

  const updateRisk = async (riskId, action) => {
    if (pending[riskId]) return;
    const assigning = action === 'assign';
    const body = assigning
      ? { assignedTo: assignSelections[riskId] }
      : { status: statusSelections[riskId] };
    if (assigning && !body.assignedTo) return;

    const feedback = (message, error = false) => {
      setRowFeedback(prev => ({ ...prev, [riskId]: { message, error } }));
    };
    setPending(prev => ({ ...prev, [riskId]: action }));
    feedback('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/api/risks/${riskId}/${action}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      const risk = await response.json();
      if (!response.ok) {
        feedback(risk.message || 'Failed to update risk.', true);
        return;
      }

      setRisks(prev => prev.map(row => row._id === riskId ? risk : row));
      setAssignSelections(prev => ({ ...prev, [riskId]: risk.assignedTo?._id || '' }));
      setStatusSelections(prev => ({ ...prev, [riskId]: risk.status }));
      feedback(assigning ? 'Assignment saved.' : 'Status saved.');
    } catch {
      feedback('Could not connect to the server.', true);
    } finally {
      setPending(prev => ({ ...prev, [riskId]: false }));
    }
  };

  // ── Phase 9.1: Client-Side Search & Filter Logic ─────────────────────────────
  const filteredRisks = risks.filter((risk) => {
    // Title search (case-insensitive partial match)
    const matchesSearch = risk.title
      .toLowerCase()
      .includes(searchQuery.toLowerCase().trim());

    // Category filter
    const matchesCategory = selectedCategory === '' || risk.category === selectedCategory;

    // Status filter
    const matchesStatus = selectedStatus === '' || risk.status === selectedStatus;

    // Level filter
    const matchesLevel = selectedLevel === '' || risk.level === selectedLevel;

    return matchesSearch && matchesCategory && matchesStatus && matchesLevel;
  });

  if (sortOrder === 'score') filteredRisks.sort((a, b) => b.score - a.score);

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setSelectedStatus('');
    setSelectedLevel('');
  };

  if (loading) {
    return <div className="manager-container"><p role="status">Loading risks…</p></div>;
  }

  return (
    <div className="manager-page">

      <div className="manager-container">
        <div className="manager-header">
          <div><h1>Risk register</h1><p>Review reported risks, assign owners, and update status.</p></div>
        </div>

        {error && <p role="alert" className="manager-error">{error}</p>}
        {employeeError && <p role="alert" className="manager-error">{employeeError}</p>}

        {error ? null : risks.length === 0 ? (
          <p className="manager-empty">No risks reported yet.</p>
        ) : (
          <>
            {/* ── Phase 9.1: Filter Bar ───────────────────────────────────────── */}
            <div className="filter-bar">
              <div className="filter-group filter-search">
                <label htmlFor="filter-title">Search risks</label>
                <input
                  type="text"
                  placeholder="Search risks by title..."
                  id="filter-title"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="filter-input"
                />
              </div>

              <div className="filter-group">
                <label htmlFor="filter-category">Category</label>
                <select
                  id="filter-category"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="filter-select"
                >
                  <option value="">All Categories</option>
                  {CATEGORY_OPTIONS.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label htmlFor="filter-status">Status</label>
                <select
                  id="filter-status"
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="filter-select"
                >
                  <option value="">All Statuses</option>
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label htmlFor="filter-severity">Severity</label>
                <select
                  id="filter-severity"
                  value={selectedLevel}
                  onChange={(e) => setSelectedLevel(e.target.value)}
                  className="filter-select"
                >
                  <option value="">All severities</option>
                  {LEVEL_OPTIONS.map((lvl) => (
                    <option key={lvl} value={lvl}>{lvl}</option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label htmlFor="filter-sort">Sort risks</label>
                <select id="filter-sort" className="filter-select" value={sortOrder}
                  onChange={e => setSortOrder(e.target.value)}>
                  <option value="recent">Newest first</option>
                  <option value="score">Highest score first</option>
                </select>
              </div>

              {(searchQuery || selectedCategory || selectedStatus || selectedLevel) && (
                <button onClick={handleClearFilters} className="btn-clear-filters">
                  Clear Filters
                </button>
              )}
            </div>

            {/* ── Result Counter ────────────────────────────────────────────── */}
            <div className="filter-results-counter" aria-live="polite">
              Showing {filteredRisks.length} of {risks.length} risks
            </div>

            {/* ── Risk Table or Empty Filtered State ────────────────────────── */}
            {filteredRisks.length === 0 ? (
              <p className="manager-empty">No risks match your current filters.</p>
            ) : (
              <div className="manager-table-wrapper">
                <table role="table" className="data-table manager-table" aria-label="Organization risk register">
                  <thead>
                    <tr role="row">
                      <th scope="col" role="columnheader">Risk</th>
                      <th scope="col" role="columnheader">Category</th>
                      <th scope="col" role="columnheader">Score</th>
                      <th scope="col" role="columnheader">Severity</th>
                      <th scope="col" role="columnheader">Status</th>
                      <th scope="col" role="columnheader">Reporter</th>
                      <th scope="col" role="columnheader">Assignee</th>
                      <th scope="col" role="columnheader">Assignment</th>
                      <th scope="col" role="columnheader">Status update</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRisks.map((risk) => (
                      <tr role="row" key={risk._id}>
                        {/* Risk info */}
                        <td role="cell"><span className="cell-label" aria-hidden="true">Risk</span>
                          <Link className="manager-risk-title" to={`/risks/${risk._id}`}>{risk.title}</Link>
                        </td>
                        <td role="cell"><span className="cell-label" aria-hidden="true">Category</span>{risk.category}</td>
                        <td role="cell"><span className="cell-label" aria-hidden="true">Score</span><strong>{risk.score}</strong></td>
                        <td role="cell"><span className="cell-label" aria-hidden="true">Severity</span>
                          <span className={`level-badge level-${risk.level.toLowerCase()}`}>
                            {risk.level}
                          </span>
                        </td>
                        <td role="cell"><span className="cell-label" aria-hidden="true">Status</span>
                          <span className={`status-badge status-${risk.status.toLowerCase().replace(' ', '-')}`}>
                            {risk.status}
                          </span>
                        </td>
                        <td role="cell"><span className="cell-label" aria-hidden="true">Reporter</span>{risk.createdBy ? risk.createdBy.name : '—'}</td>
                        <td role="cell"><span className="cell-label" aria-hidden="true">Assignee</span>{risk.assignedTo ? risk.assignedTo.name : <em>Unassigned</em>}</td>

                        {/* Assign control */}
                        <td role="cell" className="manager-action-cell"><span className="cell-label" aria-hidden="true">Assignment</span>
                          <select
                            aria-label={`Assignee for ${risk.title}`}
                            disabled={pending[risk._id] || Boolean(employeeError)}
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
                            onClick={() => updateRisk(risk._id, 'assign')}
                            disabled={pending[risk._id] || !assignSelections[risk._id] || Boolean(employeeError)}
                            className="btn-assign"
                          >
                            {pending[risk._id] === "assign" ? "Saving…" : "Assign"}
                          </button>
                        </td>

                        {/* Status update control */}
                        <td role="cell" className="manager-action-cell"><span className="cell-label" aria-hidden="true">Status update</span>
                          <select
                            aria-label={`Status for ${risk.title}`}
                            disabled={pending[risk._id]}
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
                            onClick={() => updateRisk(risk._id, 'status')}
                            disabled={pending[risk._id] || statusSelections[risk._id] === risk.status}
                            className="btn-status"
                          >
                            {pending[risk._id] === "status" ? "Saving…" : "Update"}
                          </button>
                          {rowFeedback[risk._id]?.message && (
                            <p role={rowFeedback[risk._id].error ? 'alert' : 'status'}>
                              {rowFeedback[risk._id].message}
                            </p>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default ManagerRisksPage;
