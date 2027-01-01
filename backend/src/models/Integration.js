const mongoose = require('mongoose');

const integrationSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    provider: { type: String, enum: ['google', 'whatsapp', 'news', 'weather'], required: true },
    connected: { type: Boolean, default: false },
    encryptedRefreshToken: { type: String, default: null },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

integrationSchema.index({ userId: 1, provider: 1 }, { unique: true });

module.exports = mongoose.model('Integration', integrationSchema);
