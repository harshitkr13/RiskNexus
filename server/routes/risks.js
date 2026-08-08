// routes/risks.js
// Handles all CRUD operations for risks.
// Every route here is protected — the user must be logged in.

const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Risk = require('../models/Risk');
const protect = require('../middleware/auth');

// Apply the protect middleware to ALL routes in this file.
// This means every request must include a valid JWT token.
router.use(protect);

// ─── Helper: Check if a string is a valid MongoDB ObjectId ───────────────────
// Prevents the server from crashing when someone passes an invalid ID like /api/risks/abc
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// ─── Helper: Calculate Risk Score and Level ───────────────────────────────────
// Score = likelihood × impact (always an integer between 1 and 25)
// Level is determined from the score using the standard risk matrix rules.
//
// This function is called by BOTH the create and update routes.
// The frontend never sends score or level — they are always computed here.
const calculateRiskScore = (likelihood, impact) => {
  const score = likelihood * impact;

  let level;
  if (score >= 20) {
    level = 'Critical';
  } else if (score >= 12) {
    level = 'High';
  } else if (score >= 6) {
    level = 'Medium';
  } else {
    level = 'Low';
  }

  return { score, level };
};

// ─── POST /api/risks ──────────────────────────────────────────────────────────
// Creates a new risk for the logged-in user.
// The frontend sends: title, description, category, likelihood, impact
// The backend calculates: score, level
// We automatically set: createdBy = req.user.id, status = "Open"
router.post('/', async (req, res) => {
  const { title, description, category, likelihood, impact } = req.body;
  // NOTE: even if the frontend sends score or level, we destructure only what we need
  // and recalculate score/level ourselves below — the frontend cannot override them.

  // Basic validation
  if (!title || !description || !category || !likelihood || !impact) {
    return res.status(400).json({ message: 'Please provide all required fields.' });
  }

  // Validate likelihood and impact ranges (1–5)
  if (likelihood < 1 || likelihood > 5 || impact < 1 || impact > 5) {
    return res.status(400).json({ message: 'Likelihood and Impact must be between 1 and 5.' });
  }

  try {
    // Calculate score and level on the backend
    // score = likelihood × impact
    const { score, level } = calculateRiskScore(Number(likelihood), Number(impact));

    const risk = await Risk.create({
      title,
      description,
      category,
      likelihood,
      impact,
      score,   // calculated by the backend — ignored if sent by frontend
      level,   // calculated by the backend — ignored if sent by frontend
      createdBy: req.user.id,
      // status defaults to "Open" as defined in the model
    });

    res.status(201).json(risk);
  } catch (error) {
    console.error('Create risk error:', error.message);
    res.status(500).json({ message: 'Server error while creating risk.' });
  }
});

// ─── GET /api/risks ───────────────────────────────────────────────────────────
// Returns all risks created by the currently logged-in user.
// Phase 3: employees only see their own risks.
router.get('/', async (req, res) => {
  try {
    const risks = await Risk.find({ createdBy: req.user.id })
      .sort({ createdAt: -1 }); // newest risks appear first

    res.json(risks);
  } catch (error) {
    console.error('Get risks error:', error.message);
    res.status(500).json({ message: 'Server error while fetching risks.' });
  }
});

// ─── GET /api/risks/:id ───────────────────────────────────────────────────────
// Returns a single risk by ID.
// Security: only the user who created the risk can view it.
router.get('/:id', async (req, res) => {
  // Check for invalid MongoDB ID before hitting the database
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid risk ID.' });
  }

  try {
    const risk = await Risk.findById(req.params.id);

    // Risk does not exist in the database
    if (!risk) {
      return res.status(404).json({ message: 'Risk not found.' });
    }

    // Risk exists but belongs to a different user
    // We return 404 (not 403) to avoid revealing that the risk exists
    if (risk.createdBy.toString() !== req.user.id) {
      return res.status(404).json({ message: 'Risk not found.' });
    }

    res.json(risk);
  } catch (error) {
    console.error('Get risk error:', error.message);
    res.status(500).json({ message: 'Server error while fetching risk.' });
  }
});

// ─── PUT /api/risks/:id ───────────────────────────────────────────────────────
// Updates a risk.
// Security: only the user who created the risk can update it.
// Editable: title, description, category, likelihood, impact
// NOT editable: createdBy, status (status management is Phase 6)
// Phase 4: score and level are ALWAYS recalculated from likelihood × impact.
//          The frontend cannot override them.
router.put('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid risk ID.' });
  }

  try {
    const risk = await Risk.findById(req.params.id);

    if (!risk) {
      return res.status(404).json({ message: 'Risk not found.' });
    }

    // Only the owner can edit their risk
    if (risk.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to update this risk.' });
    }

    // Extract only the fields we allow the user to update
    const { title, description, category, likelihood, impact } = req.body;
    // NOTE: even if the frontend sends score or level, they are not destructured
    // and will never be applied — we recalculate them below.

    // Update only the fields that were provided
    if (title !== undefined) risk.title = title;
    if (description !== undefined) risk.description = description;
    if (category !== undefined) risk.category = category;
    if (likelihood !== undefined) risk.likelihood = likelihood;
    if (impact !== undefined) risk.impact = impact;

    // After updating likelihood or impact, always recalculate score and level.
    // We use the current values on the risk object (already updated above).
    const { score, level } = calculateRiskScore(
      Number(risk.likelihood),
      Number(risk.impact)
    );
    risk.score = score;
    risk.level = level;

    const updatedRisk = await risk.save();

    res.json(updatedRisk);
  } catch (error) {
    console.error('Update risk error:', error.message);
    res.status(500).json({ message: 'Server error while updating risk.' });
  }
});

// ─── DELETE /api/risks/:id ────────────────────────────────────────────────────
// Deletes a risk.
// Security: only the user who created the risk can delete it.
router.delete('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid risk ID.' });
  }

  try {
    const risk = await Risk.findById(req.params.id);

    if (!risk) {
      return res.status(404).json({ message: 'Risk not found.' });
    }

    // Only the owner can delete their risk
    if (risk.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to delete this risk.' });
    }

    await risk.deleteOne();

    res.json({ message: 'Risk deleted successfully' });
  } catch (error) {
    console.error('Delete risk error:', error.message);
    res.status(500).json({ message: 'Server error while deleting risk.' });
  }
});

module.exports = router;
