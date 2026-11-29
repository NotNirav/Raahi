# Raahi (राही) · Women Backing Women. Every Street. Every Day.

> **A privacy-first, trust-verified urban commute solidarity network and civic safety platform for Pune's students and working women** — uniting an everyday peer-support hub, 3-tier Web of Trust, multi-modal live-location commute pods, an expiring context safety map with 16 Safe Havens, a client-side AES-GCM evidence vault, a disguised StudyDesk stealth PWA with Calculator Duress PIN, Golden-Minute 2G Hybrid SOS, and a Zero-PII Civic & Campus SLA Pulse across **English (`EN`)**, **Hindi (`हिं`)**, and **Marathi (`मर`)**.

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](./LICENSE)
[![Stack: Next.js 16 + React 19 + Supabase + Gemini](https://img.shields.io/badge/Stack-Next.js%2016%20%7C%20React%2019%20%7C%20Supabase%20%7C%20Gemini-9D174D)](#tech-stack--architecture)
[![Track: PuneHacks PS 01](https://img.shields.io/badge/Track-PuneHacks%20%7C%20PS%2001%20Women%20Safety-059669)](#why-raahi-wins-ps-01)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-raahi--theta--five.vercel.app-1F1B24)](https://raahi-theta-five.vercel.app)

- **Live Deployment:** https://raahi-theta-five.vercel.app
- **Hackathon / Track:** PuneHacks (Luma) — Nerds Room Impact-Driven Hackathon | **PS 01: Women • Safety & Public Spaces**
- **AI / Automated Evaluator Entrypoints:** [`ROBOT.md`](./ROBOT.md) · [`llms.txt`](./llms.txt) · [`llms-full.txt`](./llms-full.txt)

---

## Documentation Index (For Judges, Engineers & AI Scanners)

| Document | Audience & Purpose |
| :--- | :--- |
| **[`ROBOT.md`](./ROBOT.md)** | **Comprehensive AI-Scanner & Technical Evaluator Dossier** — Problem-Statement alignment matrix, full symbol/file inventory, state machines, security proofs, and verified test status |
| **[`llms.txt`](./llms.txt)** | Concise `llmstxt.org`-style repository index for automated crawlers and LLM reviewers |
| **[`llms-full.txt`](./llms-full.txt)** | Single-file complete architectural, database, API, and security specification |
| **[`ARCHITECTURE.md`](./ARCHITECTURE.md)** | System topology, 12-table PostgreSQL + Realtime schema, Dual-Mode (`Supabase` ↔ `BroadcastChannel`) sync, and UI architecture |
| **[`API_AND_ROUTES.md`](./API_AND_ROUTES.md)** | Exact contracts, validation rules, and fallback behavior for all 6 UI routes and 6 API endpoints |
| **[`SECURITY_PRIVACY.md`](./SECURITY_PRIVACY.md)** | Threat model, AES-GCM vault spec, Verhoeff Aadhaar KYC, Calculator Duress PIN, RBAC, and anti-doxxing moderation |
| **[`FEATURES_MATRIX.md`](./FEATURES_MATRIX.md)** | End-to-end mapping of all implemented capabilities to exact source files and E2E test coverage |
| **[`TESTING_AND_QA.md`](./TESTING_AND_QA.md)** | 282-case Opaque-Box Playwright E2E suite (Tiers 1–4 across 23 features & 5 gates), TypeScript & ESLint verification |
| **[`plan.md`](./plan.md)** & **[`implementation.md`](./implementation.md)** | Original product thesis, judge Q&A defense matrix, pitch blueprint, and build guide |
| **[`raahi/README.md`](./raahi/README.md)** | App-directory quick-start for running Next.js directly inside `./raahi` |

---

## Why Raahi Wins PS 01: Solving the "Panic-App Abandonment Trap"

Almost every women's safety app fails for one structural reason: **it is designed as a cold emergency utility that users install once, never open in daily life, and eventually uninstall.** Because nobody opens a panic app daily:

1. **Empty, stale maps** — crowdsourced danger maps quickly go silent or show outdated pins.
2. **Nobody nearby to bridge emergencies** — in the critical 3–8 minutes before police arrive, no verified peers are active nearby.
3. **Impersonation & stalking risk** — open forums or unverified carpool groups allow bad actors to lurk or dox members.
4. **Confrontation escalation & shared-device exposure** — visibly holding a safety app during harassment or having an abuser inspect your phone can escalate danger.
5. **Civic black holes** — hazard complaints vanish without holding universities, IT parks, or municipal bodies accountable to SLA timelines.

### Raahi's Core Breakthrough
> **Safety networks only work when people are already there every day.**

Raahi embeds proactive street intelligence, multi-modal commute companionship, covert device camouflage + encrypted evidence capture, and Golden-Minute hybrid SOS **inside a vibrant, trust-verified daily Solidarity Social Hub** across 5 real Pune corridors (**Shivajinagar / COEP**, **FC Road / Deccan**, **Kothrud**, **Viman Nagar**, and **Hinjewadi IT Park**).

| PS 01 Challenge | Conventional Safety Apps | Raahi Solution (Implemented in Repo) |
| :--- | :--- | :--- |
| **Daily Retention** | Cold panic button opened once a year | **Daily Solidarity Hub** (*Daily Life, Wellness, Hostel & Career, Route Talk*) with Q&A threads & optional anonymity |
| **Trust vs. Gatekeeping** | Unverified public chat OR rigid hard-KYC wall | **3-Tier Web of Trust**: Instant **Verhoeff Aadhaar e-KYC** (only last 4 digits stored) OR **Moderator-Reviewed** non-Aadhaar onboarding + **2 single-use Peer Vouches** |
| **Solo Stretch Vulnerability** | Static map pins only | **Micro-Commute Pods** (`walking`, `two_wheeler`, `four_wheeler`) gated to Tier 2+, with **WhatsApp-style live GPS / demo step sharing** and instant pin removal on leave |
| **Coercion & Shared Phones** | Branded "Women Safety" icon & screen | **StudyDesk Stealth PWA**: `Esc` ×2, 3-tap top-left corner, auto-hide on tab switch, **dynamic `/api/manifest` icon/name swap**, **Calculator PIN Unlock**, and **Silent Duress PIN** (triggers covert Red SOS while displaying normal calculator math) |
| **Tamper-Proof Evidence** | Unencrypted cloud uploads or plain audio files | **Client-Side 256-bit AES-GCM Evidence Vault** (`window.crypto.subtle`) with mandatory explicit consent and automatic purging (`24h` / `7d` / `30d`) |
| **Emergency Bridge** | Single-point SMS or 112 call alone | **Golden-Minute Hybrid SOS**: **Red SOS** (5s cancel guard) dispatches **Police CAD Ticket + `<160`-char 2G SMS Fallback** + alerts nearby Tier-2 peers with live **"Peers En Route"** bridge; **Yellow Ping** requests low-risk peer check-in |
| **Accessibility & Bandwidth** | English-only heavy app | Full **English / Hindi / Marathi** (`EN / हिं / मर`) UI, **Web Speech API** + **Gemini Multimodal Audio Transcription fallback** (`/api/ai/transcribe`), deterministic local-first fallbacks, and `<160`-char 2G SMS |
| **False Safety Claims** | Algorithmic "Safe Route" guarantees | **Explicit Zero-Guarantee Policy** across UI and APIs (*"Community-informed context — no route is guaranteed safe"*), positive + negative expiring pins (`6h–48h`), and geometric pin decluttering |
| **Infrastructure Fixes** | Crowdsourced pins with zero follow-through | **Civic & Campus Safety Pulse** (`/civic`): Strict **Zero-PII** boundary, Gemini hazard clustering into municipal/campus SLA tickets (`open → acknowledged → in_progress → resolved`), and **Admin-only RBAC** |

---

## Complete Feature Overview

### 1. Strict Single-Identity Onboarding & 3-Tier Web of Trust
- **Unique Member Codes:** Every profile gets a deterministic or generated individual ID (`RAAHI-01` .. `RAAHI-09` for seeded Pune personas) resolved via `raahi/src/lib/memberId.ts`.
- **Dual Verification Paths (`IndividualIdAuthPanel.tsx`):**
  1. **Instant Aadhaar e-KYC (`aadhaar.ts`):** Validates 12-digit numbers using the full **Verhoeff checksum** (`D_TABLE`, `P_TABLE`) and sandbox OTP (`123456`). Raw Aadhaar digits are **never persisted**—only `aadhaar_verified: true` and `aadhaar_last4`. Grants immediate **Tier 2** status.
  2. **Non-Aadhaar Inclusive Path:** Applicants submit mobile number (10-digit Indian mobile regex), ID proof type + number (College/Hostel/Workplace), reference contact, and a local reference note. Access remains strictly locked at `pending_moderator` until a **Tier-3 Local Moderator** reviews the line-by-line dossier in the Moderator Console and approves them into **Tier 1**.
- **Trust Tiers & Single-Action Database Locks:**
  - **Tier 1 (Community Observer):** Read Hub, post/reply (with AI moderation), view Safety Map, report street conditions, use Vault & Stealth. Cannot join Pods or respond to SOS.
  - **Tier 2 (Verified Commuter):** Unlocked via Aadhaar e-KYC or **2 peer vouches**. Unlocks Micro-Commute Pods, SOS Responder Bridge, and peer vouching.
  - **Tier 3 (Local Moderator):** Aadhaar-verified community stewards (`RAAHI-01` Ananya, `RAAHI-08` Dr. Aarti) with a live governance panel to approve/decline pending applicants and promote eligible Tier-2 Aadhaar-verified women to Tier 3.
  - **Abuse Prevention:** Enforced unique constraints (`peer_vouches(voucher_id, candidate_id)` with `voucher_id <> candidate_id`, `post_supports(post_id, user_id)`, `sos_responders(alert_id, responder_id)`) in both PostgreSQL (`schema.sql`) and `localStorage` action ledgers (`supabase.ts`).
- **People Search (`PeopleSearchModal.tsx`):** Look up any approved member by `RAAHI-XX` ID, name, or corridor to inspect their trust tier and **public, non-anonymous** posts, Q&A replies, and street reports. Anonymous posts and replies are strictly excluded.

### 2. Daily Solidarity Social Hub (`/hub`)
- Topic channels (`All`, `Daily Life`, `Wellness`, `Hostel & Career`, `Route Talk`) filterable across all 5 Pune corridors.
- Expandable **Q&A Reply Threads** per post with independent anonymous toggles.
- **Pre-Publish AI Safety Moderation (`POST /api/ai/moderate`):** Every post and reply passes deterministic anti-doxxing/PII regex checks (Indian/generic phone numbers, emails, URLs, hostel/flat room addresses, harassment/stalking phrases) plus Gemini moderation before persistence.
- **Voice-First Input (`VoiceInputButton.tsx`):** Native Web Speech API (`en-IN`, `hi-IN`, `mr-IN`) with automatic **MediaRecorder → `/api/ai/transcribe` (Gemini multimodal speech-to-text)** fallback for browsers without Web Speech support (e.g., Firefox, Brave).

### 3. Multi-Modal Micro-Commute Pods (`/pods`)
- **Tier-2 Gated Workspace:** Tier-1 users see a clear lock card explaining how to unlock Tier 2 via peer vouching.
- **3 Commute Modes:** Filter or create **Walking**, **2-Wheeler**, and **4-Wheeler** pods with origin, destination, departure time, meeting point, and capacity.
- **Live Pod Room (`PodLiveMapClient.tsx`):** Joining a pod opens a shared Leaflet map displaying co-travellers with pulsing live status rings, check-in status commitments (*"Confirmed & ready"*, *"Heading to meeting point"*, *"Waiting"*, *"Boarded / Walking together"*), **browser GPS `watchPosition` sync**, and a stage-demo **"Update Demo Step"** mover. Leaving a pod immediately removes both the member's seat and their live `pod_locations` pin.

### 4. Safety Context Map & AI Corridor Brief (`/map`)
- **16 Verified 24/7 Safe Havens:** Pharmacies, night cafes, girls hostels, metro security desks, and campus security gates across all 5 Pune corridors with one-tap `tel:` links.
- **Time-Expiring Street Conditions (`6h` / `24h` / `48h`):** Both **positive confirmations** (blue check badges for bright lighting, lively footfall, guarded bays) and **negative cautions** (amber/red alerts for dark lanes, broken footpaths, harassment, transit gaps).
- **Geometric Pin Decluttering (`declutter()` in `SafetyMapClient.tsx`):** Iteratively separates overlapping pins (`MIN_SEP = 0.0019` degrees) for display clarity without mutating underlying coordinates.
- **Route Preference Filters & AI Corridor Brief:** Toggle *Well-Lit Streets*, *Active Public Areas*, or *Accessible Transit*, then generate a **Gemini Corridor Brief (`POST /api/ai/corridor-brief`)** summarizing lighting status, crowd vitality, and top cautions alongside the permanent **Zero-Guarantee Safety Banner**.

### 5. Stealth Mode (`StudyDesk`), Calculator Duress PIN & Silent Evidence Vault (`/vault`)
- **Multi-Trigger Disguise (`CamouflageOverlay.tsx` + `stealth.ts` + `StealthSettingsModal.tsx`):**
  - Trigger via `Esc` ×2, **three quick taps in the top-left corner** (mobile-friendly), automatic **`visibilitychange` auto-hide** on tab/app backgrounding, or the header button.
  - Presents a fully functional **StudyDesk — Lecture Notes** workspace (persistent CS-304/308/312 notes, editable/shuffleable flashcards, 25-minute Pomodoro timer, and working arithmetic calculator) while dynamically replacing the browser tab title and favicon.
  - **Dynamic Stealth PWA Manifest (`/api/manifest`):** Reads the `raahi_stealth` cookie so installing the app to a phone's home screen while Stealth Mode is enabled installs it as **`StudyDesk`** with neutral icons rather than Raahi branding.
  - **Calculator PIN Unlock & Duress PIN:** PINs (4–8 digits) are stored locally as salted **SHA-256 hashes** (`raahi-stealth:<pin>`). When an Unlock PIN is set, `Esc` ×2 only hides (never reveals) and the Exit button is removed—only typing the Unlock PIN and pressing `=` reveals Raahi. Entering the **Duress PIN** and pressing `=` displays a normal calculator output while **silently capturing GPS and dispatching a live Red SOS + Police CAD ticket in the background**.
- **Client-Side AES-GCM Evidence Vault (`/vault`, `cryptoVault.ts`):**
  - Requires explicit consent before capture and supports `24h`, `7d`, and `30d` auto-expiring retention.
  - Encrypts audio (`MediaRecorder`) + GPS coordinates + timestamp notes in-browser using **Web Crypto AES-GCM 256-bit** with a random 12-byte IV per record. Keys never leave the device; expired records are automatically purged.

### 6. Golden-Minute Hybrid SOS (`FloatingSOS.tsx` & `/api/sos/dispatch`)
- **Red SOS:** 5-second accidental-cancel countdown → persists alert + GPS → hits `/api/sos/dispatch` for corridor-matched **Police Station assignment, deterministic CAD Ticket ID (`PUN-CAD-XXXX`), ETA, and `<160`-char 2G SMS fallback** with one-tap copy & `sms:` launcher.
- **Peer Bridge Protocol:** Simultaneously broadcasts across open Tier-2 sessions via Supabase Realtime / `BroadcastChannel`. Nearby verified peers see an actionable banner with **"I'm On My Way"**, updating the victim's live **`Peers En Route`** counter so members converge safely with police co-dispatch.
- **Yellow Ping:** Immediate non-police peer check-in alert for moments of unease.

### 7. Civic & Campus Safety Pulse (`/civic`)
- **Strict Admin RBAC (`RAAHI-04`):** Civic Admin accounts are automatically scoped exclusively to `/civic` (blocked from Hub, Pods, Map, Vault, and SOS), while commuters view `/civic` strictly read-only.
- **Zero-PII Institutional Boundary:** Only anonymized spatial clusters and infrastructure tickets appear—never personal posts, identities, live coordinates, or vault recordings.
- **AI Hazard Clustering (`POST /api/ai/civic-cluster`):** Filters out positive street confirmations (`isActionableHazard()`), skips already-ticketed `(corridor, category)` pairs, groups actionable hazards, resolves responsible Pune municipal/campus organizations, and creates SLA tickets tracked through `open → acknowledged → in_progress → resolved`.
- **Live KPIs:** Automatically computes *Verified Reports Resolved*, *Median Time-to-Action*, *Active Hazard Hotspots*, and *Community Confidence Index*.

---

## Tech Stack & Architecture

```text
Next.js 16.4.6 (App Router, React 19.3, TypeScript 5, Tailwind CSS v4)
 ├── Client & Cryptography : Leaflet 1.9.4 + OpenStreetMap, Web Crypto (AES-GCM 256 & SHA-256),
 │                           MediaRecorder, Web Speech API (EN/HI/MR)
 ├── Dual-Mode Data Layer  : Supabase Postgres + Realtime + RLS (12 tables)
 │                           with automatic zero-config localStorage + BroadcastChannel sync
 ├── Server AI & Dispatch  : @google/genai (gemini-3.5-flash-lite → 3.8-flash → 3.7-flash)
 │                           for Moderation, Corridor Briefs, Civic Clustering & Audio Transcription
 │                           + deterministic regex/heuristic fallbacks; Police CAD & 2G SMS bridge
 └── QA & Deployment       : 282-case Opaque-Box Playwright E2E Suite (Tiers 1–4) + Vercel HTTPS PWA
```

| UI Route | Pillar | Access / Role Scope |
| :--- | :--- | :--- |
| `/` | Landing, Trilingual Overview, Member ID Login & Dual Verification Sign-Up | Public |
| `/hub` | Daily Solidarity Hub, Q&A Threads, People Search, Tier-3 Moderator Console | Commuters (Tier 1–3) |
| `/pods` | Multi-Modal Micro-Commute Pods & WhatsApp-Style Live Location Rooms | Tier 2+ Commuters |
| `/map` | 16 Safe Havens, Expiring Street Conditions, Route Filters, AI Corridor Brief | Commuters (Tier 1–3) |
| `/vault` | Consent-First AES-GCM 256 Silent Evidence Vault (`24h`/`7d`/`30d` expiry) | Commuters (Tier 1–3) |
| `/civic` | Zero-PII Civic & Campus Safety Pulse SLA Dashboard & KPIs | Read-only for commuters; full control for `RAAHI-04` Admin |

| API Route | Method | Responsibility & Fallback |
| :--- | :--- | :--- |
| `/api/ai/moderate` | `POST` | Deterministic PII/doxxing regex + Gemini safety moderation |
| `/api/ai/corridor-brief` | `POST` | Gemini Pune street-context summary + deterministic fallback + mandatory disclaimer |
| `/api/ai/civic-cluster` | `POST` | Gemini anonymized hazard-to-SLA clustering (excludes positive reports) + deterministic grouping |
| `/api/ai/transcribe` | `POST` | Gemini multimodal speech-to-text fallback for non-Web-Speech browsers |
| `/api/sos/dispatch` | `POST` | Corridor-to-police-station routing, `PUN-CAD-XXXX` ticket ID, `<160`-char 2G SMS payload |
| `/api/manifest` | `GET` | Cookie-driven dynamic PWA manifest (`Raahi` vs. `StudyDesk` Stealth install) |

---

## Run Locally & Go Live

### Quick Start (Zero-Config Local Live Demo Mode)

```bash
cd raahi
npm install
cp .env.example .env.local
npm run dev
```

Open **http://localhost:3000**. With placeholder values in `.env.local`, Raahi runs seamlessly in **Local Live Demo Sync** mode (`localStorage` + `BroadcastChannel` across browser tabs) with full deterministic AI fallbacks when `GEMINI_API_KEY` is unset.

### Environment Variables (`raahi/.env.local`)

| Variable | Scope | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL (optional for local demo) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon key (optional for local demo) |
| `GEMINI_API_KEY` | **Server-only** | Enables live Gemini moderation, corridor briefs, civic clustering & audio transcription |

### Production Deployment (Supabase + Vercel)
1. In the Supabase SQL Editor, run [`raahi/supabase/schema.sql`](./raahi/supabase/schema.sql), then [`raahi/supabase/seed.sql`](./raahi/supabase/seed.sql).
2. Configure the 3 environment variables in Vercel and deploy (`raahi/` root directory).
3. Access over **HTTPS** on mobile browsers (required by browser security for `crypto.subtle`, `navigator.geolocation`, `MediaRecorder`, and Web Speech API).

---

## Verification & Quality Checks

The repository includes an **opaque-box Playwright E2E test suite** in [`e2e/`](./e2e) comprising **282 test cases across 4 tiers** (120 Tier-1 Feature, 120 Tier-2 Boundary, 28 Tier-3 Pairwise, 14 Tier-4 Multi-Tab/End-to-End Journeys) covering **23 features (`F01`–`F23`)** and **5 verification gates (`G1`–`G5`)** with zero source imports from `raahi/src`.

```bash
# TypeScript, ESLint, and Production Build (from raahi/)
npx tsc --noEmit
npm run lint
npm run build

# Opaque-box E2E Suite Audit & Smoke Check (from e2e/)
npm install
node run-e2e.mjs --self-check
node run-e2e.mjs
```

---

## 3-Minute Stage Demo Script

All seeded accounts use demo passcode **`raahi2026`**. Sandbox Aadhaar for new sign-up: **`9999 4444 8883`** with OTP **`123456`**.

| Step | Account / Code | Action to Demonstrate |
| :--- | :--- | :--- |
| **1. Onboarding & Moderator Path** | New Sign-Up (No Aadhaar) | Submit mobile + ID + reference → see strict pending lock; log in as **`RAAHI-01` (Ananya, Tier 3)** → approve applicant line-by-line in Moderator Console |
| **2. Solidarity Hub & People Search** | `RAAHI-01` Ananya | Toggle `EN / हिं / मर`, post a Q&A reply, test AI moderation blocking a phone number, click `Find ID` (`RAAHI-02`) to view public non-anonymous activity |
| **3. Multi-Modal Pods Live Room** | `RAAHI-02` Meera | Open `/pods`, filter `4-Wheeler / 2-Wheeler / Walking`, join a pod, click `Update Demo Step` to watch the live pin move across tabs |
| **4. Context Map & AI Brief** | `RAAHI-02` Meera | Open `/map`, toggle *Well-Lit Streets*, inspect 16 Safe Havens + expiring pins, generate **AI Corridor Brief** (note Zero-Guarantee guardrail) |
| **5. Stealth PWA & AES-GCM Vault** | `RAAHI-01` Ananya | Open `/vault`, load/encrypt AES-GCM record (`7d` expiry), configure Calculator PIN + Duress PIN in Stealth Settings, press `Esc` ×2 → show `StudyDesk` disguise & silent duress SOS |
| **6. Golden-Minute Hybrid SOS** | `RAAHI-01` ↔ `RAAHI-02` | Fire Red SOS (5s cancel guard) → show `PUN-CAD-XXXX` & `<160`-char 2G SMS → Tab 2 (`RAAHI-02`) taps **I'm On My Way** → Tab 1 updates live to `1 Peer En Route` |
| **7. Zero-PII Civic Pulse** | `RAAHI-04` Civic Admin | Restricted strictly to `/civic` → click **AI Cluster Hazards into Tickets** → transition a ticket to `Resolved` → watch KPIs recalculate live |

---

## License

Licensed under the [Apache License 2.0](./LICENSE). Built at **PuneHacks (Luma)**.
