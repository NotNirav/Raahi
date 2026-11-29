# Raahi — Project Master Plan & Pitch Blueprint

> **Project Title:** **Raahi** *(Fellow Traveler)*  
> **Tagline:** *"Women Backing Women. Every Street. Every Day."*  
> **Hackathon / Track:** PuneHacks (Luma) — Nerds Room Impact-Driven Hackathon | **PS 01: Women • Safety & Public Spaces**

---

## 1. Executive Summary & Core Thesis

### Solving the "Panic-App Abandonment Trap"
Almost every women's safety application fails for the exact same structural reason: **it is built as a cold emergency utility that users install once, never open, and eventually uninstall.** Because nobody opens a panic app during normal life:
1. **Empty Maps:** Crowdsourced street-condition maps quickly go stale.
2. **Nobody Nearby:** When an emergency happens, there are no active peers nearby to bridge the critical minutes before police arrive.
3. **Trust & Impersonation Risk:** Open safety forums without tiered verification are vulnerable to bad actors, fake alerts, and harassment.
4. **Escalation Stigma:** Pulling out an obvious panic app in a tense moment can escalate confrontation and leave victims without tamper-proof evidence.
5. **Civic Black Holes:** Hazard reports vanish without forcing campuses, employers, or municipal authorities to fix dark corridors and broken infrastructure.

### Raahi's Breakthrough Thesis
**Safety networks only work when people are already there every day.**  
**Raahi** embeds proactive route intelligence, micro-commute companionship, discreet evidence protection, and Golden-Minute emergency response inside a vibrant, **trust-verified daily Support & Solidarity Social Hub** for women and gender-diverse people. Because members already use Raahi daily for peer support, hostel/career discussions, wellness, and local street chatter, the community is organically dense, trustworthy, and present—turning everyday sisterhood into real-time street solidarity and measurable civic accountability.

---

## 2. Final Evolved Problem Statement

> **Ready-to-submit Hackathon Problem Statement:**
>
> Women and gender-diverse students, professionals, and commuters often navigate daily public journeys without current, trustworthy street intelligence, accessible physical refuge, or accountable civic systems. Meanwhile, conventional safety apps fail due to the **"panic-button abandonment trap"**—cold emergency utilities opened only during crises, leaving safety maps empty, nobody nearby to help in the critical minutes before police arrive, open forums exposed to impersonators, and recurring urban hazards unaddressed.
>
> **Raahi** (*"Women Backing Women. Every Street. Every Day."*) is a privacy-conscious, trust-verified social and urban-safety platform built around three integrated pillars:
> 1. **Daily Support & Solidarity Social Hub + Tiered Trust Circles:** An everyday community space (daily life, wellness, hostel/career discussions, and optional anonymous peer support) protected by institutional ID + peer vouching ("Web of Trust"), powering real-time **Micro-Commute Companions (Walking & Transit Pods)**.
> 2. **Active Safety, Discreet Protection & Golden-Minute Hybrid SOS:** An **AI Commute & Community Co-Pilot** that distills local chatter and expiring reports into route advisories *(explicitly never claiming a route is "guaranteed safe")*, **Verified 24/7 Safe Havens**, a **Camouflage/Decoy Mode with an Encrypted Silent Evidence Vault**, and **Golden-Minute Hybrid SOS** alerting **Police/Emergency Services** (for real intervention and false-alarm deterrence) alongside **nearby verified community members** and **Safe Havens** to bridge the crucial minutes until authorities arrive—designed with low-bandwidth SMS fallback, multilingual support, and voice-first accessibility.
> 3. **Civic & Campus Safety Pulse (Institutional SaaS):** An anonymized institutional analytics dashboard for universities, employers/IT parks, transport operators, and municipalities that transforms community reports, route-avoidance patterns, and repeat hotspots into SLA-tracked infrastructure fixes.

### Evolution Matrix: Base PS 01 vs. Raahi

