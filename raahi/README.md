# Raahi — Women Backing Women. Every Street. Every Day.

Next.js (App Router, TypeScript, Tailwind) PWA + Supabase + Leaflet/OpenStreetMap + Gemini.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
```

With the placeholder values in `.env.local`, the app runs in **local demo mode**: seeded Pune data
lives in `localStorage` and tabs sync live via `BroadcastChannel`. AI routes fall back to
deterministic output when `GEMINI_API_KEY` is blank.

## Go live (Supabase + Gemini + Vercel)

1. Fill `.env.local` (copy from `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GEMINI_API_KEY` (server-only, never `NEXT_PUBLIC_`).
2. In the Supabase SQL Editor run `supabase/schema.sql`, then `supabase/seed.sql`.
3. Deploy to Vercel and set the same three env vars in Project Settings.
   Use the HTTPS URL on phones (mic, GPS, Web Crypto and speech need a secure context).

## Routes

| Route | Pillar |
| :-- | :-- |
| `/` | Solidarity Social Hub, Tier-2 Web of Trust, peer vouching |
| `/pods` | Micro-Commute Pods (Tier-2 gated) |
| `/map` | Safety map, 24/7 Safe Havens, expiring hazards, AI corridor brief |
| `/vault` | AES-GCM evidence vault with auto-expiry |
| `/civic` | Civic & Campus Safety Pulse (zero PII) |

Global: Floating Red SOS (5s cancel) / Yellow Ping with peer responder bridge, Camouflage mode
(`Esc` twice or header button), EN / HI / MR language toggle, 1-click demo persona switcher.

API: `/api/ai/moderate`, `/api/ai/corridor-brief`, `/api/ai/civic-cluster`, `/api/sos/dispatch`.

## Checks

```bash
npx tsc --noEmit && npm run lint && npm run build
```
