const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function protect(req, res, next) {
  const match = /^Bearer (\S+)$/.exec(req.get('Authorization') || '');
  if (!match) return res.status(401).json({ message: 'Authorization required.' });
  let claims;
  try {
    claims = jwt.verify(match[1], process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (!/^[a-f0-9]{24}$/i.test(claims.id)) throw new Error('Invalid subject');
  } catch {
    return res.status(401).json({ message: 'Token is not valid.' });
  }
  try {
    const user = await User.findById(claims.id).select('role').lean();
    if (!user) return res.status(401).json({ message: 'Session expired.' });
    req.user = { id: String(user._id), role: user.role };
    return next();
  } catch {
    return res.status(503).json({ message: 'Session temporarily unavailable.' });
  }
}

function requireManager(req, res, next) {
  if (req.user.role !== 'manager') return res.status(403).json({ message: 'Access denied. Managers only.' });
  next();
}

module.exports = { protect, requireManager };
