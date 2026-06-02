const mongoose = require('mongoose');

const roundSchema = new mongoose.Schema({
  roundNumber: { type: Number, required: true },
  roundType: {
    type: String,
    enum: ['online_assessment', 'technical', 'hr', 'managerial', 'group_discussion'],
    required: true,
  },
  duration: String, // e.g. "45 mins"
  description: { type: String, required: true },
  questionsAsked: [{ type: String }],
  tips: { type: String },
  outcome: {
    type: String,
    enum: ['cleared', 'rejected', 'pending'],
    default: 'cleared',
  },
});

const experienceSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
    },
    roleType: {
      type: String,
      enum: ['intern', 'fulltime'],
      required: true,
    },
    year: {
      type: Number,
      required: true,
    },
    outcome: {
      type: String,
      enum: ['selected', 'rejected'],
      required: true,
    },
    ctc: { type: String }, // only if selected
    rounds: [roundSchema],
    overallPreparation: {
      type: String,
      required: [true, 'Overall preparation tips are required'],
    },
    resourcesUsed: [{ type: String }],
    mistakesToAvoid: { type: String },
    difficultyRating: {
      type: Number,
      min: 1,
      max: 5,
    },
    summary: {
      type: String, // AI-generated summary
    },
    tags: [{ type: String }],
    upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    upvoteCount: { type: Number, default: 0 },
    isVerified: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: true },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    views: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Index for fast queries
experienceSchema.index({ company: 1, roleType: 1, year: -1 });
experienceSchema.index({ tags: 1 });

module.exports = mongoose.model('Experience', experienceSchema);
