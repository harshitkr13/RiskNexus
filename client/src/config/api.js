// client/src/config/api.js
// Centralized API configuration for RiskFlow frontend
// Falls back to http://localhost:5000 in local development if REACT_APP_API_URL is not set

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export default API_BASE_URL;
