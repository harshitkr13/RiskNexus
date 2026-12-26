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
  const [result, setResult] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [employeeError, setEmployeeError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [rowFeedback, setRowFeedback] = useState({});
  const [pending, setPending] = useState({});
  const [assignSelections, setAssignSelections] = useState({});
  const [statusSelections, setStatusSelections] = useState({});
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  const [query, setQuery] = useState({
    page: 1, search: '', category: '', status: '', level: '', sort: 'recent',
  });
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    async function loadEmployees() {
      try {
        const response = await fetch(API_BASE_URL + '/api/users/employees', {
          headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
          signal: controller.signal,
        });
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (response.ok) setEmployees(data);
        else setEmployeeError(data.message || 'Could not load employees. Refresh to retry.');
      } catch {
        if (!controller.signal.aborted) setEmployeeError('Could not load employees. Refresh to retry.');
      }
    }
    loadEmployees();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function loadPage() {
      try {
        const response = await fetch(API_BASE_URL + '/api/risks/register?' + new URLSearchParams(query), {
          headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (response.status === 401) {
          localStorage.removeItem('token');
          navigate('/login', { replace: true });
          return;
        }
        if (response.status === 403) {
          navigate('/dashboard', { replace: true });
          return;
        }
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok) throw new Error(data.message || 'Could not load risks.');
        const lastPage = Math.max(1, data.totalPages);
        if (query.page > lastPage) {
          setLoading(true);
          setQuery(current => ({ ...current, page: lastPage }));
          return;
        }
        setResult(data);
        setError('');
        setLoading(false);
      } catch (failure) {
        if (!controller.signal.aborted) {
          setError(failure.message || 'Could not load risks.');
          setLoading(false);
        }
      }
    }
    const timer = setTimeout(loadPage, query.search ? 200 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [navigate, query, revision]);

  function changeQuery(changes) {
    setLoading(true);
    setError('');
    setQuery(current => ({ ...current, page: 1, ...changes }));
  }

  const risks = result?.risks ?? [];
  const assigneeFor = risk => assignSelections[risk._id] ?? risk.assignedTo?._id ?? '';
  const statusFor = risk => statusSelections[risk._id] ?? risk.status;

  const updateRisk = async (row, action) => {
    const riskId = row._id;
    if (pending[riskId]) return;
    const assigning = action === 'assign';
    const body = assigning
      ? { assignedTo: assigneeFor(row) }
      : { status: statusFor(row) };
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

      setResult(previous => previous && ({
        ...previous,
        risks: previous.risks.map(row => row._id === riskId ? risk : row),
      }));
      if (assigning) setAssignSelections(prev => ({ ...prev, [riskId]: undefined }));
      setStatusSelections(prev => ({ ...prev, [riskId]: undefined }));
      feedback(assigning ? 'Assignment saved.' : 'Status saved.');
      setNotice(row.title + (assigning ? ' assignment saved.' : ' status saved.'));
      setRevision(prev => prev + 1);
    } catch {
      feedback('Could not connect to the server.', true);
    } finally {
      setPending(prev => ({ ...prev, [riskId]: false }));
    }
  };

  const hasFilters = Boolean(query.search.trim() || query.category || query.status || query.level);
  const total = result?.total ?? 0;
  const firstRow = (query.page - 1) * (result?.pageSize ?? 0) + 1;

  return (
    <div className="manager-page">

      <div className="manager-container">
        <div className="manager-header">
          <div><h1>Risk register</h1><p>Review reported risks, assign owners, and update status.</p></div>
        </div>

        {error && <p role="alert" className="manager-error">{error}</p>}
        {employeeError && <p role="alert" className="manager-error">{employeeError}</p>}

        {/* ── Phase 9.1: Filter Bar ───────────────────────────────────────── */}
        <div className="filter-bar">
          <div className="filter-group filter-search">
            <label htmlFor="filter-title">Search risks</label>
            <input
              type="text"
              placeholder="Search risks by title..."
              id="filter-title"
              maxLength={200}
              value={query.search}
              onChange={(e) => changeQuery({ search: e.target.value })}
              className="filter-input"
            />
          </div>

          <div className="filter-group">
            <label htmlFor="filter-category">Category</label>
            <select
              id="filter-category"
              value={query.category}
              onChange={(e) => changeQuery({ category: e.target.value })}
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
              value={query.status}
              onChange={(e) => changeQuery({ status: e.target.value })}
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
              value={query.level}
              onChange={(e) => changeQuery({ level: e.target.value })}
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
            <select id="filter-sort" className="filter-select" value={query.sort}
              onChange={e => changeQuery({ sort: e.target.value })}>
              <option value="recent">Newest first</option>
              <option value="score">Highest score first</option>
            </select>
          </div>

          {(hasFilters || query.search) && (
            <button onClick={() => changeQuery({ search: '', category: '', status: '', level: '' })} className="btn-clear-filters">
              Clear Filters
            </button>
          )}
        </div>

        <p role="status" className="filter-results-counter">
          {loading ? 'Loading risks…' : !error && total > 0 &&
            `Showing ${firstRow}–${firstRow + risks.length - 1} of ${total} risks`}
        </p>
        <div role="status">{notice}</div>
        {(result?.totalPages > 1 || query.page > 1) && (
          <nav className="register-pagination" aria-label="Risk register pages">
            <button type="button" className="btn-secondary" aria-disabled={loading || query.page <= 1}
              onClick={() => !loading && query.page > 1 && changeQuery({ page: query.page - 1 })}>Previous page</button>
            <span aria-live="polite">
              {loading ? `Loading page ${query.page}` : error ? 'Page unavailable' :
                `Page ${query.page} of ${result.totalPages}`}
            </span>
            <button type="button" className="btn-secondary"
              aria-disabled={loading || Boolean(error) || query.page >= result.totalPages}
              onClick={() => !loading && !error && query.page < result.totalPages && changeQuery({ page: query.page + 1 })}>Next page</button>
          </nav>
        )}
        {!loading && !error && (risks.length === 0 ? (
          <p className="manager-empty">
            {hasFilters ? 'No risks match your current filters.' : 'No risks reported yet.'}
          </p>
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
                {risks.map((risk) => (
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
                        value={assigneeFor(risk)}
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
                        onClick={() => updateRisk(risk, 'assign')}
                        disabled={pending[risk._id] || !assigneeFor(risk) || Boolean(employeeError)}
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
                        value={statusFor(risk)}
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
                        onClick={() => updateRisk(risk, 'status')}
                        disabled={pending[risk._id] || statusFor(risk) === risk.status}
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
        ))}
        {error && <button type="button" className="btn-secondary"
          onClick={() => changeQuery({ page: query.page })}>Retry</button>}
      </div>
    </div>
  );
}

export default ManagerRisksPage;
