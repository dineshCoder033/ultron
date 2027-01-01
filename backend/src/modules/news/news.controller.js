const newsService = require('./news.service');

async function getHeadlines(req, res, next) {
  try {
    const result = await newsService.getNews({ topic: req.query.topic, country: req.query.country });
    return res.json({ success: true, result });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getHeadlines };
