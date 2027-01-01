const weatherService = require('./weather.service');

async function getWeather(req, res, next) {
  try {
    const result = await weatherService.getWeather({
      city: req.query.city,
      latitude: req.query.lat ? Number(req.query.lat) : undefined,
      longitude: req.query.lon ? Number(req.query.lon) : undefined,
    });
    return res.json({ success: true, result });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getWeather };
