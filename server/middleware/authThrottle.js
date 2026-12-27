const mongoose = require('mongoose');
const { createHash } = require('node:crypto');

// Fixed windows shared by replicas. MongoDB expires old counters independently.
const WINDOW_MS = 15 * 60 * 1000;
const attempts = mongoose.model('AuthWindow', new mongoose.Schema({
  _id: String,
  count: Number,
  expiresAt: { type: Date, expires: 0 }
}));

function throttle(action, limit) {
  return async (req, res, next) => {
    const window = Math.floor(Date.now() / WINDOW_MS);
    const expiresAt = new Date((window + 1) * WINDOW_MS);
    const bucket = req.releaseLoginId ? `release:${req.releaseLoginId}` : req.ip;
    const key = createHash('sha256').update([action, bucket, window].join('|')).digest('hex');
    try {
      const row = await attempts.findOneAndUpdate({ _id: key },
        { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
        { upsert: true, returnDocument: 'after' });
      if (row.count <= limit) return next();
      res.set('Retry-After', String(Math.max(1, Math.ceil((expiresAt - Date.now()) / 1000))));
      return res.status(429).json({ message: 'Too many attempts. Please try again later.' });
    } catch {
      return res.status(503).json({ message: 'Authentication temporarily unavailable.' });
    }
  };
}
module.exports = { throttle, attempts };
