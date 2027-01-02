const express = require('express');
const { z } = require('zod');
const { authMiddleware } = require('../middleware/auth.middleware');
const { validateBody } = require('../middleware/validate.middleware');
const { getDbStatus } = require('../config/database');
const env = require('../config/environment');

const intentController = require('../modules/ai/intent.controller');
const voiceController = require('../modules/voice/voice.controller');
const messagingController = require('../modules/messaging/messaging.controller');
const emailController = require('../modules/email/email.controller');
const calendarController = require('../modules/calendar/calendar.controller');
const weatherController = require('../modules/weather/weather.controller');
const newsController = require('../modules/news/news.controller');
const reminderController = require('../modules/reminders/reminder.controller');
const reportController = require('../modules/reports/report.controller');
const memoryController = require('../modules/memory/memory.controller');

const router = express.Router();

const memorySchema = z.object({
  category: z.enum(['identity', 'preference', 'habit', 'fact', 'workflow']).optional().default('fact'),
  key: z.string().min(1).max(80),
  value: z.string().min(1).max(500),
  pinned: z.boolean().optional().default(false),
});

const commandSchema = z.object({
  transcript: z.string().min(1).max(1000),
  locale: z.string().optional().default('en-IN'),
  source: z.enum(['voice', 'api', 'schedule']).optional().default('voice'),
  confirmed: z.boolean().optional().default(false),
});

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    service: 'ultron-ai-backend',
    dbConnected: getDbStatus(),
    aiProvider: env.aiProvider,
    voiceCloneProvider: env.voiceCloneProvider,
    timestamp: new Date().toISOString(),
  });
});

// Assistant / AI Intent Engine
router.post('/assistant/command', authMiddleware, validateBody(commandSchema), intentController.handleCommand);
router.get('/assistant/history', authMiddleware, intentController.getHistory);
router.get('/tasks/:id', authMiddleware, intentController.getTask);
router.post('/tasks/:id/confirm', authMiddleware, intentController.confirm);
router.post('/tasks/:id/report', authMiddleware, intentController.reportResult);

// Custom 10s Voice Cloning
router.post('/voice/upload', authMiddleware, voiceController.upload.single('audio'), voiceController.uploadVoice);
router.get('/voice/profiles', authMiddleware, voiceController.listVoices);
router.post('/voice/speak', authMiddleware, voiceController.speak);
router.delete('/voice/:profileId', authMiddleware, voiceController.removeVoice);

// Messaging
router.post('/messaging/sms', authMiddleware, messagingController.sendSms);
router.post('/messaging/whatsapp', authMiddleware, messagingController.sendWhatsApp);

// Email
router.get('/email', authMiddleware, emailController.listEmails);
router.post('/email/send', authMiddleware, emailController.send);
router.post('/email/:id/reply', authMiddleware, emailController.reply);

// Calendar
router.get('/calendar/events', authMiddleware, calendarController.getEvents);
router.post('/calendar/events', authMiddleware, calendarController.addEvent);

// Reminders
router.get('/reminders', authMiddleware, reminderController.list);
router.post('/reminders', authMiddleware, reminderController.create);

// Weather & News
router.get('/weather', authMiddleware, weatherController.getWeather);
router.get('/news', authMiddleware, newsController.getHeadlines);

// Daily Summary
router.get('/reports/daily', authMiddleware, reportController.getDailyReport);

// Long-Term & Short-Term Memory
router.get('/memory', authMiddleware, memoryController.getMemories);
router.post('/memory', authMiddleware, validateBody(memorySchema), memoryController.createOrUpdateMemory);
router.delete('/memory/:memoryId', authMiddleware, memoryController.removeMemory);
router.delete('/memory', authMiddleware, memoryController.clearMemories);
router.get('/conversations/recent', authMiddleware, memoryController.getRecentConversations);
router.delete('/conversations', authMiddleware, memoryController.clearConversations);

// Integrations status
router.get('/integrations/status', authMiddleware, (_req, res) => {
  res.json({
    success: true,
    integrations: {
      ai: { provider: env.aiProvider, configured: true },
      voiceCloning: {
        provider: env.voiceCloneProvider,
        configured:
          env.voiceCloneProvider === 'xtts_local' ||
          (env.voiceCloneProvider === 'elevenlabs' && Boolean(env.elevenLabsApiKey)),
      },
      google: { configured: Boolean(env.googleClientId && env.googleClientSecret) },
      whatsapp: { configured: Boolean(env.whatsappApiToken && env.whatsappPhoneNumberId) },
      weather: { provider: 'open-meteo', configured: true },
      news: { configured: Boolean(env.newsApiKey) },
    },
  });
});

module.exports = router;
