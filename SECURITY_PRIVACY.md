# Raahi Security, Cryptography, Privacy & Trust Architecture

> Detailed breakdown of Raahi's defense-in-depth protections against impersonation, device coercion, doxxing, PII leakage, and false safety assurances.

---

## 1. Threat Model & Judge Safeguard Matrix

| Threat / Attack Vector | Raahi Defensive Mechanism | Source File(s) |
| :--- | :--- | :--- |
| **Male/Bad-Actor Impersonation in Pods or SOS** | Live Pods and SOS Responder Alerts are strictly gated to **Tier 2+** (`Aadhaar Verhoeff e-KYC` OR `2 distinct Tier-2+ Peer Vouches`). Tier-1 accounts are locked to observer/community access until vouched. | `raahi/src/app/pods/page.tsx`, `raahi/src/components/FloatingSOS.tsx`, `raahi/src/components/TrustBadge.tsx` |
| **Exclusion of Women Without Aadhaar** | Inclusive **Moderator Verification Path** accepts 10-digit mobile + college/hostel/workplace ID + reference contact + local note. Access remains locked (`pending_moderator`) until reviewed line-by-line and approved by a **Tier-3 Local Moderator**. | `raahi/src/components/IndividualIdAuthPanel.tsx`, `raahi/src/components/SocialHubView.tsx` |
| **Raw Aadhaar / Biometric Data Exposure** | Full 12-digit Aadhaar is checked purely in-memory via the **Verhoeff checksum** (`D_TABLE`, `P_TABLE`) and immediately discarded. Only `aadhaar_verified: true` and `aadhaar_last4` (4 digits) are stored. | `raahi/src/lib/aadhaar.ts`, `raahi/src/components/IndividualIdAuthPanel.tsx` |
| **Shared / Inspected / Coerced Phone Threat** | **StudyDesk Stealth PWA**: `Esc` ×2, 3 quick taps in top-left, background `visibilitychange` auto-hide, dynamic `/api/manifest` icon/name spoofing, **salted SHA-256 Unlock PIN** (disables exit button & `Esc` ×2 reveal), and **Calculator Duress PIN** (calculates normally while firing a silent Red SOS + GPS + CAD ticket). | `raahi/src/lib/stealth.ts`, `raahi/src/components/CamouflageOverlay.tsx`, `raahi/src/components/StealthSettingsModal.tsx`, `raahi/src/app/api/manifest/route.ts` |
| **Vault Evidence Tampering / Server Leak** | Audio & GPS records are encrypted in the browser with **256-bit AES-GCM** (`window.crypto.subtle`) and a random 12-byte IV per record. Keys stay in `localStorage` (`raahi_vault_jwk_v1`) and never hit servers; plaintext never touches storage. Auto-purged after `24h`, `7d`, or `30d`. | `raahi/src/lib/cryptoVault.ts`, `raahi/src/app/vault/page.tsx` |
| **Doxxing, Phone Scraping & Harassment in Hub** | Dual-stage pre-publish moderation on both posts and Q&A replies blocks Indian/generic phone numbers, emails, URLs, room/flat numbers, and stalking/harassment phrases before persistence. | `raahi/src/lib/gemini.ts`, `raahi/src/app/api/ai/moderate/route.ts` |
| **Deanonymization of Anonymous Posts** | `PeopleSearchModal` strictly filters `posts` and `post_replies` on `!p.is_anonymous` and `!r.is_anonymous`. Anonymous posts never appear in public member activity profiles. | `raahi/src/components/PeopleSearchModal.tsx` |
| **Duplicate Vote / Vouch / SOS Spoofing** | Single-action uniqueness enforced via PostgreSQL primary/unique constraints (`peer_vouches(voucher_id, candidate_id)` with `voucher_id <> candidate_id`, `post_supports(post_id, user_id)`, `sos_responders(alert_id, responder_id)`) and mirrored in local ledger state. | `raahi/supabase/schema.sql`, `raahi/supabase/migration_auth_tiers.sql`, `raahi/src/lib/supabase.ts` |
| **Civic Dashboard Surveillance / PII Leakage** | Admin accounts (`RAAHI-04`) are locked exclusively to `/civic` by `AppShell.tsx`. `/civic` reads only aggregated `civic_tickets` & `hazard_reports`—never personal posts, identities, live user pins, or vault logs. | `raahi/src/components/AppShell.tsx`, `raahi/src/app/civic/page.tsx` |
| **Stale Pins & False "Safe Route" Liability** | Hazard pins expire automatically (`6h` / `24h` / `48h`); `CORRIDOR_DISCLAIMER` (*"Community-informed context — no route is guaranteed safe."*) is enforced across UI banners and `/api/ai/corridor-brief` responses. | `raahi/src/app/map/page.tsx`, `raahi/src/app/api/ai/corridor-brief/route.ts` |

