const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    taskId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    transcript: { type: String, required: true },
    locale: { type: String, default: 'en-IN' },
    source: { type: String, enum: ['voice', 'api', 'schedule'], default: 'voice' },
    intent: { type: String, required: true },
    parameters: { type: mongoose.Schema.Types.Mixed, default: {} },
    executor: { type: String, enum: ['native', 'backend'], default: 'backend' },
    riskLevel: { type: String, enum: ['low', 'medium', 'high'], default: 'low' },
    mode: { type: String, enum: ['direct_answer', 'single_action', 'multi_step_plan', 'clarify'], default: 'single_action' },
    provider: { type: String, default: 'local_rules' },
    summary: { type: String, default: '' },
    plan: { type: [mongoose.Schema.Types.Mixed], default: [] },
    requiresConfirmation: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['received', 'understood', 'validated', 'awaiting_confirmation', 'executing', 'verified', 'completed', 'failed'],
      default: 'received',
    },
    result: { type: mongoose.Schema.Types.Mixed, default: null },
    voiceResponse: { type: String, default: '' },
    error: { type: String, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Task', taskSchema);
