# API Reference (`/api/v1`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Service, DB, AI, and voice-cloning status |
| `POST` | `/assistant/command` | Parse transcript via AI Intent Engine & execute/queue |
| `GET` | `/assistant/history` | Task execution history |
| `GET` | `/tasks/:id` | Single task status |
| `POST` | `/tasks/:id/confirm` | Confirm a sensitive action (`awaiting_confirmation`) |
| `POST` | `/tasks/:id/report` | Report verified result from native Android module |
| `POST` | `/voice/upload` | Multipart upload (`audio`, `name`, `consentConfirmed`) |
| `GET` | `/voice/profiles` | List uploaded custom voice profiles |
| `POST` | `/voice/speak` | Synthesize text using active custom voice (or fallback flag) |
| `DELETE` | `/voice/:profileId` | Delete custom voice sample & profile |
| `POST` | `/messaging/whatsapp` | Send via WhatsApp Cloud API |
| `POST` | `/messaging/sms` | Prepare native SMS payload |
| `GET` | `/email` | List Gmail messages |
| `POST` | `/email/send` | Send Gmail message |
| `POST` | `/email/:id/reply` | Reply to Gmail thread |
| `GET` | `/calendar/events` | List Google Calendar events |
| `POST` | `/calendar/events` | Create Google Calendar event |
| `GET` | `/reminders` | List reminders |
| `POST` | `/reminders` | Create reminder |
| `GET` | `/weather` | Live weather from Open-Meteo |
| `GET` | `/news` | News headlines (requires `NEWS_API_KEY`) |
| `GET` | `/reports/daily` | Generate daily assistant summary |
| `GET` | `/integrations/status` | Check configured external providers |
