// routes/risks.js
// Handles all CRUD operations for risks.
// Phase 5: role-based GET (employees see own + assigned; managers see all)
//          manager-only assign and status-update endpoints.

const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Risk = require('../models/Risk');
const User = require('../models/User');
const { protect, requireManager } = require('../middleware/auth');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Apply the protect middleware to ALL routes in this file.
// Every request must include a valid JWT token.
const validateRisk = require('../middleware/validateRisk');
router.use(protect);

// ─── Helper: Check if a string is a valid MongoDB ObjectId ───────────────────
// Prevents the server from crashing when someone passes an invalid ID like /api/risks/abc
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// ─── Helper: Calculate Risk Score and Level ───────────────────────────────────
// Score = likelihood × impact (always an integer between 1 and 25)
// Level is determined from the score using the standard risk matrix rules.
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
// The frontend sends: title, description, category, likelihood, impact + ML fields
// The backend calculates: score, level
// We automatically set: createdBy = req.user.id, status = "Open"
router.post('/', validateRisk, async (req, res) => {
  const { 
    title, description, category, likelihood, impact,
    affectedUsers, financialImpact, regulatoryImpact, detectionDifficulty, previousIncidents
  } = req.body;

  // Basic validation
  if (!title || !description || !category || !likelihood || !impact ||
      affectedUsers === undefined || financialImpact === undefined || 
      regulatoryImpact === undefined || detectionDifficulty === undefined || 
      previousIncidents === undefined) {
    return res.status(400).json({ message: 'Please provide all required fields.' });
  }

  // Validate likelihood and impact ranges (1–5)
  if (likelihood < 1 || likelihood > 5 || impact < 1 || impact > 5) {
    return res.status(400).json({ message: 'Likelihood and Impact must be between 1 and 5.' });
  }

  // Validate ML fields
  if (affectedUsers < 1 || affectedUsers > 5) return res.status(400).json({ message: 'Affected Users must be between 1 and 5.' });
  if (financialImpact < 0 || financialImpact > 5) return res.status(400).json({ message: 'Financial Impact must be between 0 and 5.' });
  if (regulatoryImpact < 0 || regulatoryImpact > 5) return res.status(400).json({ message: 'Regulatory Impact must be between 0 and 5.' });
  if (detectionDifficulty < 1 || detectionDifficulty > 5) return res.status(400).json({ message: 'Detection Difficulty must be between 1 and 5.' });
  if (previousIncidents < 0) return res.status(400).json({ message: 'Previous Incidents must be >= 0.' });

  try {
    const { score, level } = calculateRiskScore(Number(likelihood), Number(impact));

    const risk = await Risk.create({
      title,
      description,
      category,
      likelihood,
      impact,
      affectedUsers,
      financialImpact,
      regulatoryImpact,
      detectionDifficulty,
      previousIncidents,
      score,
      level,
      createdBy: req.user.id,
      // status defaults to "Open", assignedTo defaults to null
    });

    res.status(201).json(risk);
  } catch (error) {
    console.error('Create risk error:', error.message);
    res.status(500).json({ message: 'Server error while creating risk.' });
  }
});

// ─── GET /api/risks/summary ───────────────────────────────────────────────────
// MANAGER ONLY — returns aggregate counts by status and level.
// This route MUST be registered before /:id so Express does not try to
// interpret the string "summary" as a MongoDB ObjectId.
//
// The backend calculates all counts using countDocuments — no data is
// fetched into memory and no calculation happens in React.
router.get('/summary', requireManager, async (req, res) => {
  try {
    // Run all count queries in parallel using Promise.all for efficiency
    const [
      total,
      open,
      underReview,
      inProgress,
      resolved,
      critical,
      high,
      medium,
      low,
    ] = await Promise.all([
      Risk.countDocuments(),
      Risk.countDocuments({ status: 'Open' }),
      Risk.countDocuments({ status: 'Under Review' }),
      Risk.countDocuments({ status: 'In Progress' }),
      Risk.countDocuments({ status: 'Resolved' }),
      Risk.countDocuments({ level: 'Critical' }),
      Risk.countDocuments({ level: 'High' }),
      Risk.countDocuments({ level: 'Medium' }),
      Risk.countDocuments({ level: 'Low' }),
    ]);

    res.json({
      total,
      status: { open, underReview, inProgress, resolved },
      level: { critical, high, medium, low },
    });
  } catch (error) {
    console.error('Summary error:', error.message);
    res.status(500).json({ message: 'Server error while loading summary.' });
  }
});

