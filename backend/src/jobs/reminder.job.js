const cron = require('node-cron');
const logger = require('../utils/logger');
const { listDueReminders, saveReminder } = require('../utils/store');

function startReminderJob(io) {
  cron.schedule('* * * * *', async () => {
    try {
      const due = await listDueReminders(new Date());
      for (const rem of due) {
        await saveReminder({ ...rem, status: 'triggered', notified: true });
        logger.info({ reminderId: rem.reminderId, title: rem.title }, 'Reminder triggered');
        if (io) {
          io.to(rem.userId).emit('reminder:triggered', {
            reminderId: rem.reminderId,
            title: rem.title,
            voiceMessage: `Reminder: ${rem.title}`,
          });
        }
      }
    } catch (err) {
      logger.error({ err: err.message }, 'Reminder job failed');
    }
  });
}

module.exports = { startReminderJob };
