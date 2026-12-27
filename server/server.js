// server.js
// Entry point for the RiskFlow Express backend

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const dotenv = require('dotenv');

const connectDB = require('./config/db');

// Load environment variables from .env file
if (require.main === module) dotenv.config();

// Create the Express application
const app = express();
// Set only to known ingress addresses/CIDRs where the proxy overwrites X-Forwarded-For.
if (process.env.TRUSTED_PROXY_CIDRS) {
  app.set('trust proxy', process.env.TRUSTED_PROXY_CIDRS.split(',').map(value => value.trim()));
}

// ─── Middleware ────────────────────────────────────────────────────────────────

// Set security HTTP headers using Helmet
app.use(helmet());

// Allow requests from the configured frontend origin (CORS)
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
}));

// Parse incoming JSON request bodies
app.use(express.json());
app.use('/api', require('./middleware/releaseWrites').gateReleaseWrites);

// ─── Routes ───────────────────────────────────────────────────────────────────

// Health check route — used to verify the backend is running
app.use('/api/health', require('./routes/health'));

// Authentication routes — register, login, get current user
app.use('/api/auth', require('./routes/auth'));

// Risk CRUD routes — create, read, update, delete risks
app.use('/api/risks', require('./routes/risks'));

// User routes — manager-only endpoints (e.g. list of employees for assignment)
app.use('/api/users', require('./routes/users'));

// Keep parser and framework diagnostics out of public API responses.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Request too large.' });
  if (error.status === 400) return res.status(400).json({ message: 'Invalid request.' });
  return res.status(500).json({ message: 'Unexpected server error.' });
});

// ─── Start Server ─────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  connectDB().then(() => app.listen(PORT)).catch(() => {
    console.error('Startup failed. Check database availability and required configuration.');
    process.exit(1);
  });
}
module.exports = app;
