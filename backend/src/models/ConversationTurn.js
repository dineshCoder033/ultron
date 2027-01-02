const mongoose = require('mongoose');

const conversationTurnSchema = new mongoose.Schema(
  {
    turnId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    sessionId: { type: String, default: 'default', index: true },
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    intent: { type: String, default: null },
    taskId: { type: String, default: null },
  },
  { timestamps: true }
);

conversationTurnSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('ConversationTurn', conversationTurnSchema);