---

## 2. Cryptographic & Hashing Specifications

### Silent Evidence Vault (`raahi/src/lib/cryptoVault.ts`)
- **Algorithm:** Web Crypto API `AES-GCM` with `256`-bit key (`{ name: 'AES-GCM', length: 256 }`).
- **IV Generation:** Fresh 12-byte (`96`-bit) cryptographically random initialization vector per entry via `window.crypto.getRandomValues(new Uint8Array(12))`.
- **Key Lifecycle:** Generated/imported as JWK in browser `localStorage` (`raahi_vault_jwk_v1`)—requires secure context (`https://` or `localhost`).
- **Auto-Expiry Enforcement:** `pruneExpiredVaultEntries()` automatically deletes records where `Date.parse(entry.expiresAt) <= Date.now()` on load, before encryption, and on decryption attempt.
- **Consent Gate:** Recording/capture buttons remain disabled until the explicit consent checkbox is checked.

### Stealth PIN & Duress PIN Hashing (`raahi/src/lib/stealth.ts`)
- **Format:** Numeric PINs of 4–8 digits (`^\d{4,8}$`); Unlock PIN and Duress PIN must differ.
- **Hashing:** Domain-separated SHA-256 digest via `crypto.subtle.digest('SHA-256', encode('raahi-stealth:' + pin))`—raw PINs are never persisted in `localStorage`.
- **Duress Protocol (`CamouflageOverlay.tsx`):** When `duressHash` matches the expression evaluated on calculator `=` press, `handleEquals()` triggers `sendSilentSos()` asynchronously (fetching geolocation and dispatching a `red_sos` alert + `/api/sos/dispatch` CAD ticket) while immediately displaying `typed` on the calculator screen with zero visual error or alert indicator.

---

## 3. Verhoeff Aadhaar Checksum (`raahi/src/lib/aadhaar.ts`)

`isValidAadhaarNumber(raw)`:
1. Strips spaces/hyphens (`normalizeAadhaarDigits`).
2. Validates 12 digits starting with `[2-9]` (`/^[2-9]\d{11}$/`), matching UIDAI format rules.
3. Executes full base-10 dihedral group $D_5$ **Verhoeff checksum verification** across `D_TABLE` and `P_TABLE` (`c === 0`).
4. `getMaskedAadhaarLast4()` extracts only the trailing 4 digits for verification badge display (`XXXX-XXXX-XXXX`).

---

## 4. Trust & Role Matrix

| Capability | Pending (`RAAHI-09`) | Tier 1 Observer (`RAAHI-03`, `07`) | Tier 2 Verified (`RAAHI-02`, `05`, `06`) | Tier 3 Moderator (`RAAHI-01`, `08`) | Civic Admin (`RAAHI-04`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Read & Post in Hub / Q&A | ❌ | ✅ | ✅ | ✅ | ❌ |
| View Map & Report Street Conditions | ❌ | ✅ | ✅ | ✅ | ❌ |
| Encrypted Vault & Stealth Mode | ❌ | ✅ | ✅ | ✅ | ❌ |
| Join/Create Micro-Commute Pods | ❌ | ❌ | ✅ | ✅ | ❌ |
| Receive & Respond to Hybrid SOS | ❌ | ❌ | ✅ | ✅ | ❌ |
| Vouch for Peers (1 per candidate) | ❌ | ❌ | ✅ | ✅ | ❌ |
| Approve Pending Sign-Ups & Promote T2→T3 | ❌ | ❌ | ❌ | ✅ | ❌ |
| View `/civic` Tickets & KPIs | ❌ | Read-Only | Read-Only | Read-Only | ✅ Full |
| Run AI Clustering & Update Ticket Status | ❌ | ❌ | ❌ | ❌ | ✅ |