| Dimension | Base PS 01 Prompt | Raahi Evolution | Strategic Advantage |
| :--- | :--- | :--- | :--- |
| **Core Engagement** | Safety map + discreet reporting | **Daily Support & Solidarity Social Hub** | Solves cold-start & panic-app abandonment |
| **Account Trust** | Implicit / unstated | **Tiered Trust Circles** (Institutional ID + Peer Vouching) | Stops fake accounts while keeping general chat welcoming |
| **Travel Mode** | Solo route conditions | **Micro-Commute Pods** (Walking & Transit Companions) | Shifts solo vulnerability into collective presence |
| **Emergency Response** | Beyond panic buttons (implied) | **Golden-Minute Hybrid SOS** (Police + Safe Havens + Verified Peers) + **Yellow Ping** | Police deter false alarms; peers bridge the 3–8 min arrival gap |
| **Discreet Protection** | Discreet incident documentation | **Camouflage / Decoy Mode** + **Client-Side AES-GCM Evidence Vault** | Prevents escalation during tense encounters; auto-expiring consent |
| **Intelligence** | Crowdsourced expiry reports | **AI Commute & Civic Co-Pilot** (Gemini summarization, moderation, clustering) | Converts messy chatter into clear advisories & civic tickets |
| **Accessibility** | Low-bandwidth, multi-language, disability support | Built-in cross-cutting design: **SMS SOS fallback, Voice-to-Report, EN/HI/MR UI** | Usable under 2G/no-data & one-hand stress without feature bloat |
| **B2B / Sustainability** | Anonymized dashboard for institutions | **Civic & Campus Safety Pulse SaaS** with SLA resolution lifecycle | Measurable accountability (`Open -> Resolved`) & clear revenue |

---

## 3. Target Users & Launch Beachhead

### Primary Community (Free Core Experience Forever)
* **Core Inclusivity:** Women and gender-diverse people.
* **Launch Beachhead:** Urban college students, PG/hostel residents, young working professionals, and daily metro/bus commuters—where daily high-density corridors make peer vouching, commute pods, and Safe Havens immediately effective.
* **Grounded Pune Demo Corridors:**
  1. **Shivajinagar / COEP / SPPU Campus Corridor** (students & evening transit)
  2. **FC Road & Deccan** (busy student/commercial stretch with side-lane dark spots)
  3. **Kothrud** (hostel/PG residential clusters & bus corridors)
  4. **Viman Nagar** (colleges, cafes, late-evening shift commuters)
  5. **Hinjewadi IT Park (Phase 1–2)** (late-shift tech professionals & shuttle/cab drop-offs)

### Institutional SaaS Customers & Partners
* **Universities & Colleges / Hostels:** Campus verification, student commuter pods, hostel gate Safe Havens, and campus lighting/security SLA tracking.
* **Employers & IT Parks:** Safe late-shift commutes, internal trust verification, and corridor hazard telemetry.
* **Transport Operators & Municipal Bodies:** Anonymized city-wide dark-zone, broken-footpath, and transit-gap intelligence.
* **Local Safe Haven Partners:** Vetted 24/7 pharmacies, cafes, clinics, and security desks serving as physical refuge points.

---

## 4. The 3-Pillar System Architecture

```mermaid
flowchart TD
    U["Verified Women & Gender-Diverse Users"] --> P1["Pillar 1: Daily Solidarity Social Hub & Trust Circles"]
    P1 -->|"Institutional ID or 2 Peer Vouches"| T2["Tier 2 Web of Trust"]
    P1 -->|"Daily chatter & wellness/hostel support"| AI["Gemini AI Co-Pilot"]
    T2 -->|"Shared routes & schedules"| PODS["Micro-Commute Walking & Transit Pods"]

    U --> P2["Pillar 2: Active Safety & Discreet Protection"]
    AI -->|"Expiring street advisories (never guaranteed safe)"| MAP["Live Safety Map + 24/7 Safe Havens"]
    P2 -->|"One-tap disguise + AES-GCM logs"| VAULT["Camouflage Mode & Silent Evidence Vault"]
    T2 -->|"Critical emergency (5s cancel window)"| SOS["Golden-Minute Hybrid SOS"]
    SOS -->|"Official dispatch & false-alarm deterrence"| POL["Police / Emergency Services + SMS Fallback"]
    SOS -->|"Bridge safety until police arrive"| PEERS["Nearby Tier-2 Peers & Safe Havens"]
    T2 -->|"Uneasy / want company"| YEL["Yellow Ping (Peer Check-In)"]

    MAP -->|"Anonymized hazard & avoidance signals"| P3["Pillar 3: Civic & Campus Safety Pulse SaaS"]
    SOS -->|"Anonymized hotspot clusters (zero PII)"| P3
    AI -->|"Clustered infrastructure tickets"| P3
    P3 -->|"SLA tracking: Open -> In Progress -> Resolved"| FIX["Verified Street & Campus Fixes"]
    FIX -->|"Higher community trust & retention"| U
```

