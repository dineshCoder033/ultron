const axios = require('axios');
const env = require('../../config/environment');
const logger = require('../../utils/logger');
const { INTENTS, ALLOWED_INTENTS } = require('../../../../shared/constants/intents');

function parseWithLocalRules(text) {
  const lower = text.toLowerCase().trim();

  // Flashlight
  if (lower.includes('flashlight') || lower.includes('torch')) {
    const turnOff = lower.includes('off') || lower.includes('disable') || lower.includes('stop');
    return {
      intent: INTENTS.TOGGLE_FLASHLIGHT,
      parameters: { enabled: !turnOff },
      confidence: 0.94,
    };
  }

  // Camera
  if (lower.includes('camera') || lower.includes('photo')) {
    return { intent: INTENTS.OPEN_CAMERA, parameters: {}, confidence: 0.92 };
  }

  // Open App
  const openAppMatch = text.match(/^(?:open|launch|start)\s+(?!http|www\.)([a-zA-Z0-9\s._-]+)$/i);
  if (openAppMatch) {
    const appName = openAppMatch[1].trim();
    if (!['settings', 'wifi', 'bluetooth'].includes(appName.toLowerCase())) {
      return { intent: INTENTS.OPEN_APP, parameters: { app_name: appName }, confidence: 0.9 };
    }
  }

  // Open Settings
  const settingsMatch = text.match(/(?:open\s+)?(wifi|bluetooth|sound|battery|display)?\s*settings/i);
  if (settingsMatch) {
    return {
      intent: INTENTS.OPEN_SETTINGS,
      parameters: { section: (settingsMatch[1] || 'general').toLowerCase() },
      confidence: 0.88,
    };
  }

  // Open URL
  const urlMatch = text.match(/https?:\/\/\S+/i);
  if (urlMatch) {
    return { intent: INTENTS.OPEN_URL, parameters: { url: urlMatch[0] }, confidence: 0.95 };
  }

  // Web search
  const searchMatch = text.match(/^(?:search|google|look up)\s+(?:for\s+)?(.+)/i);
  if (searchMatch) {
    return { intent: INTENTS.WEB_SEARCH, parameters: { query: searchMatch[1].trim() }, confidence: 0.92 };
  }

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
        subject: 'Message from Ultron',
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

function safeParseJson(rawText) {
  const trimmed = String(rawText || '').trim();
  const withoutFence = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  return JSON.parse(withoutFence);
}

async function callGeminiJson({ systemPrompt, userPrompt, temperature = 0.2 }) {
  if (!env.geminiApiKey) throw new Error('GEMINI_API_KEY not configured');
  const key = env.geminiApiKey.trim();
  const preferredModel = (env.geminiModel || 'gemini-2.5-flash').trim();
  const modelCandidates = [...new Set([preferredModel, 'gemini-2.0-flash', 'gemini-1.5-flash'])];
  const payload = {
    contents: [
      {
        role: 'user',
        parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature,
    },
  };

  let lastErr = null;
  for (const rawModel of modelCandidates) {
    const model = encodeURIComponent(rawModel);
    const vertexUrl = `https://aiplatform.googleapis.com/v1/publishers/google/models/${model}:generateContent`;
    const studioUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const endpoints = key.startsWith('AQ.') ? [vertexUrl, studioUrl] : [studioUrl, vertexUrl];

    for (const endpoint of endpoints) {
      try {
        const response = await axios.post(endpoint, payload, {
          params: { key },
          timeout: 20000,
        });
        const rawText = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) throw new Error('Gemini returned an empty response');
        return safeParseJson(rawText);
      } catch (err) {
        const detail = err.response?.data?.error?.message || err.message;
        logger.warn({ model: rawModel, endpoint, status: err.response?.status, detail }, 'Gemini endpoint failed');
        lastErr = new Error(`${rawModel}: ${detail}`);
      }
    }
  }
  throw lastErr || new Error('Gemini request failed');
}

async function callGroqJson({ systemPrompt, userPrompt, temperature = 0.2 }) {
  if (!env.groqApiKey) throw new Error('GROQ_API_KEY not configured');
  const key = env.groqApiKey.trim();
  const preferredModel = (env.groqModel || 'llama-3.3-70b-versatile').trim();
  const modelCandidates = [...new Set([preferredModel, 'llama-3.1-8b-instant'])];

  let lastErr = null;
  for (const model of modelCandidates) {
    try {
      const response = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model,
          temperature,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        },
        {
          headers: {
            Authorization: `Bearer ${key}`,
            'Content-Type': 'application/json',
          },
          timeout: 20000,
        }
      );
      const rawText = response.data?.choices?.[0]?.message?.content;
      if (!rawText) throw new Error('Groq returned an empty response');
      return safeParseJson(rawText);
    } catch (err) {
      const detail = err.response?.data?.error?.message || err.message;
      logger.warn({ model, status: err.response?.status, detail }, 'Groq model failed');
      lastErr = new Error(`${model}: ${detail}`);
    }
  }
  throw lastErr || new Error('Groq request failed');
}

