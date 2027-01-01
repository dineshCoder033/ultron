const axios = require('axios');
const env = require('../../config/environment');
const logger = require('../../utils/logger');
const { INTENTS, ALLOWED_INTENTS } = require('../../../../shared/constants/intents');

function parseWithLocalRules(text) {
  const lower = text.toLowerCase().trim();

  // WhatsApp
  const waMatch =
    text.match(/whatsapp\s+(?:message\s+)?(?:to\s+)?([a-zA-Z0-9\s]+?)\s+(?:saying|that|:)\s+(.+)/i) ||
    text.match(/send\s+whatsapp\s+to\s+([a-zA-Z0-9\s]+?)\s+(.+)/i);
  if (waMatch) {
    return {
      intent: INTENTS.SEND_WHATSAPP,
      parameters: { contact_name: waMatch[1].trim(), message: waMatch[2].trim() },
      confidence: 0.9,
    };
  }

  // SMS
  const smsMatch = text.match(/(?:sms|text|message)\s+(?:to\s+)?([a-zA-Z0-9\s]+?)\s+(?:saying|that|:)\s+(.+)/i);
  if (smsMatch) {
    return {
      intent: INTENTS.SEND_SMS,
      parameters: { contact_name: smsMatch[1].trim(), message: smsMatch[2].trim() },
      confidence: 0.88,
    };
  }

  // Make call
  const callMatch = text.match(/(?:call|phone|dial)\s+([a-zA-Z0-9\s+]+)/i);
  if (callMatch && !lower.includes('callback')) {
    return {
      intent: INTENTS.MAKE_CALL,
      parameters: { contact_name: callMatch[1].trim() },
      confidence: 0.92,
    };
  }

  // Alarm
  const alarmMatch = text.match(/(?:set\s+)?alarm\s+(?:for|at)\s+([0-9]{1,2}(?::[0-9]{2})?\s*(?:am|pm)?)/i);
  if (alarmMatch) {
    return {
      intent: INTENTS.SET_ALARM,
      parameters: { time: alarmMatch[1].trim(), label: 'Ultron Alarm' },
      confidence: 0.94,
    };
  }

  // Reminder
  const reminderMatch = text.match(/remind\s+(?:me\s+)?(?:to\s+)?(.+?)\s+(?:at|in|on)\s+(.+)/i);
  if (reminderMatch) {
    return {
      intent: INTENTS.CREATE_REMINDER,
      parameters: { title: reminderMatch[1].trim(), due_at: new Date(Date.now() + 60 * 60 * 1000).toISOString() },
      confidence: 0.82,
    };
  }

  // Email send
  const emailSendMatch = text.match(/send\s+(?:an\s+)?email\s+to\s+(\S+@\S+)\s+(?:subject\s+)?(.+)/i);
  if (emailSendMatch) {
    return {
      intent: INTENTS.SEND_EMAIL,
      parameters: {
        recipient: emailSendMatch[1].trim(),
        subject: 'Message from DK AI Assistant',
        body: emailSendMatch[2].trim(),
      },
      confidence: 0.85,
    };
  }

  // Email reply
  if (lower.includes('reply') && lower.includes('email')) {
    return {
      intent: INTENTS.REPLY_EMAIL,
      parameters: { email_id: 'latest', body: text },
      confidence: 0.72,
    };
  }

  // Read emails
  if (lower.includes('email') || lower.includes('mail') || lower.includes('inbox')) {
    return { intent: INTENTS.READ_EMAILS, parameters: { limit: 5 }, confidence: 0.9 };
  }

  // Calendar event
  if (lower.includes('meeting') || lower.includes('calendar') || lower.includes('event') || lower.includes('schedule')) {
    return {
      intent: INTENTS.CREATE_EVENT,
      parameters: {
        title: text.replace(/^(create|add|schedule)\s+(a\s+)?(meeting|event)\s*/i, '').trim() || 'New Meeting',
        start_time: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      },
      confidence: 0.78,
    };
  }

  // Weather
  if (lower.includes('weather') || lower.includes('temperature') || lower.includes('rain') || lower.includes('climate')) {
    const cityMatch = text.match(/(?:weather|temperature)\s+(?:in|at|for)\s+([a-zA-Z\s]+)/i);
    return {
      intent: INTENTS.GET_WEATHER,
      parameters: cityMatch ? { city: cityMatch[1].trim() } : {},
      confidence: 0.95,
    };
  }

  // News
  if (lower.includes('news') || lower.includes('headlines')) {
    return { intent: INTENTS.GET_NEWS, parameters: { country: env.newsCountry }, confidence: 0.93 };
  }

  // Battery
  if (lower.includes('battery') || lower.includes('charge') || lower.includes('power')) {
    return { intent: INTENTS.GET_BATTERY, parameters: {}, confidence: 0.96 };
  }

  // Notifications
  if (lower.includes('notification') || lower.includes('unread')) {
    return { intent: INTENTS.READ_NOTIFICATIONS, parameters: { limit: 5 }, confidence: 0.92 };
  }

  // Daily summary
  if (lower.includes('summary') || lower.includes('daily report') || lower.includes('briefing')) {
    return { intent: INTENTS.DAILY_SUMMARY, parameters: {}, confidence: 0.94 };
  }

  return null;
}

