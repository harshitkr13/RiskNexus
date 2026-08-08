// models/Risk.js
// Defines the structure of a risk document in MongoDB.
// Phase 4: added score (likelihood × impact) and level (Low/Medium/High/Critical).

const mongoose = require('mongoose');

const riskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      required: true,
      enum: [
        'Data Security',
        'Financial',
        'Operational',
        'Compliance',
        'Access Control',
        'Process',
        'Other',
      ],
    },

    likelihood: {
      type: Number,
      required: true,
      min: 1, // 1 = Rare
      max: 5, // 5 = Almost Certain
    },

    impact: {
      type: Number,
      required: true,
      min: 1, // 1 = Negligible
      max: 5, // 5 = Critical
    },

    status: {
      type: String,
      default: 'Open',
      // Phase 3: status is always "Open" at creation.
      // Status management (Under Review, In Progress, Resolved) comes in Phase 6.
    },

    // Phase 4: score = likelihood × impact (calculated by the backend, never by the frontend)
    score: {
      type: Number,
      required: true,
    },

    // Phase 4: level is derived from the score
    //   1–5   → Low
    //   6–11  → Medium
    //   12–19 → High
    //   20–25 → Critical
    level: {
      type: String,
      required: true,
      enum: ['Low', 'Medium', 'High', 'Critical'],
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId, // stores a MongoDB user ID
      ref: 'User',                           // references the User collection
      required: true,
    },

    // NOTE: assignedTo is intentionally left out — it belongs to Phase 6.
  },
  {
    timestamps: true, // automatically adds createdAt and updatedAt
  }
);

module.exports = mongoose.model('Risk', riskSchema);
