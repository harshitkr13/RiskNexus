const mongoose = require('mongoose');

async function connectDB() {
  const release = require('../middleware/releaseWrites').releaseWriteConfig();
  // The legacy API reads MONGO_URI only. Keep it fenced throughout the release.
  const uri = release ? process.env.RELEASE_MONGO_URI : process.env.MONGO_URI;
  if (!uri || !process.env.JWT_SECRET?.trim()) {
    throw new Error('Database URI and JWT_SECRET are required');
  }
  if (process.env.NODE_ENV === 'production' && Buffer.byteLength(process.env.JWT_SECRET) < 32) {
    throw new Error('Production JWT_SECRET must contain at least 32 bytes');
  }
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
    ...(release && { autoCreate: false, autoIndex: false }),
  });
  // The approved database operations are completed before the gated API starts.
  if (release) return;
  await require('../models/User').init();
  await require('../models/Risk').init();
  await require('../middleware/authThrottle').attempts.init();
}

module.exports = connectDB;
