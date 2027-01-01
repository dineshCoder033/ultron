const reportService = require('./report.service');

async function getDailyReport(req, res, next) {
  try {
    const result = await reportService.generateDailySummary(req.user.id);
    return res.json({ success: true, ...result });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getDailyReport };
