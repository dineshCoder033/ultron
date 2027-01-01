const calendarService = require('./calendar.service');

async function getEvents(_req, res, next) {
  try {
    const result = await calendarService.listEvents();
    return res.json({ success: true, result });
  } catch (err) {
    return next(err);
  }
}

async function addEvent(req, res, next) {
  try {
    const result = await calendarService.createEvent(req.body || {});
    return res.json({ success: true, result });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getEvents, addEvent };
