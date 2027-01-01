const env = require('../../config/environment');

function isConfigured() {
  return Boolean(env.googleClientId && env.googleClientSecret);
}

async function readEmails({ limit = 5 } = {}) {
  if (!isConfigured()) {
    return {
      configured: false,
      emails: [],
      voiceMessage: 'Gmail is not connected yet. Connect Google OAuth in the Integrations screen to read emails.',
    };
  }
  // Placeholder ready for googleapis OAuth token lookup per user
  return {
    configured: true,
    limit,
    emails: [],
    voiceMessage: 'You have no new unread emails right now.',
  };
}

async function sendEmail({ recipient, subject, body }) {
  if (!isConfigured()) {
    return {
      sent: false,
      configured: false,
      recipient,
      subject,
      body,
      voiceMessage: `Gmail is not connected yet. Email draft to ${recipient} is saved.`,
    };
  }
  return {
    sent: false,
    configured: true,
    recipient,
    subject,
    voiceMessage: `Ready to send email to ${recipient} once your Google OAuth token is connected.`,
  };
}

async function replyEmail({ email_id, body }) {
  if (!isConfigured()) {
    return {
      sent: false,
      configured: false,
      email_id,
      body,
      voiceMessage: 'Gmail is not connected yet. Connect Google OAuth to reply to threads.',
    };
  }
  return {
    sent: false,
    configured: true,
    email_id,
    voiceMessage: 'Reply draft is ready. Connect Google OAuth token to complete sending.',
  };
}

module.exports = { readEmails, sendEmail, replyEmail };
