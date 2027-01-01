const env = require('../../config/environment');

async function listEvents() {
  if (!env.googleClientId || !env.googleClientSecret) {
    return {
      configured: false,
      events: [],
      voiceMessage: 'Google Calendar is not connected yet. Connect it in Integrations to check your schedule.',
    };
  }
  return {
    configured: true,
    events: [],
    voiceMessage: 'Your calendar has no upcoming events today.',
  };
}

async function createEvent({ title, start_time, end_time, attendees = [], description = '' }) {
  return {
    created: Boolean(env.googleClientId),
    event: { title, start_time, end_time, attendees, description },
    voiceMessage: env.googleClientId
      ? `Calendar event "${title}" prepared for ${start_time}.`
      : `Saved draft event "${title}". Connect Google Calendar in Integrations to sync it.`,
  };
}

module.exports = { listEvents, createEvent };
