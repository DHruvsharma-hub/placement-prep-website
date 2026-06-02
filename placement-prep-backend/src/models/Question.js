const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
    },
    topic: {
      type: String,
      enum: ['dsa', 'os', 'dbms', 'cn', 'oops', 'system_design', 'hr', 'aptitude', 'other'],
      required: true,
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
    },
    companies: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Company' }],
    roles: [{ type: String }],
    frequency: {
      type: Number,
      default: 1,
    },
    answer: { type: String },
    hints: [{ type: String }],
    tags: [{ type: String }],
    contributedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    upvoteCount: { type: Number, default: 0 },
    isVerified: { type: Boolean, default: false },
    source: {
      type: String,
      enum: ['senior_submission', 'admin', 'scraped'],
      default: 'senior_submission',
    },
  },
  { timestamps: true }
);

questionSchema.index({ topic: 1, difficulty: 1 });
questionSchema.index({ companies: 1 });
questionSchema.index({ frequency: -1 });

module.exports = mongoose.model('Question', questionSchema);
