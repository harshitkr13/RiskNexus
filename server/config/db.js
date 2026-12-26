const mongoose = require('mongoose');

async function connectDB() {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET?.trim()) {
    throw new Error('MONGO_URI and JWT_SECRET are required');
  }
  if (process.env.NODE_ENV === 'production' && Buffer.byteLength(process.env.JWT_SECRET) < 32) {
    throw new Error('Production JWT_SECRET must contain at least 32 bytes');
  }
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  await require('../models/User').init();
  await require('../models/Risk').init();
  await require('../middleware/authThrottle').attempts.init();
}

module.exports = connectDB;
