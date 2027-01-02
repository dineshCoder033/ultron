const mongoose = require('mongoose');

const memorySchema = new mongoose.Schema(
  {
    memoryId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    category: {
      type: String,
      enum: ['identity', 'preference', 'habit', 'fact', 'workflow'],
      default: 'fact',
    },
    key: { type: String, required: true },
    value: { type: String, required: true },
    source: { type: String, enum: ['user_explicit', 'auto_extracted', 'system'], default: 'user_explicit' },
    confidence: { type: Number, min: 0, max: 1, default: 1.0 },
    pinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

memorySchema.index({ userId: 1, key: 1 }, { unique: true });

module.exports = mongoose.model('Memory', memorySchema);
