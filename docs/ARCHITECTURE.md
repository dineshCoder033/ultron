# Architecture Overview

```
Voice Input (Android SpeechRecognizer)
  -> React Native App (HomeScreen + VoiceOrb)
  -> POST /api/v1/assistant/command
  -> AI Intent Engine (Ollama / OpenAI / Hybrid / Local Rules)
  -> Zod Tool Registry Validation (never executes arbitrary commands)
  -> Confirmation Gate for sensitive actions (SMS, WhatsApp, Email, Call)
  -> Execution Layer:
       * Native Kotlin Modules (Dialer, SMS, AlarmManager, Battery, Notifications)
       * Backend Services (WhatsApp Cloud API, Gmail, Calendar, Open-Meteo, News)
  -> Verification & Task Log (MongoDB / dev fallback store)
  -> Voice Response (Custom 10s Cloned Voice stream -> Android TTS fallback)
```
