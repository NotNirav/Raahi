# Raahi API & UI Route Reference

> Complete contract specification for all **6 Next.js App Router UI pages** and **6 API route handlers** in `raahi/src/app/`.

---

## 1. UI Pages (App Router)

| Path | File | Access Scope | Core Capabilities |
| :--- | :--- | :--- | :--- |
| `/` | [`raahi/src/app/page.tsx`](raahi/src/app/page.tsx) | Public | Trilingual (`EN`/`HI`/`MR`) editorial landing, 5-corridor showcase, Member ID login (`RAAHI-01`..`09`), Aadhaar Verhoeff e-KYC or Moderator-reviewed sign-up modal |
| `/hub` | [`raahi/src/app/hub/page.tsx`](raahi/src/app/hub/page.tsx) | Authenticated Commuters (Tier 1–3) | Solidarity feed (*All, Daily Life, Wellness, Hostel & Career, Route Talk*), corridor filter, anonymous posting, Voice input, pre-publish AI moderation, Q&A reply threads, People Search (`Find ID`), Tier-3 Local Moderator Governance Console |
| `/pods` | [`raahi/src/app/pods/page.tsx`](raahi/src/app/pods/page.tsx) | Tier 2+ Commuters (Tier 1 sees lock card) | Filter/create `walking`, `two_wheeler`, and `four_wheeler` commute pods; live Pod Room with check-in commitment updates, shared Leaflet map (`PodLiveMapClient`), browser GPS `watchPosition`, and stage-demo movement step |
| `/map` | [`raahi/src/app/map/page.tsx`](raahi/src/app/map/page.tsx) | Authenticated Commuters (Tier 1–3) | Interactive Leaflet + OpenStreetMap (`SafetyMapClient`), 16 verified 24/7 Safe Havens, 6–48h expiring positive & negative pins, route preference filters (`well_lit`, `active_crowd`, `accessible_transit`), voice/GPS hazard drawer, AI Corridor Brief, permanent Zero-Guarantee banner |
| `/vault` | [`raahi/src/app/vault/page.tsx`](raahi/src/app/vault/page.tsx) | Authenticated Commuters (Tier 1–3) | Explicit consent checkbox, `24h` / `7d` / `30d` retention selector, `MediaRecorder` audio + GPS capture (or synthetic snapshot), client-side 256-bit `AES-GCM` encryption, 1-click demo load, decrypt & delete |
| `/civic` | [`raahi/src/app/civic/page.tsx`](raahi/src/app/civic/page.tsx) | Read-only for Commuters; Write/Cluster for `RAAHI-04` Admin | Zero-PII banner, 4 live KPI cards, Admin-only **AI Cluster Hazards into Tickets** button, corridor & status filters, SLA status transitions (`open` → `acknowledged` → `in_progress` → `resolved`) |

---

## 2. REST API Endpoints

### `POST /api/ai/moderate`
Pre-publish safety, privacy, and anti-doxxing screen for Solidarity Hub posts and Q&A replies.
- **Source:** [`raahi/src/app/api/ai/moderate/route.ts`](raahi/src/app/api/ai/moderate/route.ts)
- **Validation:**
  - Requires JSON object with non-empty string `content` (`<= 10,000` characters). Returns `400` otherwise.
- **Request:**
  ```json
  { "content": "Heads up: lights out near COEP Boat Club lane." }
  ```
- **Response (`200 OK`):**
  ```json
  { "allowed": true }
  ```
  or when blocked by deterministic PII/doxxing regexes (phone numbers, emails, URLs, room/flat addresses, harassment threats) or Gemini:
  ```json
  {
    "allowed": false,
    "reason": "Blocked: contains phone number, email, link, or potential doxxing/harassment content."
  }
  ```

---

### `POST /api/ai/corridor-brief`
Generates a concise Pune street-context summary for a selected corridor and optional route preference, strictly enforcing the zero-guarantee disclaimer.
- **Source:** [`raahi/src/app/api/ai/corridor-brief/route.ts`](raahi/src/app/api/ai/corridor-brief/route.ts)
- **Validation:**
  - Requires non-empty string `corridor`; optional string `preference`; optional arrays `posts` and `hazards` (sanitized server-side). Returns `400` on invalid types.
- **Request:**
  ```json
  {
    "corridor": "Shivajinagar / COEP",
    "preference": "well_lit",
    "posts": [],
    "hazards": []
  }
  ```
- **Response (`200 OK`):**
  ```json
  {
    "summary": "Shivajinagar / COEP currently has ...",
    "lightingStatus": "...",
    "crowdVitality": "...",
    "cautionPoints": ["[LIGHTING • Sev 4/5] ..."],
    "disclaimer": "Community-informed context — no route is guaranteed safe."
  }
  ```

