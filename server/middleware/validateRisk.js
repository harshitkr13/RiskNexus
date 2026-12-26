const Risk = require('../models/Risk');

const ranges = { likelihood: [1, 5], impact: [1, 5], affectedUsers: [1, 5],
  financialImpact: [0, 5], regulatoryImpact: [0, 5], detectionDifficulty: [1, 5],
  previousIncidents: [0, Number.MAX_SAFE_INTEGER] };

module.exports = function validateRisk(req, res, next) {
  for (const [field, [min, max]] of Object.entries(ranges)) {
    const raw = req.body[field];
    if (raw === undefined) continue;
    const value = typeof raw === 'string' && raw.trim() ? Number(raw) : raw;
    if (!Number.isSafeInteger(value) || value < min || value > max) {
      return res.status(400).json({ message: 'Invalid ' + field + '.' });
    }
    req.body[field] = value;
  }
  for (const field of ['title', 'description']) {
    if (field in req.body && (typeof req.body[field] !== 'string' || !req.body[field].trim())) {
      return res.status(400).json({ message: 'Invalid ' + field + '.' });
    }
  }
  if ('category' in req.body && !Risk.schema.path('category').enumValues.includes(req.body.category)) {
    return res.status(400).json({ message: 'Invalid risk category.' });
  }
  next();
};