async function callOpenAIJson({ systemPrompt, userPrompt, temperature = 0.2 }) {
  if (!env.openaiApiKey) throw new Error('OPENAI_API_KEY not configured');
  const response = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model: env.openaiModel,
      temperature,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    },
    {
      headers: { Authorization: `Bearer ${env.openaiApiKey}` },
      timeout: 20000,
    }
  );
  return safeParseJson(response.data.choices[0].message.content);
}

async function callOllamaJson({ systemPrompt, userPrompt }) {
  const response = await axios.post(
    `${env.ollamaBaseUrl}/api/generate`,
    { model: env.ollamaModel, prompt: `${systemPrompt}\n\n${userPrompt}`, stream: false, format: 'json' },
    { timeout: 20000 }
  );
  return safeParseJson(response.data.response);
}

async function callReasoningLLM({ systemPrompt, userPrompt, temperature = 0.2 }) {
  const provider = env.aiProvider;
  const order = [];

  if (env.groqApiKey) order.push('groq');
  if (provider === 'groq') order.push('gemini', 'openai', 'ollama');
  else if (provider === 'gemini') order.push('gemini', 'openai', 'ollama');
  else if (provider === 'openai') order.push('openai', 'gemini', 'ollama');
  else if (provider === 'ollama') order.push('ollama', 'gemini', 'openai');
  else if (provider === 'hybrid') order.push('ollama', 'gemini', 'openai');

  const uniqueOrder = [...new Set(order)];
  let lastError = null;
  for (const candidate of uniqueOrder) {
    try {
      if (candidate === 'groq' && env.groqApiKey) {
        return { data: await callGroqJson({ systemPrompt, userPrompt, temperature }), provider: 'groq' };
      }
      if (candidate === 'gemini' && env.geminiApiKey) {
        return { data: await callGeminiJson({ systemPrompt, userPrompt, temperature }), provider: 'gemini' };
      }
      if (candidate === 'openai' && env.openaiApiKey) {
        return { data: await callOpenAIJson({ systemPrompt, userPrompt, temperature }), provider: 'openai' };
      }
      if (candidate === 'ollama') {
        return { data: await callOllamaJson({ systemPrompt, userPrompt }), provider: 'ollama' };
      }
    } catch (err) {
      lastError = err;
      logger.warn({ err: err.message, candidate }, 'LLM provider attempt failed, trying fallback');
    }
  }

  if (lastError) throw lastError;
  throw new Error('No AI provider configured');
}

async function generateIntent(text) {
  const systemPrompt = [
    'You are an intent parser for Ultron voice assistant.',
    `Allowed intents: ${ALLOWED_INTENTS.join(', ')}.`,
    'Return ONLY valid JSON: {"intent":"...","parameters":{},"confidence":0.0}.',
  ].join('\n');

  try {
    const { data } = await callReasoningLLM({
      systemPrompt,
      userPrompt: `User command: "${text}"`,
      temperature: 0,
    });
    return data;
  } catch (err) {
    logger.warn({ err: err.message }, 'LLM intent parser failed, using local rules');
    return parseWithLocalRules(text);
  }
}

module.exports = { generateIntent, parseWithLocalRules, callReasoningLLM };
