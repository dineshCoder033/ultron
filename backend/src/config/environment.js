const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/dk_ai_assistant',
  jwtSecret: process.env.JWT_SECRET || 'dev_local_secret_replace_in_production',
  corsOrigin: process.env.CORS_ORIGIN || '*',

  aiProvider: process.env.AI_PROVIDER || 'local_rules',
  ollamaBaseUrl: process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434',
  ollamaModel: process.env.OLLAMA_MODEL || 'llama3.2',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  groqApiKey: process.env.GROQ_API_KEY || '',
  groqModel: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',

  voiceCloneProvider: process.env.VOICE_CLONE_PROVIDER || 'mock',
  elevenLabsApiKey: process.env.ELEVENLABS_API_KEY || '',
  elevenLabsVoiceId: process.env.ELEVENLABS_VOICE_ID || 'pNInz6obpgDQGcFmaJgB', // Deep, commanding free-tier voice (Adam)
  elevenLabsModelId: process.env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2',
  xttsServiceUrl: process.env.XTTS_SERVICE_URL || 'http://127.0.0.1:8000',

  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  googleRedirectUri: process.env.GOOGLE_REDIRECT_URI || 'http://localhost:4000/api/v1/integrations/google/callback',

  whatsappApiToken: process.env.WHATSAPP_API_TOKEN || '',
  whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
  whatsappGraphVersion: process.env.WHATSAPP_GRAPH_VERSION || 'v21.0',

  defaultCity: process.env.DEFAULT_CITY || 'Chennai',
  defaultLat: Number(process.env.DEFAULT_LAT || 13.0827),
  defaultLon: Number(process.env.DEFAULT_LON || 80.2707),
  newsApiKey: process.env.NEWS_API_KEY || '',
  newsCountry: process.env.NEWS_COUNTRY || 'in',
};

module.exports = env;
