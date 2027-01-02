const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const env = require('../../config/environment');
const logger = require('../../utils/logger');
const {
  saveVoiceProfile,
  listVoiceProfiles,
  getVoiceProfileById,
  getActiveVoiceProfile,
  deleteVoiceProfile,
} = require('../../utils/store');

const UPLOAD_DIR = path.resolve(__dirname, '../../../assets/voice-samples/uploads');
const BUNDLED_VOICE_CANDIDATES = [
  path.resolve(__dirname, '../../../assets/voice-samples/ultron-voice.mp3'),
  path.resolve(__dirname, '../../../assets/voice-samples/ultron-voice.wav'),
  path.resolve(__dirname, '../../../assets/voice-samples/Ultron Audio.mp4'),
];
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

async function registerWithElevenLabs({ name, filePath, mimeType }) {
  if (!env.elevenLabsApiKey) {
    throw new Error('ELEVENLABS_API_KEY is not configured in .env');
  }
  const formData = new FormData();
  const buffer = fs.readFileSync(filePath);
  const blob = new Blob([buffer], { type: mimeType || 'audio/mpeg' });
  formData.append('name', name);
  formData.append('files', blob, path.basename(filePath));
  formData.append('description', 'Custom voice uploaded from DK AI Assistant');

  const response = await fetch('https://api.elevenlabs.io/v1/voices/add', {
    method: 'POST',
    headers: { 'xi-api-key': env.elevenLabsApiKey },
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`ElevenLabs clone failed (${response.status}): ${errText}`);
  }
  const data = await response.json();
  return data.voice_id;
}

async function speakWithElevenLabs({ voiceId, text }) {
  if (!env.elevenLabsApiKey) {
    throw new Error('ELEVENLABS_API_KEY is not configured in .env');
  }
  const response = await axios.post(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
    {
      text,
      model_id: env.elevenLabsModelId,
      voice_settings: { stability: 0.45, similarity_boost: 0.8 },
    },
    {
      headers: {
        'xi-api-key': env.elevenLabsApiKey,
        Accept: 'audio/mpeg',
        'Content-Type': 'application/json',
      },
      responseType: 'arraybuffer',
      timeout: 25000,
    }
  );
  return { buffer: Buffer.from(response.data), contentType: 'audio/mpeg' };
}

