// server.js
// Entry point for the RiskFlow Express backend

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const dotenv = require('dotenv');
const dns = require('dns');
const connectDB = require('./config/db');

// Load environment variables from .env file
dotenv.config();

// Use Google DNS for MongoDB Atlas SRV lookup
dns.setServers(['8.8.8.8']);

// Connect to MongoDB
connectDB();

// Create the Express application
const app = express();

// ─── Middleware ────────────────────────────────────────────────────────────────

// Set security HTTP headers using Helmet
app.use(helmet());

// Allow requests from the configured frontend origin (CORS)
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
}));

// Parse incoming JSON request bodies
app.use(express.json());

// ─── Routes ───────────────────────────────────────────────────────────────────

// Health check route — used to verify the backend is running
app.use('/api/health', require('./routes/health'));

// Authentication routes — register, login, get current user
app.use('/api/auth', require('./routes/auth'));

// Risk CRUD routes — create, read, update, delete risks
app.use('/api/risks', require('./routes/risks'));

// User routes — manager-only endpoints (e.g. list of employees for assignment)
app.use('/api/users', require('./routes/users'));

// ─── Start Server ─────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
