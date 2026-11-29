# Raahi — 6-Hour Hackathon Implementation Guide

> **Target Build:** Live, multi-device, demo-ready MVP of **Raahi** (*"Women Backing Women. Every Street. Every Day."*)  
> **Stack:** Next.js (App Router, TypeScript, Tailwind CSS PWA) + Supabase (PostgreSQL, Realtime, Auth, Storage) + Leaflet / OpenStreetMap + Google Gemini API (`@google/genai`)  
> **Build Budget:** **6 Hours** (360 minutes from `create-next-app` to Vercel deployment & dual-device rehearsal)

---

## 1. 6-Hour Hackathon Strategy & Scope Discipline

In a 6-hour sprint, **live end-to-end reliability beats half-wired complexity.** Every core user interaction must work **live in real time** across two phones and a laptop, while external telecom/government gateways are cleanly abstracted behind deterministic webhooks.

### What Is 100% Real vs. Smartly Simulated

| Capability | 6-Hour Implementation Strategy | Why This Wins With Judges |
| :--- | :--- | :--- |
| **UI & PWA Shell** | **100% Real** Next.js App Router PWA (`manifest.json`), mobile bottom-nav shell + desktop `/civic` SaaS dashboard | Runs instantly on any phone/laptop browser with zero App Store friction |
| **Realtime Sync** | **100% Real** Supabase Realtime (`postgres_changes`) for Red SOS, Yellow Ping, Live Responder Count, Commute Pods, Feed & Civic Tickets | Two phones + laptop react live in `<500ms` during the stage demo |
| **Safety Map** | **100% Real** Interactive Leaflet + OpenStreetMap with Pune corridors, 24/7 Safe Havens, expiring hazard pins & route filters | Zero Google Maps billing risk; fast dynamic rendering |
| **AI Co-Pilot** | **100% Real** Gemini API (`gemini-2.5-flash`) for Corridor Safety Briefs, Post Moderation & Civic Ticket Clustering **+ deterministic JSON fallback** | Real AI outputs on live inputs, zero crash risk if hackathon Wi-Fi drops |
| **Camouflage & Evidence Vault** | **100% Real** `Esc`x2 / header-toggle Decoy Study-Notes overlay + Web `MediaRecorder` + **Web Crypto AES-GCM** encryption + expiry metadata | Judges see actual encrypted ciphertext & key lifecycle in the browser |
| **Accessibility & i18n** | **100% Real** EN / HI / MR language toggle dictionary + Web Speech API (`SpeechRecognition`) voice-to-post/report | Genuine regional & one-hand accessibility with ~80 lines of code |
| **Auth / Trust Switching** | **Smart Demo Mode:** Seeded Supabase personas + **1-Click Demo Persona Switcher** (alongside real peer-vouch increment in Postgres) | Bypasses Supabase free-tier email confirmation rate limits during live judging |
| **Police CAD & SMS Fallback** | **Smart Webhook Adapter** (`POST /api/sos/dispatch`) returning Police Station, CAD Ticket ID, ETA & copyable 2G SMS payload | Shows exact production dispatch & low-bandwidth contract without needing live 112/Twilio KYC |

### Team Split Options (Optional)
* **Solo Builder:** Follow the Hour-by-Hour roadmap strictly top-to-bottom.
* **2–3 Person Team Parallel Split (after Hour 0:30 setup):**
  * **Dev A (Backend, AI & Realtime):** Supabase schema/seed, `/api/ai/*`, `/api/sos/dispatch`, Realtime hooks, Peer Vouch logic.
  * **Dev B (Mobile Commuter UI):** Social Hub (`/`), Micro-Commute Pods (`/pods`), Floating Hybrid SOS + Responder Modal, Camouflage & AES-GCM Vault (`/vault`).
  * **Dev C (Maps, Civic SaaS & Deck):** Leaflet Map (`/map`), Civic Pulse SaaS (`/civic`), i18n/Voice helper, Vercel deploy & pitch slides.

---

## 2. Tech Stack, Exact Setup Commands & Environment

### 2.1 Bootstrap Commands
Run inside your target project folder (or create a `raahi` subfolder):

```bash
npx create-next-app@latest raahi --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
cd raahi
npm install @supabase/supabase-js leaflet react-leaflet @types/leaflet lucide-react @google/genai
```

