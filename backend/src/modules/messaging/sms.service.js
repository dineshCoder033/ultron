async function prepareSms({ contact_name, phone, message }) {
  return {
    dispatchToNative: true,
    action: 'SEND_SMS',
    recipient: phone || contact_name,
    message,
    voiceMessage: `Prepared SMS to ${contact_name}. Sending from your phone.`,
  };
}

module.exports = { prepareSms };