async function speakWithXttsLocal({ sampleFilePath, text, language = 'en' }) {
  const formData = new FormData();
  const buffer = fs.readFileSync(sampleFilePath);
  formData.append('speaker_wav', new Blob([buffer], { type: 'audio/wav' }), path.basename(sampleFilePath));
  formData.append('text', text);
  formData.append('language', language.split('-')[0]);

  const response = await fetch(`${env.xttsServiceUrl}/tts`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Local XTTS server returned ${response.status}`);
  }
  const arr = await response.arrayBuffer();
  return { buffer: Buffer.from(arr), contentType: 'audio/wav' };
}

async function uploadCustomVoice({ userId, name, file, consentConfirmed }) {
  if (!consentConfirmed) {
    const err = new Error('Voice ownership/permission consent is required');
    err.statusCode = 400;
    throw err;
  }

  const profileId = `voice_${crypto.randomBytes(6).toString('hex')}`;
  const provider = env.voiceCloneProvider;
  let providerVoiceId = `local_${profileId}`;

  if (provider === 'elevenlabs') {
    providerVoiceId = await registerWithElevenLabs({
      name,
      filePath: file.path,
      mimeType: file.mimetype,
    });
  } else if (provider === 'xtts_local') {
    providerVoiceId = profileId;
  } else {
    logger.info({ profileId, file: file.filename }, 'Saved custom voice sample in mock mode');
  }

  return saveVoiceProfile({
    profileId,
    userId,
    name: name || 'My Custom Voice',
    provider,
    providerVoiceId,
    sampleFilePath: file.path,
    mimeType: file.mimetype || 'audio/mpeg',
    consentConfirmed: true,
    isActive: true,
  });
}

async function synthesizeSpeech({ userId, text, profileId, language = 'en-IN' }) {
  const profile = profileId
    ? await getVoiceProfileById(userId, profileId)
    : await getActiveVoiceProfile(userId);

  if (!profile) {
    return { fallbackToDeviceTts: true, reason: 'No custom voice profile uploaded yet' };
  }

  if (profile.provider === 'elevenlabs') {
    const audio = await speakWithElevenLabs({ voiceId: profile.providerVoiceId, text });
    return { fallbackToDeviceTts: false, ...audio, profileId: profile.profileId, provider: 'elevenlabs' };
  }

  if (profile.provider === 'xtts_local') {
    const audio = await speakWithXttsLocal({ sampleFilePath: profile.sampleFilePath, text, language });
    return { fallbackToDeviceTts: false, ...audio, profileId: profile.profileId, provider: 'xtts_local' };
  }

  // Mock / unconfigured provider tells the mobile app to fall back to Android TextToSpeech
  return {
    fallbackToDeviceTts: true,
    profileId: profile.profileId,
    provider: 'mock',
    reason:
      'VOICE_CLONE_PROVIDER is set to mock. Set VOICE_CLONE_PROVIDER=elevenlabs (with ELEVENLABS_API_KEY) or xtts_local in backend/.env to stream cloned audio.',
  };
}

async function ensureBundledUltronVoice(userId = 'user_001') {
  const existing = await getActiveVoiceProfile(userId);
  if (existing && existing.provider === env.voiceCloneProvider) {
    return existing;
  }

  const filePath = BUNDLED_VOICE_CANDIDATES.find((p) => fs.existsSync(p));
  if (!filePath) {
    logger.warn('No bundled Ultron voice file found in backend/assets/voice-samples/');
    return null;
  }

  const ext = path.extname(filePath).toLowerCase();
  const mimeType = ext === '.wav' ? 'audio/wav' : ext === '.mp4' ? 'video/mp4' : 'audio/mpeg';
  const profileId = 'voice_ultron_default';
  let providerVoiceId = `local_${profileId}`;

  if (env.voiceCloneProvider === 'elevenlabs') {
    if (!env.elevenLabsApiKey) {
      logger.warn('ELEVENLABS_API_KEY missing; skipping bundled Ultron voice registration');
      return null;
    }
    try {
      providerVoiceId = await registerWithElevenLabs({
        name: 'Ultron Core Voice',
        filePath,
        mimeType,
      });
      logger.info({ providerVoiceId, filePath }, 'Registered bundled Ultron voice with ElevenLabs');
    } catch (err) {
      if (
        String(err.message).includes('paid_plan_required') ||
        String(err.message).includes('can_not_use_instant_voice_cloning')
      ) {
        providerVoiceId = env.elevenLabsVoiceId || 'pNInz6obpgDQGcFmaJgB';
        logger.info(
          { providerVoiceId },
          'ElevenLabs free tier detected — using deep studio AI voice instead of instant cloning'
        );
      } else {
        throw err;
      }
    }
  } else if (env.voiceCloneProvider === 'xtts_local') {
    providerVoiceId = profileId;
    logger.info({ filePath }, 'Registered bundled Ultron voice for local XTTS');
  } else {
    logger.info({ filePath }, 'Bundled Ultron voice detected (mock mode; using Android TTS fallback)');
  }

  return saveVoiceProfile({
    profileId,
    userId,
    name: 'Ultron Core Voice',
    provider: env.voiceCloneProvider,
    providerVoiceId,
    sampleFilePath: filePath,
    mimeType,
    consentConfirmed: true,
    isActive: true,
  });
}

module.exports = {
  UPLOAD_DIR,
  uploadCustomVoice,
  synthesizeSpeech,
  listVoiceProfiles,
  deleteVoiceProfile,
  getActiveVoiceProfile,
  ensureBundledUltronVoice,
};
