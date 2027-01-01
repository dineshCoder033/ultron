const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    name: { type: String, default: 'DK User' },
    email: { type: String, sparse: true },
    passwordHash: { type: String },
    preferredLanguage: { type: String, enum: ['en-IN', 'ta-IN', 'hi-IN'], default: 'en-IN' },
    activeVoiceProfileId: { type: String, default: null },
    backgroundListeningEnabled: { type: Boolean, default: false },
    readNotificationsAloud: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
