const crypto = require('crypto');
const { listTasks, listReminders, saveDailyReport } = require('../../utils/store');
const weatherService = require('../weather/weather.service');

async function generateDailySummary(userId) {
  const date = new Date().toISOString().slice(0, 10);
  const tasks = await listTasks(userId, 100);
  const reminders = await listReminders(userId);

  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const failedCount = tasks.filter((t) => t.status === 'failed').length;
  const pendingReminders = reminders.filter((r) => r.status === 'pending').length;

  let weatherLine = '';
  try {
    const w = await weatherService.getWeather({});
    weatherLine = `Current weather in ${w.city} is ${w.temperatureC} degrees Celsius.`;
  } catch (_err) {
    weatherLine = 'Weather update is currently unavailable.';
  }

  const summaryText = `Daily summary for ${date}: ${completedCount} tasks completed, ${failedCount} failed, and ${pendingReminders} pending reminders. ${weatherLine}`;

  const report = await saveDailyReport({
    reportId: `rep_${crypto.randomBytes(6).toString('hex')}`,
    userId,
    date,
    summaryText,
    metrics: { completedCount, failedCount, pendingReminders, totalTasks: tasks.length },
  });

  return { report, voiceMessage: summaryText };
}

module.exports = { generateDailySummary };
