// src/App.js
// Root component of the application.
// Sets up React Router with all application routes.
//
// Routes:
//   /                → LandingPage (redirects to /dashboard if logged in)
//   /register        → RegisterPage
//   /login           → LoginPage
//   /dashboard       → DashboardPage       (protected)
//   /risks           → RisksPage           (protected)
//   /risks/new       → NewRiskPage         (protected)
//   /risks/:id       → RiskDetailsPage     (protected)
//   /risks/:id/edit  → EditRiskPage        (protected)

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import HomePage from './pages/HomePage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import RisksPage from './pages/RisksPage';
import NewRiskPage from './pages/NewRiskPage';
import RiskDetailsPage from './pages/RiskDetailsPage';
import EditRiskPage from './pages/EditRiskPage';

// PrivateRoute — wraps a component and redirects to /login if no token is found
function PrivateRoute({ children }) {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" />;
  }
  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Protected routes — redirect to /login if no token */}
        <Route path="/dashboard" element={<PrivateRoute><DashboardPage /></PrivateRoute>} />
        <Route path="/risks" element={<PrivateRoute><RisksPage /></PrivateRoute>} />
        <Route path="/risks/new" element={<PrivateRoute><NewRiskPage /></PrivateRoute>} />
        <Route path="/risks/:id" element={<PrivateRoute><RiskDetailsPage /></PrivateRoute>} />
        <Route path="/risks/:id/edit" element={<PrivateRoute><EditRiskPage /></PrivateRoute>} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
