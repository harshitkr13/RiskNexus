// models/User.js
// Defines the structure of a user document in MongoDB.

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,   // name is mandatory
      trim: true,       // removes accidental leading/trailing spaces
    },

    email: {
      type: String,
      required: true,
      unique: true,     // no two users can share the same email
      trim: true,
      lowercase: true,  // store emails in lowercase always
    },

    password: {
      type: String,
      required: true,
      // NOTE: we store the HASHED password, never plain text
    },

    role: {
      type: String,
      enum: ['employee', 'manager'], // only these two values are allowed
      default: 'employee',
    },
  },
  {
    timestamps: true, // automatically adds createdAt and updatedAt fields
  }
);

module.exports = mongoose.model('User', userSchema);
