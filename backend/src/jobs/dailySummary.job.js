const cron = require('node-cron');
const logger = require('../utils/logger');
const reportService = require('../modules/reports/report.service');

function startDailySummaryJob(io) {
  // Runs every morning at 8:00 AM server time
  cron.schedule('0 8 * * *', async () => {
    try {
      const result = await reportService.generateDailySummary('user_001');
      logger.info('Generated morning daily summary');
      if (io) {
        io.to('user_001').emit('summary:daily', result);
      }
    } catch (err) {
      logger.error({ err: err.message }, 'Daily summary job failed');
    }
  });
}

module.exports = { startDailySummaryJob };
