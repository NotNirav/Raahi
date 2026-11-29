# Raahi System Architecture

> Deep technical architecture reference for **Raahi (`SafeRoute`)** covering component topology, dual-mode real-time synchronization, 12-table database schema, SSR-safe geospatial rendering, and resilient server-side AI orchestration.

---

## 1. High-Level System Topology

```mermaid
flowchart TB
    subgraph Client["Next.js 16 Client (React 19 + Tailwind CSS v4 PWA)"]
        Root["RootLayout (layout.tsx) + Dynamic /api/manifest"]
        Ctx["PersonaContext (Auth, T1-T3 Trust, EN/HI/MR, Camouflage State)"]
        Shell["AppShell (RBAC Gate, Desktop Rail, Mobile Bottom Nav)"]
        Routes["UI Views: /, /hub, /pods, /map, /vault, /civic"]
        Maps["SSR-Safe Dynamic Leaflet: SafetyMapClient & PodLiveMapClient"]
        Overlay["Global Overlays: FloatingSOS, PeopleSearchModal, StealthSettingsModal, CamouflageOverlay"]
        Crypto["Client Crypto: Web Crypto AES-GCM 256 (Vault) + SHA-256 (Stealth PINs)"]
        Speech["Voice Input: Web Speech API -> MediaRecorder Fallback"]
    end

    subgraph DataLayer["Dual-Mode Data Layer (raahi/src/lib/supabase.ts)"]
        Adapter["raahiDb + subscribeTable"]
        Supa["Supabase PostgreSQL + Realtime + RLS (12 Tables)"]
        Local["Zero-Config Fallback: localStorage + BroadcastChannel('raahi-realtime')"]
    end

    subgraph ServerAPI["Next.js Server Route Handlers (Node.js Runtime)"]
        AI["/api/ai/moderate | /api/ai/corridor-brief | /api/ai/civic-cluster | /api/ai/transcribe"]
        Gemini["@google/genai Chain: gemini-3.5-flash-lite -> 3.8-flash -> 3.7-flash + Deterministic Fallback"]
        SOS["/api/sos/dispatch (Police Station Routing, PUN-CAD-XXXX, <=160-char 2G SMS)"]
        Manifest["/api/manifest (Cookie-driven Raahi vs StudyDesk PWA Manifest)"]
    end

    Root --> Ctx --> Shell --> Routes
    Shell --> Overlay
    Routes --> Maps
    Routes --> Crypto
    Routes --> Speech
    Speech -->|"Unsupported browser fallback"| AI
    Routes --> Adapter
    Overlay --> Adapter
    Adapter -->|"Env vars configured"| Supa
    Adapter -->|"Demo / offline fallback"| Local
    Routes --> AI
    Overlay --> SOS
    AI --> Gemini
```

---

## 2. Application Shell & Role-Based Routing (`AppShell.tsx` & `PersonaContext.tsx`)

1. **Session & Auth Gate (`raahi/src/components/AppShell.tsx`):**
   - `/` (`LandingPage`) is publicly accessible without authentication and wraps `CamouflageOverlay` for immediate stealth hotkey access (`Esc` ×2 or triple-tap top-left).
   - All authenticated workspace routes (`/hub`, `/pods`, `/map`, `/vault`, `/civic`) check `isAuthReady`, `isAuthenticated`, and `verification_status`.
   - Applicants with `verification_status === 'pending_moderator'` or `'rejected'` are automatically logged out and redirected to `/?login=1&next=...`.
   - **Strict Civic Admin Isolation:** Accounts with `role === 'admin'` (`RAAHI-04`) are redirected to `/civic` whenever visiting non-civic routes and only see `Civic Pulse` in navigation; `FloatingSOS`, `PeopleSearchModal`, `CamouflageOverlay` header triggers, and `StealthSettingsModal` are suppressed for admin accounts.
2. **Global Persistent Layers (`AppShell.tsx`):**
   - `FloatingSOS`: Mounted globally for commuters; listens via `subscribeTable('sos_alerts')` and `subscribeTable('sos_responders')` for incoming Tier-2+ responder alerts.
   - `CamouflageOverlay`: Mounted globally across both landing and workspace routes; synchronizes `raahi_stealth_v1` via `STEALTH_EVENT`, listens for `Esc` ×2, top-left 3-tap pointer gestures, and `visibilitychange` background auto-hide.
   - `PeopleSearchModal` & `StealthSettingsModal`: Accessible directly from the header utility bar.

---

## 3. Dual-Mode Real-Time Data Layer (`raahi/src/lib/supabase.ts`)

`raahiDb` abstracts all persistence behind an asynchronous interface so UI pages and tests run identically against either a live **Supabase Postgres** backend or **Local Live Demo Sync**:

| Mode | Condition | Storage Engine | Cross-Tab Realtime Sync |
| :--- | :--- | :--- | :--- |
| **Cloud Mode** | `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY` are valid non-placeholder values | Supabase PostgreSQL (12 tables with RLS) | `supabase.channel('raahi-realtime-*').on('postgres_changes', ...)` |
| **Local Live Demo Sync** | Missing or placeholder Supabase env vars | Deterministic Pune seed store in `localStorage` (`raahi_demo_store_v1`) + action ledger (`raahi_user_action_ledger_v1`) + profile metadata overlay (`raahi_profile_meta_overlay_v1`) | `BroadcastChannel('raahi-realtime')` + same-tab `window.dispatchEvent(new Event('raahi-realtime'))` |

### Cloud Schema Compatibility Overlay
In `raahi/src/lib/supabase.ts`, local metadata overlays gracefully support single-action ledgers (`peer_vouches`, `post_supports`) and profile metadata fields even if a cloud Supabase database has not yet run incremental migrations (`migration_auth_tiers.sql` / `migration_v2_features.sql`).