### 2.2 Environment Variables (`.env.local`)
Create `.env.local` in the Next.js root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
```

> **Security Note:** Never prefix `GEMINI_API_KEY` with `NEXT_PUBLIC_`. All Gemini calls run server-side inside Next.js Route Handlers (`src/app/api/ai/*`).

### 2.3 PWA Manifest (`public/manifest.json`)
Create `public/manifest.json` and link `<link rel="manifest" href="/manifest.json" />` in `src/app/layout.tsx`:

```json
{
  "name": "Raahi — Women Backing Women",
  "short_name": "Raahi",
  "description": "Trust-verified solidarity social hub, micro-commute pods, discreet protection, and civic safety pulse.",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#FFFBF7",
  "theme_color": "#9D174D",
  "icons": [
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

---

## 3. Application Architecture & Folder / Route Map

```text
raahi/
├── public/
│   ├── manifest.json
│   └── icons / leaflet marker assets
├── supabase/
│   ├── schema.sql                  # Tables, constraints, Realtime publication, RLS
│   └── seed.sql                    # Pune corridors, 4 personas, Safe Havens, hazards, pods, tickets
└── src/
    ├── app/
    │   ├── layout.tsx              # Mobile-first shell + PersonaContext + CamouflageOverlay + FloatingSOS
    │   ├── page.tsx                # "/" — Pillar 1: Solidarity Social Hub + Tier-2 Trust & Peer Vouch
    │   ├── map/page.tsx            # "/map" — Pillar 2A: Leaflet Map + Safe Havens + Expiring Pins + AI Brief
    │   ├── pods/page.tsx           # "/pods" — Pillar 1: Micro-Commute Walking & Transit Pods (Tier-2 gated)
    │   ├── vault/page.tsx          # "/vault" — Pillar 2B: AES-GCM Silent Evidence Vault + Auto-Expiry
    │   ├── civic/page.tsx          # "/civic" — Pillar 3: Desktop-ready Civic & Campus Safety Pulse SaaS
    │   └── api/
    │       ├── ai/
    │       │   ├── corridor-brief/route.ts   # Gemini street context brief + disclaimer + fallback
    │       │   ├── moderate/route.ts         # Gemini anti-doxxing/harassment check + regex fallback
    │       │   └── civic-cluster/route.ts    # Gemini clusters hazard reports -> Civic SLA tickets
    │       └── sos/
    │           └── dispatch/route.ts         # Police CAD ticket simulation + 2G SMS fallback text
    ├── components/
    │   ├── AppShell.tsx            # Header (Persona Switcher, EN/HI/MR toggle, Camouflage button) + Bottom Nav
    │   ├── CamouflageOverlay.tsx   # Full-screen Study Notes / Pomodoro disguise (Esc x2 or tap)
    │   ├── FloatingSOS.tsx         # Persistent Red SOS (5s cancel) + Yellow Ping + Live Responder Drawer
    │   ├── SafetyMapClient.tsx     # Leaflet map (loaded ONLY via next/dynamic ssr: false)
    │   ├── VoiceInputButton.tsx    # Web Speech API EN/HI/MR microphone-to-text button
    │   └── TrustBadge.tsx          # Tier-1 vs Tier-2 badge + "Vouch for Peer" button
    ├── context/
    │   └── PersonaContext.tsx      # Active demo persona + language ('en'|'hi'|'mr') + camouflage state
    └── lib/
        ├── supabase.ts             # Browser Supabase client
        ├── gemini.ts               # Server-side @google/genai wrapper with safe JSON parser & fallback
        ├── cryptoVault.ts          # Web Crypto AES-GCM encrypt/decrypt + IndexedDB/localStorage helper
        └── i18n.ts                 # Lightweight EN / HI / MR UI dictionary
```

### API Route Contracts

| Route | Method | Input | Output |
| :--- | :--- | :--- | :--- |
| `/api/ai/corridor-brief` | `POST` | `{ corridor, preference, posts[], hazards[] }` | `{ summary, lightingStatus, crowdVitality, cautionPoints[], disclaimer: "Community-informed context — no route is guaranteed safe." }` |
| `/api/ai/moderate` | `POST` | `{ content }` | `{ allowed: boolean, reason?: string, sanitized?: string }` |
| `/api/ai/civic-cluster` | `POST` | `{ hazards[] }` | `{ clusters: [{ corridor, title, category, report_count, severity, assigned_org }] }` |
| `/api/sos/dispatch` | `POST` | `{ alertId, userId, alertType, corridor, lat, lng, trustedPhone }` | `{ policeStation, cadTicketId, policeEtaMins, smsFallbackText }` |

---

## 4. Complete Copy-Paste Database Schema (`supabase/schema.sql`)

Paste this directly into **Supabase Dashboard -> SQL Editor** and run once:

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Profiles (Tiered Web of Trust + Demo Personas)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('commuter', 'admin')) DEFAULT 'commuter',
  trust_tier INT NOT NULL CHECK (trust_tier IN (1, 2)) DEFAULT 1,
  institution_name TEXT,
  vouch_count INT NOT NULL DEFAULT 0,
  home_corridor TEXT NOT NULL DEFAULT 'Shivajinagar / COEP',
  trusted_contact_phone TEXT NOT NULL DEFAULT '+91-9876543210',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Solidarity Social Hub Posts
CREATE TABLE IF NOT EXISTS posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
  category TEXT NOT NULL CHECK (category IN ('daily_life', 'wellness', 'hostel_career', 'route_talk')),
  corridor TEXT NOT NULL,
  content TEXT NOT NULL,
  upvotes INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Time-Expiring Crowdsourced Hazard Reports
CREATE TABLE IF NOT EXISTS hazard_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  corridor TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('lighting', 'harassment', 'footpath', 'transit', 'crowd')),
  severity INT NOT NULL CHECK (severity BETWEEN 1 AND 5) DEFAULT 3,
  description TEXT NOT NULL,
  verified_count INT NOT NULL DEFAULT 1,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Verified Physical Safe Havens (24/7 Pharmacies, Cafes, Hostels, Security)
CREATE TABLE IF NOT EXISTS safe_havens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  haven_type TEXT NOT NULL CHECK (haven_type IN ('pharmacy', 'cafe', 'hostel', 'campus_security')),
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  corridor TEXT NOT NULL,
  open_24x7 BOOLEAN NOT NULL DEFAULT TRUE,
  phone TEXT NOT NULL,
  verified BOOLEAN NOT NULL DEFAULT TRUE
);

-- 5. Micro-Commute Pods (Walking & Transit Companions)
CREATE TABLE IF NOT EXISTS commute_pods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  origin_label TEXT NOT NULL,
  destination_label TEXT NOT NULL,
  corridor TEXT NOT NULL,
  departure_time TEXT NOT NULL,
  max_members INT NOT NULL DEFAULT 4,
  member_ids UUID[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL CHECK (status IN ('open', 'active', 'completed')) DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Golden-Minute Hybrid SOS & Yellow Pings
CREATE TABLE IF NOT EXISTS sos_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('red_sos', 'yellow_ping')),
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  corridor TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'resolved', 'cancelled')) DEFAULT 'active',
  police_dispatch_id TEXT,
  police_eta_mins INT,
  sms_fallback_text TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Live Peer Responders ("I'm On My Way" Bridge Protocol)
CREATE TABLE IF NOT EXISTS sos_responders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID REFERENCES sos_alerts(id) ON DELETE CASCADE,
  responder_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  responder_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('en_route', 'arrived')) DEFAULT 'en_route',
  eta_mins INT NOT NULL DEFAULT 3,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Civic & Campus Safety Pulse SLA Tickets (Anonymized SaaS)
CREATE TABLE IF NOT EXISTS civic_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  corridor TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  report_count INT NOT NULL DEFAULT 1,
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')) DEFAULT 'high',
  status TEXT NOT NULL CHECK (status IN ('open', 'acknowledged', 'in_progress', 'resolved')) DEFAULT 'open',
  assigned_org TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- Enable Realtime for live hackathon demo tables
ALTER PUBLICATION supabase_realtime ADD TABLE
  posts, hazard_reports, commute_pods, sos_alerts, sos_responders, civic_tickets;

-- Hackathon-friendly permissive RLS policies
-- (Production note: replace with auth.uid() JWT claims & institutional RBAC)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE hazard_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE safe_havens ENABLE ROW LEVEL SECURITY;
ALTER TABLE commute_pods ENABLE ROW LEVEL SECURITY;
ALTER TABLE sos_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE sos_responders ENABLE ROW LEVEL SECURITY;
ALTER TABLE civic_tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "demo_all_profiles" ON profiles FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_posts" ON posts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_hazards" ON hazard_reports FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_havens" ON safe_havens FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_pods" ON commute_pods FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_sos" ON sos_alerts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_responders" ON sos_responders FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_tickets" ON civic_tickets FOR ALL USING (true) WITH CHECK (true);
```

---

## 5. Pune Seed Data Specification (`supabase/seed.sql`)

Paste and run right after `schema.sql` so the app opens full of realistic Pune data:

```sql
-- Fixed deterministic UUIDs for 1-Click Demo Persona Switcher
INSERT INTO profiles (id, display_name, role, trust_tier, institution_name, vouch_count, home_corridor, trusted_contact_phone) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Ananya Deshmukh', 'commuter', 2, 'COEP Technological University', 4, 'Shivajinagar / COEP', '+91-9822011111'),
  ('22222222-2222-2222-2222-222222222222', 'Meera Kulkarni', 'commuter', 2, 'FC Road Hostel Collective', 5, 'FC Road / Deccan', '+91-9822022222'),
  ('33333333-3333-3333-3333-333333333333', 'Riya Patil', 'commuter', 1, NULL, 1, 'Kothrud', '+91-9822033333'),
  ('44444444-4444-4444-4444-444444444444', 'Pune Campus & Civic Admin', 'admin', 2, 'PMC & University Safety Cell', 10, 'All Pune Corridors', '+91-2025501000')
ON CONFLICT (id) DO NOTHING;

-- 6 Verified 24/7 Safe Havens across Pune corridors
INSERT INTO safe_havens (name, haven_type, lat, lng, corridor, open_24x7, phone, verified) VALUES
  ('COEP Main Gate Security Desk', 'campus_security', 18.5293, 73.8565, 'Shivajinagar / COEP', true, '+91-2025507000', true),
  ('Apollo 24x7 Pharmacy — JM Road', 'pharmacy', 18.5228, 73.8476, 'FC Road / Deccan', true, '+91-2025534411', true),
  ('Savitri Girls Hostel Reception', 'hostel', 18.5189, 73.8385, 'FC Road / Deccan', true, '+91-2025678822', true),
  ('Wellness Forever 24/7 — Kothrud Stand', 'pharmacy', 18.5074, 73.8077, 'Kothrud', true, '+91-2025439900', true),
  ('Irani 24h Night Cafe — Viman Nagar', 'cafe', 18.5679, 73.9143, 'Viman Nagar', true, '+91-2026632211', true),
  ('Hinjewadi Phase 1 Security Hub', 'campus_security', 18.5913, 73.7389, 'Hinjewadi IT Park', true, '+91-2022934455', true);

-- 8 Time-Expiring Hazard Reports across Pune
INSERT INTO hazard_reports (reporter_id, corridor, lat, lng, category, severity, description, verified_count, expires_at) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Shivajinagar / COEP', 18.5311, 73.8541, 'lighting', 4, 'Three consecutive streetlights out near COEP Boat Club back lane after 7:30 PM.', 6, NOW() + INTERVAL '48 hours'),
  ('22222222-2222-2222-2222-222222222222', 'Shivajinagar / COEP', 18.5324, 73.8512, 'footpath', 3, 'Broken footpath slab & open trench near Shivajinagar Metro feeder exit.', 4, NOW() + INTERVAL '72 hours'),
  ('22222222-2222-2222-2222-222222222222', 'FC Road / Deccan', 18.5204, 73.8415, 'harassment', 4, 'Repeated catcalling near Lane 4 corner post 9 PM; stick to main illuminated stretch.', 5, NOW() + INTERVAL '18 hours'),
  ('11111111-1111-1111-1111-111111111111', 'FC Road / Deccan', 18.5162, 73.8419, 'crowd', 2, 'High footfall & bright shopfronts near Deccan Bus Stop — active crowd vitality.', 3, NOW() + INTERVAL '12 hours'),
  ('33333333-3333-3333-3333-333333333333', 'Kothrud', 18.5048, 73.8124, 'lighting', 4, 'Dark 200m stretch connecting Karve Statue lane to PG row.', 7, NOW() + INTERVAL '36 hours'),
  ('11111111-1111-1111-1111-111111111111', 'Viman Nagar', 18.5655, 73.9112, 'transit', 3, 'Auto stand unlit after 10 PM; use Viman Nagar main chowk pickup instead.', 4, NOW() + INTERVAL '24 hours'),
  ('22222222-2222-2222-2222-222222222222', 'Hinjewadi IT Park', 18.5931, 73.7352, 'lighting', 5, 'Phase 1 service road dark between Infosys Circle and hostel shuttles.', 9, NOW() + INTERVAL '48 hours'),
  ('11111111-1111-1111-1111-111111111111', 'Hinjewadi IT Park', 18.5898, 73.7411, 'transit', 4, 'No sheltered waiting bay for late-shift cab/bus pickups after 9:30 PM.', 5, NOW() + INTERVAL '48 hours');

-- 6 Everyday Solidarity Social Hub Posts
INSERT INTO posts (author_id, is_anonymous, category, corridor, content, upvotes) VALUES
  ('11111111-1111-1111-1111-111111111111', false, 'route_talk', 'Shivajinagar / COEP', 'Heads up: COEP Boat Club back lane lights are still out tonight. Main Wellesley Rd gate is bright and has guards.', 14),
  ('22222222-2222-2222-2222-222222222222', true, 'wellness', 'FC Road / Deccan', 'First month living away from home in a Pune PG and feeling overwhelmed balancing internship + late commutes. Grateful for this space.', 23),
  ('11111111-1111-1111-1111-111111111111', false, 'hostel_career', 'Kothrud', 'Anyone preparing for summer tech interviews near Karve Nagar/Kothrud? Looking for 2 study buddies at the library tomorrow!', 11),
  ('33333333-3333-3333-3333-333333333333', false, 'daily_life', 'Kothrud', 'Just moved to Kothrud — which 24/7 medical shops stay reliably open past midnight near Paud Road?', 9),
  ('22222222-2222-2222-2222-222222222222', false, 'route_talk', 'Hinjewadi IT Park', 'Shift ending at 9:15 PM at Phase 1? Starting a 3-person walking pod to the main shuttle bay so nobody waits alone.', 19),
  ('11111111-1111-1111-1111-111111111111', true, 'wellness', 'Viman Nagar', 'Gentle reminder: if you ever feel uneasy on an evening walk, drop a Yellow Ping — two of us hopped on a call with someone yesterday and it helped so much.', 31);

-- 3 Active Micro-Commute Pods
INSERT INTO commute_pods (creator_id, origin_label, destination_label, corridor, departure_time, max_members, member_ids, status) VALUES
  ('22222222-2222-2222-2222-222222222222', 'COEP Main Gate', 'Shivajinagar Metro Station', 'Shivajinagar / COEP', '8:15 PM Today', 4, ARRAY['22222222-2222-2222-2222-222222222222'::UUID], 'open'),
  ('11111111-1111-1111-1111-111111111111', 'FC Road Goodluck Chowk', 'Deccan Bus Terminal', 'FC Road / Deccan', '8:45 PM Today', 3, ARRAY['11111111-1111-1111-1111-111111111111'::UUID, '22222222-2222-2222-2222-222222222222'::UUID], 'open'),
  ('22222222-2222-2222-2222-222222222222', 'Hinjewadi Phase 1 Gate 2', 'Wakad Bridge Shuttle Stop', 'Hinjewadi IT Park', '9:30 PM Today', 4, ARRAY['22222222-2222-2222-2222-222222222222'::UUID], 'open');

-- 5 Anonymized Civic & Campus Pulse SLA Tickets
INSERT INTO civic_tickets (corridor, title, category, report_count, severity, status, assigned_org, resolved_at) VALUES
  ('Hinjewadi IT Park', 'Install LED floodlights on Phase 1 service road', 'lighting', 9, 'critical', 'in_progress', 'MIDC & IT Park Facilities', NULL),
  ('Shivajinagar / COEP', 'Restore 3 dead streetlights behind COEP Boat Club lane', 'lighting', 6, 'high', 'acknowledged', 'PMC Electrical Dept', NULL),
  ('Kothrud', 'Illuminate 200m PG access lane near Karve Statue', 'lighting', 7, 'high', 'open', 'PMC Ward Office Kothrud', NULL),
  ('FC Road / Deccan', 'Increase evening beat patrol near Lane 4 junction', 'harassment', 5, 'high', 'in_progress', 'Deccan Police Beat & Ward', NULL),
  ('Shivajinagar / COEP', 'Repair broken footpath slab near Metro feeder gate', 'footpath', 4, 'medium', 'resolved', 'Pune Metro & PMC Roads', NOW() - INTERVAL '18 hours');
```

---

## 6. Hour-by-Hour 6-Hour Execution Roadmap

### Hour 0:00 – 1:00 | Foundation, Design Tokens, DB & Web of Trust
* [ ] Run `create-next-app` and install packages; configure `.env.local` and `public/manifest.json`.
* [ ] Run `supabase/schema.sql` and `supabase/seed.sql` in Supabase SQL Editor.
* [ ] Create `src/lib/supabase.ts` and `src/lib/i18n.ts` (`en` / `hi` / `mr` key labels for Nav, SOS, Map, Pods, Vault, Civic).
* [ ] Build `src/context/PersonaContext.tsx` + `src/components/AppShell.tsx` with:
  * Warm, empowering editorial palette (e.g., Ivory `#FFFBF7`, Deep Plum/Rose `#9D174D`, Amber `#D97706`, Emerald Safe Haven `#059669`, Red SOS `#DC2626`).
  * **1-Click Demo Persona Switcher** in header (*Ananya Tier-2*, *Meera Tier-2*, *Riya Tier-1*, *Civic Admin*).
  * Language pill (`EN | हिं | मर`) and Camouflage icon button.
* [ ] Build `src/components/TrustBadge.tsx` showing Tier-1 vs Tier-2 Verified status and a working **"Vouch for Peer"** action that increments `vouch_count` in Supabase and auto-upgrades `trust_tier` from `1 -> 2` when `vouch_count >= 2`.
* **Hour 1 Verification Gate:** App loads on `localhost:3000`, personas switch cleanly, EN/HI/MR labels flip, and vouching upgrades Riya from Tier 1 to Tier 2 in Supabase.

### Hour 1:00 – 2:00 | Pillar 1: Solidarity Social Hub & Micro-Commute Pods
* [ ] Build `/` (`src/app/page.tsx`):
  * Category tabs (*All*, *Daily Life*, *Wellness*, *Hostel & Career*, *Route Talk*) + Pune Corridor filter.
  * Post Composer with **Anonymous Mode toggle**, **VoiceInputButton** (Web Speech API `en-IN`/`hi-IN`/`mr-IN`), and pre-publish call to `POST /api/ai/moderate`.
  * Real-time Supabase subscription on `posts` + upvote counter.
* [ ] Build `/pods` (`src/app/pods/page.tsx`):
  * Lists open `commute_pods` with live seat count (`2/4 joined`) and Realtime sync.
  * **Tier-2 Gate:** If active persona is Tier 1 (*Riya*), show clear lock explanation + instant link/button to get peer-vouched; Tier-2 users (*Ananya*, *Meera*) can create or join/leave pods in real time.
* **Hour 2 Verification Gate:** Post created in Tab 1 appears instantly in Tab 2; AI moderation blocks a test post containing a fake phone number/doxxing; Tier-1 user is gated from Commute Pods while Tier-2 joins live.

### Hour 2:00 – 3:00 | Pillar 2A: Leaflet Safety Map, Safe Havens & Gemini Corridor Brief
* [ ] Build `src/components/SafetyMapClient.tsx` (imported inside `src/app/map/page.tsx` via `next/dynamic(..., { ssr: false })`):
  * Render Pune OpenStreetMap tiles + custom color-coded markers for **24/7 Safe Havens** (Emerald shield) and **active non-expired Hazard Reports** (Amber/Red icons).
  * Route Preference Pills: *Well-Lit Streets*, *Active Public Areas*, *Accessible Transit*.
  * **"Report Condition" Drawer:** Tap map or use current GPS -> select category, severity, **Expiry Window (`6h` / `24h` / `48h`)**, and optional **VoiceInputButton** -> saves to `hazard_reports`.
* [ ] Build `POST /api/ai/corridor-brief` using `@google/genai` (`gemini-2.5-flash`) with deterministic fallback, wired to an **"AI Corridor Brief"** card on `/map`.
* [ ] Render a permanent, visible safety guardrail banner: *"Community-informed context only — Raahi never guarantees any route is safe."*
* **Hour 3 Verification Gate:** Map renders cleanly with zero SSR errors, new expiring hazard pin appears on map immediately, and Gemini returns a concise Pune corridor brief (with fallback tested if `GEMINI_API_KEY` is blank).

### Hour 3:00 – 4:00 | Pillar 2B: Golden-Minute Hybrid SOS, Camouflage & AES-GCM Vault
* [ ] Build `POST /api/sos/dispatch`:
  * Generates simulated Police Station assignment, CAD Ticket ID (`PUN-CAD-XXXX`), ETA (`4–7 mins`), and formatted low-bandwidth 2G SMS fallback string (`SOS RAAHI | COEP 18.5293,73.8565 | CAD #...`).
* [ ] Build `src/components/FloatingSOS.tsx` (mounted globally in `AppShell`):
  * **Red SOS:** 5-second visual cancel countdown -> inserts `sos_alerts` row + calls `/api/sos/dispatch` -> displays Police Dispatch Card + SMS Fallback copy/link + Live Nearby Peer Responders list.
  * **Yellow Ping:** Immediate non-police peer check-in alert.
  * **Realtime Responder Listener:** Any open Tier-2 browser (*Meera*) immediately receives a high-priority banner when a Red SOS or Yellow Ping fires, with **"I'm On My Way (Bridge Safe Point)"** button inserting into `sos_responders` and updating the live responder counter on the victim's screen!
* [ ] Build `src/components/CamouflageOverlay.tsx`:
  * Triggered by header icon or pressing `Esc` twice. Covers the entire viewport with a realistic **"Engineering Notes & Pomodoro Study Timer"** screen while keeping background recording/SOS intact.
* [ ] Build `/vault` (`src/app/vault/page.tsx`) + `src/lib/cryptoVault.ts`:
  * Consent checkbox + Auto-Expiry selector (`24h` / `7d` / `30d`).
  * Uses browser `MediaRecorder` (or fallback synthetic audio/GPS snapshot if mic is denied) -> encrypts payload using `window.crypto.subtle` (**AES-GCM 256-bit**) -> lists encrypted entries with ciphertext preview, timestamp, expiry countdown, and 1-click decrypt/delete.
* **Hour 4 Verification Gate:** Trigger Red SOS on Window 1 (Ananya) -> cancel works within 5s -> letting it fire alerts Window 2 (Meera) -> Meera clicks "I'm On My Way" -> Ananya sees Police CAD Ticket + `1 Peer En Route` live. Double-`Esc` flips into Study Notes Camouflage; Vault encrypts and decrypts an entry.

### Hour 4:00 – 5:00 | Pillar 3: Civic & Campus Safety Pulse Dashboard (`/civic`)
* [ ] Build `/civic` (`src/app/civic/page.tsx`) with a clean desktop-first SaaS layout:
  * **4 Live KPI Cards** computed directly from `civic_tickets` & `hazard_reports`: *Verified Reports Resolved*, *Median Time-to-Action*, *Active Hazard Hotspots*, *Community Confidence Index*.
  * **Anonymized Privacy Banner:** Explicitly states *"Zero PII — Personal posts, identities, and Vault logs are never accessible here."*
  * **"AI Cluster New Hazards into Tickets" Button:** Calls `POST /api/ai/civic-cluster` to turn recent unclustered `hazard_reports` into new `civic_tickets` rows in Supabase.
  * **Interactive SLA Ticket Table:** Filter by corridor/status and change ticket status (`Open -> Acknowledged -> In Progress -> Resolved`), updating `resolved_at` and recalculating KPIs in real time.
* **Hour 5 Verification Gate:** Clicking "AI Cluster" creates a ticket from a newly reported hazard; marking a ticket `Resolved` immediately increments the KPI counter across screens.

### Hour 5:00 – 6:00 | Polish, Deployment & Dual-Device Rehearsal
* [ ] Push repo to GitHub and deploy to **Vercel** (set all 3 env vars in Vercel Project Settings).
* [ ] Verify HTTPS on mobile browser (required for `navigator.geolocation`, `MediaRecorder`, `crypto.subtle`, and Web Speech API!).
* [ ] Run a full **2-Phone + 1-Laptop** rehearsal of the 3-minute demo script below.
* [ ] Confirm offline/AI fallback works gracefully if Wi-Fi hiccups.

---

## 7. Critical Technical Patterns & Pitfalls Checklist

### 1. Preventing Next.js + Leaflet SSR Crashes
Leaflet references `window` on import and breaks Next.js server rendering.
* **Fix:** Always import the map component dynamically with `ssr: false`:
  ```tsx
  const SafetyMap = dynamic(() => import('@/components/SafetyMapClient'), {
    ssr: false,
    loading: () => <div className="h-[65vh] rounded-2xl bg-rose-50 animate-pulse" />,
  });
  ```
* **Marker Icon Fix:** Default Leaflet marker PNGs often 404 in Next.js/Webpack. Use `L.divIcon` with crisp inline SVG/Tailwind badges for **Safe Havens** and **Hazards**—zero broken images and much cleaner visuals.

### 2. HTTPS Requirement for Browser APIs
`window.crypto.subtle`, `MediaRecorder`, `navigator.geolocation`, and `SpeechRecognition` require `localhost` OR `https://`.
* **Fix:** Never demo over raw `http://192.168.x.x:3000` on phones—always demo on your **deployed Vercel `https://*.vercel.app` URL**.

### 3. Gemini API Safe Parsing & Zero-Crash Fallback
```ts
// src/lib/gemini.ts pattern
try {
  if (!process.env.GEMINI_API_KEY) throw new Error('Missing key');
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const res = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: { responseMimeType: 'application/json' },
  });
  return JSON.parse(res.text ?? '{}');
} catch {
  return deterministicFallback; // Guarantees live demo never throws 500
}
```

### 4. Supabase Realtime Cleanup
Always unsubscribe inside `useEffect` return (`supabase.removeChannel(channel)`) and ensure tables are included in `supabase_realtime` publication (already included in `schema.sql`).

### 5. Web Crypto AES-GCM Vault Helper (`src/lib/cryptoVault.ts`)
* Generate or derive an ephemeral session `CryptoKey` (`AES-GCM`, 256-bit) and random 12-byte IV (`crypto.getRandomValues(new Uint8Array(12))`).
* Store `{ id, ivBase64, cipherBase64, lat, lng, createdAt, expiresAt }` in `localStorage` so the UI can display real encrypted ciphertext (`"U2FsdGVk..."` / base64) and decrypt on demand without storing raw unencrypted audio in plain text.

---

## 8. Live 3-Minute Judge Demo Script

> **Setup before stepping on stage:**  
> * **Phone 1 (Ananya — Tier-2 Verified):** Open `https://your-app.vercel.app/`  
> * **Phone 2 (Meera — Tier-2 Verified Nearby):** Open `https://your-app.vercel.app/map`  
> * **Laptop (Civic Admin + Overview):** Open `https://your-app.vercel.app/civic`

1. **0:00 – 0:40 | The Hook & Pillar 1 (Phone 1 — Ananya):**
   * Show the **Solidarity Social Hub** (`/`), toggle **HI/MR** briefly, show an anonymous wellness/hostel post and **Tier-2 Web of Trust** badge (explain Riya's Tier-1 -> Tier-2 Peer Vouch gate).
   * Tap `/pods` to show **Micro-Commute Pods** so nobody walks to Shivajinagar Metro alone.
2. **0:40 – 1:25 | Pillar 2A: AI Map & Safe Havens (Phone 1):**
   * Open `/map`, toggle *"Prefer Well-Lit Streets"*, highlight **24/7 Safe Havens**, point out the *"never guaranteed safe"* banner, and click **AI Corridor Brief** (Gemini summary of live Pune chatter + expiring hazards).
   * Drop a quick hazard report using the **Voice Microphone** button.
3. **1:25 – 2:20 | Pillar 2B: Camouflage Vault & Golden-Minute Hybrid SOS (Phone 1 + Phone 2):**
   * Tap **Camouflage Mode** -> app transforms into harmless *Study Notes* while `/vault` logs **AES-GCM encrypted** evidence with 7-day auto-expiry.
   * Trigger **Red SOS** on Phone 1 -> show 5s accidental-cancel guard -> fires!
   * Immediately hold up **Phone 2 (Meera)**: alert pops up live showing Police CAD Ticket + ETA (`5 mins`) + Safe Haven nearby. Meera taps **"I'm On My Way"**. Phone 1 updates live to **`1 Verified Peer En Route | Police ETA 5m`** + displays the **2G SMS Fallback** string.
4. **2:20 – 3:00 | Pillar 3: Civic & Campus Safety Pulse (Laptop):**
   * Switch to `/civic` on Laptop -> show zero-PII anonymized corridor metrics.
   * Click **"AI Cluster Hazards into Tickets"** -> mark a ticket **`Resolved`** -> KPI counter increments live.
   * Close with tagline: **"Raahi — Women Backing Women. Every Street. Every Day."**
