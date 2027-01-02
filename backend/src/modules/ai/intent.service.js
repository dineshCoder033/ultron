const crypto = require('crypto');
const { SENSITIVE_INTENTS, NATIVE_INTENTS, INTENTS, getRiskLevel } = require('../../../../shared/constants/intents');
const { reasonAndPlan } = require('./brain.service');
const { saveTask, getTaskById, listTasks } = require('../../utils/store');
const memoryService = require('../memory/memory.service');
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
    case INTENTS.GENERAL_ANSWER:
      return { answer: parameters.answer, voiceMessage: parameters.answer };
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

async function processCommand({
  userId,
  transcript,
  locale = 'en-IN',
  source = 'voice',
  confirmed = false,
  conversationContext = [],
  userMemory = [],
}) {
  const taskId = `task_${crypto.randomBytes(6).toString('hex')}`;
  const memoryCtx = await memoryService.getBrainContext(userId);
  const plan = await reasonAndPlan({
    transcript,
    locale,
    conversationContext: conversationContext.length ? conversationContext : memoryCtx.conversationContext,
    userMemory: userMemory.length ? userMemory : memoryCtx.userMemory,
  });

  // Direct answer or clarification request (no device/backend tool needed)
  if (plan.mode === 'direct_answer' || plan.mode === 'clarify' || plan.steps.length === 0) {
    const task = await saveTask({
      taskId,
      userId,
      transcript,
      locale,
      source,
      intent: plan.mode === 'clarify' ? 'CLARIFY' : INTENTS.GENERAL_ANSWER,
      parameters: { answer: plan.response },
      executor: 'backend',
      riskLevel: 'low',
      requiresConfirmation: false,
      status: 'completed',
      voiceResponse: plan.response,
      summary: plan.summary,
      mode: plan.mode,
      provider: plan.provider,
      plan: plan.steps,
      result: { answer: plan.response },
      error: null,
      completedAt: new Date(),
    });
    await memoryService.recordInteraction({
      userId,
      transcript,
      assistantResponse: task.voiceResponse,
      intent: task.intent,
      taskId,
    });
    return task;
  }

  const primaryStep = plan.steps[0];
  const riskLevel = getRiskLevel(primaryStep.intent);
  const requiresConfirmation = SENSITIVE_INTENTS.has(primaryStep.intent) || riskLevel === 'high';
  const executor = NATIVE_INTENTS.has(primaryStep.intent) ? 'native' : 'backend';

  if (requiresConfirmation && !confirmed) {
    return saveTask({
      taskId,
      userId,
      transcript,
      locale,
      source,
      intent: primaryStep.intent,
      parameters: primaryStep.parameters,
      executor,
      riskLevel,
      requiresConfirmation: true,
      status: 'awaiting_confirmation',
      voiceResponse: buildConfirmationPrompt(primaryStep.intent, primaryStep.parameters),
      summary: plan.summary,
      mode: plan.mode,
      provider: plan.provider,
      plan: plan.steps,
      result: null,
      error: null,
      completedAt: null,
    });
  }

  if (executor === 'native') {
    const task = await saveTask({
      taskId,
      userId,
      transcript,
      locale,
      source,
      intent: primaryStep.intent,
      parameters: primaryStep.parameters,
      executor: 'native',
      riskLevel,
      requiresConfirmation,
      status: 'executing',
      voiceResponse: plan.response || `Executing ${primaryStep.intent.toLowerCase().replace(/_/g, ' ')} on your device.`,
      summary: plan.summary,
      mode: plan.mode,
      provider: plan.provider,
      plan: plan.steps,
      result: { dispatchToNative: true, action: primaryStep.intent, parameters: primaryStep.parameters },
      error: null,
      completedAt: null,
    });
    await memoryService.recordInteraction({
      userId,
      transcript,
      assistantResponse: task.voiceResponse,
      intent: task.intent,
      taskId,
    });
    return task;
  }

  try {
    const result = await executeBackendIntent(userId, primaryStep.intent, primaryStep.parameters);
    const updatedSteps = plan.steps.map((s, idx) =>
      idx === 0 ? { ...s, status: 'completed' } : s
    );

    const task = await saveTask({
      taskId,
      userId,
      transcript,
      locale,
      source,
      intent: primaryStep.intent,
      parameters: primaryStep.parameters,
      executor: 'backend',
      riskLevel,
      requiresConfirmation,
      status: 'completed',
      result,
      voiceResponse: result.voiceMessage || plan.response || `${primaryStep.intent} completed successfully.`,
      summary: plan.summary,
      mode: plan.mode,
      provider: plan.provider,
      plan: updatedSteps,
      error: null,
      completedAt: new Date(),
    });
    await memoryService.recordInteraction({
      userId,
      transcript,
      assistantResponse: task.voiceResponse,
      intent: task.intent,
      taskId,
    });
    return task;
  } catch (err) {
    const failedSteps = plan.steps.map((s, idx) =>
      idx === 0 ? { ...s, status: 'failed', error: err.message } : s
    );
    return saveTask({
      taskId,
      userId,
      transcript,
      locale,
      source,
      intent: primaryStep.intent,
      parameters: primaryStep.parameters,
      executor: 'backend',
      riskLevel,
      requiresConfirmation,
      status: 'failed',
      result: null,
      voiceResponse: `I could not complete that task: ${err.message}`,
      summary: plan.summary,
      mode: plan.mode,
      provider: plan.provider,
      plan: failedSteps,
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