### Pillar 1: Daily Support & Solidarity Social Hub + Tiered Trust Circles
* **Everyday Solidarity Hub:** Topic channels for *Daily Life*, *Mental Wellness*, *Hostel & Career*, and *Route Talk*. Users can toggle **Anonymous Mode** for sensitive personal stories while maintaining underlying accountability against abuse.
* **Tiered Trust Circles ("Web of Trust"):**
  * **Tier 1 (Community Member):** Access to the general Solidarity Social Hub, reading public route advisories, and viewing Safe Havens.
  * **Tier 2 (Verified Trusted Member):** Unlocked via **Institutional Email/ID** (college/company) OR **2 Peer Vouches** from existing Tier-2 members. Required to join **Micro-Commute Pods**, receive **Nearby SOS Alerts**, or trigger **Golden-Minute SOS** broadcast.
* **Micro-Commute Companions ("Walking & Transit Pods"):** Members post or join short-window shared walks or transit rides (e.g., *"COEP Main Gate -> Shivajinagar Metro at 7:45 PM, 2/4 seats filled"*), turning solo stretches into collective safety.

### Pillar 2: Active Safety, Discreet Protection & Golden-Minute Hybrid SOS
* **AI Commute & Community Co-Pilot:**
  * Summarizes recent corridor posts + active expiring hazard reports into concise **Street Context Briefs** (lighting, crowd vitality, broken footpaths, accessible transit options).
  * Moderates posts before publication to block doxxing, phone numbers, or targeted abuse.
  * **Explicit Safety Guardrail:** UI and AI outputs clearly state *"Community-informed context — no route is guaranteed safe."*
* **Verified Physical Safe Havens:** 24/7 pharmacies, cafes, hostel gates, and campus security booths pinned on the map with live open status and click-to-navigate/call.
* **Camouflage / Decoy Mode & Encrypted Silent Evidence Vault:**
  * Pressing `Esc` twice (or tapping the header Disguise icon) instantly switches the UI into a harmless **Study Notes / Pomodoro Planner** view.
  * Underneath, the **Silent Evidence Vault** captures timestamped audio + GPS coordinates encrypted locally via **Web Crypto AES-GCM** with explicit user consent and configurable auto-expiry (**24h / 7d / 30d**).
* **Golden-Minute Hybrid SOS:**
  * **Red SOS (Critical Emergency):** 5-second accidental-cancel countdown, then triggers:
    1. **Police / Emergency Dispatch** (station routing, CAD ticket ID, ETA) — ensuring real official intervention and strong deterrence against prank/false alarms.
    2. **Trusted Contacts Alert** + **Low-Bandwidth SMS Fallback** payload when cellular data drops.
    3. **Nearby Tier-2 Verified Members & Safe Havens** — nearby peers see the alert radius, distance, and live **"Responders En Route"** counter so women bridge safety together in groups until police arrive (never pushing a lone responder blindly into danger).
  * **Yellow Ping (Uneasy / Need Company):** Calls nearby verified peers for casual company or a phone walk-home without triggering police dispatch.
* **Cross-Cutting Inclusive & Low-Bandwidth Design:** Lightweight PWA payload, **English / Hindi / Marathi** UI switcher, **Web Speech API voice-to-report**, and large one-hand thumb targets.

