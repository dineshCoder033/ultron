const path = require('path');
const fs = require('fs');
const multer = require('multer');
const voiceService = require('./voice.service');

const ALLOWED_EXT = new Set(['.mp3', '.wav', '.m4a', '.ogg', '.webm', '.mp4']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, voiceService.UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.mp3';
    cb(null, `sample_${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_EXT.has(ext) && !file.mimetype.startsWith('audio/') && !file.mimetype.startsWith('video/mp4')) {
      return cb(new Error('Only audio files (.mp3, .wav, .m4a, .ogg, .webm) or .mp4 are supported'));
    }
    return cb(null, true);
  },
});

async function uploadVoice(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Audio file field "audio" is required' });
    }
    const consentConfirmed = req.body.consentConfirmed === 'true' || req.body.consentConfirmed === true;
    const profile = await voiceService.uploadCustomVoice({
      userId: req.user.id,
      name: req.body.name || 'My Custom Voice',
      file: req.file,
      consentConfirmed,
    });
    return res.status(201).json({
      success: true,
      profile: {
        profileId: profile.profileId,
        name: profile.name,
        provider: profile.provider,
        isActive: profile.isActive,
        mimeType: profile.mimeType,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function listVoices(req, res, next) {
  try {
    const profiles = await voiceService.listVoiceProfiles(req.user.id);
    return res.json({
      success: true,
      profiles: profiles.map((p) => ({
        profileId: p.profileId,
        name: p.name,
        provider: p.provider,
        isActive: p.isActive,
        mimeType: p.mimeType,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

async function speak(req, res, next) {
  try {
    const { text, profileId, language } = req.body || {};
    if (!text || typeof text !== 'string') {
      return res.status(400).json({ success: false, error: 'Field "text" is required' });
    }
    const result = await voiceService.synthesizeSpeech({
      userId: req.user.id,
      text,
      profileId,
      language,
    });

    if (result.fallbackToDeviceTts) {
      return res.json({
        success: true,
        fallbackToDeviceTts: true,
        provider: result.provider || 'device_tts',
        reason: result.reason,
      });
    }

    res.setHeader('Content-Type', result.contentType);
    res.setHeader('X-Voice-Provider', result.provider);
    return res.send(result.buffer);
  } catch (err) {
    return next(err);
  }
}

async function removeVoice(req, res, next) {
  try {
    const removed = await voiceService.deleteVoiceProfile(req.user.id, req.params.profileId);
    if (!removed) {
      return res.status(404).json({ success: false, error: 'Voice profile not found' });
    }
    if (removed.sampleFilePath && fs.existsSync(removed.sampleFilePath)) {
      fs.unlinkSync(removed.sampleFilePath);
    }
    return res.json({ success: true, deleted: removed.profileId });
  } catch (err) {
    return next(err);
  }
}

module.exports = { upload, uploadVoice, listVoices, speak, removeVoice };
