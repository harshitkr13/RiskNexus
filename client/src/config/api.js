// client/src/config/api.js
// Centralized API configuration for RiskFlow frontend
// Falls back to the local API if VITE_API_URL is unset.

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default API_BASE_URL;
