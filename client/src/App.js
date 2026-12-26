// src/App.js
// Root component of the application.
// Sets up React Router with all application routes.
//
// Routes:
//   /                     → LandingPage (redirects to /dashboard if logged in)
//   /register             → RegisterPage
//   /login                → LoginPage
//   /dashboard            → DashboardPage        (protected — redirects manager to /manager/dashboard)
//   /risks                → RisksPage            (protected — employee)
//   /risks/new            → NewRiskPage          (protected — employee)
//   /risks/:id            → RiskDetailsPage      (protected — any role)
//   /risks/:id/edit       → EditRiskPage         (protected — employee, owner only)
//   /manager/dashboard    → ManagerDashboardPage (protected — manager only)
//   /manager/risks        → ManagerRisksPage     (protected — manager only)

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useParams } from 'react-router-dom';

import HomePage from './pages/HomePage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import RisksPage from './pages/RisksPage';
import NewRiskPage from './pages/NewRiskPage';
import RiskDetailsPage from './pages/RiskDetailsPage';
import EditRiskPage from './pages/EditRiskPage';
import ManagerRisksPage from './pages/ManagerRisksPage';
import ManagerDashboardPage from './pages/ManagerDashboardPage';

// ─── PrivateRoute ─────────────────────────────────────────────────────────────
// Redirects to /login if the user is not logged in (no token in localStorage).
// Used for all protected pages regardless of role.
function PrivateRoute({ children }) {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" />;
  }
  return children;
}

// ─── ManagerRoute ─────────────────────────────────────────────────────────────
// Redirects to /login if not logged in.
// Redirects to /dashboard if the user is logged in but is NOT a manager.
//
// How we know the role without an API call:
//   The JWT payload includes { id, role }. We decode it client-side for the
//   redirect decision only. The backend ALWAYS re-validates the token and role
//   on every API request — this is just a UX redirect, not a security gate.
function ManagerRoute({ children }) {
  const token = localStorage.getItem('token');

  if (!token) {
    return <Navigate to="/login" />;
  }

  // Decode the JWT payload (middle part, base64) — no library needed
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (payload.role !== 'manager') {
      return <Navigate to="/dashboard" />;
    }
  } catch (e) {
    // Malformed token — send to login
    return <Navigate to="/login" />;
  }

  return children;
}

function RiskRoute({ Page }) {
  const { id } = useParams();
  return <Page key={id} />;
}

function NotFound() {
  const signedIn = localStorage.getItem('token');
  return (
    <main className="risk-form-container">
      <div className="risk-form-card">
        <h1>Page not found</h1>
        <p>Check the address or return to {signedIn ? 'your dashboard' : 'the home page'}.</p>
        <Link to={signedIn ? '/dashboard' : '/'}>{signedIn ? 'Dashboard' : 'Home'}</Link>
      </div>
    </main>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Protected routes — any authenticated user */}
        <Route path="/dashboard" element={<PrivateRoute><DashboardPage /></PrivateRoute>} />
        <Route path="/risks/:id" element={<PrivateRoute><RiskRoute Page={RiskDetailsPage} /></PrivateRoute>} />

        {/* Protected routes — employees (backend enforces ownership) */}
        <Route path="/risks" element={<PrivateRoute><RisksPage /></PrivateRoute>} />
        <Route path="/risks/new" element={<PrivateRoute><NewRiskPage /></PrivateRoute>} />
        <Route path="/risks/:id/edit" element={<PrivateRoute><RiskRoute Page={EditRiskPage} /></PrivateRoute>} />

        {/* Manager-only routes */}
        <Route path="/manager/dashboard" element={<ManagerRoute><ManagerDashboardPage /></ManagerRoute>} />
        <Route path="/manager/risks" element={<ManagerRoute><ManagerRisksPage /></ManagerRoute>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
