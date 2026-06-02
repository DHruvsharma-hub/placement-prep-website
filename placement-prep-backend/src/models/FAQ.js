const mongoose = require('mongoose');

const faqSchema = new mongoose.Schema(
  {
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
    },
    role: { type: String },
    frequency: {
      type: Number,
      default: 1,
    },
    lastAsked: {
      type: Date,
      default: Date.now,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'must_do'],
      default: 'medium',
    },
  },
  { timestamps: true }
);

faqSchema.index({ company: 1, frequency: -1 });

module.exports = mongoose.model('FAQ', faqSchema);