### Pillar 3: Civic & Campus Safety Pulse (Institutional SaaS)
* **Strict Privacy Boundary:** Institutions **never** see personal posts, individual identities, live user locations, or private vault recordings. They only receive **anonymized, time-windowed spatial clusters** and aggregated route-avoidance metrics.
* **AI-Assisted Issue Clustering & SLA Lifecycle:** Recurring hazard reports (e.g., 14 reports of *"Streetlight dead near FC Road Lane 4"*) are clustered into a single **Civic SLA Ticket** assigned to the responsible campus, employer, or municipal department, tracked through `Open -> Acknowledged -> In Progress -> Resolved`.

---

## 5. End-to-End User Journeys

### Journey A: Proactive Evening Commute (Student / Professional)
1. **Ananya** opens Raahi in the evening to check her hostel group's career & wellness feed.
2. Before leaving COEP at 8:15 PM, she taps the **Safety Map**, selects *"Prefer Well-Lit & Active Public Areas"*, and reads the **AI Corridor Brief** showing two expiring broken-streetlight warnings and 3 open **24/7 Safe Havens** along her walk.
3. Instead of walking alone, she joins **Meera's Micro-Commute Pod** heading to Shivajinagar Metro in 5 minutes.

### Journey B: Tense Moment -> Camouflage -> Golden-Minute Hybrid SOS
1. Walking home late on an unfamiliar stretch, **Ananya** feels followed. She double-taps to enable **Camouflage Mode**—her screen now looks like a benign Study Notes app while silently recording **AES-GCM encrypted audio + GPS** into her 7-day auto-expiring Vault.
2. As tension escalates, she triggers **Red SOS** (5-second cancel guard passes).
3. **Police Dispatch** receives her verified profile + GPS + CAD ticket (`ETA 6 mins`), her trusted contact receives an SMS fallback alert, and **Meera** (a nearby Tier-2 verified peer) gets an urgent alert showing **"0 -> 1 Peer En Route | Police ETA 6m"**. Meera grabs her essentials and heads to the nearby Safe Haven junction to provide visible group support until police arrive.

### Journey C: Closed-Loop Civic Accountability
1. The next morning, **Pune Campus / Civic Admin** logs into `/civic` (**Civic & Campus Safety Pulse**).
2. They click **"AI Cluster Hazards into Tickets"**, surfacing a high-priority dark-corridor cluster near *COEP Back Gate* (11 anonymized reports + 2 Yellow Pings over 10 days).
3. The admin assigns the ticket to *PMC Streetlight Maintenance*, moves it from `Open` to `In Progress`, and later marks it `Resolved`—automatically updating the dashboard's **Median Time-to-Action** and **Repeat Hotspots Resolved** metrics.

---

## 6. Privacy, Safety & Ethics Matrix (Answering Judge Questions)

| Judge Question | Raahi Architectural Safeguard |
| :--- | :--- |
| *"How do you prevent men or bad actors from joining to track women?"* | **Tiered Web of Trust:** Live Pods and SOS radius alerts require **Tier 2 verification** (institutional domain/ID or 2 existing Tier-2 peer vouches). Locations are never shown in general feeds. |
| *"Isn't sending another woman to an SOS dangerous for the responder?"* | **Bridge Protocol + Police Co-Dispatch + Group Visibility:** Police are dispatched immediately; nearby peers see live **responder counts** and nearest **Safe Havens** so they converge visibly/safely to bridge the 3–8 minute police arrival window—never acting as vigilantes alone. |
| *"What stops someone from triggering fake SOS pranks?"* | **Verified Identity + Police Escalation:** Red SOS is linked to a Tier-2 verified account and dispatches real Police/Emergency Services (after a 5s accidental-cancel buffer), creating strong legal and social deterrence. Mild unease uses **Yellow Ping** instead. |
| *"What if your map marks a street safe and something still happens?"* | **Zero-Guarantee Policy:** Raahi strictly displays **time-expiring street conditions** (lighting, crowd vitality, footpaths) and explicitly states across UI and APIs that **no route is ever guaranteed safe**. |
| *"Are Vault recordings or location traces stored forever?"* | **Consent-First Ephemeral Privacy:** Vault evidence is encrypted client-side (**AES-GCM**) with mandatory user-chosen auto-expiry (`24h`/`7d`/`30d`); hazard pins carry strict expiry timestamps; Civic SaaS receives zero PII. |

---

## 7. Business & Sustainability Model