async function parseWithOllama(text) {
  const prompt = [
    'You are an intent parser for a voice assistant.',
    `Allowed intents: ${ALLOWED_INTENTS.join(', ')}.`,
    'Return ONLY valid JSON: {"intent":"...","parameters":{},"confidence":0.0-1.0}.',
    `User command: "${text}"`,
  ].join('\n');

  const response = await axios.post(
    `${env.ollamaBaseUrl}/api/generate`,
    { model: env.ollamaModel, prompt, stream: false, format: 'json' },
    { timeout: 12000 }
  );
  return JSON.parse(response.data.response);
}

async function parseWithOpenAI(text) {
  if (!env.openaiApiKey) throw new Error('OPENAI_API_KEY not configured');
  const response = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model: env.openaiModel,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `Parse the user command into JSON with keys "intent" (one of ${ALLOWED_INTENTS.join(
            ', '
          )}), "parameters" (object), and "confidence" (0..1).`,
        },
        { role: 'user', content: text },
      ],
    },
    {
      headers: { Authorization: `Bearer ${env.openaiApiKey}` },
      timeout: 12000,
    }
  );
  return JSON.parse(response.data.choices[0].message.content);
}

async function parseWithGemini(text) {
  if (!env.geminiApiKey) throw new Error('GEMINI_API_KEY not configured');
  const isVertexExpressKey = env.geminiApiKey.startsWith('AQ.');
  const endpoint = isVertexExpressKey
    ? `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(env.geminiModel)}:generateContent`
    : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.geminiModel)}:generateContent`;

  const response = await axios.post(
    endpoint,
    {
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: [
                'You are an intent parser for a voice assistant.',
                `Allowed intents: ${ALLOWED_INTENTS.join(', ')}.`,
                'Return ONLY valid JSON: {"intent":"...","parameters":{},"confidence":0.0-1.0}.',
                `User command: "${text}"`,
              ].join('\n'),
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0,
      },
    },
    {
      params: { key: env.geminiApiKey },
      timeout: 12000,
    }
  );

  const rawText = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Gemini returned an empty response');
  return JSON.parse(rawText);
}

async function generateIntent(text) {
  const provider = env.aiProvider;
  try {
    if (provider === 'gemini') return await parseWithGemini(text);
    if (provider === 'ollama') return await parseWithOllama(text);
    if (provider === 'openai') return await parseWithOpenAI(text);
    if (provider === 'hybrid') {
      try {
        return await parseWithOllama(text);
      } catch (err) {
        logger.warn({ err: err.message }, 'Ollama failed in hybrid mode, falling back to Gemini/OpenAI/rules');
        if (env.geminiApiKey) return await parseWithGemini(text);
        if (env.openaiApiKey) return await parseWithOpenAI(text);
      }
    }
  } catch (err) {
    logger.warn({ err: err.message, provider }, 'LLM provider failed, using local rule parser');
  }
  return parseWithLocalRules(text);
}

module.exports = { generateIntent, parseWithLocalRules };
