const axios = require('axios');
const env = require('../../config/environment');

async function sendMessage({ contact_name, phone, message }) {
  if (!env.whatsappApiToken || !env.whatsappPhoneNumberId) {
    return {
      sent: false,
      mode: 'unconfigured',
      to: phone || contact_name,
      message,
      voiceMessage: `WhatsApp Cloud API is not configured yet. Draft message to ${contact_name}: "${message}".`,
    };
  }

  const recipient = (phone || contact_name).replace(/[^\d]/g, '');
  const url = `https://graph.facebook.com/${env.whatsappGraphVersion}/${env.whatsappPhoneNumberId}/messages`;
  const response = await axios.post(
    url,
    {
      messaging_product: 'whatsapp',
      to: recipient,
      type: 'text',
      text: { body: message },
    },
    {
      headers: {
        Authorization: `Bearer ${env.whatsappApiToken}`,
        'Content-Type': 'application/json',
      },
      timeout: 12000,
    }
  );

  return {
    sent: true,
    messageId: response.data?.messages?.[0]?.id || null,
    to: recipient,
    voiceMessage: `WhatsApp message sent to ${contact_name} successfully.`,
  };
}

module.exports = { sendMessage };
