# Raahi Features Traceability Matrix

> Maps all implemented capabilities and the 23 E2E-tested platform features (`F01`–`F23`) directly to source files, components, and verification hooks.

---

## 1. Platform Foundation & Core Feature Mapping (`F01`–`F23`)

| ID | Feature | Primary Source Files | Key Implemented Mechanism |
| :---: | :--- | :--- | :--- |
| **F01** | Next.js App Router Bootstrap | [`raahi/package.json`](raahi/package.json), [`raahi/src/app/layout.tsx`](raahi/src/app/layout.tsx) | Next.js 16.4.6 App Router, React 19.3, TypeScript 5, Tailwind v4 |
| **F02** | PWA Manifest & Metadata | [`raahi/public/manifest.json`](raahi/public/manifest.json), [`raahi/src/app/api/manifest/route.ts`](raahi/src/app/api/manifest/route.ts) | Dynamic cookie-aware PWA manifest switching between `Raahi` and `StudyDesk` |
| **F03** | Env Config & Local Fallbacks | [`raahi/.env.example`](raahi/.env.example), [`raahi/src/lib/supabase.ts`](raahi/src/lib/supabase.ts) | Automatic `localStorage` + `BroadcastChannel` fallback when Supabase keys are placeholders |
| **F04** | PostgreSQL Schema & RLS | [`raahi/supabase/schema.sql`](raahi/supabase/schema.sql), [`raahi/supabase/migration_auth_tiers.sql`](raahi/supabase/migration_auth_tiers.sql), [`raahi/supabase/migration_v2_features.sql`](raahi/supabase/migration_v2_features.sql) | 12 tables, unique action constraints, RLS policies, Realtime publication |
| **F05** | Pune Seed Data | [`raahi/supabase/seed.sql`](raahi/supabase/seed.sql), [`raahi/src/lib/supabase.ts`](raahi/src/lib/supabase.ts) | 5 corridors, 9 personas (`RAAHI-01`..`09`), 16 Safe Havens, mixed positive/negative pins, pods, tickets |
| **F06** | Multilingual UI (`EN` / `HI` / `MR`) | [`raahi/src/lib/i18n.ts`](raahi/src/lib/i18n.ts), [`raahi/src/components/LandingExtras.tsx`](raahi/src/components/LandingExtras.tsx) | Complete English, Hindi, and Marathi translation dictionary across landing & app shell |
| **F07** | Voice Input + AI Fallback | [`raahi/src/components/VoiceInputButton.tsx`](raahi/src/components/VoiceInputButton.tsx), [`raahi/src/app/api/ai/transcribe/route.ts`](raahi/src/app/api/ai/transcribe/route.ts) | Web Speech (`en-IN`/`hi-IN`/`mr-IN`) + automatic MediaRecorder Gemini transcription fallback |
| **F08** | Single-Identity Auth & Context | [`raahi/src/context/PersonaContext.tsx`](raahi/src/context/PersonaContext.tsx), [`raahi/src/components/IndividualIdAuthPanel.tsx`](raahi/src/components/IndividualIdAuthPanel.tsx), [`raahi/src/lib/memberId.ts`](raahi/src/lib/memberId.ts) | Member ID (`RAAHI-XX`) login, Verhoeff Aadhaar KYC, Moderator-path signup |
| **F09** | Tiered Trust Badge & Peer Vouch | [`raahi/src/components/TrustBadge.tsx`](raahi/src/components/TrustBadge.tsx), [`raahi/src/lib/aadhaar.ts`](raahi/src/lib/aadhaar.ts) | Tier 1–3 badges, 1-per-pair vouch lock, auto-upgrade to Tier 2 at 2 vouches |
| **F10** | Mobile-First Glassmorphic Shell | [`raahi/src/components/AppShell.tsx`](raahi/src/components/AppShell.tsx), [`raahi/src/app/globals.css`](raahi/src/app/globals.css) | Frosted desktop sidebar + mobile 5-tab bottom bar + strict Admin `/civic` lock |
| **F11** | Solidarity Hub + Q&A Threads | [`raahi/src/components/SocialHubView.tsx`](raahi/src/components/SocialHubView.tsx), [`raahi/src/app/hub/page.tsx`](raahi/src/app/hub/page.tsx) | 4 topic tabs, corridor filter, anonymous posts/replies, 1-per-user support lock, Moderator Console |
| **F12** | Pre-Publish AI Moderation | [`raahi/src/app/api/ai/moderate/route.ts`](raahi/src/app/api/ai/moderate/route.ts), [`raahi/src/lib/gemini.ts`](raahi/src/lib/gemini.ts) | Phone, email, URL, hostel/flat address, harassment regexes + Gemini safety gate |
| **F13** | Multi-Modal Micro-Commute Pods | [`raahi/src/app/pods/page.tsx`](raahi/src/app/pods/page.tsx), [`raahi/src/components/PodLiveMapClient.tsx`](raahi/src/components/PodLiveMapClient.tsx) | Tier-2 gated `walking`, `two_wheeler`, `four_wheeler` pods + live GPS/demo map room |
| **F14** | Dynamic Leaflet Safety Map | [`raahi/src/app/map/page.tsx`](raahi/src/app/map/page.tsx), [`raahi/src/components/SafetyMapClient.tsx`](raahi/src/components/SafetyMapClient.tsx) | SSR-safe Leaflet map, 16 Safe Havens, preference filters, SVG pins, overlap `declutter()` |
| **F15** | Expiring Hazard Reporting Drawer | [`raahi/src/app/map/page.tsx`](raahi/src/app/map/page.tsx) | Map tap or GPS pin pick, category, severity `1–5`, `6h`/`24h`/`48h` expiry, Voice input |
| **F16** | AI Corridor Brief | [`raahi/src/app/api/ai/corridor-brief/route.ts`](raahi/src/app/api/ai/corridor-brief/route.ts), [`raahi/src/lib/gemini.ts`](raahi/src/lib/gemini.ts) | Gemini corridor summary + lighting/crowd assessment + deterministic fallback |
| **F17** | Zero-Guarantee Safety Banner | [`raahi/src/app/map/page.tsx`](raahi/src/app/map/page.tsx), [`raahi/src/lib/gemini.ts`](raahi/src/lib/gemini.ts) | Permanent disclaimer across Map UI & AI brief JSON responses |
| **F18** | Police CAD & 2G SMS Dispatch API | [`raahi/src/app/api/sos/dispatch/route.ts`](raahi/src/app/api/sos/dispatch/route.ts) | Corridor police station routing, `PUN-CAD-XXXX` code, ETA, `<=160`-char SMS payload |
| **F19** | Global FloatingSOS & Peer Bridge | [`raahi/src/components/FloatingSOS.tsx`](raahi/src/components/FloatingSOS.tsx) | Red SOS (5s cancel), Yellow Ping, real-time Peer Responder banner & `"I'm On My Way"` counter |
| **F20** | StudyDesk Stealth & Duress PIN | [`raahi/src/components/CamouflageOverlay.tsx`](raahi/src/components/CamouflageOverlay.tsx), [`raahi/src/components/StealthSettingsModal.tsx`](raahi/src/components/StealthSettingsModal.tsx), [`raahi/src/lib/stealth.ts`](raahi/src/lib/stealth.ts) | Notes/Flashcards/Calculator/Pomodoro workspace, `Esc`×2, 3-tap top-left, background auto-hide, SHA-256 Unlock & Silent Duress PINs |
| **F21** | AES-GCM Silent Evidence Vault | [`raahi/src/app/vault/page.tsx`](raahi/src/app/vault/page.tsx), [`raahi/src/lib/cryptoVault.ts`](raahi/src/lib/cryptoVault.ts) | Mandatory consent, 256-bit `AES-GCM` encryption, `24h`/`7d`/`30d` auto-purge, 1-click demo records |
| **F22** | Civic & Campus Safety Pulse | [`raahi/src/app/civic/page.tsx`](raahi/src/app/civic/page.tsx) | Zero-PII banner, 4 live KPIs, Admin-only SLA controls (`open` → `resolved`) |
| **F23** | AI Hazard Clustering API | [`raahi/src/app/api/ai/civic-cluster/route.ts`](raahi/src/app/api/ai/civic-cluster/route.ts), [`raahi/src/lib/gemini.ts`](raahi/src/lib/gemini.ts) | Clusters actionable negative hazards into municipal/campus tickets, avoids duplicate active tickets |

---

## 2. Extended Capabilities Beyond Base Scope

- **People Search Directory (`PeopleSearchModal.tsx`):** Searchable member lookup by `RAAHI-XX` ID, name, or phone displaying public non-anonymous posts, Q&A replies, and street reports while preserving strict anonymity for anonymous content.
- **Tier-3 Local Moderator Governance (`SocialHubView.tsx`):** Dedicated Moderator Console showing line-by-line mobile, ID proof, reference person, and corridor note for non-Aadhaar applicants, plus 1-click Tier-2 → Tier-3 promotion of Aadhaar-verified community stewards.
- **Dynamic Cookie-Based Stealth PWA Installation (`/api/manifest`):** Installing Raahi to a mobile home screen while Stealth Mode is enabled installs a harmless `StudyDesk` app icon and title.
- **Calculator Duress PIN:** Under coercion, entering a separate 4–8 digit Duress PIN on the disguise calculator prints a normal calculator response while silently issuing a GPS-located Red SOS + Police CAD dispatch.