---

## 4. Database Schema (12 Tables — `raahi/supabase/schema.sql`)

```mermaid
erDiagram
    profiles ||--o{ peer_vouches : "vouches / receives"
    profiles ||--o{ posts : "authors"
    posts ||--o{ post_supports : "receives"
    posts ||--o{ post_replies : "has threads"
    profiles ||--o{ hazard_reports : "reports"
    profiles ||--o{ commute_pods : "creates"
    commute_pods ||--o{ pod_locations : "tracks live pins"
    profiles ||--o{ pod_locations : "shares coordinates"
    profiles ||--o{ sos_alerts : "triggers"
    sos_alerts ||--o{ sos_responders : "bridged by"
```

| Table | Purpose | Key Constraints & Guarantees |
| :--- | :--- | :--- |
| `profiles` | Member identity, role (`commuter`/`admin`), `trust_tier` (`1`/`2`/`3`), verification method/status, `aadhaar_last4` | `CHECK (trust_tier IN (1,2,3))`, never stores raw 12-digit Aadhaar |
| `peer_vouches` | Audit ledger of peer vouches | `PRIMARY KEY (voucher_id, candidate_id)`, `CHECK (voucher_id <> candidate_id)` |
| `posts` | Solidarity Hub posts across 4 categories & 5 Pune corridors | `is_anonymous BOOLEAN`, `category` enum check |
| `post_supports` | Audit ledger of post upvotes | `PRIMARY KEY (post_id, user_id)` — enforces 1 support per user per post |
| `post_replies` | Expandable Q&A reply threads on Hub posts | Independent `is_anonymous BOOLEAN` |
| `hazard_reports` | Time-expiring street condition pins (positive & negative) | `severity` 1–5, `expires_at` (`6h`/`24h`/`48h`+); expired pins filtered by default |
| `safe_havens` | 16 verified 24/7 physical refuge locations | `haven_type IN ('pharmacy','cafe','hostel','campus_security')` |
| `commute_pods` | Walking, 2-wheeler, and 4-wheeler shared commute pods | `pod_type IN ('walking','two_wheeler','four_wheeler')`, `member_ids UUID[]`, `meeting_point` |
| `pod_locations` | WhatsApp-style live coordinates inside joined pods | `UNIQUE (pod_id, user_id)`; removed immediately on leaving pod |
| `sos_alerts` | Active/resolved/cancelled `red_sos` and `yellow_ping` events | Stores `police_dispatch_id`, `police_eta_mins`, `sms_fallback_text` |
| `sos_responders` | Tier-2+ peers clicking "I'm On My Way" | `UNIQUE (alert_id, responder_id)` (added in `migration_auth_tiers.sql`) |
| `civic_tickets` | Zero-PII institutional SLA tickets | `status IN ('open','acknowledged','in_progress','resolved')`, `resolved_at` timestamp |

---

## 5. Geospatial Rendering & Overlap Decluttering (`SafetyMapClient.tsx` & `PodLiveMapClient.tsx`)

- **Zero-SSR Crash Pattern:** Both Leaflet map components are imported dynamically with `next/dynamic(..., { ssr: false })` inside `raahi/src/app/map/page.tsx` and `raahi/src/app/pods/page.tsx`.
- **Zero-404 Inline SVG Badges:** Markers use `L.divIcon` with inline vector SVGs (`SAFE_HAVEN_SHIELD_SVG`, `POSITIVE_CHECK_SVG`, `HAZARD_ALERT_SVG`, `PICKED_PIN_SVG`, `MEETING_FLAG_SVG`) and pulsing CSS rings for live pod members (`makeMemberPin()`).
- **Display-Only Pin Decluttering (`declutter()` in `SafetyMapClient.tsx`):** When multiple Safe Havens and street condition pins sit within `MIN_SEP = 0.0019` degrees (~200 m), an iterative repulsion solver nudges marker display coordinates apart over up to 60 iterations so no icon hides another, while keeping stored database coordinates untouched.

---

## 6. Server-Side AI Co-Pilot Architecture (`raahi/src/lib/gemini.ts`)

Every AI feature runs exclusively on the Next.js server (`GEMINI_API_KEY` is never exposed to clients):
- **Model Cascade:** Iterates `['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.7-flash']` via `@google/genai`.
- **Bounded Latency:** `Promise.race` enforces a `12,000 ms` timeout on structured JSON prompts and `20,000 ms` timeout on multimodal audio transcription (`transcribeAudio`).
- **Deterministic Resilience:**
  - `moderatePost`: Always runs strict deterministic PII/doxxing/harassment regexes **first**, then queries Gemini; if Gemini is unconfigured or times out, defaults safely to `{ allowed: true }` after passing deterministic screening.
  - `generateCorridorBrief`: Pre-computes `buildDeterministicCorridorBrief()` and overrides with Gemini JSON when valid, always forcing `disclaimer: 'Community-informed context — no route is guaranteed safe.'`.
  - `clusterCivicHazards`: Filters out positive street reports (`!/^positive\b/i.test(description)`), skips `(corridor, category)` pairs covered by active non-resolved tickets, and maps unassigned hazards to Pune municipal/campus organizations (`PMC Electrical Dept`, `MIDC & IT Park Facilities`, `Deccan Police Beat & Ward`, etc.).
  - `transcribeAudio`: Multimodal Gemini audio transcription (`inlineData`) triggered automatically by `VoiceInputButton.tsx` when browser Web Speech API is absent or returns `'network'` / `'service-not-allowed'` errors.
