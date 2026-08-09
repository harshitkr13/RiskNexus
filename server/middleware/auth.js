// middleware/auth.js
// This middleware protects routes that require a logged-in user.
//
// How it works:
// 1. The client sends a request with an "Authorization" header like:
//      Authorization: Bearer <token>
// 2. This middleware reads the token from that header.
// 3. It verifies the token using JWT_SECRET.
// 4. If valid, it attaches the user's id and role to req.user and calls next().
// 5. If invalid or missing, it returns a 401 Unauthorized response.

const jwt = require('jsonwebtoken');

const protect = (req, res, next) => {
  // 1. Read the Authorization header
  const authHeader = req.headers['authorization'];

  // 2. The header must exist and start with "Bearer "
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token. Authorization denied.' });
  }

  // 3. Extract the token (everything after "Bearer ")
  const token = authHeader.split(' ')[1];

  try {
    // 4. Verify the token — this will throw an error if it is invalid or expired
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 5. Attach the decoded payload to req.user so routes can use it
    //    decoded contains: { id, role, iat, exp }
    req.user = decoded;

    // 6. Call the next middleware or route handler
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Token is not valid.' });
  }
};

// ─── requireManager middleware ────────────────────────────────────────────────
// Used AFTER protect to ensure only managers can access certain routes.
// Always chain as: router.use(protect), then router.use(requireManager)
// or apply per-route: router.put('/route', protect, requireManager, handler)
const requireManager = (req, res, next) => {
  if (req.user.role !== 'manager') {
    return res.status(403).json({ message: 'Access denied. Managers only.' });
  }
  next();
};

module.exports = { protect, requireManager };

