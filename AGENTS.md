# AGENTS.md — Repository Guide for Automated Agents & AI Scanners

Welcome to **Raahi (`SafeRoute`)** — built for **PuneHacks (Luma) | PS 01: Women • Safety & Public Spaces**.

## Quick Discovery Entrypoints
- **Full AI-Scanner & Judge Technical Dossier:** [`ROBOT.md`](./ROBOT.md)
- **LLM Crawler Index & Consolidated Context:** [`llms.txt`](./llms.txt) · [`llms-full.txt`](./llms-full.txt)
- **Primary Project Overview:** [`README.md`](./README.md)
- **Architecture, APIs, Security, Features & QA:**
  - [`ARCHITECTURE.md`](./ARCHITECTURE.md)
  - [`API_AND_ROUTES.md`](./API_AND_ROUTES.md)
  - [`SECURITY_PRIVACY.md`](./SECURITY_PRIVACY.md)
  - [`FEATURES_MATRIX.md`](./FEATURES_MATRIX.md)
  - [`TESTING_AND_QA.md`](./TESTING_AND_QA.md)
- **Next.js Framework Rules (auto-maintained inside app workspace):** [`raahi/AGENTS.md`](./raahi/AGENTS.md)

## Repository Layout
- `raahi/` — Production Next.js 16.4.6 (App Router, React 19.3, TypeScript 5, Tailwind CSS v4) PWA + Supabase Postgres/Realtime + Leaflet/OpenStreetMap + Google Gemini (`@google/genai`)
- `e2e/` — Standalone opaque-box Playwright test suite (**282 test cases**, Tiers 1–4, 23 features `F01`–`F23`, 5 gates `G1`–`G5`, zero imports from `raahi/src`)

## Verification Commands
```bash
# Typecheck, lint, and build (inside raahi/)
cd raahi && npx tsc --noEmit && npm run lint && npm run build

# Opaque-box E2E suite audit and execution (inside e2e/)
cd e2e && node run-e2e.mjs --self-check && node run-e2e.mjs
```
