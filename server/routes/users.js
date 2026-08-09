// routes/users.js
// Phase 5: User-related routes for manager functionality.
// Currently only exposes a list of employees for the assignment dropdown.

const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect, requireManager } = require('../middleware/auth');

// ─── GET /api/users/employees ─────────────────────────────────────────────────
// MANAGER ONLY — returns a list of all employees.
// Used by the manager's "Assign Risk" dropdown.
//
// Security:
//   - protect: must be logged in
//   - requireManager: must be a manager
//   - .select('-password'): password hash is NEVER returned
router.get('/employees', protect, requireManager, async (req, res) => {
  try {
    // Find all users with role "employee", exclude the password field
    const employees = await User.find({ role: 'employee' }).select('name email');

    res.json(employees);
  } catch (error) {
    console.error('Get employees error:', error.message);
    res.status(500).json({ message: 'Server error while fetching employees.' });
  }
});

module.exports = router;
