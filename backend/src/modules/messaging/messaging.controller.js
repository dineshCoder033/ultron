const whatsappService = require('./whatsapp.service');
const smsService = require('./sms.service');

async function sendWhatsApp(req, res, next) {
  try {
    const result = await whatsappService.sendMessage(req.body || {});
    return res.json({ success: true, result });
  } catch (err) {
    return next(err);
  }
}

async function sendSms(req, res, next) {
  try {
    const result = await smsService.prepareSms(req.body || {});
    return res.json({ success: true, result });
  } catch (err) {
    return next(err);
  }
}

module.exports = { sendWhatsApp, sendSms };
