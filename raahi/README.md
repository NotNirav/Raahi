# Raahi — Women Backing Women. Every Street. Every Day.

Next.js 16 (App Router, React 19, TypeScript, Tailwind CSS v4) PWA + Supabase Postgres/Realtime + Leaflet/OpenStreetMap + Google Gemini (`@google/genai`).

For the full project overview and AI-evaluator documentation, see the root repository docs:
- [`../README.md`](../README.md)
- [`../ROBOT.md`](../ROBOT.md)
- [`../ARCHITECTURE.md`](../ARCHITECTURE.md)
- [`../API_AND_ROUTES.md`](../API_AND_ROUTES.md)
- [`../SECURITY_PRIVACY.md`](../SECURITY_PRIVACY.md)

## Run Locally

```bash
npm install
cp .env.example .env.local
npm run dev        # http://localhost:3000
```

With placeholder values in `.env.local`, the app runs in **Local Live Demo Sync** mode: seeded Pune data (`9` profiles `RAAHI-01`..`RAAHI-09`, `16` Safe Havens, `18` street conditions, `12` Hub posts, `7` multi-modal Pods, `9` Civic SLA tickets) lives in `localStorage` and tabs sync live via `BroadcastChannel`. AI routes use a multi-model Gemini fallback chain (`gemini-3.5-flash-lite` → `gemini-3.8-flash` → `gemini-3.7-flash`) and fall back deterministically when `GEMINI_API_KEY` is blank.

## Go Live (Supabase + Gemini + Vercel)

1. Fill `.env.local` from `.env.example`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and server-only `GEMINI_API_KEY` (never `NEXT_PUBLIC_`).
2. In the Supabase SQL Editor run [`supabase/schema.sql`](./supabase/schema.sql), then [`supabase/seed.sql`](./supabase/seed.sql).
3. Deploy to Vercel with the same environment variables. Always test phones over HTTPS (required for Web Crypto AES-GCM, `MediaRecorder`, `navigator.geolocation`, and Web Speech).

## Routes & Endpoints

### UI Routes
| Route | Pillar & Scope |
| :--- | :--- |
| `/` | Editorial landing, Member ID login (`RAAHI-01`..`RAAHI-09`), Aadhaar Verhoeff e-KYC or Moderator-reviewed sign-up |
| `/hub` | Daily Solidarity Social Hub, Q&A threads, anonymous toggle, People Search (`Find ID`), Tier-3 Moderator Console |
| `/pods` | Tier-2 gated Micro-Commute Pods (`walking`, `two_wheeler`, `four_wheeler`) with WhatsApp-style live GPS / demo step map |
| `/map` | 16 24/7 Safe Havens, 6–48h expiring positive/negative street pins, geometric decluttering, AI Corridor Brief, Zero-Guarantee guardrail |
| `/vault` | Consent-first 256-bit Web Crypto `AES-GCM` Silent Evidence Vault (`24h` / `7d` / `30d` auto-purge) |
| `/civic` | Zero-PII Civic & Campus Safety Pulse (`RAAHI-04` Admin writes/clusters; commuters read-only) |

### Global Features & API Routes
- **Global:** Persistent Red SOS (5s cancel) + Yellow Ping with Peer Responder Bridge, `StudyDesk` Stealth Mode (`Esc` ×2, 3-tap top-left, background auto-hide, Calculator Unlock PIN & Silent Duress PIN), and `EN / हिं / मर` switcher.
- **APIs:**
  - `POST /api/ai/moderate`
  - `POST /api/ai/corridor-brief`
  - `POST /api/ai/civic-cluster`
  - `POST /api/ai/transcribe` (Gemini audio fallback for browsers without Web Speech API)
  - `POST /api/sos/dispatch` (`PUN-CAD-XXXX` police routing + `<160`-char 2G SMS fallback)
  - `GET /api/manifest` (cookie-driven `Raahi` / `StudyDesk` stealth PWA manifest)

## Quality Checks

```bash
npx tsc --noEmit && npm run lint && npm run build
```

For the 282-case opaque-box Playwright E2E suite, run inside [`../e2e`](../e2e):

```bash
cd ../e2e
npm install
node run-e2e.mjs --self-check
node run-e2e.mjs
```