// ─── GET /api/risks ───────────────────────────────────────────────────────────
// Phase 5: Role-based filtering
//
//   Manager → sees ALL risks (with createdBy and assignedTo populated)
//   Employee → sees risks they created OR risks assigned to them
//
// Both cases populate createdBy and assignedTo with name + email (no password).
router.get('/', async (req, res) => {

  try {
    let risks;

    if (req.user.role === 'manager') {
      // Managers see every risk in the system
      risks = await Risk.find()
        .populate('createdBy', 'name email')
        .populate('assignedTo', 'name email')
        .sort({ createdAt: -1 });
    } else {
      // Employees see risks they created OR risks assigned to them
      risks = await Risk.find({
        $or: [
          { createdBy: req.user.id },
          { assignedTo: req.user.id },
        ],
      })
        .populate('createdBy', 'name email')
        .populate('assignedTo', 'name email')
        .sort({ createdAt: -1 });
    }

    res.json(risks);
  } catch (error) {
    console.error('Get risks error:', error.message);
    res.status(500).json({ message: 'Server error while fetching risks.' });
  }
});

// ─── GET /api/risks/:id ───────────────────────────────────────────────────────
// Returns a single risk by ID.
// Phase 5: managers can view any risk; employees can view their own + assigned.
router.get('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid risk ID.' });
  }

  try {
    const risk = await Risk.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email');

    if (!risk) {
      return res.status(404).json({ message: 'Risk not found.' });
    }

    // Managers can view any risk
    if (req.user.role === 'manager') {
      return res.json(risk);
    }

    // Employees can only view risks they created or are assigned to
    const isCreator  = risk.createdBy?._id.toString() === req.user.id;
    const isAssignee = risk.assignedTo && risk.assignedTo._id.toString() === req.user.id;

    if (!isCreator && !isAssignee) {
      return res.status(404).json({ message: 'Risk not found.' });
    }

    res.json(risk);
  } catch (error) {
    console.error('Get risk error:', error.message);
    res.status(500).json({ message: 'Server error while fetching risk.' });
  }
});

// ─── PUT /api/risks/:id ───────────────────────────────────────────────────────
// Updates a risk's editable fields.
// Security: only the user who CREATED the risk can edit it.
// Phase 5: score and level recalculated; score/level cannot be sent by frontend.
router.put('/:id', validateRisk, async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid risk ID.' });
  }

  try {
    const risk = await Risk.findById(req.params.id);

    if (!risk) {
      return res.status(404).json({ message: 'Risk not found.' });
    }

    // Only the creator can edit — managers edit status/assignee via dedicated endpoints
    if (risk.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to update this risk.' });
    }

    const { 
      title, description, category, likelihood, impact,
      affectedUsers, financialImpact, regulatoryImpact, detectionDifficulty, previousIncidents
    } = req.body;

    if (title !== undefined) risk.title = title;
    if (description !== undefined) risk.description = description;
    if (category !== undefined) risk.category = category;
    
    if (likelihood !== undefined) {
      if (likelihood < 1 || likelihood > 5) return res.status(400).json({ message: 'Likelihood must be between 1 and 5.' });
      risk.likelihood = likelihood;
    }
    if (impact !== undefined) {
      if (impact < 1 || impact > 5) return res.status(400).json({ message: 'Impact must be between 1 and 5.' });
      risk.impact = impact;
    }
    
    if (affectedUsers !== undefined) {
      if (affectedUsers < 1 || affectedUsers > 5) return res.status(400).json({ message: 'Affected Users must be between 1 and 5.' });
      risk.affectedUsers = affectedUsers;
    }
    if (financialImpact !== undefined) {
      if (financialImpact < 0 || financialImpact > 5) return res.status(400).json({ message: 'Financial Impact must be between 0 and 5.' });
      risk.financialImpact = financialImpact;
    }
    if (regulatoryImpact !== undefined) {
      if (regulatoryImpact < 0 || regulatoryImpact > 5) return res.status(400).json({ message: 'Regulatory Impact must be between 0 and 5.' });
      risk.regulatoryImpact = regulatoryImpact;
    }
    if (detectionDifficulty !== undefined) {
      if (detectionDifficulty < 1 || detectionDifficulty > 5) return res.status(400).json({ message: 'Detection Difficulty must be between 1 and 5.' });
      risk.detectionDifficulty = detectionDifficulty;
    }
    if (previousIncidents !== undefined) {
      if (previousIncidents < 0) return res.status(400).json({ message: 'Previous Incidents must be >= 0.' });
      risk.previousIncidents = previousIncidents;
    }

    // Always recalculate score and level after any edit
    const { score, level } = calculateRiskScore(
      Number(risk.likelihood),
      Number(risk.impact)
    );
    risk.score = score;
    risk.level = level;

    const updatedRisk = await risk.save();
    res.json(updatedRisk);
  } catch (error) {
    if (error.name === 'VersionError') return res.status(409).json({ message: 'Risk changed. Refresh and retry.' });
    console.error('Update risk error:', error.message);
    res.status(500).json({ message: 'Server error while updating risk.' });
  }
});

