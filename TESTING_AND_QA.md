# Raahi Testing, QA & Verification Guide

> Documents the **282-case opaque-box Playwright E2E suite** (`e2e/`), static analysis gates, and directly observed test outputs.

---

## 1. Opaque-Box E2E Suite Architecture (`e2e/`)

Raahi is verified by an independent, standalone Playwright verification suite in [`e2e/`](./e2e) designed under strict opaque-box rules:
- **Zero Source Coupling:** `e2e/` is prohibited from importing anything inside `raahi/src` (verified automatically by `checkZeroRaahiSrcImports()` during `--self-check`).
- **Real Browser & Multi-Tab Sync:** Tests launch headless Chromium/Chrome/Edge with injected Pune geolocation, mocked Speech Recognition where needed, multi-tab `BroadcastChannel` contexts for live SOS/Pod synchronization, and console/page error diagnostics (`diag.assertClean()`).

### Test Distribution (282 Total Cases)
| Tier | File | Count | Scope |
| :---: | :--- | :---: | :--- |
| **Tier 1** | [`e2e/tests/tier1-feature.mjs`](e2e/tests/tier1-feature.mjs) | **120** | Happy-path functional validation across all 23 features (`F01`–`F23`, >= 5 cases/feature) |
| **Tier 2** | [`e2e/tests/tier2-boundary.mjs`](e2e/tests/tier2-boundary.mjs) | **120** | Boundary conditions, negative validation, expired hazard filtering, Tier-1 gating, PII blocks (`F01`–`F23`, >= 5 cases/feature) |
| **Tier 3** | [`e2e/tests/tier3-pairwise.mjs`](e2e/tests/tier3-pairwise.mjs) | **28** | Cross-feature pairwise & multi-tab interactions (e.g., Vouch→Pod Unlock, SOS→Peer Bridge, Hazard→AI Cluster) |
| **Tier 4** | [`e2e/tests/tier4-scenarios.mjs`](e2e/tests/tier4-scenarios.mjs) | **14** | Full multi-persona end-to-end journeys (Proactive Evening Commute, Vault + Camouflage + Hybrid SOS, Civic SLA Resolution) |

### Verification Gates (`G1`–`G5`)
Every test maps to one or more structural gates (`G1`–`G5`) audited by [`e2e/lib/registry.mjs`](e2e/lib/registry.mjs).

---

## 2. Running Verification Commands

### Application Type-Check, Lint & Production Build (inside `raahi/`)
```bash
cd raahi
npx tsc --noEmit
npm run lint
npm run build
```

### E2E Self-Check & Execution (inside `e2e/`)
```bash
cd e2e
npm install

# Audit test registry, zero-src imports, browser binary & headless crypto/BroadcastChannel smoke test
node run-e2e.mjs --self-check

# Run full 282-case suite (auto-starts or targets live Next.js server)
node run-e2e.mjs

# Filtered runs
node run-e2e.mjs --tier=1
node run-e2e.mjs --tier=4
node run-e2e.mjs --feature=F20
node run-e2e.mjs --gate=G4
node run-e2e.mjs --base-url=https://raahi-theta-five.vercel.app --json --report=e2e-report.json
```

---

## 3. Observed Verification Results (Current Repository Tree)

The following checks were executed directly in this workspace and observed passing:

1. **TypeScript Type Check (`cd raahi && npx tsc --noEmit`):**
   - Result: **PASS** (exit code `0`, zero type errors).
2. **ESLint (`cd raahi && npm run lint`):**
   - Result: **PASS** (exit code `0`).
3. **E2E Harness Self-Check (`cd e2e && node run-e2e.mjs --self-check`):**
   - Result: **PASS** (exit code `0`):
     - `registry_audit`: `282 cases (T1:120, T2:120, T3:28, T4:14), 23/23 features, 5/5 gates`
     - `opaque_box_imports`: `12 .mjs files checked, 0 raahi/src violations`
     - `browser_executable`: `chrome` detected
     - `headless_chrome_fixture_smoke`: DOM, `BroadcastChannel` + `localStorage`, Web Crypto `AES-GCM` 256-bit roundtrip, Geolocation (`18.5293,73.8565`), and natural headless microphone rejection verified cleanly.
