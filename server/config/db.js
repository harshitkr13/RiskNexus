// config/db.js
// Connects to MongoDB using the MONGO_URI from the .env file

const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const connection = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${connection.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    // Exit the process if the database connection fails
    process.exit(1);
  }
};

module.exports = connectDB;