// ─── PUT /api/risks/:id/assign ────────────────────────────────────────────────
// MANAGER ONLY — assigns a risk to an employee.
// Automatically sets status to "Under Review".
//
// Request body: { assignedTo: "<userId>" }
router.put('/:id/assign', requireManager, async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid risk ID.' });
  }

  const { assignedTo } = req.body;

  if (!assignedTo) {
    return res.status(400).json({ message: 'Please provide a user ID to assign to.' });
  }

  if (!isValidId(assignedTo)) {
    return res.status(400).json({ message: 'Invalid assignee user ID.' });
  }

  try {
    const risk = await Risk.findById(req.params.id);

    if (!risk) {
      return res.status(404).json({ message: 'Risk not found.' });
    }

    // Verify the assignee is a real user (must be an employee)
    const assignee = await User.findById(assignedTo).select('-password');
    if (!assignee || assignee.role !== 'employee') {
      return res.status(404).json({ message: 'Assignee user not found.' });
    }

    // Set assignment and automatically change status to Under Review
    if (String(risk.assignedTo) !== assignedTo) {
      risk.assignedTo = assignedTo;
      risk.status = 'Under Review';
    }

    const updatedRisk = await risk.save();

    // Return the updated risk with populated user fields
    await updatedRisk.populate('createdBy', 'name email');
    await updatedRisk.populate('assignedTo', 'name email');

    res.json(updatedRisk);
  } catch (error) {
    if (error.name === 'VersionError') return res.status(409).json({ message: 'Risk changed. Refresh and retry.' });
    console.error('Assign risk error:', error.message);
    res.status(500).json({ message: 'Server error while assigning risk.' });
  }
});

// ─── PUT /api/risks/:id/status ────────────────────────────────────────────────
// MANAGER ONLY — updates the status of a risk.
// Allowed values: "Open", "Under Review", "In Progress", "Resolved"
//
// Request body: { status: "In Progress" }
router.put('/:id/status', requireManager, async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid risk ID.' });
  }

  const ALLOWED_STATUSES = ['Open', 'Under Review', 'In Progress', 'Resolved'];
  const { status } = req.body;

  if (!status || !ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({
      message: `Invalid status. Must be one of: ${ALLOWED_STATUSES.join(', ')}.`,
    });
  }

  try {
    const risk = await Risk.findById(req.params.id);

    if (!risk) {
      return res.status(404).json({ message: 'Risk not found.' });
    }

    risk.status = status;
    const updatedRisk = await risk.save();

    await updatedRisk.populate('createdBy', 'name email');
    await updatedRisk.populate('assignedTo', 'name email');

    res.json(updatedRisk);
  } catch (error) {
    if (error.name === 'VersionError') return res.status(409).json({ message: 'Risk changed. Refresh and retry.' });
    console.error('Update status error:', error.message);
    res.status(500).json({ message: 'Server error while updating status.' });
  }
});

// ─── DELETE /api/risks/:id ────────────────────────────────────────────────────
// Deletes a risk.
// Security: only the user who created the risk (or a manager) can delete it.
router.delete('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid risk ID.' });
  }

  try {
    const risk = await Risk.findById(req.params.id);

    if (!risk) {
      return res.status(404).json({ message: 'Risk not found.' });
    }

    // Managers can delete any risk; employees can only delete their own
    const isCreator = risk.createdBy.toString() === req.user.id;
    const isManager = req.user.role === 'manager';

    if (!isCreator && !isManager) {
      return res.status(403).json({ message: 'Not authorized to delete this risk.' });
    }

    await risk.deleteOne();

    res.json({ message: 'Risk deleted successfully' });
  } catch (error) {
    console.error('Delete risk error:', error.message);
    res.status(500).json({ message: 'Server error while deleting risk.' });
  }
});

