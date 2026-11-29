# Raahi · Women Backing Women. Every Street. Every Day.

> A women-first, community-verified safety network for Pune's students and working women: verified commute pods with live location, a context safety map, a silent evidence vault, golden-minute SOS and a zero-PII civic accountability pulse, all in English, Hindi and Marathi.

**Live demo:** https://raahi-theta-five.vercel.app
**Built for:** PuneHacks (Luma) hackathon

---

## The problem

Women commuting in Pune's student and IT corridors (Shivajinagar/COEP, FC Road/Deccan, Kothrud, Viman Nagar, Hinjewadi) face unlit lanes, broken footpaths, harassment hotspots and late-night transit gaps. Existing safety apps either guarantee "safe routes" they cannot honestly promise, expose personal data, or depend on strangers with no verification.

## The Raahi approach

Raahi never claims a route is safe. It gives **community-verified context** and puts real, verified women within reach.

| Pillar | What it does |
| :-- | :-- |
| **Web of Trust (Tier 1-3)** | Aadhaar e-KYC or moderator-reviewed identity, plus peer vouching |
| **Solidarity Hub** | Posts, anonymous option, Q&A reply threads, AI moderation |
| **Micro-Commute Pods** | 4-wheeler, 2-wheeler and walking pods with WhatsApp-style live location and check-in commitments |
| **Safety Context Map** | 16 Safe Havens, expiring street-condition pins (positive and negative), AI corridor brief |
| **Silent Evidence Vault** | AES-GCM client-side encrypted audio/GPS with consent and auto-expiry |
| **Golden-Minute SOS** | Red SOS (5s cancel), Yellow Ping, peer responder bridge, 2G SMS dispatch |
| **Civic and Campus Pulse** | AI clusters reports into SLA tickets, zero PII, admin-only status control |
| **Study Notes Mode** | A fully working disguise workspace (notes, flashcards, calculator, Pomodoro) behind `Esc` x2 |
| **People Search** | Unique member IDs (e.g. `RAAHI-02`) with public, non-anonymous activity |
| **EN / HI / MR** | Full trilingual UI including the landing page |

---

## Feature walkthrough

### 1. Trust tiers and verification
- **Tier 1 (Observer):** approved by a Tier-3 moderator. Reads hub, views map, reports issues.
- **Tier 2 (Verified):** Aadhaar e-KYC (Verhoeff-validated, only last 4 digits kept) or 2 peer vouches. Unlocks pods, SOS responding and vouching.
- **Tier 3 (Local Moderator):** reviews pending applicants.
- **Non-Aadhaar path:** applicants submit **mobile number, ID proof type + number, a reference person and a local note**. The moderator console shows all details line by line before approve/decline.
- **Every action is single-use:** one vouch per pair, one support per post, one SOS response per alert.

### 2. Role scope
- `Pune Campus & Civic Admin` (`RAAHI-04`) is restricted to `/civic`. No hub, pods, map, vault, SOS or vouching.
- Only the admin can change ticket status or run AI clustering. Everyone else reports and tracks read-only.

### 3. Hub Q&A
Expandable reply threads per post, anonymous toggle, AI moderation on every reply, live updates via Supabase Realtime, clickable member IDs.

### 4. Pods with live location
Create or join a pod by mode and corridor. Joining reveals a live room: check-in status, co-traveller list with member IDs, browser-GPS live share (or a demo step button for stage demos) and a shared Leaflet map. Leaving a pod instantly removes your seat and pin.

### 5. Safety map
Markers are drawn as crisp SVG pins and automatically spread apart so nothing overlaps. Positive spots (blue check), cautions (amber/red alert) and Safe Havens (green shield) are all filterable by route preference (well-lit, active crowd, accessible transit).

### 6. Evidence vault
Records are encrypted in the browser (AES-GCM, key never leaves the device). Consent is mandatory, retention is 24h / 7d / 30d, and demo entries can be loaded with one click.

