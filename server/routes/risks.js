// routes/risks.js
// Handles all CRUD operations for risks.
// Phase 5: role-based GET (employees see own + assigned; managers see all)
//          manager-only assign and status-update endpoints.

const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { createHash } = require('node:crypto');
const Risk = require('../models/Risk');
const User = require('../models/User');
const { protect, requireManager } = require('../middleware/auth');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Apply the protect middleware to ALL routes in this file.
// Every request must include a valid JWT token.
const validateRisk = require('../middleware/validateRisk');
router.use(protect);
router.use(require('../middleware/releaseWrites').scopeReleaseRiskWrite);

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

  const fields = {
    title, description, category, likelihood, impact,
    affectedUsers, financialImpact, regulatoryImpact, detectionDifficulty, previousIncidents,
  };
  if (Object.values(fields).some(value => value === undefined)) {
    return res.status(400).json({ message: 'Please provide all required fields.' });
  }

  const key = req.get('Idempotency-Key');
  if (key !== undefined && !/^[a-zA-Z0-9_-]{1,128}$/.test(key)) {
    return res.status(400).json({ message: 'Invalid submission key.' });
  }

  const filter = { createdBy: req.user.id, submissionKey: key };
  const hash = key && createHash('sha256').update(JSON.stringify(fields)).digest('hex');
  const respond = (risk, status) => {
    const publicRisk = risk.toObject();
    delete publicRisk.submissionKey;
    delete publicRisk.submissionHash;
    return res.status(status).json(publicRisk);
  };

  try {
    const { score, level } = calculateRiskScore(likelihood, impact);
    const input = { ...fields, score, level, createdBy: req.user.id };
    if (!key) return respond(await Risk.create(input), 201);

    try {
      return respond(await Risk.create({ ...input, submissionKey: key, submissionHash: hash }), 201);
    } catch (error) {
      if (error.code !== 11000 || !error.keyPattern?.submissionKey) throw error;
      const existing = await Risk.findOne(filter).select('+submissionHash');
      if (!existing || existing.submissionHash !== hash) {
        return res.status(409).json({ message: 'This submission key has already been used.' });
      }
      return respond(existing, 200);
    }
  } catch (error) {
    console.error('Create risk error:', error.message);
    return res.status(500).json({ message: 'Server error while creating risk.' });
  }
});

function summarizeBuckets(buckets) {
  const status = { open: 0, underReview: 0, inProgress: 0, resolved: 0 };
  const level = { critical: 0, high: 0, medium: 0, low: 0 };
  const statusKeys = new Map([
    ['Open', 'open'], ['Under Review', 'underReview'],
    ['In Progress', 'inProgress'], ['Resolved', 'resolved'],
  ]);
  let total = 0;
  for (const { _id, count } of buckets) {
    total += count;
    const statusKey = statusKeys.get(_id.status ?? 'Open');
    const levelKey = typeof _id.level === 'string' ? _id.level.toLowerCase() : '';
    if (statusKey) status[statusKey] += count;
    if (Object.hasOwn(level, levelKey)) level[levelKey] += count;
  }
  return { total, status, level };
}

router.get('/summary', requireManager, async (req, res) => {
  try {
    const buckets = await Risk.aggregate([
      { $group: { _id: { status: '$status', level: '$level' }, count: { $sum: 1 } } },
    ]);
    res.json(summarizeBuckets(buckets));
  } catch (error) {
    console.error('Summary error:', error.message);
    res.status(500).json({ message: 'Server error while loading summary.' });
  }
});

router.get('/dashboard', requireManager, async (req, res) => {
  try {
    const rowFields = { title: 1, category: 1, score: 1, level: 1, status: 1, createdAt: 1 };
    const displayStatus = { $set: { status: { $ifNull: ['$status', 'Open'] } } };
    const newestFirst = { createdAt: -1, _id: -1 };
    const [data] = await Risk.aggregate([
      { $project: rowFields },
      { $facet: {
        buckets: [
          { $group: { _id: { status: '$status', level: '$level', category: '$category' }, count: { $sum: 1 } } },
        ],
        recentRisks: [{ $sort: newestFirst }, { $limit: 5 }, displayStatus],
        highPriorityRisks: [
          { $match: { status: { $ne: 'Resolved' }, level: { $in: ['High', 'Critical'] } } },
          { $sort: { score: -1, ...newestFirst } },
          { $limit: 5 },
          displayStatus,
        ],
      } },
    ]);
    const counts = new Map();
    for (const { _id, count } of data.buckets) {
      counts.set(_id.category, (counts.get(_id.category) || 0) + count);
    }
    const categoryDistribution = Risk.schema.path('category').enumValues.map(category => ({
      category, count: counts.get(category) || 0,
    }));
    res.json({
      summary: summarizeBuckets(data.buckets),
      categoryDistribution,
      recentRisks: data.recentRisks,
      highPriorityRisks: data.highPriorityRisks,
    });
  } catch (error) {
    console.error('Dashboard error:', error.message);
    res.status(500).json({ message: 'Server error while loading dashboard.' });
  }
});

