const crypto = require('crypto');
const { SENSITIVE_INTENTS, NATIVE_INTENTS, INTENTS } = require('../../../../shared/constants/intents');
const { generateIntent } = require('./aiClient');
const { validateToolCall } = require('./toolRegistry');
const { saveTask, getTaskById, listTasks } = require('../../utils/store');
const whatsappService = require('../messaging/whatsapp.service');
const smsService = require('../messaging/sms.service');
const gmailService = require('../email/gmail.service');
const calendarService = require('../calendar/calendar.service');
const weatherService = require('../weather/weather.service');
const newsService = require('../news/news.service');
const reminderService = require('../reminders/reminder.service');
const reportService = require('../reports/report.service');

async function executeBackendIntent(userId, intent, parameters) {
  switch (intent) {
    case INTENTS.SEND_WHATSAPP:
      return whatsappService.sendMessage(parameters);
    case INTENTS.SEND_SMS:
      return smsService.prepareSms(parameters);
    case INTENTS.READ_EMAILS:
      return gmailService.readEmails(parameters);
    case INTENTS.SEND_EMAIL:
      return gmailService.sendEmail(parameters);
    case INTENTS.REPLY_EMAIL:
      return gmailService.replyEmail(parameters);
    case INTENTS.CREATE_REMINDER:
      return reminderService.createReminder(userId, parameters);
    case INTENTS.CREATE_EVENT:
      return calendarService.createEvent(parameters);
    case INTENTS.GET_WEATHER:
      return weatherService.getWeather(parameters);
    case INTENTS.GET_NEWS:
      return newsService.getNews(parameters);
    case INTENTS.DAILY_SUMMARY:
      return reportService.generateDailySummary(userId);
    default:
      throw new Error(`Unsupported backend intent: ${intent}`);
  }
}

async function processCommand({ userId, transcript, locale = 'en-IN', source = 'voice', confirmed = false }) {
  const taskId = `task_${crypto.randomBytes(6).toString('hex')}`;
  const raw = await generateIntent(transcript);

  if (!raw) {
    const failed = await saveTask({
      taskId,
      userId,
      transcript,
      locale,
      source,
      intent: 'UNKNOWN',
      parameters: {},
      executor: 'backend',
      requiresConfirmation: false,
      status: 'failed',
      voiceResponse: "Sorry, I didn't understand that command. Please try again.",
      error: 'Unsupported command',
      completedAt: new Date(),
    });
    return failed;
  }

  const validated = validateToolCall(raw);
  const requiresConfirmation = SENSITIVE_INTENTS.has(validated.intent);
  const executor = NATIVE_INTENTS.has(validated.intent) ? 'native' : 'backend';

  if (requiresConfirmation && !confirmed) {
    return saveTask({
      taskId,
      userId,
      transcript,
      locale,
      source,
      intent: validated.intent,
      parameters: validated.parameters,
      executor,
      requiresConfirmation: true,
      status: 'awaiting_confirmation',
      voiceResponse: buildConfirmationPrompt(validated.intent, validated.parameters),
      result: null,
      error: null,
      completedAt: null,
    });
  }

  if (executor === 'native') {
    return saveTask({
      taskId,
      userId,
      transcript,
      locale,
      source,
      intent: validated.intent,
      parameters: validated.parameters,
      executor: 'native',
      requiresConfirmation,
      status: 'executing',
      voiceResponse: `Ready to run ${validated.intent.toLowerCase().replace(/_/g, ' ')} on your device.`,
      result: { dispatchToNative: true, action: validated.intent, parameters: validated.parameters },
      error: null,
      completedAt: null,
    });
  }

  try {
    const result = await executeBackendIntent(userId, validated.intent, validated.parameters);
    return saveTask({
      taskId,
      userId,
      transcript,
      locale,
      source,
      intent: validated.intent,
      parameters: validated.parameters,
      executor: 'backend',
      requiresConfirmation,
      status: 'completed',
      result,
      voiceResponse: result.voiceMessage || `${validated.intent} completed successfully.`,
      error: null,
      completedAt: new Date(),
    });
  } catch (err) {
    return saveTask({
      taskId,
      userId,
      transcript,
      locale,
      source,
      intent: validated.intent,
      parameters: validated.parameters,
      executor: 'backend',
      requiresConfirmation,
      status: 'failed',
      result: null,
      voiceResponse: `I could not complete that task: ${err.message}`,
      error: err.message,
      completedAt: new Date(),
    });
  }
}

async function confirmTask(userId, taskId) {
  const existing = await getTaskById(taskId);
  if (!existing || existing.userId !== userId) {
    const err = new Error('Task not found');
    err.statusCode = 404;
    throw err;
  }
  if (existing.status !== 'awaiting_confirmation') {
    return existing;
  }
  if (existing.executor === 'native') {
    return saveTask({
      ...existing,
      status: 'executing',
      voiceResponse: `Confirmed. Executing ${existing.intent.toLowerCase().replace(/_/g, ' ')} on device.`,
      result: { dispatchToNative: true, action: existing.intent, parameters: existing.parameters },
    });
  }
  try {
    const result = await executeBackendIntent(userId, existing.intent, existing.parameters);
    return saveTask({
      ...existing,
      status: 'completed',
      result,
      voiceResponse: result.voiceMessage || 'Action completed successfully.',
      completedAt: new Date(),
    });
  } catch (err) {
    return saveTask({
      ...existing,
      status: 'failed',
      error: err.message,
      voiceResponse: `Task failed: ${err.message}`,
      completedAt: new Date(),
    });
  }
}

async function reportNativeResult(userId, taskId, { status, result, voiceResponse, error }) {
  const existing = await getTaskById(taskId);
  if (!existing || existing.userId !== userId) {
    const err = new Error('Task not found');
    err.statusCode = 404;
    throw err;
  }
  return saveTask({
    ...existing,
    status: status === 'completed' ? 'completed' : 'failed',
    result: result || existing.result,
    voiceResponse: voiceResponse || existing.voiceResponse,
    error: error || null,
    completedAt: new Date(),
  });
}

function buildConfirmationPrompt(intent, params) {
  switch (intent) {
    case INTENTS.SEND_WHATSAPP:
      return `Send WhatsApp message to ${params.contact_name}: "${params.message}". Shall I send it?`;
    case INTENTS.SEND_SMS:
      return `Send SMS to ${params.contact_name}: "${params.message}". Shall I send it?`;
    case INTENTS.MAKE_CALL:
      return `Should I call ${params.contact_name}?`;
    case INTENTS.SEND_EMAIL:
      return `Email draft to ${params.recipient} is ready. Shall I send it?`;
    case INTENTS.REPLY_EMAIL:
      return `Email reply is ready. Shall I send it?`;
    default:
      return 'Please confirm this action.';
  }
}

module.exports = {
  processCommand,
  confirmTask,
  reportNativeResult,
  getTaskById,
  listTasks,
};
