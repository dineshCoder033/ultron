# DK AI Assistant (Ultron)

Voice-first React Native (Android) + Node.js/Express personal AI assistant with custom 10-second voice cloning support.

## Download Android APK (Direct 1-Click)

[![Download APK](https://img.shields.io/badge/Download-Android%20APK-brightgreen?style=for-the-badge&logo=android)](https://github.com/dineshCoder033/ultron/releases/latest/download/app-release.apk)

- **Direct APK Link (no ZIP):** https://github.com/dineshCoder033/ultron/releases/latest/download/app-release.apk
- **All Builds (GitHub Actions):** https://github.com/dineshCoder033/ultron/actions

> Note: Install pannum podhu first time *"Install unknown apps"* permission ketta **Allow** kudunga.

## Structure

- `mobile/` — React Native CLI JavaScript app + Kotlin native Android modules
- `backend/` — Express API, AI Intent Engine (Zod-validated tool registry), Custom Voice Cloning service, Open-Meteo weather, cron jobs, MongoDB + dev in-memory fallback
- `shared/` — Shared intent constants and action schemas
- `docs/` — Architecture and API docs

## Your Uploaded Reference Media

Your uploaded `Ultron.mp4` has been saved at:
`backend/assets/voice-samples/ultron-reference.mp4`

Because `ffmpeg` is not installed yet on this machine, extract a clean **10-second `.wav` or `.mp3` voice clip** (no background music/noise) before sending it to a voice cloning provider:

```powershell
# After installing ffmpeg:
ffmpeg -i backend/assets/voice-samples/ultron-reference.mp4 -ss 00:00:00 -t 10 -vn -ar 44100 -ac 1 backend/assets/voice-samples/ultron-10s.wav
```

Then upload `ultron-10s.wav` directly from **Settings → Custom 10s Voice Cloning** inside the app!

## Quick Start

### 1. Backend
```powershell
cd d:\Ultron\backend
npm install
npm run dev
```
The server starts on `http://localhost:4000` (check `http://localhost:4000/api/v1/health`).
If MongoDB is not running locally, the backend automatically uses an in-memory dev store so you can test every endpoint right away.

### 2. Mobile (React Native CLI)
1. Install Android Studio + Android SDK (`adb`) on Windows.
2. Initialize/link the React Native native wrapper inside `d:\Ultron\mobile` and register `UltronPackage()` in `MainApplication.kt`.
3. Update `API_BASE_URL` in `mobile/src/constants/config.js` (`10.0.2.2` for emulator, your PC LAN IP for a real phone).
4. Run:
```powershell
cd d:\Ultron\mobile
npm install
npm run android
```

### 3. Enable Real Voice Cloning (Optional)
Edit `backend/.env`:
- **ElevenLabs:** set `VOICE_CLONE_PROVIDER=elevenlabs` and `ELEVENLABS_API_KEY=...`
- **Local XTTS-v2:** set `VOICE_CLONE_PROVIDER=xtts_local` and `XTTS_SERVICE_URL=http://127.0.0.1:8000`
- **Default (`mock`):** saves the uploaded sample and falls back cleanly to Android `TextToSpeech`.
