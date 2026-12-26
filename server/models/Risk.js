// models/Risk.js
// Defines the structure of a risk document in MongoDB.
// Phase 4: added score (likelihood × impact) and level.
// Phase 5: added assignedTo (optional), full status enum.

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
      // Phase 5: full status workflow
      enum: ['Open', 'Under Review', 'In Progress', 'Resolved'],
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

    // Phase 7C: ML feature fields
    affectedUsers: {
      type: Number,
      min: 1,
      max: 5,
    },
    financialImpact: {
      type: Number,
      min: 0,
      max: 5,
    },
    regulatoryImpact: {
      type: Number,
      min: 0,
      max: 5,
    },
    detectionDifficulty: {
      type: Number,
      min: 1,
      max: 5,
    },
    previousIncidents: {
      type: Number,
      min: 0,
    },

    submissionKey: { type: String, select: false },
    submissionHash: { type: String, select: false },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Phase 5: which employee the manager has assigned this risk to (optional)
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    optimisticConcurrency: true,
    timestamps: true, // automatically adds createdAt and updatedAt
  }
);

riskSchema.index({ createdBy: 1, submissionKey: 1 }, {
  unique: true,
  partialFilterExpression: { submissionKey: { $exists: true } },
});

// Each branch of the employee visibility query can return its rows newest first.
riskSchema.index({ createdBy: 1, createdAt: -1 });
riskSchema.index({ assignedTo: 1, createdAt: -1 });

module.exports = mongoose.model('Risk', riskSchema);