// ─── GET /api/risks/:id/ml-prediction ───────────────────────────────────────
// MANAGER ONLY — Fetches ML Risk Assessment from Python Service
router.get('/:id/ml-prediction', requireManager, async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid risk ID.' });
  }

  try {
    const risk = await Risk.findById(req.params.id);

    if (!risk) {
      return res.status(404).json({ message: 'Risk not found.' });
    }

    // Check if ML fields exist
    if (risk.affectedUsers === undefined || risk.financialImpact === undefined || 
        risk.regulatoryImpact === undefined || risk.detectionDifficulty === undefined || 
        risk.previousIncidents === undefined) {
      return res.status(400).json({ message: 'ML assessment unavailable for this risk. Please edit this risk and provide all required ML information.' });
    }

    const payload = {
      category: risk.category,
      likelihood: risk.likelihood,
      impact: risk.impact,
      affectedUsers: risk.affectedUsers,
      financialImpact: risk.financialImpact,
      regulatoryImpact: risk.regulatoryImpact,
      detectionDifficulty: risk.detectionDifficulty,
      previousIncidents: risk.previousIncidents
    };

    const mlUrl = process.env.ML_SERVICE_URL || 'http://localhost:5001';
    
    // We use dynamic import for node-fetch if not available, but since this is a simple fetch, 
    // we can use global fetch if Node 18+. Let's assume Node 18+ or we'll use a try/catch
    try {
      const response = await fetch(`${mlUrl}/predict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(60000)
      });

      if (!response.ok) {
        return res.status(503).json({ message: 'ML prediction service is currently unavailable.' });
      }

      const data = await response.json();
      res.json(data);
    } catch (fetchErr) {
      console.error('Python ML service error:', fetchErr.message);
      return res.status(503).json({ message: 'ML prediction service is currently unavailable.' });
    }

  } catch (error) {
    console.error('ML Prediction endpoint error:', error.message);
    res.status(500).json({ message: 'Server error while generating ML assessment.' });
  }
});

// ─── POST /api/risks/:id/ai-assessment ──────────────────────────────────────
// MANAGER ONLY — Generates a Generative AI risk summary and mitigation suggestions
// using Google Gemini. The API key is stored server-side only (GEMINI_API_KEY).
// AI output is advisory — it does NOT modify the risk record in MongoDB.
router.post('/:id/ai-assessment', requireManager, async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid risk ID.' });
  }

  // Check if GEMINI_API_KEY is configured
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ message: 'AI assessment is currently unavailable. API key not configured.' });
  }

  try {
    const risk = await Risk.findById(req.params.id);

    if (!risk) {
      return res.status(404).json({ message: 'Risk not found.' });
    }

    // Build the prompt with risk information — no user/auth data is sent
    const prompt = `You are an enterprise risk management advisor. Analyze the following organizational risk and provide a structured assessment.

Risk Details:
- Title: ${risk.title}
- Description: ${risk.description}
- Category: ${risk.category}
- Likelihood: ${risk.likelihood}/5
- Impact: ${risk.impact}/5
- Risk Score: ${risk.score} (Likelihood × Impact)
- Risk Level: ${risk.level}
- Current Status: ${risk.status}
${risk.affectedUsers !== undefined ? `- Affected Users: ${risk.affectedUsers}/5` : ''}
${risk.financialImpact !== undefined ? `- Financial Impact: ${risk.financialImpact}/5` : ''}
${risk.regulatoryImpact !== undefined ? `- Regulatory Impact: ${risk.regulatoryImpact}/5` : ''}
${risk.detectionDifficulty !== undefined ? `- Detection Difficulty: ${risk.detectionDifficulty}/5` : ''}
${risk.previousIncidents !== undefined ? `- Previous Incidents: ${risk.previousIncidents}` : ''}

Provide your response in EXACTLY this JSON format (no markdown, no code fences, just raw JSON):
{
  "summary": "A concise 2-3 sentence explanation of this risk.",
  "potentialImpact": "A 2-3 sentence description of what could happen if this risk is not addressed.",
  "mitigation": [
    "First practical action",
    "Second practical action",
    "Third practical action",
    "Fourth practical action"
  ]
}

Provide exactly 3 to 5 mitigation suggestions. Each suggestion should be a clear, actionable step.`;

    try {
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' }, { timeout: 30000 });

      const result = await model.generateContent(prompt);
      const responseText = result.response.text();

      // Parse the AI response — Gemini may wrap it in markdown code fences
      let cleanText = responseText.trim();
      // Remove markdown code fences if present
      if (cleanText.startsWith('```')) {
        cleanText = cleanText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
      }

      const aiResponse = JSON.parse(cleanText);

      // Validate the response structure
      const validText = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 4000;
      if (!validText(aiResponse?.summary) || !validText(aiResponse?.potentialImpact) ||
          !Array.isArray(aiResponse.mitigation) || aiResponse.mitigation.length < 3 ||
          aiResponse.mitigation.length > 5 || !aiResponse.mitigation.every(validText)) {
        return res.status(503).json({ message: 'AI returned an unexpected response format.' });
      }

      const { summary, potentialImpact, mitigation } = aiResponse;
      res.json({ summary, potentialImpact, mitigation });

    } catch {
      console.error('Gemini assessment failed');
      return res.status(503).json({ message: 'AI assessment is currently unavailable.' });
    }

  } catch (error) {
    console.error('AI Assessment endpoint error:', error.message);
    res.status(500).json({ message: 'Server error while generating AI assessment.' });
  }
});

module.exports = router;
