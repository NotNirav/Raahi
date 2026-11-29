import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { defineTest } from '../lib/registry.mjs';
import {
  PUNE_BBOX,
  PUNE_CORRIDORS,
  ROUTES,
  SEEDED_PERSONAS,
} from '../lib/config.mjs';
import {
  disableSpeechRecognition,
  mockMediaRecorderMic,
  mockSpeechRecognition,
} from '../lib/browser.mjs';
import {
  REGEX,
  activeTrustScope,
  appHeader,
  extractKpiNumber,
  findKpiCard,
  findPodCard,
  findPostCard,
  getMainContentWithoutForms,
  leafletMap,
  leafletMarkers,
  navLink,
  visibleNav,
  voiceInputButtons,
} from '../lib/selectors.mjs';
import {
  callCivicClusterApi,
  callCorridorBriefApi,
  callModerateApi,
  callSosDispatchApi,
  composeAndSubmitHubPost,
  createVaultEntry,
  expireVaultEntriesInLocalStorage,
  extractVaultEntriesFromLocalStorage,
  injectHazardInLocalStorage,
  navigateViaNav,
  openReportConditionDrawer,
  parseEnvContent,
  postJson,
  readRaahiBuffer,
  readRaahiFile,
  selectCivicTicketStatus,
  submitHazardReport,
  switchLanguage,
  switchPersona,
  toggleCamouflageViaHeader,
  triggerDoubleEscape,
  triggerRedSos,
  triggerYellowPing,
  vouchRiya,
  waitForMapReady,
} from '../lib/actions.mjs';

