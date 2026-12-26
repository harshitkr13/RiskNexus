// routes/auth.js
// Handles user registration, login, and fetching the current user.

const express = require('express');
const router = express.Router();
const { throttle } = require('../middleware/authThrottle');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const dummyHash = bcrypt.hashSync(require('node:crypto').randomBytes(32).toString('hex'), 10);
const registrationReply = { message: 'Registration request received. Please sign in.' };
const protect = require('../middleware/auth').protect;

// ─── Helper: Generate JWT Token ────────────────────────────────────────────────
// Creates a token that contains the user's id and role.
// The token expires after 7 days.
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// ─── POST /api/auth/register ───────────────────────────────────────────────────
// Registers a new user.
// Steps:
//   1. Validate fields. The unique email index arbitrates concurrent registrations.
//   2. Hash the password using bcryptjs.
//   3. Save the new user to MongoDB with role forced to "employee".
//   4. Return a success message (no JWT — user must login separately).
//
// SECURITY: role is always set to "employee" on the backend.
// Even if the frontend sends role: "manager", it is ignored.
router.post('/register', throttle('register', 20), async (req, res) => {
  const { name, email, password } = req.body;
  // NOTE: we intentionally do NOT read role from req.body

  // Basic validation — role is no longer a required field from the client
  if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== 'string' || !password || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ message: 'Provide a name, a valid email and a password of up to 72 bytes.' });
  }

  try {
    // 2. Hash the password
    //    bcrypt.genSalt(10) generates a random "salt" with complexity 10
    //    bcrypt.hash() combines the salt + plain password into a hash
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Create and save the new user — role is ALWAYS "employee"
    await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'employee', // hardcoded — public registration can never create a manager
    });

    // 4. Registration successful — return a simple success message.
    //    No JWT is issued here. The user must go to /login to get a token.
    res.status(201).json(registrationReply);
  } catch (error) {
    if (error.code === 11000) return res.status(201).json(registrationReply);
    console.error('Registration failed');
    res.status(500).json({ message: 'Server error during registration.' });
  }
});

// ─── POST /api/auth/login ──────────────────────────────────────────────────────
// Logs in an existing user.
// Steps:
//   1. Find the user by email.
//   2. Compare the provided password with the stored hash using bcrypt.
//   3. If correct, return a JWT token.
router.post('/login', throttle('login', 40), async (req, res) => {
  const { email, password } = req.body;

  // Basic validation
  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    return res.status(400).json({ message: 'Please provide email and password.' });
  }

  try {
    // 1. Find the user by email
    const user = await User.findOne({ email });
    const isMatch = await bcrypt.compare(password, user?.password || dummyHash);
    if (!user || !isMatch) {
      return res.status(400).json({ message: 'Invalid email or password.' });
    }

    // 3. Passwords match — generate and return a token
    const token = generateToken(user);

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login error:', error.message);
    res.status(500).json({ message: 'Server error during login.' });
  }
});

// ─── GET /api/auth/me ─────────────────────────────────────────────────────────
// Returns the currently logged-in user's information.
// This route is PROTECTED — requires a valid JWT token.
// The `protect` middleware verifies the token and adds req.user.
router.get('/me', protect, async (req, res) => {
  try {
    // req.user.id was set by the protect middleware after verifying the token
    // We fetch the user from DB and exclude the password field using .select()
    const user = await User.findById(req.user.id).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get me error:', error.message);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
