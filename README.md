# Reform — Personal Health & Transformation Platform

A single-user web app that doubles as a daily health tracker and a transformation coach.
Built for a fat-loss + muscle-retention goal (belly fat first), with logging, rule-based +
AI coaching, analytics, and a motivation engine.

## Stack
- **Next.js 16** (App Router, TypeScript, Server Actions) + **React 19**
- **Tailwind CSS v4** + **lucide-react** icons
- **Prisma 6 + SQLite** (local-first; swap the datasource for Postgres to deploy)
- **Vercel AI SDK** with a **pluggable provider** (Claude / OpenAI / Gemini — bring any key)
- **Recharts** for analytics

## Features
- **Today dashboard** — calorie/protein/macro bars, steps & water, today's workout, and a
  rule-based "coach's read" that flags what's right/wrong instantly (no API needed).
- **Log** — free-text meals (AI estimates macros, or enter them manually), daily check-in
  (weight, sleep, energy, burnout, steps, water), and body measurements (waist = belly-fat KPI).
- **Workout** — the seeded full-gym 4-day Upper/Lower program; start a session and log every
  set with progressive-overload tracking.
- **Analytics** — weight (7-day average), waist, calorie/protein adherence, training volume,
  sleep↔energy, plus a **weekly review** (AI-written, or a rules-based fallback).
- **Progress** — streaks, milestone badges, and before/now progress photos.
- **Settings** — choose your AI provider/model, paste any API key, export a full JSON backup.

## Run it
```bash
npm install
npm run db:push      # create the SQLite database
npm run dev          # http://localhost:3000
```

On first load you'll be sent to onboarding to set your stats — the app then computes your
calorie/protein targets (Mifflin–St Jeor) and tailors the plan.

### Optional: enable the AI coach
Go to **Settings → AI coach**, pick a provider, and paste an API key. Without a key the app
works fully on its built-in rules.

### Seed sample data (dev only)
Visit `http://localhost:3000/api/dev/seed` to load ~2 weeks of realistic data for trying out
the dashboards. This wipes existing logs first.

## Scripts
- `npm run dev` / `npm run build` / `npm start`
- `npm run typecheck` — `tsc --noEmit`
- `npm run db:push` — sync schema to SQLite · `npm run db:studio` — Prisma Studio

## Notes
- This is a personal tool offering **general fitness guidance, not medical advice**.
- Installable as a PWA ("Add to Home Screen"). Full offline logging is not yet implemented.
- Your API key is stored locally in SQLite and only used server-side.
