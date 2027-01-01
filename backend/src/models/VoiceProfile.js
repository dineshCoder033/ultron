const mongoose = require('mongoose');

const voiceProfileSchema = new mongoose.Schema(
  {
    profileId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    provider: { type: String, enum: ['elevenlabs', 'xtts_local', 'mock'], default: 'mock' },
    providerVoiceId: { type: String, required: true },
    sampleFilePath: { type: String, required: true },
    mimeType: { type: String, default: 'audio/mpeg' },
    consentConfirmed: { type: Boolean, required: true, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('VoiceProfile', voiceProfileSchema);
