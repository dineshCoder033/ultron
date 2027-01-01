const crypto = require('crypto');
const { saveReminder, listReminders } = require('../../utils/store');

async function createReminder(userId, { title, due_at }) {
  const reminderId = `rem_${crypto.randomBytes(6).toString('hex')}`;
  const dueAt = new Date(due_at);
  const record = await saveReminder({
    reminderId,
    userId,
    title,
    dueAt: Number.isNaN(dueAt.getTime()) ? new Date(Date.now() + 60 * 60 * 1000) : dueAt,
    notified: false,
    status: 'pending',
  });
  return {
    reminder: record,
    voiceMessage: `Reminder set for "${title}".`,
  };
}

async function getReminders(userId) {
  return listReminders(userId);
}

module.exports = { createReminder, getReminders };
