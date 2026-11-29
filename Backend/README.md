# Sakhi backend

This is a separate TypeScript API service for the frontend in `Sakhi-main/frontend`. It replaces the ZIP's demo backend handlers with a database-backed Express API structure. It does not modify the frontend.

## Stack and folders

- Node.js 20+, Express, TypeScript, PostgreSQL, Prisma.
- `src/modules/` holds feature routes and services.
- `prisma/schema.prisma` defines user-owned feature data.
- Session cookies are opaque, HTTP-only tokens; only a SHA-256 hash is stored in PostgreSQL.
- Saved assistant memories are encrypted at the field level with AES-256-GCM.
- AI requests use Google's stateless Interactions API with `store: false`; chat is not saved by this backend.

```text
backend/
├── prisma/schema.prisma
├── src/
│   ├── app.ts, server.ts
│   ├── config/             environment validation
│   ├── lib/                Prisma, errors, encryption helpers
│   ├── middleware/         authentication, validation, error responses
│   ├── modules/
│   │   ├── auth/           email/password sessions; provider extension points
│   │   ├── profile/        profile and primary emergency contact
│   │   ├── cycle/          cycle settings and symptom logs
│   │   ├── planner/        daily priorities, tasks, mood, private journal
│   │   ├── wellness/       hydration, steps, sleep, workouts
│   │   ├── sos/            emergency contacts and user-requested SOS draft
│   │   ├── privacy/        consent controls and encrypted health memory
│   │   ├── assistant/      Sia companion and emotional-support mode
│   │   │   └── knowledge.service.ts   lexical retrieval from reviewed sources
│   │   └── health/         personal timeline and consented wearable summaries
│   └── routes/             API router
└── .env.example
```

## Run locally

1. Install Node.js 20 or newer and Docker Desktop.
2. From this folder, run `docker compose up -d` to start the local PostgreSQL database.
3. Copy `.env.example` to `.env` and keep the local `DATABASE_URL` value for the Docker database.
4. Install dependencies with `npm install`.
5. Apply the checked-in initial schema with `npm run db:deploy`.
6. Start the API with `npm run dev`. It listens on port `3001` by default.

Set `GEMINI_API_KEY` on the backend only to enable Sia. Set `DATA_ENCRYPTION_KEY` to a base64-encoded 32-byte key before allowing saved health memory. Use a managed PostgreSQL service with encryption at rest for profile, cycle, planner, and wellness tables. Do not commit `.env`, API keys, real user records, or production backups.

## API map

All routes except `/api/health` require the session cookie unless stated otherwise. Dates use `YYYY-MM-DD`; records are scoped to the authenticated user.

| Frontend feature | Endpoint | Notes |
|---|---|---|
| Account | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` | Passwords are Argon2id hashes; cookie is HTTP-only. |
| Profile | `GET /api/profile`, `PUT /api/profile` | Maps the current ProfileModal fields, including primary emergency contact fields. |
| Period tracker | `GET/PUT /api/cycle/settings`, `GET /api/cycle/logs`, `PUT/DELETE /api/cycle/logs/:date` | Per-user cycle settings and one symptom log per date. |
| Day planner | `GET/PUT /api/planner/:date` | Stores mood, priorities, completion flags, tasks, and brain dump. |
| Fitness journal | `GET/PUT /api/wellness/daily/:date`, `GET/POST /api/wellness/workouts`, `PUT/DELETE /api/wellness/workouts/:id` | Stores hydration, steps, optional sleep, and workouts. |
| Emergency SOS | `GET/POST/PUT/DELETE /api/sos/contacts`, `POST /api/sos/draft` | Draft endpoint returns text only. It does not store location or send messages. |
| Sia / Dr. Maya mode | `POST /api/companion`, `POST /api/therapist` | Requires AI-processing consent. Accepts current chat history but does not persist it. |
| Privacy / memory | `GET/PUT /api/privacy/preferences`, `GET/POST/DELETE /api/privacy/memory` | Memory is off by default, encrypted, and only returned when enabled. |
| Health timeline | `GET /api/health/timeline?from=YYYY-MM-DD&to=YYYY-MM-DD` | Combines the user's cycle, wellness, workout, and permitted wearable records. |
| Wearable summaries | `POST /api/health/wearables/:provider/summaries`, `DELETE /api/health/wearables/:provider` | Accepts only `apple-health` or `health-connect`; requires consent. Native OS permission and data collection still belong in the app. |

### Static frontend features

The resource hub, law book, welfare schemes, themes, affirmations, onboarding, 3D scenes, siren, fake-call simulator, and client-side GPS display are bundled/static or browser behaviors in the supplied frontend. They do not need a database API in this backend. SOS contact/profile details are persisted, but location is sent only in a draft requested by the user and is not retained here.

## Frontend connection work still required

The current Vite config has no `/api` proxy. Add this to `frontend/vite.config.ts` while developing:

```ts
server: {
  port: 3000,
  proxy: { '/api': { target: 'http://localhost:3001', changeOrigin: true } },
}
```

Then replace `localStorage` persistence in `App.tsx`, `PeriodTrackerTab.jsx`, `DayPlannerTab.jsx`, and `FitnessJournalTab.jsx` with the endpoints above. The current assistant modal and therapist tab already call the matching `/api/companion` and `/api/therapist` paths; send credentials on same-origin requests and add an in-app AI consent choice before using them.

The ZIP's frontend has mock profile, cycle, steps, hydration, and workout defaults. Remove those demo values when connecting real user accounts. The SOS component also substitutes demo Delhi coordinates when location access fails; remove that fallback before treating the screen as a real emergency feature.

The current auth UI also has a demo OTP fallback and the chat screens show canned fallback replies when the API fails. Remove those fallbacks so a failed request is shown as an error instead of looking like a verified login or a live AI answer. Email verification is not wired in this starter.

## Provider and advanced feature boundaries

- Google sign-in, OTP delivery, and password reset return `503` until real identity/email/SMS providers are configured. The backend deliberately does not trust a browser-supplied Google name/email as proof of identity and never returns the demo OTP `7860`.
- The frontend's guest/demo login is not a production identity flow; connect it to an explicit guest-account policy before deployment.
- The schema includes report, wearable, knowledge-source, and memory records for planned growth. Medical report file storage/OCR, Apple Health/Health Connect native authorization, and the trusted-source RAG ingestion/index pipeline are not active because the ZIP contains no upload UI, native integration, verified source corpus, or provider credentials.
- Until RAG sources are ingested and reviewed, Sia must not claim it retrieved evidence or fabricate citations.
- This API does not send push notifications, SMS/WhatsApp SOS messages, emails, or other proactive messages. The SOS draft is returned for the user to review and share themselves.

## Deployment

Deploy this Express API and PostgreSQL as separate services. Configure `APP_ORIGINS`, `DATABASE_URL`, `SESSION_COOKIE_NAME`, `COOKIE_SECURE=true`, `GEMINI_API_KEY`, and a managed `DATA_ENCRYPTION_KEY` in the deployment secret store. The supplied `vercel.json` targets the old serverless handlers and is not a deployment configuration for this Express service.
