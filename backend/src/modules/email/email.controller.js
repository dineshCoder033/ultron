const gmailService = require('./gmail.service');

async function listEmails(req, res, next) {
  try {
    const result = await gmailService.readEmails({ limit: Number(req.query.limit || 5) });
    return res.json({ success: true, result });
  } catch (err) {
    return next(err);
  }
}

async function send(req, res, next) {
  try {
    const result = await gmailService.sendEmail(req.body || {});
    return res.json({ success: true, result });
  } catch (err) {
    return next(err);
  }
}

async function reply(req, res, next) {
  try {
    const result = await gmailService.replyEmail({ email_id: req.params.id, body: req.body?.body || '' });
    return res.json({ success: true, result });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listEmails, send, reply };
