const reminderService = require('./reminder.service');

async function list(req, res, next) {
  try {
    const reminders = await reminderService.getReminders(req.user.id);
    return res.json({ success: true, reminders });
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const result = await reminderService.createReminder(req.user.id, req.body || {});
    return res.status(201).json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
}

module.exports = { list, create };
