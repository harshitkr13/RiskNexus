// routes/health.js
// A simple health check route to verify the backend is running

const express = require('express');
const router = express.Router();

// GET /api/health
// Returns { status: "OK" } so we can confirm the server is alive
router.get('/', (req, res) => {
  res.json({ status: 'OK' });
});

module.exports = router;
