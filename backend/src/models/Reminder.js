const mongoose = require('mongoose');

const reminderSchema = new mongoose.Schema(
  {
    reminderId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    dueAt: { type: Date, required: true, index: true },
    notified: { type: Boolean, default: false },
    status: { type: String, enum: ['pending', 'triggered', 'completed', 'cancelled'], default: 'pending' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Reminder', reminderSchema);