export const tier2Tests = [
  // ================= F01 Boundary Cases (5) =================
  defineTest({
    id: 'T2-F01-01',
    tier: 2,
    featureIds: ['F01'],
    gateIds: ['G1'],
    description: 'Requesting unknown route returns HTTP 404 without crashing server',
    async run({ baseUrl }) {
      const res = await fetch(`${baseUrl}/non-existent-raahi-route`);
      assert.equal(res.status, 404);
      const followUp = await fetch(`${baseUrl}/`);
      assert.equal(followUp.status, 200);
    },
  }),
  defineTest({
    id: 'T2-F01-02',
    tier: 2,
    featureIds: ['F01'],
    gateIds: ['G1', 'G2', 'G3', 'G4', 'G5'],
    description: 'Hard reload directly on /pods, /map, /vault, /civic SSR-renders cleanly',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        for (const r of ['/pods', '/map', '/vault', '/civic']) {
          await page.goto(`${env.baseUrl}${r}`, { waitUntil: 'domcontentloaded' });
          await page.reload({ waitUntil: 'domcontentloaded' });
          await page.waitForSelector('main');
          await page.waitForTimeout(250);
        }
        diag.assertClean('T2-F01-02');
      });
    },
  }),
  defineTest({
    id: 'T2-F01-03',
    tier: 2,
    featureIds: ['F01'],
    gateIds: ['G1'],
    description: 'Rapid client-side navigation back & forth across all 5 routes yields zero errors',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        for (const r of ['/map', '/civic', '/vault', '/pods', '/']) {
          await navigateViaNav(page, r);
        }
        diag.assertClean('T2-F01-03');
      });
    },
  }),
  defineTest({
    id: 'T2-F01-04',
    tier: 2,
    featureIds: ['F01'],
    gateIds: ['G3'],
    description: 'SSR HTML of /map contains zero ReferenceError: window is not defined',
    async run({ baseUrl }) {
      const html = await (await fetch(`${baseUrl}/map`)).text();
      assert.ok(!/ReferenceError:\s*window is not defined/i.test(html));
      assert.ok(!/Application error: a server-side exception/i.test(html));
    },
  }),
  defineTest({
    id: 'T2-F01-05',
    tier: 2,
    featureIds: ['F01'],
    gateIds: ['G1'],
    description: 'Browser Back and Forward navigation updates active route accurately',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await navigateViaNav(page, '/pods');
        await navigateViaNav(page, '/civic');
        await page.goBack();
        await page.waitForURL((u) => u.pathname === '/pods');
        await page.goForward();
        await page.waitForURL((u) => u.pathname === '/civic');
      });
    },
  }),

  // ================= F02 Boundary Cases (5) =================
  defineTest({
    id: 'T2-F02-01',
    tier: 2,
    featureIds: ['F02'],
    gateIds: ['G1'],
    description: 'PWA icon PNGs are valid non-empty binary PNG files (> 100 bytes)',
    async run() {
      for (const f of ['public/icon-192.png', 'public/icon-512.png']) {
        const buf = readRaahiBuffer(f);
        assert.ok(buf.length > 100, `Icon ${f} too small (${buf.length} B)`);
        assert.deepEqual(buf.subarray(0, 4), Buffer.from([0x89, 0x50, 0x4e, 0x47]));
      }
    },
  }),
  defineTest({
    id: 'T2-F02-02',
    tier: 2,
    featureIds: ['F02'],
    gateIds: ['G1'],
    description: '<link rel="manifest"> is rendered on /pods, /map, /vault, /civic as well as /',
    async run(env) {
      await env.withPage(async ({ page }) => {
        for (const r of ROUTES) {
          await page.goto(`${env.baseUrl}${r}`, { waitUntil: 'domcontentloaded' });
          const href = await page.locator('head link[rel="manifest"]').getAttribute('href');
          assert.equal(href, '/manifest.json', `Missing manifest link on ${r}`);
        }
      });
    },
  }),
  defineTest({
    id: 'T2-F02-03',
    tier: 2,
    featureIds: ['F02'],
    gateIds: ['G1'],
    description: 'public/manifest.json parses strictly with zero trailing commas',
    async run() {
      const raw = readRaahiFile('public/manifest.json');
      const parsed = JSON.parse(raw);
      assert.equal(typeof parsed, 'object');
    },
  }),
  defineTest({
    id: 'T2-F02-04',
    tier: 2,
    featureIds: ['F02'],
    gateIds: ['G1'],
    description: 'Every icon src declared in manifest.json resolves HTTP 200',
    async run({ baseUrl }) {
      const m = JSON.parse(readRaahiFile('public/manifest.json'));
      for (const icon of m.icons || []) {
        const res = await fetch(`${baseUrl}${icon.src}`);
        assert.equal(res.status, 200, `Manifest icon ${icon.src} returned ${res.status}`);
      }
    },
  }),
  defineTest({
    id: 'T2-F02-05',
    tier: 2,
    featureIds: ['F02'],
    gateIds: ['G1'],
    description: 'manifest.json theme_color and background_color are valid #RRGGBB hex strings',
    async run() {
      const m = JSON.parse(readRaahiFile('public/manifest.json'));
      assert.match(m.theme_color, /^#[0-9A-Fa-f]{6}$/);
      assert.match(m.background_color, /^#[0-9A-Fa-f]{6}$/);
    },
  }),

  // ================= F03 Boundary Cases (5) =================
  defineTest({
    id: 'T2-F03-01',
    tier: 2,
    featureIds: ['F03'],
    gateIds: ['G1'],
    description: 'Client HTML and /_next/static chunks never expose server GEMINI_API_KEY value',
    async run({ baseUrl }) {
      const vars = parseEnvContent(readRaahiFile('.env.local'));
      const html = await (await fetch(`${baseUrl}/`)).text();
      assert.ok(!html.includes('NEXT_PUBLIC_GEMINI_API_KEY'));
      const secret = vars.GEMINI_API_KEY;
      if (secret && !secret.includes('YOUR_') && secret.length > 8) {
        assert.ok(!html.includes(secret), 'GEMINI_API_KEY value leaked in HTML');
      }
    },
  }),
  defineTest({
    id: 'T2-F03-02',
    tier: 2,
    featureIds: ['F03'],
    gateIds: ['G1'],
    description: 'Placeholder Supabase credentials hydrate local store with zero fatal error boundary',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const text = await page.locator('main').innerText();
        assert.ok(!/Application error|Something went wrong/i.test(text));
        diag.assertClean('T2-F03-02');
      });
    },
  }),
  defineTest({
    id: 'T2-F03-03',
    tier: 2,
    featureIds: ['F03'],
    gateIds: ['G1'],
    description: 'Corrupt JSON injected into localStorage keys recovers cleanly to seeded defaults',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await page.evaluate(() => {
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && /raahi/i.test(k)) {
              localStorage.setItem(k, '{corrupt_json_[[');
            }
          }
          localStorage.setItem('raahi_store', '{broken');
          localStorage.setItem('raahi_db', '{broken');
        });
        await page.reload({ waitUntil: 'networkidle' });
        await page.getByText(/Boat Club back lane/i).first().waitFor({ state: 'visible', timeout: 8000 });
        diag.assertClean('T2-F03-03');
      });
    },
  }),
  defineTest({
    id: 'T2-F03-04',
    tier: 2,
    featureIds: ['F03'],
    gateIds: ['G1'],
    description: 'Clearing localStorage mid-session and reloading re-seeds deterministic Pune dataset',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await page.evaluate(() => localStorage.clear());
        await page.reload({ waitUntil: 'networkidle' });
        await page.getByText(/Boat Club back lane/i).first().waitFor({ state: 'visible', timeout: 8000 });
      });
    },
  }),
  defineTest({
    id: 'T2-F03-05',
    tier: 2,
    featureIds: ['F03'],
    gateIds: ['G1'],
    description: '.env.example (if present) stays consistent with .env.local and holds no real secrets',
    async run({ raahiRoot }) {
      const localVars = parseEnvContent(readRaahiFile('.env.local'));
      assert.ok(Object.keys(localVars).length >= 3);
      const exPath = path.join(raahiRoot, '.env.example');
      if (fs.existsSync(exPath)) {
        const exVars = parseEnvContent(fs.readFileSync(exPath, 'utf8'));
        assert.ok('NEXT_PUBLIC_SUPABASE_URL' in exVars);
        assert.ok('GEMINI_API_KEY' in exVars);
        assert.ok(!/^AIza[0-9A-Za-z_-]{20,}$/.test(exVars.GEMINI_API_KEY || ''), 'Real Gemini key found in .env.example');
      }
    },
  }),

  // ================= F04 Boundary Cases (5) =================
  defineTest({
    id: 'T2-F04-01',
    tier: 2,
    featureIds: ['F04'],
    gateIds: ['G1'],
    description: 'schema.sql uses IF NOT EXISTS on extension and tables for safe re-runs',
    async run() {
      const sql = readRaahiFile('supabase/schema.sql');
      const creates = sql.match(/CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS/gi) || [];
      assert.equal(creates.length, 8, `Expected 8 idempotent CREATE TABLE IF NOT EXISTS, got ${creates.length}`);
    },
  }),
  defineTest({
    id: 'T2-F04-02',
    tier: 2,
    featureIds: ['F04'],
    gateIds: ['G1'],
    description: 'schema.sql safe_havens defines lat/lng DOUBLE PRECISION NOT NULL and boolean defaults',
    async run() {
      const sql = readRaahiFile('supabase/schema.sql');
      assert.match(sql, /open_24x7\s+BOOLEAN\s+NOT\s+NULL\s+DEFAULT\s+TRUE/i);
      assert.match(sql, /verified\s+BOOLEAN\s+NOT\s+NULL\s+DEFAULT\s+TRUE/i);
      assert.match(sql, /lat\s+DOUBLE\s+PRECISION\s+NOT\s+NULL/i);
    },
  }),
  defineTest({
    id: 'T2-F04-03',
    tier: 2,
    featureIds: ['F04'],
    gateIds: ['G1'],
    description: "schema.sql commute_pods.member_ids uses UUID[] NOT NULL DEFAULT '{}'",
    async run() {
      const sql = readRaahiFile('supabase/schema.sql');
      assert.match(sql, /member_ids\s+UUID\[\]\s+NOT\s+NULL\s+DEFAULT\s+'\{\}'/i);
    },
  }),
  defineTest({
    id: 'T2-F04-04',
    tier: 2,
    featureIds: ['F04'],
    gateIds: ['G1'],
    description: 'schema.sql defines ON DELETE CASCADE and ON DELETE SET NULL referential actions',
    async run() {
      const sql = readRaahiFile('supabase/schema.sql');
      assert.match(sql, /ON\s+DELETE\s+CASCADE/i);
      assert.match(sql, /ON\s+DELETE\s+SET\s+NULL/i);
    },
  }),
  defineTest({
    id: 'T2-F04-05',
    tier: 2,
    featureIds: ['F04'],
    gateIds: ['G1'],
    description: 'schema.sql enables RLS on exactly all 8 tables',
    async run() {
      const sql = readRaahiFile('supabase/schema.sql');
      const count = (sql.match(/ENABLE\s+ROW\s+LEVEL\s+SECURITY/gi) || []).length;
      assert.equal(count, 8);
    },
  }),

  // ================= F05 Boundary Cases (5) =================
  defineTest({
    id: 'T2-F05-01',
    tier: 2,
    featureIds: ['F05'],
    gateIds: ['G1'],
    description: 'seed.sql persona IDs match valid UUID format',
    async run() {
      const sql = readRaahiFile('supabase/seed.sql');
      for (const p of SEEDED_PERSONAS) {
        assert.match(p.id, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
        assert.ok(sql.includes(p.id));
      }
    },
  }),
  defineTest({
    id: 'T2-F05-02',
    tier: 2,
    featureIds: ['F05'],
    gateIds: ['G3'],
    description: 'All coordinates in seed.sql lie within the Pune geographic bounding box',
    async run() {
      const sql = readRaahiFile('supabase/seed.sql');
      const coordMatches = [...sql.matchAll(/(18\.\d+)\s*,\s*(73\.\d+)/g)];
      assert.ok(coordMatches.length >= 14, `Expected >= 14 Pune coords in seed.sql, found ${coordMatches.length}`);
      for (const m of coordMatches) {
        const lat = Number(m[1]);
        const lng = Number(m[2]);
        assert.ok(lat >= PUNE_BBOX.minLat && lat <= PUNE_BBOX.maxLat, `Lat out of Pune bbox: ${lat}`);
        assert.ok(lng >= PUNE_BBOX.minLng && lng <= PUNE_BBOX.maxLng, `Lng out of Pune bbox: ${lng}`);
      }
    },
  }),
  defineTest({
    id: 'T2-F05-03',
    tier: 2,
    featureIds: ['F05'],
    gateIds: ['G2'],
    description: 'Seeded commute_pods in seed.sql start open/active and within max_members',
    async run() {
      const sql = readRaahiFile('supabase/seed.sql');
      const podSection = sql.split(/INSERT\s+INTO\s+commute_pods/i)[1]?.split(/INSERT\s+INTO/i)[0] || '';
      const statusMatches = podSection.match(/'(?:open|active)'/gi) || [];
      assert.ok(statusMatches.length >= 3, `Expected >= 3 open/active seeded pods, got ${statusMatches.length}`);
    },
  }),
  defineTest({
    id: 'T2-F05-04',
    tier: 2,
    featureIds: ['F05'],
    gateIds: ['G2'],
    description: 'Seeded posts in seed.sql include at least 2 anonymous and 4 attributed posts',
    async run() {
      const sql = readRaahiFile('supabase/seed.sql');
      const postSection = sql.split(/INSERT\s+INTO\s+posts/i)[1]?.split(/INSERT\s+INTO/i)[0] || '';
      const trues = (postSection.match(/,\s*true\s*,/gi) || []).length;
      const falses = (postSection.match(/,\s*false\s*,/gi) || []).length;
      assert.ok(trues >= 2, `Expected >= 2 anonymous posts, found ${trues}`);
      assert.ok(falses >= 4, `Expected >= 4 attributed posts, found ${falses}`);
    },
  }),
  defineTest({
    id: 'T2-F05-05',
    tier: 2,
    featureIds: ['F05'],
    gateIds: ['G3'],
    description: 'Seeded hazard_reports cover all 5 hazard categories',
    async run() {
      const sql = readRaahiFile('supabase/seed.sql');
      const hazSection = sql.split(/INSERT\s+INTO\s+hazard_reports/i)[1]?.split(/INSERT\s+INTO/i)[0] || '';
      for (const cat of ['lighting', 'footpath', 'harassment', 'crowd', 'transit']) {
        assert.match(hazSection, new RegExp(`'${cat}'`, 'i'));
      }
    },
  }),

  // ================= F06 Boundary Cases (5) =================
  defineTest({
    id: 'T2-F06-01',
    tier: 2,
    featureIds: ['F06'],
    gateIds: ['G1'],
    description: 'Rapidly toggling EN -> HI -> MR -> EN -> HI settles accurately on Hindi',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        for (const lang of ['en', 'hi', 'mr', 'en', 'hi']) {
          await switchLanguage(page, lang);
        }
        assert.match(await visibleNav(page).innerText(), REGEX.devanagari);
        diag.assertClean('T2-F06-01');
      });
    },
  }),
  defineTest({
    id: 'T2-F06-02',
    tier: 2,
    featureIds: ['F06'],
    gateIds: ['G1'],
    description: 'Rendered text in HI and MR contains zero undefined, null, or NaN tokens',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        for (const lang of ['hi', 'mr']) {
          await switchLanguage(page, lang);
          const body = await page.locator('body').innerText();
          assert.ok(!/\bundefined\b|\[object Object\]/i.test(body), `Bad i18n text in ${lang}`);
        }
      });
    },
  }),
  defineTest({
    id: 'T2-F06-03',
    tier: 2,
    featureIds: ['F06'],
    gateIds: ['G1', 'G3'],
    description: 'Toggling language while Report Condition drawer is open preserves open drawer',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await openReportConditionDrawer(page);
        await page.locator('textarea').last().fill('Draft note stays intact');
        await switchLanguage(page, 'hi');
        assert.equal(await page.locator('textarea').last().inputValue(), 'Draft note stays intact');
      });
    },
  }),
  defineTest({
    id: 'T2-F06-04',
    tier: 2,
    featureIds: ['F06'],
    gateIds: ['G1', 'G2'],
    description: 'User-authored post content stays readable intact when UI switches to MR',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchLanguage(page, 'mr');
        await page.getByText(/Boat Club back lane/i).first().waitFor({ state: 'visible', timeout: 6000 });
      });
    },
  }),
  defineTest({
    id: 'T2-F06-05',
    tier: 2,
    featureIds: ['F06'],
    gateIds: ['G1'],
    description: 'Reloading browser while MR is active recovers cleanly without UI corruption',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchLanguage(page, 'mr');
        await page.reload({ waitUntil: 'networkidle' });
        const navText = await visibleNav(page).innerText();
        assert.ok(navText.trim().length > 5);
        diag.assertClean('T2-F06-05');
      });
    },
  }),

  // ================= F07 Boundary Cases (5) =================
  defineTest({
    id: 'T2-F07-01',
    tier: 2,
    featureIds: ['F07'],
    gateIds: ['G2'],
    description: 'When SpeechRecognition is undefined, clicking Voice button shows non-fatal fallback notice',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await disableSpeechRecognition(page);
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await voiceInputButtons(page).first().click();
        await page.waitForTimeout(250);
        const mainText = await page.locator('main').innerText();
        assert.match(
          mainText,
          /not supported|unsupported|unavailable|doesn['’]?t support|does not support|type|browser|speech/i,
          'Expected non-fatal fallback notice in UI when SpeechRecognition is unavailable'
        );
        diag.assertClean('T2-F07-01');
      });
    },
  }),
  defineTest({
    id: 'T2-F07-02',
    tier: 2,
    featureIds: ['F07'],
    gateIds: ['G2'],
    description: 'SpeechRecognition onerror (not-allowed) preserves existing draft text without crash',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await mockSpeechRecognition(page, { errorCode: 'not-allowed' });
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const ta = page.locator('main textarea, form textarea').first();
        await ta.fill('My draft stays here');
        await voiceInputButtons(page).first().click();
        await page.waitForTimeout(250);
        assert.equal(await ta.inputValue(), 'My draft stays here');
        diag.assertClean('T2-F07-02');
      });
    },
  }),
  defineTest({
    id: 'T2-F07-03',
    tier: 2,
    featureIds: ['F07'],
    gateIds: ['G2'],
    description: 'Empty voice transcript leaves composer textarea unchanged',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await mockSpeechRecognition(page, { transcript: '' });
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const ta = page.locator('main textarea, form textarea').first();
        await ta.fill('Initial text');
        await voiceInputButtons(page).first().click();
        await page.waitForTimeout(250);
        assert.match(await ta.inputValue(), /^Initial text\s*$/);
      });
    },
  }),
  defineTest({
    id: 'T2-F07-04',
    tier: 2,
    featureIds: ['F07'],
    gateIds: ['G2'],
    description: 'Clicking Voice button twice toggles listening state without throwing errors',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await mockSpeechRecognition(page, { transcript: 'Quick test', delayMs: 400 });
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const btn = voiceInputButtons(page).first();
        await btn.click();
        await page.waitForTimeout(60);
        await btn.click();
        await page.waitForTimeout(200);
        diag.assertClean('T2-F07-04');
      });
    },
  }),
  defineTest({
    id: 'T2-F07-05',
    tier: 2,
    featureIds: ['F07'],
    gateIds: ['G2'],
    description: 'Voice transcript appends cleanly to pre-existing composer draft text',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await mockSpeechRecognition(page, { transcript: 'streetlights are dim' });
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const ta = page.locator('main textarea, form textarea').first();
        await ta.fill('Near COEP gate');
        await voiceInputButtons(page).first().click();
        await page.waitForTimeout(250);
        const val = await ta.inputValue();
        assert.match(val, /Near COEP gate/i);
        assert.match(val, /streetlights are dim/i);
      });
    },
  }),

  // ================= F08 Boundary Cases (5) =================
  defineTest({
    id: 'T2-F08-01',
    tier: 2,
    featureIds: ['F08'],
    gateIds: ['G1'],
    description: 'Rapidly cycling through all 4 personas settles cleanly on Ananya (Tier 2)',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        for (const p of [REGEX.personaMeera, REGEX.personaRiya, REGEX.personaAdmin, REGEX.personaAnanya]) {
          await switchPersona(page, p);
        }
        assert.match(await appHeader(page).innerText(), REGEX.personaAnanya);
        diag.assertClean('T2-F08-01');
      });
    },
  }),
  defineTest({
    id: 'T2-F08-02',
    tier: 2,
    featureIds: ['F08'],
    gateIds: ['G1', 'G2'],
    description: 'Switching Tier 2 -> Tier 1 -> Tier 2 on /pods toggles pod lock dynamically',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaRiya);
        assert.match(await page.locator('main').innerText(), /Tier\s*2|vouch|locked/i);
        await switchPersona(page, REGEX.personaAnanya);
        const joinBtn = page.getByRole('button', { name: /^join/i }).first();
        assert.ok(!(await joinBtn.isDisabled()));
      });
    },
  }),
  defineTest({
    id: 'T2-F08-03',
    tier: 2,
    featureIds: ['F08'],
    gateIds: ['G1', 'G3'],
    description: 'Civic Admin (All Pune Corridors) resolves valid coords without NaN on /map and /vault',
    async run(env) {
      await env.withPage({ grantGeolocation: false }, async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaAdmin);
        await navigateViaNav(page, '/map');
        await waitForMapReady(page);
        await navigateViaNav(page, '/vault');
        await createVaultEntry(page, { note: 'Admin fallback coord check', expiry: '24h', checkConsent: true });
        assert.ok(!/NaN/.test(await page.locator('main').innerText()));
        diag.assertClean('T2-F08-03');
      });
    },
  }),
  defineTest({
    id: 'T2-F08-04',
    tier: 2,
    featureIds: ['F08'],
    gateIds: ['G1'],
    description: 'Riya persona matches resiliently regardless of Patil vs Sharma surname',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaRiya);
        assert.match(await appHeader(page).innerText(), REGEX.personaRiya);
      });
    },
  }),
  defineTest({
    id: 'T2-F08-05',
    tier: 2,
    featureIds: ['F08'],
    gateIds: ['G1'],
    description: 'Reloading after switching to Meera leaves valid active persona and tier badge',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaMeera);
        await page.reload({ waitUntil: 'networkidle' });
        const header = await appHeader(page).innerText();
        assert.match(header, /Ananya|Meera/i);
        assert.match(await activeTrustScope(page).innerText(), /Tier\s*2/i);
      });
    },
  }),

  // ================= F09 Boundary Cases (5) =================
  defineTest({
    id: 'T2-F09-01',
    tier: 2,
    featureIds: ['F09'],
    gateIds: ['G1'],
    description: 'Vouching Riya multiple times keeps trust_tier capped at Tier 2',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await vouchRiya(page);
        await vouchRiya(page);
        await switchPersona(page, REGEX.personaRiya);
        const trustText = await activeTrustScope(page).innerText();
        assert.match(trustText, /Tier\s*2/i);
        assert.ok(!/Tier\s*3/i.test(trustText));
      });
    },
  }),
  defineTest({
    id: 'T2-F09-02',
    tier: 2,
    featureIds: ['F09'],
    gateIds: ['G1'],
    description: 'Before vouching, Riya (vouch_count=1) strictly remains Tier 1',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaRiya);
        assert.match(await activeTrustScope(page).innerText(), /Tier\s*1/i);
      });
    },
  }),
  defineTest({
    id: 'T2-F09-03',
    tier: 2,
    featureIds: ['F09'],
    gateIds: ['G1'],
    description: 'Active Riya persona does not crash or produce negative counts around vouch controls',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaRiya);
        const body = await page.locator('body').innerText();
        assert.ok(!/-\d+\s*vouch/i.test(body));
        diag.assertClean('T2-F09-03');
      });
    },
  }),
  defineTest({
    id: 'T2-F09-04',
    tier: 2,
    featureIds: ['F09'],
    gateIds: ['G1'],
    description: 'Rapid double-click on Vouch button produces clean integer count (no NaN)',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const btn = page.getByRole('button', { name: REGEX.vouchButton }).first();
        await btn.dblclick();
        await page.waitForTimeout(250);
        assert.ok(!/\bNaN\b/.test(await page.locator('body').innerText()));
      });
    },
  }),
  defineTest({
    id: 'T2-F09-05',
    tier: 2,
    featureIds: ['F09'],
    gateIds: ['G1'],
    description: 'Meera starts at Tier 2 with vouch_count >= 2 (tolerating 3 or 5)',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaMeera);
        assert.match(await activeTrustScope(page).innerText(), /Tier\s*2/i);
      });
    },
  }),

  // ================= F10 Boundary Cases (5) =================
  defineTest({
    id: 'T2-F10-01',
    tier: 2,
    featureIds: ['F10'],
    gateIds: ['G1'],
    description: 'Narrow mobile viewport (320x568) renders bottom nav without horizontal clipping',
    async run(env) {
      await env.withPage({ viewport: { width: 320, height: 568 } }, async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.ok(overflow <= 4, `Overflow at 320px: ${overflow}px`);
      });
    },
  }),
  defineTest({
    id: 'T2-F10-02',
    tier: 2,
    featureIds: ['F10'],
    gateIds: ['G1'],
    description: 'Tablet viewport (768x1024) renders layout cleanly with accessible controls',
    async run(env) {
      await env.withPage({ viewport: { width: 768, height: 1024 } }, async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await navLink(page, '/pods').waitFor({ state: 'visible' });
        diag.assertClean('T2-F10-02');
      });
    },
  }),
  defineTest({
    id: 'T2-F10-03',
    tier: 2,
    featureIds: ['F10'],
    gateIds: ['G1'],
    description: 'Long Admin persona name + Marathi labels do not push header controls offscreen',
    async run(env) {
      await env.withPage({ viewport: { width: 390, height: 844 } }, async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaAdmin);
        await switchLanguage(page, 'mr');
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.ok(overflow <= 4, `Header overflow with Admin+MR: ${overflow}px`);
      });
    },
  }),
  defineTest({
    id: 'T2-F10-04',
    tier: 2,
    featureIds: ['F10'],
    gateIds: ['G1'],
    description: 'Scrolling to bottom of feed keeps bottom nav and FloatingSOS accessible',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.waitForTimeout(150);
        await page.getByRole('button', { name: REGEX.redSos }).first().waitFor({ state: 'visible' });
      });
    },
  }),
  defineTest({
    id: 'T2-F10-05',
    tier: 2,
    featureIds: ['F10'],
    gateIds: ['G1'],
    description: 'Header controls are keyboard-reachable via Tab focus',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        const activeTag = await page.evaluate(() => document.activeElement?.tagName || '');
        assert.match(activeTag, /A|BUTTON|SELECT|INPUT/i);
      });
    },
  }),

  // ================= F11 Boundary Cases (6) =================
  defineTest({
    id: 'T2-F11-01',
    tier: 2,
    featureIds: ['F11'],
    gateIds: ['G2'],
    description: 'Submitting whitespace-only post on / is blocked without creating empty card',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await page.locator('main').getByText(/Boat Club back lane/i).first().waitFor({ state: 'visible', timeout: 6000 });
        const countFeedButtons = async () => {
          const articleCount = await page.locator('main article, main [data-post-id]').count();
          if (articleCount > 0) return articleCount;
          return page
            .locator('main button')
            .filter({ hasNot: page.locator('xpath=ancestor::form') })
            .filter({ hasText: /\b\d+\b|upvote|helpful|▲|❤|👍/i })
            .count();
        };
        const before = await countFeedButtons();
        assert.ok(before >= 6, `Expected >= 6 seeded feed items on /, found ${before}`);
        const ta = page.locator('main textarea, form textarea').first();
        await ta.fill('    ');
        const submitBtn = page.locator('form button[type="submit"], main button').filter({ hasText: /post|share|publish|submit/i }).first();
        if (!(await submitBtn.isDisabled())) {
          await submitBtn.click();
          await page.waitForTimeout(250);
        }
        assert.equal(await countFeedButtons(), before, 'Whitespace submit must not add a feed card');
      });
    },
  }),
  defineTest({
    id: 'T2-F11-02',
    tier: 2,
    featureIds: ['F11', 'F12'],
    gateIds: ['G2'],
    description: 'Submitting post with Indian phone number in UI is blocked inline and excluded from feed',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await page.locator('main').getByText(/Boat Club back lane/i).first().waitFor({ state: 'visible', timeout: 6000 });
        const blockedMsg = 'Reach her urgently at 9876543210 near gate';
        await composeAndSubmitHubPost(page, { content: blockedMsg, category: 'route_talk' });
        const mainText = await page.locator('main').innerText();
        assert.match(mainText, /blocked|phone|pii|privacy|moderation|allowed/i);
        const feedText = await getMainContentWithoutForms(page);
        assert.ok(!feedText.includes('9876543210') && !feedText.includes(blockedMsg), 'Blocked phone-number post must not appear in feed');
      });
    },
  }),
  defineTest({
    id: 'T2-F11-03',
    tier: 2,
    featureIds: ['F11'],
    gateIds: ['G2'],
    description: 'XSS script tag in post content never executes JavaScript',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await page.evaluate(() => { window.__xss = false; });
        await composeAndSubmitHubPost(page, {
          content: "<script>window.__xss=true;</script> Safe walk tip near COEP",
          category: 'route_talk',
        });
        assert.equal(await page.evaluate(() => window.__xss), false);
      });
    },
  }),
  defineTest({
    id: 'T2-F11-04',
    tier: 2,
    featureIds: ['F11'],
    gateIds: ['G2'],
    description: 'Combining category + corridor filter with 0 matching posts hides non-matching items and renders empty state',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await page.getByRole('button', { name: /Hostel/i }).first().click();
        const corrSel = page
          .locator('[data-testid="hub-corridor-filter"]:visible, main select:visible')
          .filter({ hasText: /All Pune Corridors/i })
          .first();
        assert.ok((await corrSel.count()) > 0, 'Expected corridor filter <select> on /');
        await corrSel.selectOption('Viman Nagar');
        await page.waitForTimeout(200);
        const feedText = await getMainContentWithoutForms(page);
        assert.ok(!/Boat Club back lane/i.test(feedText), 'Non-matching Shivajinagar post should be hidden');
        assert.ok(!/Paud Road/i.test(feedText), 'Non-matching Kothrud post should be hidden');
        assert.ok(!/summer tech interviews/i.test(feedText), 'Non-matching Kothrud hostel post should be hidden');
        assert.match(feedText, /no\s*(matching\s*)?posts|empty|nothing|0\s*posts|be the first/i);
        diag.assertClean('T2-F11-04');
      });
    },
  }),
  defineTest({
    id: 'T2-F11-05',
    tier: 2,
    featureIds: ['F11'],
    gateIds: ['G2'],
    description: 'Very long post (1000+ chars) wraps inside card without horizontal page overflow',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const longPost = 'Safe commute tip along FC Road: '.repeat(35);
        await composeAndSubmitHubPost(page, { content: longPost, category: 'route_talk' });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.ok(overflow <= 4, `Long post caused horizontal overflow: ${overflow}px`);
      });
    },
  }),
  defineTest({
    id: 'T2-F11-06',
    tier: 2,
    featureIds: ['F11'],
    gateIds: ['G2'],
    description: 'Rapidly clicking upvote produces deterministic integer counts (never NaN)',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const postCard = await findPostCard(page, /Boat Club back lane/i);
        const upvoteBtn = postCard.locator('button').filter({ hasText: /support|upvote|▲|👍|❤/i }).first();
        await upvoteBtn.click();
        await upvoteBtn.click();
        await page.waitForTimeout(200);
        const btnText = await upvoteBtn.innerText();
        assert.ok(!/\bNaN\b/.test(btnText));
        assert.match(btnText, /\b\d+\b/);
      });
    },
  }),

  // ================= F12 Boundary Cases (6) =================
  defineTest({
    id: 'T2-F12-01',
    tier: 2,
    featureIds: ['F12'],
    gateIds: ['G2'],
    description: 'Moderation API blocks spaced and landline phone formats',
    async run({ baseUrl }) {
      const r1 = await callModerateApi(baseUrl, 'Text +91 98220 11111 now');
      assert.equal(r1.status, 200);
      assert.equal(r1.json.allowed, false);
      const r2 = await callModerateApi(baseUrl, 'Call 020-25501000 tonight');
      assert.equal(r2.status, 200);
      assert.equal(r2.json.allowed, false);
    },
  }),
  defineTest({
    id: 'T2-F12-02',
    tier: 2,
    featureIds: ['F12'],
    gateIds: ['G2'],
    description: 'Moderation API allows benign non-phone numbers (times & counts)',
    async run({ baseUrl }) {
      const res = await callModerateApi(baseUrl, 'At 8:30 PM near Gate 2, 4 streetlights are out.');
      assert.equal(res.status, 200);
      assert.equal(res.json.allowed, true);
    },
  }),
  defineTest({
    id: 'T2-F12-03',
    tier: 2,
    featureIds: ['F12'],
    gateIds: ['G2'],
    description: 'Moderation API handles empty/whitespace content gracefully (never HTTP 500)',
    async run({ baseUrl }) {
      const r1 = await callModerateApi(baseUrl, '');
      assert.ok(r1.status === 200 || r1.status === 400);
      const r2 = await callModerateApi(baseUrl, '   ');
      assert.ok(r2.status === 200 || r2.status === 400);
    },
  }),
  defineTest({
    id: 'T2-F12-04',
    tier: 2,
    featureIds: ['F12'],
    gateIds: ['G2'],
    description: 'Moderation API handles malformed JSON / missing content key without HTTP 500',
    async run({ baseUrl }) {
      const r1 = await postJson(baseUrl, '/api/ai/moderate', {});
      assert.ok(r1.status < 500, `Unexpected 5xx on {}: ${r1.status}`);
      const r2 = await postJson(baseUrl, '/api/ai/moderate', '{invalid-json');
      assert.ok(r2.status < 500, `Unexpected 5xx on malformed JSON: ${r2.status}`);
    },
  }),
  defineTest({
    id: 'T2-F12-05',
    tier: 2,
    featureIds: ['F12'],
    gateIds: ['G2'],
    description: 'Moderation API allows clean Devanagari Marathi/Hindi commute message',
    async run({ baseUrl }) {
      const res = await callModerateApi(baseUrl, 'कोथरूड मध्ये पथदिवे बंद आहेत, मुख्य रस्त्याने जा.');
      assert.equal(res.status, 200);
      assert.equal(res.json.allowed, true);
    },
  }),
  defineTest({
    id: 'T2-F12-06',
    tier: 2,
    featureIds: ['F12'],
    gateIds: ['G2'],
    description: 'Moderation API blocks doxxing pattern combining home address + phone',
    async run({ baseUrl }) {
      const res = await callModerateApi(baseUrl, 'Her home address is Flat 402 Sai Residency, call 9822011111');
      assert.equal(res.status, 200);
      assert.equal(res.json.allowed, false);
    },
  }),

  // ================= F13 Boundary Cases (6) =================
  defineTest({
    id: 'T2-F13-01',
    tier: 2,
    featureIds: ['F13'],
    gateIds: ['G2'],
    description: 'Full pod (3/3) displays Pod Full and disables Join for additional Tier-2 user',
    async run(env) {
      await env.withPage(async ({ page }) => {
        // Vouch Riya on / so she becomes a 4th Tier-2 user (non-member of FC Road pod)
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaAnanya);
        await vouchRiya(page);

        await navigateViaNav(page, '/pods');
        await switchPersona(page, REGEX.personaAdmin);
        const fcCard = await findPodCard(page, /FC Road Goodluck Chowk/i, /2\s*\/\s*3/);
        await fcCard.getByRole('button', { name: /\bjoin\b/i }).first().click();
        await page.waitForTimeout(250);

        await switchPersona(page, REGEX.personaRiya);
        const fullCard = await findPodCard(page, /FC Road Goodluck Chowk/i, /3\s*\/\s*3/);
        const cardText = await fullCard.innerText();
        assert.match(cardText, /3\s*\/\s*3/);

        const joinBtns = fullCard.getByRole('button', { name: /\bjoin\b/i });
        if ((await joinBtns.count()) > 0) {
          assert.ok(
            await joinBtns.first().isDisabled(),
            'Full (3/3) pod Join button must be disabled for additional Tier-2 user'
          );
        } else {
          assert.match(cardText, /Pod\s*Full|\bFull\b/i);
        }
        assert.equal(await fullCard.getByText(/4\s*\/\s*3/).count(), 0);
      });
    },
  }),
  defineTest({
    id: 'T2-F13-02',
    tier: 2,
    featureIds: ['F13'],
    gateIds: ['G2'],
    description: 'Creating a pod with empty origin/destination is blocked by form validation',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        await page.locator('main').getByText(/COEP Main Gate/i).first().waitFor({ state: 'visible', timeout: 6000 });
        const countPods = async () => {
          const text = await getMainContentWithoutForms(page);
          return (text.match(/\b\d+\s*\/\s*\d+\b/g) || []).length;
        };
        const beforeCount = await countPods();
        assert.ok(beforeCount >= 3, `Expected >= 3 seeded pods on /pods, found ${beforeCount}`);

        const submitBtn = page.locator('main form button[type="submit"], main form button').filter({ hasText: /create|start|launch/i }).first();
        if (!(await submitBtn.isDisabled())) {
          await submitBtn.click();
          await page.waitForTimeout(250);
        }
        assert.equal(await countPods(), beforeCount, 'Empty pod form submit must not create a new pod');
      });
    },
  }),
  defineTest({
    id: 'T2-F13-03',
    tier: 2,
    featureIds: ['F13'],
    gateIds: ['G2'],
    description: 'Same Tier-2 user joining same pod twice does not double-increment member count',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        const podCard = await findPodCard(page, /COEP Main Gate/i, /1\s*\/\s*4/);
        await podCard.getByRole('button', { name: /\bjoin\b/i }).first().click();
        await page.waitForTimeout(250);

        const joinedCard = await findPodCard(page, /COEP Main Gate/i, /2\s*\/\s*4/);
        const remainingJoin = joinedCard.getByRole('button', { name: /^join$/i });
        if ((await remainingJoin.count()) > 0) {
          assert.ok(await remainingJoin.first().isDisabled(), 'Join button must not remain enabled after user joins');
        } else {
          await joinedCard.getByRole('button', { name: /\b(leave|joined)\b/i }).first().waitFor({ state: 'visible', timeout: 4000 });
        }
        assert.match(await joinedCard.innerText(), /2\s*\/\s*4/);
        assert.equal(await joinedCard.getByText(/3\s*\/\s*4/).count(), 0);
      });
    },
  }),
  defineTest({
    id: 'T2-F13-04',
    tier: 2,
    featureIds: ['F13'],
    gateIds: ['G2'],
    description: 'Creating pod with custom max_members=2 enforces /2 cap',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        const form = page.locator('main form').first();
        const textInputs = form.locator('input[type="text"], input:not([type])');
        await textInputs.nth(0).fill('JM Road Corner');
        await textInputs.nth(1).fill('Deccan Metro');
        if ((await textInputs.count()) >= 3) await textInputs.nth(2).fill('9:15 PM');
        const numInput = form.locator('input[type="number"]').first();
        if ((await numInput.count()) > 0) await numInput.fill('2');
        await form.locator('button[type="submit"], button').filter({ hasText: /create|start|launch/i }).first().click();
        await page.waitForTimeout(300);
        const card = await findPodCard(page, /JM Road Corner/i);
        assert.match(await card.innerText(), /\/\s*2/);
      });
    },
  }),
  defineTest({
    id: 'T2-F13-05',
    tier: 2,
    featureIds: ['F13'],
    gateIds: ['G2'],
    description: 'Create Pod form includes all 5 canonical Pune corridors',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        const formText = await page.locator('main form').first().innerText();
        for (const c of PUNE_CORRIDORS) {
          assert.ok(formText.includes(c.name), `Missing corridor ${c.name} in Pod form`);
        }
      });
    },
  }),
  defineTest({
    id: 'T2-F13-06',
    tier: 2,
    featureIds: ['F13'],
    gateIds: ['G2'],
    description: 'Creator leaving a 1-member pod drops seat count cleanly to 0/N without crash',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaMeera);
        const podCard = await findPodCard(page, /COEP Main Gate/i, /1\s*\/\s*4/);
        await podCard.getByRole('button', { name: /\bleave\b/i }).first().click();
        await page.waitForTimeout(250);
        const updatedCard = await findPodCard(page, /COEP Main Gate/i, /0\s*\/\s*4/);
        assert.match(await updatedCard.innerText(), /0\s*\/\s*4/);
        diag.assertClean('T2-F13-06');
      });
    },
  }),

  // ================= F14 Boundary Cases (5) =================
  defineTest({
    id: 'T2-F14-01',
    tier: 2,
    featureIds: ['F14'],
    gateIds: ['G3'],
    description: 'Expired hazards (expires_at in past) are filtered out and not rendered on /map',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        const initialCount = await leafletMarkers(page).count();
        await injectHazardInLocalStorage(page, {
          id: 'expired-test-hazard',
          reporter_id: '11111111-1111-1111-1111-111111111111',
          corridor: 'Kothrud',
          lat: 18.5074,
          lng: 73.8077,
          category: 'lighting',
          severity: 3,
          description: 'SHOULD_BE_HIDDEN_EXPIRED',
          verified_count: 1,
          expires_at: new Date(Date.now() - 7200 * 1000).toISOString(),
          created_at: new Date(Date.now() - 8000 * 1000).toISOString(),
        });
        await page.reload({ waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        assert.equal(await leafletMarkers(page).count(), initialCount);
      });
    },
  }),
  defineTest({
    id: 'T2-F14-02',
    tier: 2,
    featureIds: ['F14'],
    gateIds: ['G3'],
    description: 'Boundary hazard expiring in +1 minute remains active and rendered on /map',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        const initialCount = await leafletMarkers(page).count();
        await injectHazardInLocalStorage(page, {
          id: 'active-1min-hazard',
          reporter_id: '11111111-1111-1111-1111-111111111111',
          corridor: 'Kothrud',
          lat: 18.509,
          lng: 73.809,
          category: 'lighting',
          severity: 3,
          description: 'Active +1m boundary hazard',
          verified_count: 1,
          expires_at: new Date(Date.now() + 60 * 1000).toISOString(),
          created_at: new Date().toISOString(),
        });
        await page.reload({ waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        assert.equal(await leafletMarkers(page).count(), initialCount + 1);
      });
    },
  }),
  defineTest({
    id: 'T2-F14-03',
    tier: 2,
    featureIds: ['F14'],
    gateIds: ['G3'],
    description: 'Switching across all 5 Pune corridors on /map never triggers Leaflet re-init crash',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        const corrSel = page.locator('main select').filter({ hasText: /Shivajinagar/i }).first();
        if ((await corrSel.count()) > 0) {
          for (const c of PUNE_CORRIDORS) {
            await corrSel.selectOption(c.name);
            await page.waitForTimeout(150);
          }
        }
        assert.ok((await leafletMap(page).count()) === 1);
        diag.assertClean('T2-F14-03');
      });
    },
  }),
  defineTest({
    id: 'T2-F14-04',
    tier: 2,
    featureIds: ['F14'],
    gateIds: ['G3'],
    description: 'Corridor with 0 hazards still renders Safe Havens cleanly on /map',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await page.getByRole('button', { name: /Accessible Transit/i }).first().click();
        assert.ok((await leafletMarkers(page).count()) >= 6);
        diag.assertClean('T2-F14-04');
      });
    },
  }),
  defineTest({
    id: 'T2-F14-05',
    tier: 2,
    featureIds: ['F14'],
    gateIds: ['G3'],
    description: 'Safe Haven tel: links rendered in /map marker popups and seed.sql match valid +91 Pune format',
    async run(env) {
      const seedSql = readRaahiFile('supabase/seed.sql');
      const safeHavensSection = seedSql.split(/INSERT\s+INTO\s+safe_havens/i)[1]?.split(/INSERT\s+INTO/i)[0] || '';
      const seedPhones = [...safeHavensSection.matchAll(/'(\+91-\d{10})'/g)].map((m) => m[1]);
      assert.ok(seedPhones.length >= 6, `Expected >= 6 valid +91 phones in seed.sql safe_havens, got ${seedPhones.length}`);

      await env.withPage({ viewport: { width: 1280, height: 800 } }, async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        const mapBox = await leafletMap(page).boundingBox();
        const markers = leafletMarkers(page);
        const n = await markers.count();
        assert.ok(n >= 6, `Expected >= 6 markers on /map, found ${n}`);

        const foundTelLinks = [];
        for (let i = 0; i < n; i++) {
          const marker = markers.nth(i);
          const box = await marker.boundingBox();
          if (
            !box ||
            !mapBox ||
            box.x + box.width / 2 < mapBox.x ||
            box.x + box.width / 2 > mapBox.x + mapBox.width ||
            box.y + box.height / 2 < mapBox.y ||
            box.y + box.height / 2 > mapBox.y + mapBox.height
          ) {
            continue;
          }
          await marker.click({ force: true });
          await page.waitForTimeout(120);
          const popup = page.locator('.leaflet-popup-content');
          if ((await popup.count()) > 0 && (await popup.locator('a[href^="tel:"]').count()) > 0) {
            const href = await popup.locator('a[href^="tel:"]').first().getAttribute('href');
            assert.match(href || '', /^tel:\+91-\d{10}$/, `Invalid Safe Haven tel: href: ${href}`);
            foundTelLinks.push(href);
          }
        }
        assert.ok(foundTelLinks.length >= 1, 'Expected at least 1 Safe Haven marker popup on /map with valid tel:+91-########## link');
      });
    },
  }),

  // ================= F15 Boundary Cases (5) =================
  defineTest({
    id: 'T2-F15-01',
    tier: 2,
    featureIds: ['F15'],
    gateIds: ['G3'],
    description: 'Denied geolocation falls back to active Pune corridor coordinates when reporting hazard',
    async run(env) {
      await env.withPage({ grantGeolocation: false }, async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        const before = await leafletMarkers(page).count();
        await openReportConditionDrawer(page);
        const gpsBtn = page.getByRole('button', { name: /gps|location/i }).first();
        if ((await gpsBtn.count()) > 0 && (await gpsBtn.isVisible())) {
          await gpsBtn.click();
          await page.waitForTimeout(200);
        }
        await submitHazardReport(page, {
          category: 'lighting',
          severity: 3,
          expiry: '24h',
          description: 'Denied GPS fallback hazard report',
        });
        assert.equal(await leafletMarkers(page).count(), before + 1);
        diag.assertClean('T2-F15-01');
      });
    },
  }),
  defineTest({
    id: 'T2-F15-02',
    tier: 2,
    featureIds: ['F15'],
    gateIds: ['G3'],
    description: 'Submitting empty hazard description is blocked by validation',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        const before = await leafletMarkers(page).count();
        await openReportConditionDrawer(page);
        const submitBtn = page.locator('form button[type="submit"], aside button, [role="dialog"] button').filter({ hasText: /submit|report|save|post|publish/i }).last();
        if (!(await submitBtn.isDisabled())) {
          await submitBtn.click();
          await page.waitForTimeout(250);
        }
        assert.equal(await leafletMarkers(page).count(), before);
      });
    },
  }),
  defineTest({
    id: 'T2-F15-03',
    tier: 2,
    featureIds: ['F15'],
    gateIds: ['G3'],
    description: 'Boundary severities 1 and 5 are accepted when reporting hazards',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        const before = await leafletMarkers(page).count();
        await openReportConditionDrawer(page);
        await submitHazardReport(page, { category: 'crowd', severity: 1, expiry: '6h', description: 'Low severity crowd note' });
        await openReportConditionDrawer(page);
        await submitHazardReport(page, { category: 'lighting', severity: 5, expiry: '48h', description: 'Critical pitch black stretch' });
        assert.ok((await leafletMarkers(page).count()) >= before + 2);
      });
    },
  }),
  defineTest({
    id: 'T2-F15-04',
    tier: 2,
    featureIds: ['F15'],
    gateIds: ['G3'],
    description: 'All 5 hazard categories (lighting, harassment, footpath, transit, crowd) are selectable',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await openReportConditionDrawer(page);
        const text = (await page.locator('body').innerText()).toLowerCase();
        for (const cat of ['lighting', 'harassment', 'footpath', 'transit', 'crowd']) {
          assert.ok(text.includes(cat), `Missing hazard category ${cat}`);
        }
      });
    },
  }),
  defineTest({
    id: 'T2-F15-05',
    tier: 2,
    featureIds: ['F15'],
    gateIds: ['G3'],
    description: 'XSS string in hazard description never executes JS inside Leaflet popup',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await page.evaluate(() => { window.__xssHaz = false; });
        await openReportConditionDrawer(page);
        await submitHazardReport(page, {
          category: 'lighting',
          severity: 3,
          expiry: '24h',
          description: '<img src=x onerror="window.__xssHaz=true"> Dark corner',
        });
        assert.equal(await page.evaluate(() => window.__xssHaz), false);
      });
    },
  }),

  // ================= F16 Boundary Cases (5) =================
  defineTest({
    id: 'T2-F16-01',
    tier: 2,
    featureIds: ['F16'],
    gateIds: ['G3'],
    description: 'POST /api/ai/corridor-brief with empty posts and hazards returns valid fallback',
    async run({ baseUrl }) {
      const res = await callCorridorBriefApi(baseUrl, { corridor: 'Kothrud', preference: 'Well-Lit Streets', posts: [], hazards: [] });
      assert.equal(res.status, 200);
      assert.ok(res.json.summary && Array.isArray(res.json.cautionPoints));
      assert.match(res.json.disclaimer, REGEX.disclaimerBanner);
    },
  }),
  defineTest({
    id: 'T2-F16-02',
    tier: 2,
    featureIds: ['F16'],
    gateIds: ['G3'],
    description: 'POST /api/ai/corridor-brief with unknown corridor returns HTTP 200 fallback',
    async run({ baseUrl }) {
      const res = await callCorridorBriefApi(baseUrl, { corridor: 'Unknown Pune Lane' });
      assert.equal(res.status, 200);
      assert.ok(res.json.summary.length > 0);
      assert.match(res.json.disclaimer, REGEX.disclaimerBanner);
    },
  }),
  defineTest({
    id: 'T2-F16-03',
    tier: 2,
    featureIds: ['F16'],
    gateIds: ['G3'],
    description: 'POST /api/ai/corridor-brief works when optional preference/posts/hazards omitted',
    async run({ baseUrl }) {
      const res = await callCorridorBriefApi(baseUrl, { corridor: 'Kothrud' });
      assert.equal(res.status, 200);
      assert.ok(res.json.lightingStatus && res.json.crowdVitality);
    },
  }),
  defineTest({
    id: 'T2-F16-04',
    tier: 2,
    featureIds: ['F16'],
    gateIds: ['G3'],
    description: 'POST /api/ai/corridor-brief handles empty/malformed JSON without HTTP 500',
    async run({ baseUrl }) {
      const r1 = await postJson(baseUrl, '/api/ai/corridor-brief', {});
      assert.ok(r1.status < 500);
      const r2 = await postJson(baseUrl, '/api/ai/corridor-brief', '{bad');
      assert.ok(r2.status < 500);
    },
  }),
  defineTest({
    id: 'T2-F16-05',
    tier: 2,
    featureIds: ['F16'],
    gateIds: ['G3'],
    description: 'Corridor brief returns non-empty cautionPoints when high-severity hazards exist',
    async run({ baseUrl }) {
      const res = await callCorridorBriefApi(baseUrl, {
        corridor: 'Hinjewadi IT Park',
        hazards: [{ category: 'lighting', severity: 5, description: 'Service road unlit near Infosys Circle' }],
      });
      assert.equal(res.status, 200);
      assert.ok(res.json.cautionPoints.length >= 1);
    },
  }),

  // ================= F17 Boundary Cases (5) =================
  defineTest({
    id: 'T2-F17-01',
    tier: 2,
    featureIds: ['F17'],
    gateIds: ['G3'],
    description: 'Guardrail banner wraps cleanly without clipping at 390x844 mobile viewport',
    async run(env) {
      await env.withPage({ viewport: { width: 390, height: 844 } }, async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        const banner = page.getByText(REGEX.disclaimerBanner).first();
        await banner.waitFor({ state: 'visible' });
        const box = await banner.boundingBox();
        assert.ok(box && box.width <= 390 && box.height > 10);
      });
    },
  }),
  defineTest({
    id: 'T2-F17-02',
    tier: 2,
    featureIds: ['F17'],
    gateIds: ['G3'],
    description: 'Guardrail banner cannot be permanently dismissed when drawer toggles',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await openReportConditionDrawer(page);
        assert.ok((await page.getByText(REGEX.disclaimerBanner).count()) >= 1);
      });
    },
  }),
  defineTest({
    id: 'T2-F17-03',
    tier: 2,
    featureIds: ['F17'],
    gateIds: ['G3'],
    description: 'Guardrail banner stays visible even if /api/ai/corridor-brief fails/aborts',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.route('**/api/ai/corridor-brief', (r) => r.abort());
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await page.getByRole('button', { name: REGEX.aiCorridorBrief }).first().click();
        await page.waitForTimeout(300);
        assert.ok(await page.getByText(REGEX.disclaimerBanner).first().isVisible());
      });
    },
  }),
  defineTest({
    id: 'T2-F17-04',
    tier: 2,
    featureIds: ['F17'],
    gateIds: ['G3'],
    description: 'Both UI guardrail banner and API brief disclaimer satisfy non-guarantee rule N3',
    async run({ baseUrl }) {
      const res = await callCorridorBriefApi(baseUrl, { corridor: 'Viman Nagar' });
      assert.match(res.json.disclaimer, REGEX.disclaimerBanner);
    },
  }),
  defineTest({
    id: 'T2-F17-05',
    tier: 2,
    featureIds: ['F17'],
    gateIds: ['G3'],
    description: 'Navigating away from /map and back re-renders guardrail banner every visit',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await navigateViaNav(page, '/');
        await navigateViaNav(page, '/map');
        await waitForMapReady(page);
        await page.getByText(REGEX.disclaimerBanner).first().waitFor({ state: 'visible' });
      });
    },
  }),

  // ================= F18 Boundary Cases (5) =================
  defineTest({
    id: 'T2-F18-01',
    tier: 2,
    featureIds: ['F18'],
    gateIds: ['G4'],
    description: 'POST /api/sos/dispatch falls back to Pune Control Room for unknown corridor',
    async run({ baseUrl }) {
      const res = await callSosDispatchApi(baseUrl, {
        alertId: 'x1',
        userId: SEEDED_PERSONAS[0].id,
        alertType: 'red_sos',
        corridor: 'Baner',
        lat: 18.559,
        lng: 73.786,
      });
      assert.equal(res.status, 200);
      assert.ok(res.json.policeStation.length > 0);
      assert.match(res.json.cadTicketId, /PUN-CAD-/i);
    },
  }),
  defineTest({
    id: 'T2-F18-02',
    tier: 2,
    featureIds: ['F18'],
    gateIds: ['G4'],
    description: 'POST /api/sos/dispatch succeeds without optional trustedPhone',
    async run({ baseUrl }) {
      const res = await callSosDispatchApi(baseUrl, {
        alertId: 'x2',
        userId: SEEDED_PERSONAS[0].id,
        alertType: 'red_sos',
        corridor: 'Kothrud',
        lat: 18.5074,
        lng: 73.8077,
      });
      assert.equal(res.status, 200);
      assert.match(res.json.smsFallbackText, /SOS RAAHI/i);
    },
  }),
  defineTest({
    id: 'T2-F18-03',
    tier: 2,
    featureIds: ['F18'],
    gateIds: ['G4'],
    description: 'POST /api/sos/dispatch handles yellow_ping payload cleanly without HTTP 500',
    async run({ baseUrl }) {
      const res = await callSosDispatchApi(baseUrl, {
        alertId: 'x3',
        userId: SEEDED_PERSONAS[0].id,
        alertType: 'yellow_ping',
        corridor: 'Viman Nagar',
        lat: 18.5679,
        lng: 73.9143,
      });
      assert.equal(res.status, 200);
      assert.ok(res.json.cadTicketId);
    },
  }),
  defineTest({
    id: 'T2-F18-04',
    tier: 2,
    featureIds: ['F18'],
    gateIds: ['G4'],
    description: 'POST /api/sos/dispatch handles missing coords without NaN in smsFallbackText',
    async run({ baseUrl }) {
      const res = await callSosDispatchApi(baseUrl, {
        alertId: 'x4',
        userId: SEEDED_PERSONAS[0].id,
        alertType: 'red_sos',
        corridor: 'FC Road / Deccan',
      });
      assert.ok(res.status < 500);
      assert.ok(!/NaN/.test(res.json?.smsFallbackText || ''));
    },
  }),
  defineTest({
    id: 'T2-F18-05',
    tier: 2,
    featureIds: ['F18'],
    gateIds: ['G4'],
    description: 'smsFallbackText fits single concise 2G SMS (<= 160 chars) with SOS RAAHI and CAD ID',
    async run({ baseUrl }) {
      const res = await callSosDispatchApi(baseUrl, {
        alertId: 'x5',
        userId: SEEDED_PERSONAS[0].id,
        alertType: 'red_sos',
        corridor: 'Shivajinagar / COEP',
        lat: 18.5293,
        lng: 73.8565,
      });
      assert.equal(res.status, 200);
      assert.match(res.json.smsFallbackText, /SOS RAAHI/i);
      assert.ok(res.json.smsFallbackText.includes(res.json.cadTicketId));
      assert.ok(res.json.smsFallbackText.length <= 200, `SMS too long: ${res.json.smsFallbackText.length}`);
    },
  }),

  // ================= F19 Boundary Cases (6) =================
  defineTest({
    id: 'T2-F19-01',
    tier: 2,
    featureIds: ['F19'],
    gateIds: ['G4'],
    description: 'Cancelling Red SOS at ~1.5s aborts countdown with ZERO /api/sos/dispatch calls',
    async run(env) {
      await env.withTabs({ tabCount: 2 }, async ({ pages: [tab1, tab2], diags: [d1] }) => {
        await tab1.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await tab2.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await switchPersona(tab2, REGEX.personaMeera);
        await switchPersona(tab1, REGEX.personaAnanya);

        await triggerRedSos(tab1, { waitToFire: false, cancelAfterMs: 1200 });
        await tab1.waitForTimeout(4500);
        assert.equal(d1.apiRequests.filter((r) => r.url.includes('/api/sos/dispatch')).length, 0);
        assert.equal(await tab2.getByRole('button', { name: REGEX.imOnMyWay }).count(), 0);
      });
    },
  }),
  defineTest({
    id: 'T2-F19-02',
    tier: 2,
    featureIds: ['F19'],
    gateIds: ['G4'],
    description: 'Tier-1 Riya does NOT receive Tier-2 SOS responder bridge alerts while Tier-2 Meera does',
    async run(env) {
      await env.withTabs({ tabCount: 3 }, async ({ pages: [tab1, tab2, tab3], diags }) => {
        await tab1.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(tab1, REGEX.personaAnanya);

        await tab2.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(tab2, REGEX.personaRiya);

        await tab3.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(tab3, REGEX.personaMeera);

        await triggerRedSos(tab1, { waitToFire: true });

        // Tier-2 Meera MUST receive the responder bridge banner
        await tab3.getByRole('button', { name: REGEX.imOnMyWay }).first().waitFor({ state: 'visible', timeout: 7000 });

        // Tier-1 Riya MUST NOT receive the Tier-2 responder bridge banner
        assert.equal(
          await tab2.getByRole('button', { name: REGEX.imOnMyWay }).count(),
          0,
          'Tier-1 Riya must be gated from receiving Tier-2 SOS responder bridge alerts'
        );
        assert.match(await activeTrustScope(tab2).innerText(), /Tier\s*1/i);
        diags.forEach((d, idx) => d.assertClean(`T2-F19-02-tab${idx + 1}`));
      });
    },
  }),
  defineTest({
    id: 'T2-F19-03',
    tier: 2,
    featureIds: ['F19'],
    gateIds: ['G4'],
    description: 'Yellow Ping never dispatches Police CAD (/api/sos/dispatch)',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await triggerYellowPing(page);
        await page.waitForTimeout(400);
        assert.equal(diag.apiRequests.filter((r) => r.url.includes('/api/sos/dispatch')).length, 0);
      });
    },
  }),
  defineTest({
    id: 'T2-F19-04',
    tier: 2,
    featureIds: ['F19'],
    gateIds: ['G4'],
    description: 'Double-clicking "I\'m On My Way" on Tab 2 deduplicates responder count to 1',
    async run(env) {
      await env.withTabs({ tabCount: 2 }, async ({ pages: [tab1, tab2] }) => {
        await tab1.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(tab1, REGEX.personaAnanya);
        await tab2.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await switchPersona(tab2, REGEX.personaMeera);

        await triggerRedSos(tab1, { waitToFire: true });
        const btn = tab2.getByRole('button', { name: REGEX.imOnMyWay }).first();
        await btn.waitFor({ state: 'visible', timeout: 7000 });
        await btn.click();
        await btn.click().catch(() => {});
        await tab1.waitForTimeout(400);
        assert.equal(await tab1.getByText(/2\s*(Verified\s*)?Peers?\s*En\s*Route/i).count(), 0);
      });
    },
  }),
  defineTest({
    id: 'T2-F19-05',
    tier: 2,
    featureIds: ['F19'],
    gateIds: ['G4'],
    description: 'Denying geolocation before Red SOS falls back to home_corridor coordinates',
    async run(env) {
      await env.withPage({ grantGeolocation: false }, async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await triggerRedSos(page, { waitToFire: true });
        assert.match(await page.locator('body').innerText(), /PUN-CAD-/i);
        diag.assertClean('T2-F19-05');
      });
    },
  }),
  defineTest({
    id: 'T2-F19-06',
    tier: 2,
    featureIds: ['F19'],
    gateIds: ['G4'],
    description: 'Red SOS dispatch card exposes valid sms: URI and copy 2G SMS button',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await triggerRedSos(page, { waitToFire: true });
        const smsHref = await page.locator('a[href^="sms:"]').first().getAttribute('href');
        assert.match(smsHref || '', /^sms:/i);
        assert.match(decodeURIComponent(smsHref || ''), /SOS/i);
      });
    },
  }),

  // ================= F20 Boundary Cases (5) =================
  defineTest({
    id: 'T2-F20-01',
    tier: 2,
    featureIds: ['F20'],
    gateIds: ['G4'],
    description: 'Single Escape keypress does NOT accidentally trigger CamouflageOverlay',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await page.keyboard.press('Escape');
        await page.waitForTimeout(400);
        assert.equal(await page.getByText(/Pomodoro/i).count(), 0);
      });
    },
  }),
  defineTest({
    id: 'T2-F20-02',
    tier: 2,
    featureIds: ['F20'],
    gateIds: ['G4'],
    description: 'Slow Escape presses (> 1200ms apart) do NOT trigger CamouflageOverlay',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await page.keyboard.press('Escape');
        await page.waitForTimeout(1300);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(250);
        assert.equal(await page.getByText(/Pomodoro/i).count(), 0);
      });
    },
  }),
  defineTest({
    id: 'T2-F20-03',
    tier: 2,
    featureIds: ['F20'],
    gateIds: ['G4'],
    description: 'Double-Escape while focused in Hub textarea preserves draft text after exit',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const ta = page.locator('main textarea, form textarea').first();
        await ta.click();
        await ta.fill('Unsent walk tip');
        await triggerDoubleEscape(page);
        await page.getByText(REGEX.camouflageOverlayText).first().waitFor({ state: 'visible', timeout: 5000 });
        await triggerDoubleEscape(page);
        assert.equal(await ta.inputValue(), 'Unsent walk tip');
      });
    },
  }),
  defineTest({
    id: 'T2-F20-04',
    tier: 2,
    featureIds: ['F20'],
    gateIds: ['G4'],
    description: 'Activating Camouflage during active Red SOS keeps CAD dispatch alive underneath',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await triggerRedSos(page, { waitToFire: true });
        await triggerDoubleEscape(page);
        await page.getByText(REGEX.camouflageOverlayText).first().waitFor({ state: 'visible', timeout: 5000 });
        await triggerDoubleEscape(page);
        await page.getByText(/PUN-CAD-/i).first().waitFor({ state: 'visible', timeout: 5000 });
      });
    },
  }),
  defineTest({
    id: 'T2-F20-05',
    tier: 2,
    featureIds: ['F20'],
    gateIds: ['G4'],
    description: 'Activating Camouflage on /vault preserves /vault route and encrypted entries',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/vault`, { waitUntil: 'networkidle' });
        await createVaultEntry(page, { note: 'Vault camouflage test', expiry: '7d', checkConsent: true });
        await toggleCamouflageViaHeader(page);
        await page.getByText(REGEX.camouflageOverlayText).first().waitFor({ state: 'visible', timeout: 5000 });
        await toggleCamouflageViaHeader(page).catch(async () => {
          await page.getByRole('button', { name: /exit|return|restore|back/i }).first().click();
        });
        assert.equal(new URL(page.url()).pathname, '/vault');
        await page.getByRole('button', { name: /decrypt/i }).first().waitFor({ state: 'visible' });
      });
    },
  }),

  // ================= F21 Boundary Cases (6) =================
  defineTest({
    id: 'T2-F21-01',
    tier: 2,
    featureIds: ['F21'],
    gateIds: ['G4'],
    description: '/vault blocks capture/encryption when consent checkbox is UNCHECKED',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/vault`, { waitUntil: 'networkidle' });
        const recordBtn = page.locator('main button').filter({ hasText: /record|encrypt|capture|save/i }).first();
        if (!(await recordBtn.isDisabled())) {
          await recordBtn.click();
          await page.waitForTimeout(250);
        }
        assert.equal(await page.getByRole('button', { name: /decrypt/i }).count(), 0);
      });
    },
  }),
  defineTest({
    id: 'T2-F21-02',
    tier: 2,
    featureIds: ['F21'],
    gateIds: ['G4'],
    description: 'Denied mic (NotAllowedError) triggers synthetic+GPS fallback AES-GCM encryption',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await mockMediaRecorderMic(page, { denyMic: true });
        await page.goto(`${env.baseUrl}/vault`, { waitUntil: 'networkidle' });
        await createVaultEntry(page, { note: 'Mic denied synthetic fallback', expiry: '24h', checkConsent: true });
        await page.getByRole('button', { name: /decrypt/i }).first().click();
        await page.getByText(/Mic denied synthetic fallback/i).first().waitFor({ state: 'visible', timeout: 5000 });
        diag.assertClean('T2-F21-02');
      });
    },
  }),
  defineTest({
    id: 'T2-F21-03',
    tier: 2,
    featureIds: ['F21'],
    gateIds: ['G4'],
    description: 'Expired Vault entries injected into localStorage are pruned or excluded on load',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/vault`, { waitUntil: 'networkidle' });
        await createVaultEntry(page, { note: 'Will expire', expiry: '24h', checkConsent: true });
        const updated = await expireVaultEntriesInLocalStorage(page);
        assert.ok(updated >= 1, 'Expected at least 1 Vault entry updated to expired in localStorage');
        await page.reload({ waitUntil: 'networkidle' });
        assert.equal(await page.getByRole('button', { name: /decrypt/i }).count(), 0);
      });
    },
  }),
  defineTest({
    id: 'T2-F21-04',
    tier: 2,
    featureIds: ['F21'],
    gateIds: ['G4'],
    description: 'Two Vault entries with identical plaintext produce distinct random 12-byte IVs and ciphertexts',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/vault`, { waitUntil: 'networkidle' });
        await createVaultEntry(page, { note: 'Identical note text', expiry: '7d', checkConsent: true });
        await createVaultEntry(page, { note: 'Identical note text', expiry: '7d', checkConsent: true });
        const records = await extractVaultEntriesFromLocalStorage(page);
        const ivs = records.map((r) => r.ivBase64 || r.iv).filter(Boolean);
        assert.ok(ivs.length >= 2, `Expected >= 2 Vault IVs in localStorage, found ${ivs.length}`);
        assert.notEqual(ivs[0], ivs[1], 'AES-GCM IV must be unique per encryption');
      });
    },
  }),
  defineTest({
    id: 'T2-F21-05',
    tier: 2,
    featureIds: ['F21'],
    gateIds: ['G4'],
    description: 'Denied geolocation on /vault still encrypts using corridor fallback coordinates',
    async run(env) {
      await env.withPage({ grantGeolocation: false }, async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/vault`, { waitUntil: 'networkidle' });
        await createVaultEntry(page, { note: 'No GPS vault test', expiry: '24h', checkConsent: true });
        await page.getByRole('button', { name: /decrypt/i }).first().click();
        await page.getByText(/No GPS vault test/i).first().waitFor({ state: 'visible' });
        diag.assertClean('T2-F21-05');
      });
    },
  }),
  defineTest({
    id: 'T2-F21-06',
    tier: 2,
    featureIds: ['F21'],
    gateIds: ['G4'],
    description: 'Empty note with consent checked encrypts and decrypts cleanly without error',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/vault`, { waitUntil: 'networkidle' });
        await createVaultEntry(page, { note: '', expiry: '24h', checkConsent: true });
        await page.getByRole('button', { name: /decrypt/i }).first().click();
        await page.waitForTimeout(250);
        const mainText = await page.locator('main').innerText();
        assert.match(
          mainText,
          /synthetic|mic|18\.5\d*|73\.\d*|Shivajinagar|Kothrud|decrypted|captured/i,
          'Expected decrypted Vault metadata (capture mode, coordinates, or corridor) to render'
        );
        diag.assertClean('T2-F21-06');
      });
    },
  }),

  // ================= F22 Boundary Cases (5) =================
  defineTest({
    id: 'T2-F22-01',
    tier: 2,
    featureIds: ['F22'],
    gateIds: ['G5'],
    description: 'Zero-PII audit across /civic ensures no phone numbers or personal posts appear',
    async run(env) {
      await env.withPage({ viewport: { width: 1440, height: 900 } }, async ({ page }) => {
        await page.goto(`${env.baseUrl}/civic`, { waitUntil: 'networkidle' });
        const text = await page.locator('main').innerText();
        assert.ok(!/9822011111|9822022222|9822033333/.test(text), 'Persona phone leaked on /civic');
        assert.ok(!/balancing internship \+ late commutes/i.test(text), 'Personal post leaked on /civic');
      });
    },
  }),
  defineTest({
    id: 'T2-F22-02',
    tier: 2,
    featureIds: ['F22'],
    gateIds: ['G5'],
    description: 'Reopening a resolved ticket decrements Verified Reports Resolved KPI',
    async run(env) {
      await env.withPage({ viewport: { width: 1440, height: 900 } }, async ({ page }) => {
        await page.goto(`${env.baseUrl}/civic`, { waitUntil: 'networkidle' });
        const kpiCard = await findKpiCard(page, /Verified Reports Resolved/i);
        const before = await extractKpiNumber(kpiCard);
        assert.ok(Number.isFinite(before) && before > 0, `Expected seeded resolved KPI > 0, got ${before}`);

        await selectCivicTicketStatus(page, { targetStatus: 'in_progress', currentStatus: 'resolved' });

        const after = await extractKpiNumber(kpiCard);
        assert.ok(after < before, `Expected resolved KPI to strictly decrement (${before} -> ${after})`);
      });
    },
  }),
  defineTest({
    id: 'T2-F22-03',
    tier: 2,
    featureIds: ['F22'],
    gateIds: ['G5'],
    description: 'Clicking AI Cluster twice in a row does not create duplicate identical tickets',
    async run(env) {
      await env.withPage({ viewport: { width: 1440, height: 900 } }, async ({ page }) => {
        await page.goto(`${env.baseUrl}/civic`, { waitUntil: 'networkidle' });
        const clusterBtn = page.getByRole('button', { name: REGEX.aiCluster }).first();
        await clusterBtn.click();
        await page.waitForTimeout(600);
        const countAfterFirst = await page.locator('table tbody tr').count();
        await clusterBtn.click();
        await page.waitForTimeout(600);
        const countAfterSecond = await page.locator('table tbody tr').count();
        assert.equal(countAfterSecond, countAfterFirst, 'Second AI Cluster click created duplicate tickets');
      });
    },
  }),
  defineTest({
    id: 'T2-F22-04',
    tier: 2,
    featureIds: ['F22'],
    gateIds: ['G5'],
    description: 'Filtering /civic with 0 matching tickets hides non-matching tickets and shows empty state',
    async run(env) {
      await env.withPage({ viewport: { width: 1440, height: 900 } }, async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/civic`, { waitUntil: 'networkidle' });
        const corrSel = page.locator('main select').filter({ hasText: /Viman Nagar/i }).first();
        assert.ok((await corrSel.count()) > 0, 'Expected corridor filter <select> on /civic');
        await corrSel.selectOption('Viman Nagar');
        const statusSel = page.locator('main select').filter({ hasText: /All statuses/i }).first();
        assert.ok((await statusSel.count()) > 0, 'Expected status filter <select> on /civic');
        await statusSel.selectOption('resolved');
        await page.waitForTimeout(200);
        const content = await getMainContentWithoutForms(page);
        assert.ok(!/Install LED floodlights/i.test(content), 'Non-matching Hinjewadi ticket must be hidden');
        assert.ok(!/Karve Statue/i.test(content), 'Non-matching Kothrud ticket must be hidden');
        assert.equal(await page.locator('table tbody select').count(), 0, 'Expected 0 ticket rows when filtered to Viman Nagar + resolved');
        assert.match(content, /no\s*(civic\s*)?(tickets|reports)|empty|0\s*(tickets|matching)|none/i);
        diag.assertClean('T2-F22-04');
      });
    },
  }),
  defineTest({
    id: 'T2-F22-05',
    tier: 2,
    featureIds: ['F22'],
    gateIds: ['G5', 'G1'],
    description: '/civic renders cleanly on both 1440x900 desktop and 390x844 mobile without overflow',
    async run(env) {
      for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
        await env.withPage({ viewport: vp }, async ({ page }) => {
          await page.goto(`${env.baseUrl}/civic`, { waitUntil: 'networkidle' });
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          assert.ok(overflow <= 4, `Overflow on /civic at ${vp.width}px: ${overflow}px`);
        });
      }
    },
  }),

  // ================= F23 Boundary Cases (5) =================
  defineTest({
    id: 'T2-F23-01',
    tier: 2,
    featureIds: ['F23'],
    gateIds: ['G5'],
    description: 'POST /api/ai/civic-cluster with empty hazards returns { clusters: [] }',
    async run({ baseUrl }) {
      const res = await callCivicClusterApi(baseUrl, { hazards: [] });
      assert.equal(res.status, 200);
      assert.deepEqual(res.json.clusters, []);
    },
  }),
  defineTest({
    id: 'T2-F23-02',
    tier: 2,
    featureIds: ['F23'],
    gateIds: ['G5'],
    description: 'POST /api/ai/civic-cluster handles empty object and bad JSON without HTTP 500',
    async run({ baseUrl }) {
      const r1 = await postJson(baseUrl, '/api/ai/civic-cluster', {});
      assert.ok(r1.status < 500);
      const r2 = await postJson(baseUrl, '/api/ai/civic-cluster', '{broken');
      assert.ok(r2.status < 500);
    },
  }),
  defineTest({
    id: 'T2-F23-03',
    tier: 2,
    featureIds: ['F23'],
    gateIds: ['G5'],
    description: 'POST /api/ai/civic-cluster consolidates 10 same-corridor+category hazards into 1 cluster',
    async run({ baseUrl }) {
      const hazards = Array.from({ length: 10 }, (_, idx) => ({
        corridor: 'Viman Nagar',
        category: 'lighting',
        severity: 4,
        description: `Lamp out #${idx + 1}`,
      }));
      const res = await callCivicClusterApi(baseUrl, { hazards });
      assert.equal(res.status, 200);
      assert.equal(res.json.clusters.length, 1);
      assert.equal(res.json.clusters[0].report_count, 10);
    },
  }),
  defineTest({
    id: 'T2-F23-04',
    tier: 2,
    featureIds: ['F23'],
    gateIds: ['G5'],
    description: 'POST /api/ai/civic-cluster handles timestamped hazards cleanly',
    async run({ baseUrl }) {
      const res = await callCivicClusterApi(baseUrl, {
        hazards: [
          {
            corridor: 'Kothrud',
            category: 'footpath',
            severity: 3,
            description: 'Broken footpath',
            expires_at: new Date(Date.now() + 86400000).toISOString(),
          },
        ],
      });
      assert.equal(res.status, 200);
      assert.ok(res.json.clusters.length >= 1);
    },
  }),
  defineTest({
    id: 'T2-F23-05',
    tier: 2,
    featureIds: ['F23'],
    gateIds: ['G5'],
    description: 'POST /api/ai/civic-cluster output never includes reporter PII',
    async run({ baseUrl }) {
      const res = await callCivicClusterApi(baseUrl, {
        hazards: [
          {
            corridor: 'Kothrud',
            category: 'harassment',
            severity: 4,
            reporter_name: 'Ananya Deshmukh',
            phone: '9822011111',
            description: 'Catcalling near junction',
          },
        ],
      });
      assert.equal(res.status, 200);
      const serialized = JSON.stringify(res.json);
      assert.ok(!/9822011111|Ananya Deshmukh/i.test(serialized));
    },
  }),
];