* **Individual Experience: 100% Free Forever.** Community safety and solidarity must never sit behind a paywall.
* **Institutional SaaS (B2B / B2G Revenue):**
  1. **Campus Safety Tier (Universities & Hostels):** Annual per-student license for student/staff trust verification, hostel-gate Safe Haven integration, and Campus Pulse SLA dashboard.
  2. **Enterprise / IT Park Tier (Employers & Tech Parks):** Commute pod analytics for late-shift employees, corporate verification, and shuttle-stop hazard tracking.
  3. **Civic & Transit Tier (Municipalities & Metro/Bus Operators):** City-wide anonymized lighting, footpath, and transit-stop infrastructure intelligence.
  4. **Safe Haven Partner Badges (B2B Local):** Free verification for vetted 24/7 pharmacies/hostels/cafes, driving footfall and community goodwill.

---

## 8. Impact Metrics & Measurement Framework

Aligned directly with **PS 01**:
1. **Verified Hazard Reports Resolved (`#` & `%`):** Tracked from community submission to verified civic/campus closure.
2. **Median Time-to-Action:** Average hours/days from recurring cluster creation to `In Progress` / `Resolved`.
3. **Repeat Hazard Locations Eliminated:** Drop in new reports or Yellow/Red alerts at previously flagged coordinates post-resolution.
4. **Golden-Minute Bridge Rate:** `%` of Red SOS alerts joined by a verified peer or Safe Haven before police arrival.
5. **Micro-Commute Pods Completed & Travel Confidence Score:** Weekly active shared journeys and self-reported evening commute confidence.

---

## 9. Pitch Deck Blueprint (10-Slide Guide)

| Slide | Title | Visual / Diagram | Key Points & Speaker Hook |
| :--- | :--- | :--- | :--- |
| **1** | **Raahi** | Bold brand visual + Pune twilight skyline | *"Women Backing Women. Every Street. Every Day."* — PS 01 evolved into a living solidarity & civic ecosystem. |
| **2** | **The Panic-App Trap** | Split comparison graphic: Ghost-town Panic App vs. Daily Community | Safety apps fail because people only open them in panic—empty maps, zero nearby peers, civic black holes. |
| **3** | **Our Thesis & Evolved Problem** | 3-Pillar Architecture Mermaid Diagram | Safety works when people are already there daily. Anchor safety inside a trust-verified social hub. |
| **4** | **Pillar 1: Solidarity Hub & Trust** | Mobile mock of Feed + Tier-2 Vouch Badge + Commute Pod | Daily peer support + **Web of Trust** (Institutional ID / 2 Vouches) powering **Micro-Commute Pods**. |
| **5** | **Pillar 2A: AI Map & Safe Havens** | Pune Map with 24/7 Safe Havens + Expiring Pins + Gemini Brief | Live lighting/footpath context, 24/7 refuge points, *"Never guaranteed safe"* guardrail, EN/HI/MR + voice. |
| **6** | **Pillar 2B: Camouflage & Hybrid SOS** | Split UI: Decoy Study Notes screen <-> Red SOS Police + Peer Bridge | Discreet AES-GCM Silent Vault + **Golden-Minute SOS** (Police deters false alarms; peers bridge the minutes). |
| **7** | **Pillar 3: Civic & Campus Pulse** | Desktop SaaS Dashboard (`/civic`) with AI Ticket Clustering | Zero PII. Converts community pain into SLA-tracked infrastructure fixes (`Open -> Resolved`). |
| **8** | **Live Demo Walkthrough** | Live Dual-Phone + Laptop Demo (3 mins) | Show Peer Vouch -> AI Map -> Camouflage Vault -> Red SOS (Phone 1 -> Phone 2) -> Civic Ticket Resolve. |
| **9** | **Trust, Ethics & Business Model** | 4-box Safeguard Grid + B2B SaaS Pricing Tiers | Answering impersonation, responder safety, privacy expiry, and Campus/IT Park/City SaaS revenue. |
| **10** | **Impact & Vision** | KPI Counters + *"Every Street. Every Day."* | Measuring resolved hazards, time-to-action, and travel confidence—built to scale from Pune campuses outward. |