### 7. Study Notes Mode (discreet disguise)
Press `Esc` twice anywhere (or use the header button). The screen becomes a believable lecture-notes workspace with persistent notes, flashcards, a calculator and a Pomodoro timer. The browser tab title changes to "Lecture Notes - Semester VI" and no Raahi text is shown. Press `Esc` twice again to return.

---

## Architecture

```
Next.js 16 (App Router, TypeScript, Tailwind v4)
 ├─ Client: React 19, Leaflet + OpenStreetMap, Web Crypto (AES-GCM)
 ├─ Data:   Supabase Postgres + Realtime (RLS enabled), local-demo fallback
 ├─ AI:     Gemini via server routes (moderation, corridor brief, civic clustering)
 └─ Deploy: Vercel
```

| Route | Purpose |
| :-- | :-- |
| `/` | Landing, login, sign-up and verification |
| `/hub` | Solidarity Hub and moderator console |
| `/pods` | Micro-Commute Pods and live rooms (Tier 2+) |
| `/map` | Safety Context Map and street reports |
| `/vault` | Silent Evidence Vault |
| `/civic` | Civic and Campus Pulse |
| `/api/ai/moderate` | AI content safety check |
| `/api/ai/corridor-brief` | AI corridor summary |
| `/api/ai/civic-cluster` | AI ticket clustering |
| `/api/sos/dispatch` | SOS dispatch and SMS bridge |

### Database (Supabase)
`profiles`, `peer_vouches`, `posts`, `post_supports`, `post_replies`, `hazard_reports`, `safe_havens`, `commute_pods`, `pod_locations`, `sos_alerts`, `sos_responders`, `civic_tickets`.
Schema: [`raahi/supabase/schema.sql`](raahi/supabase/schema.sql), seed: [`raahi/supabase/seed.sql`](raahi/supabase/seed.sql), v2 migration: [`raahi/supabase/migration_v2_features.sql`](raahi/supabase/migration_v2_features.sql).

---

## Run locally

```bash
cd raahi
npm install
cp .env.example .env.local   # fill in values (see below)
npm run dev                  # http://localhost:3000
```

Without Supabase keys the app runs in **local demo mode** (seeded data in `localStorage`, tabs sync via `BroadcastChannel`). Without a Gemini key, AI routes return deterministic fallbacks.

| Variable | Scope |
| :-- | :-- |
| `NEXT_PUBLIC_SUPABASE_URL` | public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public |
| `GEMINI_API_KEY` | **server only** |

### Go live
1. Run `supabase/schema.sql`, then `supabase/seed.sql` in the Supabase SQL editor.
2. Set the three env vars in Vercel and deploy. Use HTTPS (mic, GPS and Web Crypto need a secure context).

### Quality checks
```bash
npx tsc --noEmit && npm run lint && npm run build
```

---

## Demo script (3 minutes)

| Persona | Passcode | Show |
| :-- | :-- | :-- |
| `RAAHI-01` Ananya (Tier 3) | `raahi2026` | Hub reply, People Search, pod live room, map, vault, SOS |
| `RAAHI-02` Meera (Tier 2) | `raahi2026` | Join a pod and watch the live pin move |
| `RAAHI-04` Civic Admin | `raahi2026` | Locked to `/civic`, change ticket status, AI cluster |
| New sign-up (no Aadhaar) | n/a | Enter mobile and ID details, then approve as `RAAHI-01` in the moderator console |

Sandbox Aadhaar for sign-up is shown on the form with its test OTP.

---

## Privacy and safety guardrails
- Anonymous posts and replies never appear in public member activity.
- Raw Aadhaar numbers are never stored. Mobile and ID details are visible only to Tier-3 moderators.
- Vault data is encrypted on-device and auto-expires.
- Map pins expire in 6-48 hours so context stays fresh.
- Raahi provides context, never a guarantee of safety.

## Roadmap
- Production auth with JWT claims and stricter RLS
- Real UIDAI / DigiLocker integration and SMS OTP for moderator-path applicants
- Push notifications for SOS and pod updates
- Native PWA install and offline map tiles
- Partnerships with PMC and campus security cells

## Team
Built at PuneHacks. Contributions welcome via pull request.
