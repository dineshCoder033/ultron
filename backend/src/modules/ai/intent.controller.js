const intentService = require('./intent.service');
const { checkIdempotency, saveIdempotency } = require('../../utils/idempotency');

async function handleCommand(req, res, next) {
  try {
    const idempotencyKey = req.headers['x-idempotency-key'];
    const cached = checkIdempotency(idempotencyKey);
    if (cached) return res.json(cached);

    const task = await intentService.processCommand({
      userId: req.user.id,
      transcript: req.validatedBody.transcript,
      locale: req.validatedBody.locale,
      source: req.validatedBody.source,
      confirmed: req.validatedBody.confirmed,
    });

    const payload = { success: true, task };
    saveIdempotency(idempotencyKey, payload);
    return res.json(payload);
  } catch (err) {
    return next(err);
  }
}

async function getHistory(req, res, next) {
  try {
    const tasks = await intentService.listTasks(req.user.id, Number(req.query.limit || 50));
    return res.json({ success: true, tasks });
  } catch (err) {
    return next(err);
  }
}

async function getTask(req, res, next) {
  try {
    const task = await intentService.getTaskById(req.params.id);
    if (!task) return res.status(404).json({ success: false, error: 'Task not found' });
    return res.json({ success: true, task });
  } catch (err) {
    return next(err);
  }
}

async function confirm(req, res, next) {
  try {
    const task = await intentService.confirmTask(req.user.id, req.params.id);
    return res.json({ success: true, task });
  } catch (err) {
    return next(err);
  }
}

async function reportResult(req, res, next) {
  try {
    const task = await intentService.reportNativeResult(req.user.id, req.params.id, req.body || {});
    return res.json({ success: true, task });
  } catch (err) {
    return next(err);
  }
}

module.exports = { handleCommand, getHistory, getTask, confirm, reportResult };