router.get('/register', requireManager, async (req, res) => {
  const { page: rawPage = '1', pageSize: rawSize = '25', search = '',
    category = '', status = '', level = '', sort = 'recent' } = req.query;
  const positiveInteger = value => typeof value === 'string' && /^[1-9]\d*$/.test(value) &&
    Number.isSafeInteger(Number(value));
  if (!positiveInteger(rawPage) || !positiveInteger(rawSize)) {
    return res.status(400).json({ message: 'Invalid page or page size.' });
  }
  const page = Number(rawPage);
  const pageSize = Number(rawSize);
  const offset = (page - 1) * pageSize;
  if (pageSize > 100 || !Number.isSafeInteger(offset + pageSize)) {
    return res.status(400).json({ message: 'Provide a valid page and a page size from 1 to 100.' });
  }
  if (typeof search !== 'string' || search.length > 200 ||
      !['recent', 'score'].includes(sort) ||
      !Object.entries({ category, status, level }).every(([key, value]) =>
        value === '' || Risk.schema.path(key).enumValues.includes(value))) {
    return res.status(400).json({ message: 'Invalid risk register filters or sort order.' });
  }

  const filter = {};
  if (search.trim()) filter.title = { $regex: search.trim().replace(/[.*+?^$\{\}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (category) filter.category = category;
  if (level) filter.level = level;
  if (status === 'Open') filter.status = { $in: ['Open', null] };
  else if (status) filter.status = status;
  const newest = { createdAt: -1, _id: -1 };
  const order = sort === 'score' ? { score: -1, ...newest } : newest;

  try {
    const [result] = await Risk.aggregate([
      { $match: filter },
      { $project: { title: 1, category: 1, score: 1, level: 1, status: 1, createdAt: 1, createdBy: 1, assignedTo: 1 } },
      { $facet: {
        rows: [{ $sort: order }, { $skip: offset }, { $limit: pageSize }],
        count: [{ $count: 'total' }],
      } },
    ]);
    const total = result.count[0]?.total ?? 0;
    const risks = await Risk.populate(result.rows, [
      { path: 'createdBy', select: 'name' }, { path: 'assignedTo', select: 'name' },
    ]);
    for (const risk of risks) {
      risk.status ??= 'Open';
      risk.assignedTo ??= null;
    }
    res.json({ risks, page, pageSize, total, totalPages: Math.ceil(total / pageSize) });
  } catch {
    res.status(500).json({ message: 'Server error while fetching the risk register.' });
  }
});

router.get('/', async (req, res) => {
  try {
    const filter = req.user.role === 'manager'
      ? {}
      : { $or: [{ createdBy: req.user.id }, { assignedTo: req.user.id }] };
    const query = Risk.find(filter).sort({ createdAt: -1 });
    if (req.query.view === 'register') {
      const rows = await query
        .select('title category score level status createdAt createdBy assignedTo')
        .populate('createdBy', 'name')
        .populate('assignedTo', 'name')
        .lean();
      const risks = rows.map(row => ({ assignedTo: null, ...row, status: row.status ?? 'Open' }));
      return res.json({ viewerId: req.user.id, risks });
    }

    const risks = await query.populate('createdBy', 'name email').populate('assignedTo', 'name email');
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

    const { version } = req.body;
    if (version !== undefined && (!Number.isSafeInteger(version) || version < 0)) {
      return res.status(400).json({ message: 'Invalid risk version.' });
    }
    if (version !== undefined && version !== (risk.__v ?? 0)) {
      return res.status(409).json({ message: 'Risk changed. Refresh and retry.' });
    }

    const editableFields = ['title', 'description', 'category', 'likelihood', 'impact',
      'affectedUsers', 'financialImpact', 'regulatoryImpact', 'detectionDifficulty', 'previousIncidents'];
    for (const field of editableFields) {
      if (req.body[field] !== undefined) risk[field] = req.body[field];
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
    if (!assignee._id.equals(risk.assignedTo)) {
      risk.assignedTo = assignee._id;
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

  const ALLOWED_STATUSES = Risk.schema.path('status').enumValues;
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

// Abort outbound transport when the requester leaves the risk page.
function advisoryConnection(res) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (res.destroyed) cancel();
  else res.once('close', cancel);
  return { signal: controller.signal, release: () => res.removeListener('close', cancel) };
}

// ─── GET /api/risks/:id/ml-prediction ───────────────────────────────────────
// MANAGER ONLY — Fetches ML Risk Assessment from Python Service
router.get('/:id/ml-prediction', requireManager, async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid risk ID.' });
  }

  try {
    const risk = await Risk.findById(req.params.id).select(
      'category likelihood impact affectedUsers financialImpact regulatoryImpact detectionDifficulty previousIncidents',
    ).lean();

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

    const mlToken = process.env.ML_SHARED_TOKEN;
    if (!/^[0-9a-f]{64}$/.test(mlToken ?? '')) {
      return res.status(503).json({ message: 'ML prediction service is currently unavailable.' });
    }

    const connection = advisoryConnection(res);
    try {
      const mlUrl = new URL('/predict', process.env.ML_SERVICE_URL || 'http://localhost:5001');
      const localHttp = mlUrl.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(mlUrl.hostname);
      if ((!localHttp && mlUrl.protocol !== 'https:') || mlUrl.username || mlUrl.password) {
        return res.status(503).json({ message: 'ML prediction service is currently unavailable.' });
      }
      const response = await fetch(mlUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${mlToken}`,
        },
        redirect: 'error',
        body: JSON.stringify(payload),
        signal: AbortSignal.any([connection.signal, AbortSignal.timeout(60000)])
      });

      if (!response.ok) {
        await response.body?.cancel();
        if (connection.signal.aborted) return;
        if (response.status === 429) {
          return res.status(429).json({ message: 'ML prediction quota reached. Try again later.' });
        }
        return res.status(503).json({ message: 'ML prediction service is currently unavailable.' });
      }

      const data = await response.json();
      if (connection.signal.aborted) return;
      const expectedPriority = data?.prediction === 1 ? 'High Priority' : 'Normal Priority';
      if (![0, 1].includes(data?.prediction) || data.priority !== expectedPriority ||
          !Number.isInteger(data.escalationProbability) ||
          data.escalationProbability < 0 || data.escalationProbability > 100) {
        return res.status(503).json({ message: 'ML prediction service returned an unexpected response.' });
      }
      const { prediction, priority, escalationProbability } = data;
      res.json({ prediction, priority, escalationProbability });
    } catch (fetchErr) {
      if (connection.signal.aborted) return;
      console.error('Python ML service error:', fetchErr.message);
      return res.status(503).json({ message: 'ML prediction service is currently unavailable.' });
    } finally {
      connection.release();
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

  const { GEMINI_FREE_TIER_ENABLED, GEMINI_API_KEY, GEMINI_MODEL } = process.env;
  if (GEMINI_FREE_TIER_ENABLED !== 'true' || !GEMINI_API_KEY ||
      !/^gemini-[a-z0-9.-]+$/.test(GEMINI_MODEL ?? '') || GEMINI_MODEL.endsWith('-latest')) {
    return res.status(503).json({ message: 'AI assessment is currently unavailable.' });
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

    const connection = advisoryConnection(res);
    try {
      if (connection.signal.aborted) return;
      const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: GEMINI_MODEL }, { timeout: 30000 });

      const result = await model.generateContent(prompt, { signal: connection.signal });
      if (connection.signal.aborted) return;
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

    } catch (error) {
      if (connection.signal.aborted) return;
      if (error?.status === 429) {
        return res.status(429).json({ message: 'AI assessment quota reached. Try again later.' });
      }
      console.error('Gemini assessment failed');
      return res.status(503).json({ message: 'AI assessment is currently unavailable.' });
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('AI Assessment endpoint error:', error.message);
    res.status(500).json({ message: 'Server error while generating AI assessment.' });
  }
});

module.exports = router;