---

### `POST /api/ai/civic-cluster`
Groups active hazard reports by `(corridor, category)` into anonymized municipal/campus SLA tickets without PII.
- **Source:** [`raahi/src/app/api/ai/civic-cluster/route.ts`](raahi/src/app/api/ai/civic-cluster/route.ts)
- **Behavior:**
  - Requires `hazards` array (`400` on invalid payload).
  - Excludes positive street confirmations (`!/^positive\b/i.test(description)`) so good-news pins never become repair tickets.
  - Skips any `(corridor, category)` pair already covered by an unresolved ticket in `existingTickets`.
- **Request:**
  ```json
  {
    "hazards": [{ "corridor": "Kothrud", "category": "lighting", "severity": 4, "verified_count": 7, "description": "Dark 200m stretch..." }],
    "existingTickets": []
  }
  ```
- **Response (`200 OK`):**
  ```json
  {
    "clusters": [
      {
        "corridor": "Kothrud",
        "title": "Kothrud: Resolve lighting hotspot (...)",
        "category": "lighting",
        "report_count": 7,
        "severity": "high",
        "assigned_org": "PMC Ward Office Kothrud"
      }
    ]
  }
  ```

---

### `POST /api/ai/transcribe`
Server-side Gemini multimodal speech-to-text fallback for browsers lacking the Web Speech API (e.g., Firefox, Brave, or restricted in-app webviews).
- **Source:** [`raahi/src/app/api/ai/transcribe/route.ts`](raahi/src/app/api/ai/transcribe/route.ts)
- **Validation:**
  - Requires base64 `audio` string (`1..6,000,000` chars), optional `mimeType` (`audio/*`, defaults to `audio/webm`), optional `lang` (`en` | `hi` | `mr`).
- **Response:**
  - `200 OK`: `{ "text": "..." }`
  - `400 Bad Request`: invalid JSON or oversized/missing `audio`
  - `503 Service Unavailable`: `{ "error": "Transcription unavailable." }` when `GEMINI_API_KEY` is unconfigured or model chain fails

---

### `POST /api/sos/dispatch`
Routes an SOS alert to the nearest corridor police station, issues a deterministic CAD ticket ID (`PUN-CAD-XXXX`), estimates ETA, and formats a `<=160`-character 2G SMS fallback payload.
- **Source:** [`raahi/src/app/api/sos/dispatch/route.ts`](raahi/src/app/api/sos/dispatch/route.ts)
- **Validation:**
  - Non-empty `alertId`, `userId`, `corridor`
  - `alertType` in `['red_sos', 'yellow_ping']`
  - Finite `lat` in `[-90, 90]`, finite `lng` in `[-180, 180]`
  - Optional string `trustedPhone`
- **Corridor Station Routing:**
  - `Shivajinagar / COEP` → `Shivajinagar Police Station` (`4m`)
  - `FC Road / Deccan` → `Deccan Gymkhana Police Station` (`5m`)
  - `Kothrud` → `Kothrud Police Station` (`6m`)
  - `Viman Nagar` → `Vimantal Police Station` (`5m`)
  - `Hinjewadi IT Park` → `Hinjewadi Police Station` (`7m`)
  - Fallback → `Pune City Police Control Room (112)` (`6m`)
- **Response (`200 OK`):**
  ```json
  {
    "policeStation": "Shivajinagar Police Station",
    "cadTicketId": "PUN-CAD-4821",
    "policeEtaMins": 4,
    "smsFallbackText": "SOS RAAHI | COEP 18.5293,73.8565 | CAD #PUN-CAD-4821 | Shivajinagar Police Station ETA 4m | CC +91-9822011111"
  }
  ```

---

### `GET /api/manifest`
Cookie-driven dynamic Web App Manifest enabling PWA stealth disguise at install time.
- **Source:** [`raahi/src/app/api/manifest/route.ts`](raahi/src/app/api/manifest/route.ts)
- **Behavior:**
  - Reads HTTP cookie `raahi_stealth`:
    - When `'1'`: Serves `StudyDesk — Lecture Notes` (`short_name: "StudyDesk"`, theme `#1e293b`, icons `/stealth-192.png` & `/stealth-512.png`).
    - Otherwise: Serves `Raahi — Women Backing Women` (`short_name: "Raahi"`, theme `#9D174D`, icons `/icon-192.png` & `/icon-512.png`).
  - Sets `Content-Type: application/manifest+json` and `Cache-Control: no-store`.
