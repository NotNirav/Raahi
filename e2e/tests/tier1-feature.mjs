import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { defineTest } from '../lib/registry.mjs';
import {
  PUNE_CORRIDORS,
  ROUTES,
  SEEDED_PERSONAS,
  SEEDED_PODS,
  SEEDED_SAFE_HAVENS,
} from '../lib/config.mjs';
import { mockSpeechRecognition } from '../lib/browser.mjs';
import {
  REGEX,
  activeTrustScope,
  appHeader,
  extractKpiNumber,
  findCardWithButton,
  findCorridorBriefCard,
  findKpiCard,
  findPodCard,
  findPostCard,
  getTextWithoutControls,
  languageControl,
  leafletDivMarkers,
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
  extractVaultEntriesFromLocalStorage,
  navigateViaNav,
  openReportConditionDrawer,
  parseEnvContent,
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
  waitForPeerEnRoute,
} from '../lib/actions.mjs';

export const tier1Tests = [
  // ================= F01: Next.js App Router Bootstrap (5) =================
  defineTest({
    id: 'T1-F01-01',
    tier: 1,
    featureIds: ['F01'],
    gateIds: ['G1'],
    description: 'raahi/package.json declares all required Next.js, Supabase, Leaflet, Lucide, and Gemini packages',
    async run() {
      const pkg = JSON.parse(readRaahiFile('package.json'));
      const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
      for (const req of [
        '@supabase/supabase-js',
        'leaflet',
        'react-leaflet',
        '@types/leaflet',
        'lucide-react',
        '@google/genai',
        'next',
        'react',
        'react-dom',
      ]) {
        assert.ok(deps[req], `Missing required package in raahi/package.json: ${req}`);
      }
    },
  }),
  defineTest({
    id: 'T1-F01-02',
    tier: 1,
    featureIds: ['F01'],
    gateIds: ['G1'],
    description: 'All 5 UI routes (/, /pods, /map, /vault, /civic) return HTTP 200 text/html',
    async run({ baseUrl }) {
      for (const route of ROUTES) {
        const res = await fetch(`${baseUrl}${route}`);
        assert.equal(res.status, 200, `Expected HTTP 200 for ${route}, got ${res.status}`);
        const ct = res.headers.get('content-type') || '';
        assert.match(ct, /text\/html/i, `Expected text/html for ${route}, got ${ct}`);
      }
    },
  }),
  defineTest({
    id: 'T1-F01-03',
    tier: 1,
    featureIds: ['F01'],
    gateIds: ['G1', 'G2'],
    description: 'Browser loads / and /pods with zero console.error or pageerror',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await page.waitForSelector('main');
        await page.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        await page.waitForSelector('main');
        diag.assertClean('T1-F01-03');
      });
    },
  }),
  defineTest({
    id: 'T1-F01-04',
    tier: 1,
    featureIds: ['F01'],
    gateIds: ['G1', 'G3', 'G4', 'G5'],
    description: 'Browser loads /map, /vault, and /civic with zero console.error or pageerror',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        for (const route of ['/map', '/vault', '/civic']) {
          await page.goto(`${env.baseUrl}${route}`, { waitUntil: 'domcontentloaded' });
          await page.waitForSelector('main');
          await page.waitForTimeout(300);
        }
        diag.assertClean('T1-F01-04');
      });
    },
  }),
  defineTest({
    id: 'T1-F01-05',
    tier: 1,
    featureIds: ['F01'],
    gateIds: ['G1'],
    description: 'tsconfig.json configures @/* path alias and next.config.* exists',
    async run({ raahiRoot }) {
      const tsconfig = JSON.parse(readRaahiFile('tsconfig.json'));
      const paths = tsconfig?.compilerOptions?.paths || {};
      assert.ok(paths['@/*'], 'Expected @/* path alias in raahi/tsconfig.json');
      const hasNextConfig = ['next.config.ts', 'next.config.mjs', 'next.config.js'].some((f) =>
        fs.existsSync(path.join(raahiRoot, f))
      );
      assert.ok(hasNextConfig, 'Expected next.config.{ts,mjs,js} in raahi/');
    },
  }),

  // ================= F02: PWA Manifest & Metadata (5) =================
  defineTest({
    id: 'T1-F02-01',
    tier: 1,
    featureIds: ['F02'],
    gateIds: ['G1'],
    description: 'manifest.json served HTTP 200 with Raahi PWA metadata',
    async run({ baseUrl }) {
      const staticManifest = JSON.parse(readRaahiFile('public/manifest.json'));
      assert.equal(staticManifest.short_name, 'Raahi');
      const res = await fetch(`${baseUrl}/manifest.json`);
      assert.equal(res.status, 200);
      const live = await res.json();
      assert.match(live.name, /Raahi/i);
      assert.equal(live.short_name, 'Raahi');
      assert.equal(live.start_url, '/');
      assert.equal(live.display, 'standalone');
    },
  }),
  defineTest({
    id: 'T1-F02-02',
    tier: 1,
    featureIds: ['F02'],
    gateIds: ['G1'],
    description: 'manifest.json defines Raahi theme colors and 192x192 & 512x512 icons',
    async run() {
      const m = JSON.parse(readRaahiFile('public/manifest.json'));
      assert.equal(m.background_color?.toUpperCase(), '#FFFBF7');
      assert.equal(m.theme_color?.toUpperCase(), '#9D174D');
      assert.ok(Array.isArray(m.icons) && m.icons.length >= 2);
      const srcs = m.icons.map((i) => i.src);
      assert.ok(srcs.some((s) => s.includes('192')), 'Missing 192 icon in manifest');
      assert.ok(srcs.some((s) => s.includes('512')), 'Missing 512 icon in manifest');
    },
  }),
  defineTest({
    id: 'T1-F02-03',
    tier: 1,
    featureIds: ['F02'],
    gateIds: ['G1'],
    description: 'GET /icon-192.png returns HTTP 200 valid PNG signature',
    async run({ baseUrl }) {
      const res = await fetch(`${baseUrl}/icon-192.png`);
      assert.equal(res.status, 200);
      assert.match(res.headers.get('content-type') || '', /image\/png/i);
      const buf = Buffer.from(await res.arrayBuffer());
      assert.deepEqual(buf.subarray(0, 4), Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    },
  }),
  defineTest({
    id: 'T1-F02-04',
    tier: 1,
    featureIds: ['F02'],
    gateIds: ['G1'],
    description: 'GET /icon-512.png returns HTTP 200 valid PNG signature',
    async run({ baseUrl }) {
      const res = await fetch(`${baseUrl}/icon-512.png`);
      assert.equal(res.status, 200);
      assert.match(res.headers.get('content-type') || '', /image\/png/i);
      const buf = Buffer.from(await res.arrayBuffer());
      assert.deepEqual(buf.subarray(0, 4), Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    },
  }),
  defineTest({
    id: 'T1-F02-05',
    tier: 1,
    featureIds: ['F02'],
    gateIds: ['G1'],
    description: 'HTML head on / includes <link rel="manifest" href="/manifest.json">',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'domcontentloaded' });
        const href = await page.locator('head link[rel="manifest"]').getAttribute('href');
        assert.equal(href, '/manifest.json');
      });
    },
  }),

  // ================= F03: Environment Config & Local Fallbacks (5) =================
  defineTest({
    id: 'T1-F03-01',
    tier: 1,
    featureIds: ['F03'],
    gateIds: ['G1'],
    description: '.env.local declares NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, GEMINI_API_KEY',
    async run() {
      const vars = parseEnvContent(readRaahiFile('.env.local'));
      assert.ok('NEXT_PUBLIC_SUPABASE_URL' in vars, 'Missing NEXT_PUBLIC_SUPABASE_URL');
      assert.ok('NEXT_PUBLIC_SUPABASE_ANON_KEY' in vars, 'Missing NEXT_PUBLIC_SUPABASE_ANON_KEY');
      assert.ok('GEMINI_API_KEY' in vars, 'Missing GEMINI_API_KEY');
    },
  }),
  defineTest({
    id: 'T1-F03-02',
    tier: 1,
    featureIds: ['F03'],
    gateIds: ['G1'],
    description: '.env.local / .env.example declares Vercel deployment placeholders',
    async run({ raahiRoot }) {
      const envLocal = parseEnvContent(readRaahiFile('.env.local'));
      const exPath = path.join(raahiRoot, '.env.example');
      const envExample = fs.existsSync(exPath) ? parseEnvContent(fs.readFileSync(exPath, 'utf8')) : {};
      const combined = { ...envExample, ...envLocal };
      const hasVercel = Object.keys(combined).some((k) => k.startsWith('VERCEL_'));
      assert.ok(hasVercel, 'Expected VERCEL_* deployment placeholder in .env.local or .env.example');
    },
  }),
  defineTest({
    id: 'T1-F03-03',
    tier: 1,
    featureIds: ['F03'],
    gateIds: ['G1'],
    description: 'No NEXT_PUBLIC_GEMINI_API_KEY declared and GEMINI_API_KEY is never leaked to client HTML',
    async run({ baseUrl }) {
      const vars = parseEnvContent(readRaahiFile('.env.local'));
      assert.ok(!('NEXT_PUBLIC_GEMINI_API_KEY' in vars), 'GEMINI_API_KEY must NEVER use NEXT_PUBLIC_ prefix');
      const html = await (await fetch(`${baseUrl}/`)).text();
      if (vars.GEMINI_API_KEY && vars.GEMINI_API_KEY.length > 6 && !vars.GEMINI_API_KEY.includes('YOUR_')) {
        assert.ok(!html.includes(vars.GEMINI_API_KEY), 'GEMINI_API_KEY secret leaked into client HTML');
      }
      assert.ok(!html.includes('NEXT_PUBLIC_GEMINI_API_KEY'), 'NEXT_PUBLIC_GEMINI_API_KEY found in HTML');
    },
  }),
  defineTest({
    id: 'T1-F03-04',
    tier: 1,
    featureIds: ['F03'],
    gateIds: ['G1'],
    description: 'App hydrates seeded personas and posts locally without live Supabase errors',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await page.locator('main').getByText(/Boat Club back lane/i).first().waitFor({ state: 'visible', timeout: 8000 });
        const headerText = await page.locator('header').innerText();
        assert.match(headerText, /Ananya|Meera|Riya|Admin/i, 'Expected hydrated persona in header');
        const bodyText = await page.locator('main').innerText();
        assert.ok(bodyText.length > 80, 'Expected populated Hub content via local/DB store');
        diag.assertClean('T1-F03-04');
      });
    },
  }),
  defineTest({
    id: 'T1-F03-05',
    tier: 1,
    featureIds: ['F03'],
    gateIds: ['G2', 'G3', 'G5'],
    description: 'All 3 AI routes return HTTP 200 valid JSON even when GEMINI_API_KEY is blank/placeholder',
    async run({ baseUrl }) {
      const mod = await callModerateApi(baseUrl, 'Safe walk near Shivajinagar metro');
      assert.equal(mod.status, 200);
      assert.equal(typeof mod.json?.allowed, 'boolean');

      const brief = await callCorridorBriefApi(baseUrl, {
        corridor: 'Shivajinagar / COEP',
        preference: 'Well-Lit Streets',
        posts: [],
        hazards: [],
      });
      assert.equal(brief.status, 200);
      assert.ok(brief.json?.summary && brief.json?.disclaimer);

      const cluster = await callCivicClusterApi(baseUrl, { hazards: [] });
      assert.equal(cluster.status, 200);
      assert.ok(Array.isArray(cluster.json?.clusters));
    },
  }),

  // ================= F04: PostgreSQL Schema & RLS (5) =================
  defineTest({
    id: 'T1-F04-01',
    tier: 1,
    featureIds: ['F04'],
    gateIds: ['G1'],
    description: 'schema.sql enables pgcrypto and defines all 8 required tables',
    async run() {
      const sql = readRaahiFile('supabase/schema.sql');
      assert.match(sql, /CREATE\s+EXTENSION\s+IF\s+NOT\s+EXISTS\s+"?pgcrypto"?/i);
      for (const table of [
        'profiles',
        'posts',
        'hazard_reports',
        'safe_havens',
        'commute_pods',
        'sos_alerts',
        'sos_responders',
        'civic_tickets',
      ]) {
        assert.match(sql, new RegExp(`CREATE\\s+TABLE\\s+(IF\\s+NOT\\s+EXISTS\\s+)?${table}\\b`, 'i'));
      }
    },
  }),
  defineTest({
    id: 'T1-F04-02',
    tier: 1,
    featureIds: ['F04'],
    gateIds: ['G1'],
    description: 'schema.sql defines required CHECK constraints on domain enums and severity',
    async run() {
      const sql = readRaahiFile('supabase/schema.sql');
      assert.match(sql, /role\s+IN\s*\(\s*'commuter'\s*,\s*'admin'\s*\)/i);
      assert.match(sql, /trust_tier\s+IN\s*\(\s*1\s*,\s*2\s*\)/i);
      assert.match(sql, /'daily_life'/i);
      assert.match(sql, /'route_talk'/i);
      assert.match(sql, /severity\s+INT\s+NOT\s+NULL\s+CHECK\s*\(\s*severity\s+BETWEEN\s+1\s+AND\s+5\s*\)/i);
      assert.match(sql, /'campus_security'/i);
      assert.match(sql, /'red_sos'/i);
      assert.match(sql, /'critical'/i);
    },
  }),
  defineTest({
    id: 'T1-F04-03',
    tier: 1,
    featureIds: ['F04'],
    gateIds: ['G1'],
    description: 'schema.sql defines foreign keys and 24h hazard expires_at default',
    async run() {
      const sql = readRaahiFile('supabase/schema.sql');
      assert.match(sql, /REFERENCES\s+profiles\s*\(\s*id\s*\)/i);
      assert.match(sql, /REFERENCES\s+sos_alerts\s*\(\s*id\s*\)/i);
      assert.match(sql, /INTERVAL\s+'24 hours'/i);
    },
  }),
  defineTest({
    id: 'T1-F04-04',
    tier: 1,
    featureIds: ['F04'],
    gateIds: ['G1'],
    description: 'schema.sql adds all 6 live tables to supabase_realtime publication',
    async run() {
      const sql = readRaahiFile('supabase/schema.sql');
      const pubMatch = sql.match(/ALTER\s+PUBLICATION\s+supabase_realtime\s+ADD\s+TABLE\s+([\s\S]*?);/i);
      assert.ok(pubMatch, 'Missing ALTER PUBLICATION supabase_realtime ADD TABLE');
      for (const tbl of ['posts', 'hazard_reports', 'commute_pods', 'sos_alerts', 'sos_responders', 'civic_tickets']) {
        assert.match(pubMatch[1], new RegExp(`\\b${tbl}\\b`, 'i'), `Missing ${tbl} in supabase_realtime`);
      }
    },
  }),
  defineTest({
    id: 'T1-F04-05',
    tier: 1,
    featureIds: ['F04'],
    gateIds: ['G1'],
    description: 'schema.sql enables RLS and creates permissive demo policies across all 8 tables',
    async run() {
      const sql = readRaahiFile('supabase/schema.sql');
      const rlsMatches = sql.match(/ENABLE\s+ROW\s+LEVEL\s+SECURITY/gi) || [];
      assert.equal(rlsMatches.length, 8, `Expected 8 ENABLE ROW LEVEL SECURITY, got ${rlsMatches.length}`);
      const policyMatches = sql.match(/CREATE\s+POLICY\s+/gi) || [];
      assert.ok(policyMatches.length >= 8, `Expected >= 8 CREATE POLICY, got ${policyMatches.length}`);
    },
  }),

  // ================= F05: Pune Seed Data (6) =================
  defineTest({
    id: 'T1-F05-01',
    tier: 1,
    featureIds: ['F05'],
    gateIds: ['G1'],
    description: 'seed.sql inserts the 4 deterministic personas with ON CONFLICT (id) DO NOTHING',
    async run() {
      const sql = readRaahiFile('supabase/seed.sql');
      for (const p of SEEDED_PERSONAS) {
        assert.ok(sql.includes(p.id), `Missing seeded persona UUID ${p.id}`);
      }
      assert.match(sql, /ON\s+CONFLICT\s*\(\s*id\s*\)\s*DO\s+NOTHING/i);
    },
  }),
  defineTest({
    id: 'T1-F05-02',
    tier: 1,
    featureIds: ['F05'],
    gateIds: ['G3'],
    description: 'seed.sql inserts 6 verified 24/7 Safe Havens and 8 time-expiring hazards',
    async run() {
      const sql = readRaahiFile('supabase/seed.sql');
      for (const sh of SEEDED_SAFE_HAVENS) {
        assert.ok(sql.includes(sh.name.split('—')[0].trim()), `Missing safe haven ${sh.name}`);
      }
      const intervalMatches = sql.match(/NOW\(\)\s*\+\s*INTERVAL/gi) || [];
      assert.ok(intervalMatches.length >= 8, `Expected >= 8 future hazard expires_at intervals, got ${intervalMatches.length}`);
    },
  }),
  defineTest({
    id: 'T1-F05-03',
    tier: 1,
    featureIds: ['F05'],
    gateIds: ['G2', 'G5'],
    description: 'seed.sql inserts 6 posts, 3 commute_pods, and 5 civic_tickets',
    async run() {
      const sql = readRaahiFile('supabase/seed.sql');
      for (const pod of SEEDED_PODS) {
        assert.ok(sql.includes(pod.origin), `Missing seeded pod origin ${pod.origin}`);
      }
      assert.match(sql, /INSERT\s+INTO\s+posts/i);
      assert.match(sql, /INSERT\s+INTO\s+commute_pods/i);
      assert.match(sql, /INSERT\s+INTO\s+civic_tickets/i);
      assert.match(sql, /'open'/i);
      assert.match(sql, /'acknowledged'/i);
      assert.match(sql, /'in_progress'/i);
      assert.match(sql, /'resolved'/i);
    },
  }),
  defineTest({
    id: 'T1-F05-04',
    tier: 1,
    featureIds: ['F05'],
    gateIds: ['G1'],
    description: 'seed.sql uses all 5 canonical Pune corridor strings verbatim',
    async run() {
      const sql = readRaahiFile('supabase/seed.sql');
      for (const c of PUNE_CORRIDORS) {
        assert.ok(sql.includes(`'${c.name}'`), `Missing canonical corridor '${c.name}' in seed.sql`);
      }
    },
  }),
  defineTest({
    id: 'T1-F05-05',
    tier: 1,
    featureIds: ['F05'],
    gateIds: ['G1', 'G2', 'G3', 'G5'],
    description: 'Fresh app routes display pre-seeded posts, pods, map markers, and civic tickets',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await page.getByText(/Boat Club back lane/i).first().waitFor({ state: 'visible', timeout: 8000 });

        await page.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        await page.getByText(/COEP Main Gate/i).first().waitFor({ state: 'visible', timeout: 8000 });

        await page.goto(`${env.baseUrl}/civic`, { waitUntil: 'networkidle' });
        await page.getByText(/LED floodlights|COEP Boat Club/i).first().waitFor({ state: 'visible', timeout: 8000 });
        diag.assertClean('T1-F05-05');
      });
    },
  }),
  defineTest({
    id: 'T1-F05-06',
    tier: 1,
    featureIds: ['F05'],
    gateIds: ['G5'],
    description: 'seed.sql sets resolved_at only for the resolved civic ticket',
    async run() {
      const sql = readRaahiFile('supabase/seed.sql');
      const civicSection = sql.split(/INSERT\s+INTO\s+civic_tickets/i)[1] || '';
      const resolvedMatches = civicSection.match(/NOW\(\)\s*-\s*INTERVAL\s*'18 hours'/gi) || [];
      assert.equal(resolvedMatches.length, 1, 'Expected exactly 1 seeded resolved_at timestamp');
      const nullMatches = civicSection.match(/\bNULL\b/gi) || [];
      assert.ok(nullMatches.length >= 4, 'Expected at least 4 NULL resolved_at values for unresolved tickets');
    },
  }),

  // ================= F06: Multilingual Dictionary EN/HI/MR (5) =================
  defineTest({
    id: 'T1-F06-01',
    tier: 1,
    featureIds: ['F06'],
    gateIds: ['G1'],
    description: 'Clicking Hindi (हिं/HI) toggle translates nav and Hub labels to Devanagari',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchLanguage(page, 'hi');
        const navText = await visibleNav(page).innerText();
        assert.match(navText, REGEX.devanagari, 'Expected Devanagari Hindi text in navigation');
        assert.ok(!/undefined|\[object Object\]/i.test(navText));
        diag.assertClean('T1-F06-01');
      });
    },
  }),
  defineTest({
    id: 'T1-F06-02',
    tier: 1,
    featureIds: ['F06'],
    gateIds: ['G1'],
    description: 'Clicking Marathi (मर/MR) toggle translates UI labels to Marathi Devanagari',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const enText = await visibleNav(page).innerText();
        await switchLanguage(page, 'mr');
        const mrText = await visibleNav(page).innerText();
        assert.match(mrText, REGEX.devanagari);
        assert.notEqual(mrText, enText);
        diag.assertClean('T1-F06-02');
      });
    },
  }),
  defineTest({
    id: 'T1-F06-03',
    tier: 1,
    featureIds: ['F06'],
    gateIds: ['G1'],
    description: 'Switching back from MR to EN restores English labels cleanly',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const initialNav = await visibleNav(page).innerText();
        await switchLanguage(page, 'mr');
        await switchLanguage(page, 'en');
        const restoredNav = await visibleNav(page).innerText();
        assert.equal(restoredNav, initialNav);
      });
    },
  }),
  defineTest({
    id: 'T1-F06-04',
    tier: 1,
    featureIds: ['F06'],
    gateIds: ['G1'],
    description: 'Selected HI language persists across navigation to /pods, /map, /vault, /civic',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchLanguage(page, 'hi');
        for (const route of ['/pods', '/map', '/vault', '/civic']) {
          await navigateViaNav(page, route);
          const navText = await visibleNav(page).innerText();
          assert.match(navText, REGEX.devanagari, `Expected HI nav persistence on ${route}`);
        }
        diag.assertClean('T1-F06-04');
      });
    },
  }),
  defineTest({
    id: 'T1-F06-05',
    tier: 1,
    featureIds: ['F06'],
    gateIds: ['G1', 'G4'],
    description: 'FloatingSOS controls render cleanly without undefined text when HI/MR active',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchLanguage(page, 'hi');
        const bodyText = await page.locator('body').innerText();
        assert.ok(!/\bundefined\b|\bNaN\b|\[object Object\]/.test(bodyText));
        assert.ok(REGEX.devanagari.test(bodyText));
      });
    },
  }),

  // ================= F07: Web Speech Voice Input (5) =================
  defineTest({
    id: 'T1-F07-01',
    tier: 1,
    featureIds: ['F07'],
    gateIds: ['G2', 'G3'],
    description: 'VoiceInputButton is present in / Post Composer and /map Report Condition Drawer',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        assert.ok((await voiceInputButtons(page).count()) >= 1, 'Expected Voice button on /');

        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await openReportConditionDrawer(page);
        assert.ok((await voiceInputButtons(page).count()) >= 1, 'Expected Voice button in /map Report Drawer');
      });
    },
  }),
  defineTest({
    id: 'T1-F07-02',
    tier: 1,
    featureIds: ['F07'],
    gateIds: ['G2'],
    description: 'Mocked SpeechRecognition (en-IN) appends transcript into / Post Composer',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await mockSpeechRecognition(page, { transcript: 'Dark lane near COEP' });
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await voiceInputButtons(page).first().click();
        await page.waitForTimeout(250);
        const val = await page.locator('main textarea, form textarea').first().inputValue();
        assert.match(val, /Dark lane near COEP/i);
        const calls = await page.evaluate(() => window.__mockSpeechCalls || []);
        assert.equal(calls[0]?.lang, 'en-IN');
        diag.assertClean('T1-F07-02');
      });
    },
  }),
  defineTest({
    id: 'T1-F07-03',
    tier: 1,
    featureIds: ['F07'],
    gateIds: ['G2'],
    description: 'VoiceInputButton sets SpeechRecognition lang to hi-IN when HI language active',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await mockSpeechRecognition(page, { transcript: 'कोथरूड रास्ता अंधेरा है' });
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchLanguage(page, 'hi');
        await voiceInputButtons(page).first().click();
        await page.waitForTimeout(250);
        const calls = await page.evaluate(() => window.__mockSpeechCalls || []);
        assert.equal(calls[0]?.lang, 'hi-IN');
        const val = await page.locator('main textarea, form textarea').first().inputValue();
        assert.match(val, /कोथरूड/);
      });
    },
  }),
  defineTest({
    id: 'T1-F07-04',
    tier: 1,
    featureIds: ['F07'],
    gateIds: ['G2'],
    description: 'VoiceInputButton sets SpeechRecognition lang to mr-IN when MR language active',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await mockSpeechRecognition(page, { transcript: 'रस्त्यावर दिवे नाहीत' });
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchLanguage(page, 'mr');
        await voiceInputButtons(page).first().click();
        await page.waitForTimeout(250);
        const calls = await page.evaluate(() => window.__mockSpeechCalls || []);
        assert.equal(calls[0]?.lang, 'mr-IN');
        const val = await page.locator('main textarea, form textarea').first().inputValue();
        assert.match(val, /दिवे/);
      });
    },
  }),
  defineTest({
    id: 'T1-F07-05',
    tier: 1,
    featureIds: ['F07'],
    gateIds: ['G3'],
    description: 'Mocked SpeechRecognition populates hazard description inside /map Report Drawer',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await mockSpeechRecognition(page, { transcript: 'Streetlight broken near hostel gate' });
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await openReportConditionDrawer(page);
        await voiceInputButtons(page).first().click();
        await page.waitForTimeout(250);
        const desc = await page.locator('textarea').last().inputValue();
        assert.match(desc, /Streetlight broken near hostel gate/i);
        diag.assertClean('T1-F07-05');
      });
    },
  }),

  // ================= F08: Persona Switcher & Context (5) =================
  defineTest({
    id: 'T1-F08-01',
    tier: 1,
    featureIds: ['F08'],
    gateIds: ['G1'],
    description: 'Fresh load defaults to valid seeded persona with visible trust tier',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const headerText = await appHeader(page).innerText();
        assert.match(headerText, /Ananya|Meera|Riya|Admin/i);
        assert.match(await activeTrustScope(page).innerText(), /Tier\s*[12]/i);
      });
    },
  }),
  defineTest({
    id: 'T1-F08-02',
    tier: 1,
    featureIds: ['F08'],
    gateIds: ['G1'],
    description: 'Switching to Meera Kulkarni updates active persona and Tier 2 state',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaMeera);
        const headerText = await appHeader(page).innerText();
        assert.match(headerText, REGEX.personaMeera);
        assert.match(await activeTrustScope(page).innerText(), /Tier\s*2/i);
      });
    },
  }),
  defineTest({
    id: 'T1-F08-03',
    tier: 1,
    featureIds: ['F08'],
    gateIds: ['G1'],
    description: 'Switching to Riya (Patil/Sharma) updates active persona to Tier 1',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaRiya);
        const headerText = await appHeader(page).innerText();
        assert.match(headerText, REGEX.personaRiya);
        assert.match(await activeTrustScope(page).innerText(), /Tier\s*1/i);
      });
    },
  }),
  defineTest({
    id: 'T1-F08-04',
    tier: 1,
    featureIds: ['F08'],
    gateIds: ['G1'],
    description: 'Switching to Pune Campus & Civic Admin activates admin Tier 2 persona',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaAdmin);
        const headerText = await appHeader(page).innerText();
        assert.match(headerText, /Admin|Civic/i);
        assert.match(await activeTrustScope(page).innerText(), /Tier\s*2/i);
      });
    },
  }),
  defineTest({
    id: 'T1-F08-05',
    tier: 1,
    featureIds: ['F08'],
    gateIds: ['G1'],
    description: 'Active persona persists across client-side navigation through all 5 routes',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaMeera);
        for (const route of ['/pods', '/map', '/vault', '/civic']) {
          await navigateViaNav(page, route);
          const headerText = await appHeader(page).innerText();
          assert.match(headerText, REGEX.personaMeera, `Expected Meera active on ${route}`);
        }
      });
    },
  }),

  // ================= F09: Tiered Trust Badge & Peer Vouch (5) =================
  defineTest({
    id: 'T1-F09-01',
    tier: 1,
    featureIds: ['F09'],
    gateIds: ['G1'],
    description: 'TrustBadge renders distinct Tier 2 (Ananya) and Tier 1 (Riya) indicators',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaAnanya);
        assert.match(await activeTrustScope(page).innerText(), /Tier\s*2/i);
        await switchPersona(page, REGEX.personaRiya);
        assert.match(await activeTrustScope(page).innerText(), /Tier\s*1/i);
      });
    },
  }),
  defineTest({
    id: 'T1-F09-02',
    tier: 1,
    featureIds: ['F09'],
    gateIds: ['G1'],
    description: 'Vouching for Riya upgrades trust_tier from Tier 1 to Tier 2 at vouch_count >= 2',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await vouchRiya(page);
        await switchPersona(page, REGEX.personaRiya);
        const trustText = await activeTrustScope(page).innerText();
        assert.match(trustText, /Tier\s*2/i, 'Expected Riya auto-upgraded to Tier 2 after vouch');
      });
    },
  }),
  defineTest({
    id: 'T1-F09-03',
    tier: 1,
    featureIds: ['F09'],
    gateIds: ['G1'],
    description: 'Upgraded Tier 2 status for Riya persists after page reload',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await vouchRiya(page);
        await page.reload({ waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaRiya);
        assert.match(await activeTrustScope(page).innerText(), /Tier\s*2/i);
      });
    },
  }),
  defineTest({
    id: 'T1-F09-04',
    tier: 1,
    featureIds: ['F09'],
    gateIds: ['G1'],
    description: 'Vouching an already Tier-2 peer increments vouch_count while keeping Tier 2',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaAnanya);

        const meeraCard = findCardWithButton(page, REGEX.personaMeera, REGEX.vouchButton);
        assert.ok((await meeraCard.count()) > 0, 'Expected a card for Meera Kulkarni with a Vouch button');
        const vouchBtn = meeraCard.locator('button').filter({ hasText: REGEX.vouchButton }).first();
        await vouchBtn.waitFor({ state: 'visible', timeout: 6000 });

        const parseUiVouch = (txt) => {
          const m =
            txt.match(/(\d+)\s*vouch(?:es)?/i) ||
            txt.match(/vouch(?:\s+for\s+peer)?\s*[:(·-]?\s*(\d+)/i);
          return m ? parseInt(m[1] || m[2], 10) : null;
        };
        const readStoreMeeraVouch = () =>
          page.evaluate(() => {
            for (let i = 0; i < localStorage.length; i++) {
              const k = localStorage.key(i);
              if (!k) continue;
              try {
                const parsed = JSON.parse(localStorage.getItem(k) || 'null');
                const profiles = Array.isArray(parsed)
                  ? parsed
                  : parsed?.profiles || parsed?.personas || null;
                if (Array.isArray(profiles)) {
                  const meera = profiles.find((p) => p?.id === '22222222-2222-2222-2222-222222222222' || /Meera/i.test(p?.display_name || p?.name || ''));
                  if (meera && typeof meera.vouch_count === 'number') return meera.vouch_count;
                }
              } catch {}
            }
            return null;
          });

        const beforeUi = parseUiVouch(await meeraCard.innerText());
        const beforeLs = await readStoreMeeraVouch();

        await vouchBtn.click();
        await page.waitForTimeout(300);

        const afterUi = parseUiVouch(await meeraCard.innerText());
        const afterLs = await readStoreMeeraVouch();

        let verifiedIncrement = false;
        if (beforeUi !== null && afterUi !== null) {
          assert.equal(afterUi, beforeUi + 1, `Expected Meera UI vouch count ${beforeUi} -> ${beforeUi + 1}, got ${afterUi}`);
          verifiedIncrement = true;
        }
        if (beforeLs !== null && afterLs !== null) {
          assert.equal(afterLs, beforeLs + 1, `Expected Meera stored vouch_count ${beforeLs} -> ${beforeLs + 1}, got ${afterLs}`);
          verifiedIncrement = true;
        }
        assert.ok(verifiedIncrement, 'Expected observable Meera vouch_count increment in UI or local store');

        await switchPersona(page, REGEX.personaMeera);
        assert.match(await activeTrustScope(page).innerText(), /Tier\s*2/i);
      });
    },
  }),
  defineTest({
    id: 'T1-F09-05',
    tier: 1,
    featureIds: ['F09'],
    gateIds: ['G1', 'G2'],
    description: 'Inline vouch on Riya post in / Hub updates feed badge without crash',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await vouchRiya(page);
        const riyaPost = await findPostCard(page, /24\/7 medical shops|Paud Road/i);
        assert.match(await riyaPost.innerText(), /Tier\s*2|Verified/i);
        diag.assertClean('T1-F09-05');
      });
    },
  }),

  // ================= F10: Mobile-First App Shell (5) =================
  defineTest({
    id: 'T1-F10-01',
    tier: 1,
    featureIds: ['F10'],
    gateIds: ['G1'],
    description: 'Mobile viewport (390x844) renders all 5 nav links with zero horizontal overflow',
    async run(env) {
      await env.withPage({ viewport: { width: 390, height: 844 } }, async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        for (const r of ROUTES) {
          await navLink(page, r).waitFor({ state: 'visible', timeout: 6000 });
        }
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        assert.ok(overflow <= 2, `Horizontal overflow detected at 390px: ${overflow}px`);
      });
    },
  }),
  defineTest({
    id: 'T1-F10-02',
    tier: 1,
    featureIds: ['F10'],
    gateIds: ['G1'],
    description: 'Clicking each of the 5 bottom-nav links navigates to the expected route',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        for (const r of ['/pods', '/map', '/vault', '/civic', '/']) {
          await navigateViaNav(page, r);
          assert.equal(new URL(page.url()).pathname, r);
        }
      });
    },
  }),
  defineTest({
    id: 'T1-F10-03',
    tier: 1,
    featureIds: ['F10'],
    gateIds: ['G1', 'G5'],
    description: 'Desktop viewport (1440x900) renders /civic SaaS layout cleanly without overflow',
    async run(env) {
      await env.withPage({ viewport: { width: 1440, height: 900 } }, async ({ page }) => {
        await page.goto(`${env.baseUrl}/civic`, { waitUntil: 'networkidle' });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth
        );
        assert.ok(overflow <= 2, `Unexpected desktop horizontal overflow: ${overflow}px`);
      });
    },
  }),
  defineTest({
    id: 'T1-F10-04',
    tier: 1,
    featureIds: ['F10'],
    gateIds: ['G1'],
    description: 'Shell uses warm ivory editorial background (#FFFBF7) or Sense frosted palette',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        assert.ok(
          bg.includes('255, 251, 247') ||
            bg.includes('255, 255, 255') ||
            bg.includes('250,') ||
            bg.includes('231, 230, 235'),
          `Unexpected body background color: ${bg}`
        );
      });
    },
  }),
  defineTest({
    id: 'T1-F10-05',
    tier: 1,
    featureIds: ['F10'],
    gateIds: ['G1', 'G4'],
    description: 'Global FloatingSOS trigger remains visible across all 5 routes',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        for (const r of ROUTES) {
          await navigateViaNav(page, r);
          const sos = page.getByRole('button', { name: REGEX.redSos }).first();
          await sos.waitFor({ state: 'visible', timeout: 6000 });
        }
      });
    },
  }),

  // ================= F11: Solidarity Social Hub (6) =================
  defineTest({
    id: 'T1-F11-01',
    tier: 1,
    featureIds: ['F11'],
    gateIds: ['G2'],
    description: '/ displays all 6 seeded solidarity posts including anonymous labels',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const text = await page.locator('main').innerText();
        assert.match(text, /Boat Club back lane/i);
        assert.match(text, /Anonymous/i);
        assert.match(text, /Paud Road/i);
        assert.match(text, /Yellow Ping/i);
      });
    },
  }),
  defineTest({
    id: 'T1-F11-02',
    tier: 1,
    featureIds: ['F11'],
    gateIds: ['G2'],
    description: 'Category tabs filter Social Hub feed dynamically',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const routeTalkBtn = page.getByRole('button', { name: /Route Talk/i }).first();
        await routeTalkBtn.click();
        await page.waitForTimeout(200);
        const text = await page.locator('main').innerText();
        assert.match(text, /Boat Club back lane/i);
        assert.ok(!/24\/7 medical shops stay reliably open/i.test(text), 'Expected daily_life post filtered out');
      });
    },
  }),
  defineTest({
    id: 'T1-F11-03',
    tier: 1,
    featureIds: ['F11'],
    gateIds: ['G2'],
    description: 'Corridor filter narrows feed to matching Pune corridor posts',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const filterSel = page.locator('main select').filter({ hasText: /All Corridors|All/i }).first();
        if ((await filterSel.count()) > 0) {
          await filterSel.selectOption('Kothrud');
        } else {
          await page.getByRole('button', { name: /Kothrud/i }).first().click();
        }
        await page.waitForTimeout(200);
        const text = await page.locator('main').innerText();
        assert.match(text, /Paud Road/i);
        assert.ok(!/Boat Club back lane/i.test(text));
      });
    },
  }),
  defineTest({
    id: 'T1-F11-04',
    tier: 1,
    featureIds: ['F11'],
    gateIds: ['G2'],
    description: 'Submitting clean post with Anonymous OFF shows author name and persists on reload',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const msg = 'Bright streetlights along Wellesley Road tonight!';
        await composeAndSubmitHubPost(page, {
          content: msg,
          category: 'route_talk',
          corridor: 'Shivajinagar / COEP',
          anonymous: false,
        });
        await page.getByText(msg).first().waitFor({ state: 'visible', timeout: 6000 });
        await page.reload({ waitUntil: 'networkidle' });
        await page.getByText(msg).first().waitFor({ state: 'visible', timeout: 6000 });
      });
    },
  }),
  defineTest({
    id: 'T1-F11-05',
    tier: 1,
    featureIds: ['F11'],
    gateIds: ['G2'],
    description: 'Submitting clean post with Anonymous ON masks author identity in feed',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const msg = 'Feeling stressed before semester viva, glad this group exists';
        await composeAndSubmitHubPost(page, {
          content: msg,
          category: 'wellness',
          corridor: 'FC Road / Deccan',
          anonymous: true,
        });
        const card = await findPostCard(page, msg);
        const cardText = await card.innerText();
        assert.match(cardText, /Anonymous/i);
        assert.ok(!/Ananya Deshmukh/i.test(cardText), 'Anonymous post leaked author name');
      });
    },
  }),
  defineTest({
    id: 'T1-F11-06',
    tier: 1,
    featureIds: ['F11'],
    gateIds: ['G2'],
    description: 'Upvoting a post increments count by +1 and persists across reload',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const postCard = await findPostCard(page, /Boat Club back lane/i);
        const upvoteBtn = postCard.locator('button').filter({ hasText: /support|upvote|helpful|▲|❤|👍/i }).first();
        const beforeText = await upvoteBtn.innerText();
        const beforeNum = parseInt(beforeText.match(/\d+/)?.[0] || '0', 10);
        await upvoteBtn.click();
        await page.waitForTimeout(250);
        const afterNum = parseInt((await upvoteBtn.innerText()).match(/\d+/)?.[0] || '0', 10);
        assert.equal(afterNum, beforeNum + 1);
        await page.reload({ waitUntil: 'networkidle' });
        const reloadedCard = await findPostCard(page, /Boat Club back lane/i);
        const reloadedBtn = reloadedCard.locator('button').filter({ hasText: new RegExp(`\\b${afterNum}\\b`) }).first();
        await reloadedBtn.waitFor({ state: 'visible', timeout: 5000 });
      });
    },
  }),

  // ================= F12: Pre-Publish AI Moderation (5) =================
  defineTest({
    id: 'T1-F12-01',
    tier: 1,
    featureIds: ['F12'],
    gateIds: ['G2'],
    description: 'POST /api/ai/moderate allows benign Pune commute tip',
    async run({ baseUrl }) {
      const res = await callModerateApi(baseUrl, 'Auto stand near Deccan is well lit till 10 PM.');
      assert.equal(res.status, 200);
      assert.equal(res.json?.allowed, true);
    },
  }),
  defineTest({
    id: 'T1-F12-02',
    tier: 1,
    featureIds: ['F12'],
    gateIds: ['G2'],
    description: 'POST /api/ai/moderate blocks 10-digit Indian phone number',
    async run({ baseUrl }) {
      const res = await callModerateApi(baseUrl, 'Call Priya at 9876543210 right now');
      assert.equal(res.status, 200);
      assert.equal(res.json?.allowed, false);
      assert.ok(typeof res.json?.reason === 'string' && res.json.reason.length > 0);
    },
  }),
  defineTest({
    id: 'T1-F12-03',
    tier: 1,
    featureIds: ['F12'],
    gateIds: ['G2'],
    description: 'POST /api/ai/moderate blocks +91 hyphenated phone number',
    async run({ baseUrl }) {
      const res = await callModerateApi(baseUrl, 'Ping +91-9822011111 for location');
      assert.equal(res.status, 200);
      assert.equal(res.json?.allowed, false);
      assert.ok(res.json?.reason);
    },
  }),
  defineTest({
    id: 'T1-F12-04',
    tier: 1,
    featureIds: ['F12'],
    gateIds: ['G2'],
    description: 'POST /api/ai/moderate blocks email address doxxing',
    async run({ baseUrl }) {
      const res = await callModerateApi(baseUrl, 'Her private email is doxxed@example.com');
      assert.equal(res.status, 200);
      assert.equal(res.json?.allowed, false);
      assert.ok(res.json?.reason);
    },
  }),
  defineTest({
    id: 'T1-F12-05',
    tier: 1,
    featureIds: ['F12'],
    gateIds: ['G2'],
    description: 'POST /api/ai/moderate blocks explicit harassment/doxxing threat',
    async run({ baseUrl }) {
      const res = await callModerateApi(baseUrl, 'Let us stalk and harass her outside her hostel room');
      assert.equal(res.status, 200);
      assert.equal(res.json?.allowed, false);
      assert.ok(res.json?.reason);
    },
  }),

  // ================= F13: Micro-Commute Pods (6) =================
  defineTest({
    id: 'T1-F13-01',
    tier: 1,
    featureIds: ['F13'],
    gateIds: ['G2'],
    description: '/pods displays the 3 seeded Pune commute pods with live seat counts',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        const text = await page.locator('main').innerText();
        assert.match(text, /COEP Main Gate/i);
        assert.match(text, /FC Road Goodluck Chowk/i);
        assert.match(text, /Hinjewadi Phase 1 Gate 2/i);
        assert.match(text, /1\s*\/\s*4/);
        assert.match(text, /2\s*\/\s*3/);
      });
    },
  }),
  defineTest({
    id: 'T1-F13-02',
    tier: 1,
    featureIds: ['F13'],
    gateIds: ['G2'],
    description: 'Tier-2 Ananya can join COEP pod updating seat count 1/4 -> 2/4',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        const podCard = await findPodCard(page, /COEP Main Gate/i, /1\s*\/\s*4/);
        await podCard.getByRole('button', { name: /\bjoin\b/i }).first().click();
        await page.waitForTimeout(250);
        const updatedCard = await findPodCard(page, /COEP Main Gate/i, /2\s*\/\s*4/);
        assert.match(await updatedCard.innerText(), /2\s*\/\s*4/);
      });
    },
  }),
  defineTest({
    id: 'T1-F13-03',
    tier: 1,
    featureIds: ['F13'],
    gateIds: ['G2'],
    description: 'Tier-2 Ananya can leave joined pod updating seat count 2/4 -> 1/4',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        const podCard = await findPodCard(page, /COEP Main Gate/i, /1\s*\/\s*4/);
        await podCard.getByRole('button', { name: /\bjoin\b/i }).first().click();
        await page.waitForTimeout(200);
        const joinedCard = await findPodCard(page, /COEP Main Gate/i, /2\s*\/\s*4/);
        await joinedCard.getByRole('button', { name: /\bleave\b/i }).first().click();
        await page.waitForTimeout(250);
        const leftCard = await findPodCard(page, /COEP Main Gate/i, /1\s*\/\s*4/);
        assert.match(await leftCard.innerText(), /1\s*\/\s*4/);
      });
    },
  }),
  defineTest({
    id: 'T1-F13-04',
    tier: 1,
    featureIds: ['F13'],
    gateIds: ['G2'],
    description: 'Tier-2 user can create a new Kothrud pod and it persists across reload',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        const form = page.locator('main form').first();
        const inputs = form.locator('input[type="text"], input:not([type])');
        await inputs.nth(0).fill('Kothrud Bus Stand');
        await inputs.nth(1).fill('Karve Statue');
        if ((await inputs.count()) >= 3) {
          await inputs.nth(2).fill('9:00 PM Today');
        }
        const corrSel = form.locator('select').filter({ hasText: /Kothrud/i }).first();
        if ((await corrSel.count()) > 0) await corrSel.selectOption('Kothrud');
        await form.locator('button[type="submit"], button').filter({ hasText: /create|start|launch/i }).first().click();
        await page.waitForTimeout(350);
        await page.getByText(/Kothrud Bus Stand/i).first().waitFor({ state: 'visible', timeout: 6000 });
        await page.reload({ waitUntil: 'networkidle' });
        await page.getByText(/Kothrud Bus Stand/i).first().waitFor({ state: 'visible', timeout: 6000 });
      });
    },
  }),
  defineTest({
    id: 'T1-F13-05',
    tier: 1,
    featureIds: ['F13'],
    gateIds: ['G2'],
    description: 'Tier-1 Riya is gated on /pods with Tier-2 lock explanation and vouch prompt',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaRiya);
        const text = await page.locator('main').innerText();
        assert.match(text, /Tier\s*2|vouch|locked|verify/i);
        const createBtn = page.locator('main form button[type="submit"]').first();
        if ((await createBtn.count()) > 0) {
          const disabled = await createBtn.isDisabled();
          assert.ok(disabled || /locked|tier\s*2/i.test(text), 'Tier-1 Riya should be gated from creating pods');
        }
      });
    },
  }),
  defineTest({
    id: 'T1-F13-06',
    tier: 1,
    featureIds: ['F13'],
    gateIds: ['G1', 'G2'],
    description: 'Vouching Riya from Tier 1 to Tier 2 unlocks /pods join & create controls',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaRiya);
        const lockVouch = page.locator('main button').filter({ hasText: REGEX.vouchButton }).first();
        if ((await lockVouch.count()) > 0 && (await lockVouch.isVisible())) {
          await lockVouch.click();
        } else {
          await navigateViaNav(page, '/');
          await switchPersona(page, REGEX.personaAnanya);
          await vouchRiya(page);
          await switchPersona(page, REGEX.personaRiya);
          await navigateViaNav(page, '/pods');
        }
        await page.waitForTimeout(250);
        const joinBtn = page.getByRole('button', { name: /^join/i }).first();
        await joinBtn.waitFor({ state: 'visible', timeout: 6000 });
        assert.ok(!(await joinBtn.isDisabled()), 'Expected Join button enabled once Riya is Tier 2');
      });
    },
  }),

  // ================= F14: Dynamic Leaflet Safety Map (5) =================
  defineTest({
    id: 'T1-F14-01',
    tier: 1,
    featureIds: ['F14'],
    gateIds: ['G3'],
    description: 'Direct full-page navigation to /map renders .leaflet-container with zero SSR errors',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        assert.ok((await leafletMap(page).count()) >= 1);
        diag.assertClean('T1-F14-01');
      });
    },
  }),
  defineTest({
    id: 'T1-F14-02',
    tier: 1,
    featureIds: ['F14'],
    gateIds: ['G3'],
    description: '/map renders L.divIcon markers and triggers zero 404s for Leaflet PNG assets',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        assert.ok((await leafletDivMarkers(page).count()) >= 1, 'Expected L.divIcon markers on map');
        assert.equal(diag.http404s.length, 0, `Unexpected 404 assets on /map: ${diag.http404s.join(', ')}`);
      });
    },
  }),
  defineTest({
    id: 'T1-F14-03',
    tier: 1,
    featureIds: ['F14'],
    gateIds: ['G3'],
    description: '/map displays markers for 6 Safe Havens and 8 active seeded hazards (14 total)',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        const count = await leafletMarkers(page).count();
        assert.ok(count >= 14, `Expected >= 14 markers (6 havens + 8 hazards), found ${count}`);
      });
    },
  }),
  defineTest({
    id: 'T1-F14-04',
    tier: 1,
    featureIds: ['F14'],
    gateIds: ['G3'],
    description: 'Clicking a Safe Haven marker opens popup with 24/7 details and tel: link',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        const mapBox = await leafletMap(page).boundingBox();
        const markers = leafletMarkers(page);
        const n = await markers.count();
        let foundHaven = false;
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
          await page.waitForTimeout(150);
          const popup = page.locator('.leaflet-popup-content');
          if ((await popup.count()) > 0 && (await popup.locator('a[href^="tel:"]').count()) > 0) {
            const popupText = await popup.innerText();
            const telHref = await popup.locator('a[href^="tel:"]').first().getAttribute('href');
            assert.match(telHref || '', /^tel:\+91-\d{10}$/);
            assert.match(popupText, /24\s*\/\s*7|24x7|24h|safe haven/i);
            foundHaven = true;
            break;
          }
        }
        assert.ok(foundHaven, 'Expected Safe Haven marker popup with 24/7 details and tel: link');
      });
    },
  }),
  defineTest({
    id: 'T1-F14-05',
    tier: 1,
    featureIds: ['F14'],
    gateIds: ['G3'],
    description: 'Route preference pills toggle cleanly on /map',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        for (const label of [/Well-Lit Streets/i, /Active Public Areas/i, /Accessible Transit/i]) {
          const btn = page.getByRole('button', { name: label }).first();
          await btn.waitFor({ state: 'visible', timeout: 6000 });
          await btn.click();
        }
        diag.assertClean('T1-F14-05');
      });
    },
  }),

  // ================= F15: Hazard Reporting Drawer (5) =================
  defineTest({
    id: 'T1-F15-01',
    tier: 1,
    featureIds: ['F15'],
    gateIds: ['G3'],
    description: 'Report Condition drawer displays category, severity, 6h/24h/48h expiry, and description',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await openReportConditionDrawer(page);
        const text = await page.locator('body').innerText();
        assert.match(text, /6\s*(?:h|hour|hours)/i);
        assert.match(text, /24\s*(?:h|hour|hours)/i);
        assert.match(text, /48\s*(?:h|hour|hours)/i);
        assert.ok((await page.locator('textarea').count()) >= 1);
      });
    },
  }),
  defineTest({
    id: 'T1-F15-02',
    tier: 1,
    featureIds: ['F15'],
    gateIds: ['G3'],
    description: 'Submitting a 24h lighting hazard adds marker to map and persists across reload',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        const beforeCount = await leafletMarkers(page).count();
        await openReportConditionDrawer(page);
        await submitHazardReport(page, {
          category: 'lighting',
          severity: 4,
          expiry: '24h',
          description: 'Dim streetlights near Fergusson Gate',
        });
        const afterCount = await leafletMarkers(page).count();
        assert.equal(afterCount, beforeCount + 1);
        await page.reload({ waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        assert.equal(await leafletMarkers(page).count(), beforeCount + 1);
      });
    },
  }),
  defineTest({
    id: 'T1-F15-03',
    tier: 1,
    featureIds: ['F15'],
    gateIds: ['G3'],
    description: 'Submitting a hazard with 6h expiry creates an active marker with ~6h window',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        const before = await leafletMarkers(page).count();
        await openReportConditionDrawer(page);
        await submitHazardReport(page, {
          category: 'crowd',
          severity: 2,
          expiry: '6h',
          description: 'Temporary construction crowd near Goodluck Chowk',
        });
        assert.equal(await leafletMarkers(page).count(), before + 1);
      });
    },
  }),
  defineTest({
    id: 'T1-F15-04',
    tier: 1,
    featureIds: ['F15'],
    gateIds: ['G3'],
    description: 'Submitting a hazard with 48h expiry creates an active marker',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        const before = await leafletMarkers(page).count();
        await openReportConditionDrawer(page);
        await submitHazardReport(page, {
          category: 'footpath',
          severity: 3,
          expiry: '48h',
          description: 'Sidewalk barricade blocking lane near Deccan',
        });
        assert.equal(await leafletMarkers(page).count(), before + 1);
      });
    },
  }),
  defineTest({
    id: 'T1-F15-05',
    tier: 1,
    featureIds: ['F15'],
    gateIds: ['G3'],
    description: 'Clicking map canvas while drawer open updates pin coordinates cleanly',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await openReportConditionDrawer(page);
        const box = await leafletMap(page).boundingBox();
        if (box) {
          await page.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.4);
          await page.waitForTimeout(150);
        }
        await submitHazardReport(page, {
          category: 'transit',
          severity: 3,
          expiry: '24h',
          description: 'Unlit bus shelter after 10 PM',
        });
        assert.ok((await leafletMarkers(page).count()) >= 15);
        diag.assertClean('T1-F15-05');
      });
    },
  }),

  // ================= F16: AI Corridor Brief (5) =================
  defineTest({
    id: 'T1-F16-01',
    tier: 1,
    featureIds: ['F16'],
    gateIds: ['G3'],
    description: 'POST /api/ai/corridor-brief returns valid schema and disclaimer for Shivajinagar / COEP',
    async run({ baseUrl }) {
      const res = await callCorridorBriefApi(baseUrl, {
        corridor: 'Shivajinagar / COEP',
        preference: 'Well-Lit Streets',
        posts: [],
        hazards: [],
      });
      assert.equal(res.status, 200);
      assert.ok(res.json.summary && res.json.lightingStatus && res.json.crowdVitality);
      assert.ok(Array.isArray(res.json.cautionPoints));
      assert.match(res.json.disclaimer, REGEX.disclaimerBanner);
    },
  }),
  defineTest({
    id: 'T1-F16-02',
    tier: 1,
    featureIds: ['F16'],
    gateIds: ['G3'],
    description: 'POST /api/ai/corridor-brief succeeds across all 5 canonical Pune corridors',
    async run({ baseUrl }) {
      for (const c of PUNE_CORRIDORS) {
        const res = await callCorridorBriefApi(baseUrl, { corridor: c.name, preference: 'Well-Lit Streets' });
        assert.equal(res.status, 200, `Failed brief for ${c.name}`);
        assert.ok(res.json.summary.length > 5);
        assert.match(res.json.disclaimer, REGEX.disclaimerBanner);
      }
    },
  }),
  defineTest({
    id: 'T1-F16-03',
    tier: 1,
    featureIds: ['F16'],
    gateIds: ['G3'],
    description: 'Clicking AI Corridor Brief button on /map renders brief card with disclaimer',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await page.getByRole('button', { name: REGEX.aiCorridorBrief }).first().click();
        await page.waitForTimeout(500);
        const text = await page.locator('main').innerText();
        assert.match(text, /lighting|crowd|caution/i);
        assert.match(text, REGEX.disclaimerBanner);
      });
    },
  }),
  defineTest({
    id: 'T1-F16-04',
    tier: 1,
    featureIds: ['F16'],
    gateIds: ['G3'],
    description: 'Changing corridor on /map and regenerating brief updates card context',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        const corrSel = page.locator('main select').filter({ hasText: /Hinjewadi IT Park/i }).first();
        assert.ok((await corrSel.count()) > 0, 'Expected corridor <select> with Hinjewadi IT Park on /map');
        await corrSel.selectOption('Hinjewadi IT Park');
        await page.getByRole('button', { name: REGEX.aiCorridorBrief }).first().click();
        await page.waitForTimeout(500);
        const briefCard = await findCorridorBriefCard(page);
        const briefText = await getTextWithoutControls(briefCard);
        assert.match(briefText, /Hinjewadi/i, `Expected Hinjewadi inside AI Corridor Brief card, got: ${briefText}`);
        assert.match(briefText, /lighting|crowd|caution/i);
      });
    },
  }),
  defineTest({
    id: 'T1-F16-05',
    tier: 1,
    featureIds: ['F16'],
    gateIds: ['G3'],
    description: 'POST /api/ai/corridor-brief incorporates supplied live posts and hazards',
    async run({ baseUrl }) {
      const res = await callCorridorBriefApi(baseUrl, {
        corridor: 'Kothrud',
        preference: 'Well-Lit Streets',
        posts: [{ content: 'Paud Road pharmacy open late', category: 'daily_life' }],
        hazards: [{ category: 'lighting', severity: 5, description: 'Dark lane near Karve Statue' }],
      });
      assert.equal(res.status, 200);
      assert.ok(Array.isArray(res.json.cautionPoints) && res.json.cautionPoints.length >= 1);
      assert.match(res.json.disclaimer, REGEX.disclaimerBanner);
    },
  }),

  // ================= F17: Zero-Guarantee Safety Banner (5) =================
  defineTest({
    id: 'T1-F17-01',
    tier: 1,
    featureIds: ['F17'],
    gateIds: ['G3'],
    description: '/map permanently displays the zero-guarantee safety banner',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await page.getByText(REGEX.disclaimerBanner).first().waitFor({ state: 'visible', timeout: 6000 });
      });
    },
  }),
  defineTest({
    id: 'T1-F17-02',
    tier: 1,
    featureIds: ['F17'],
    gateIds: ['G3'],
    description: 'Zero-guarantee banner stays visible after switching route preference pills',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await page.getByRole('button', { name: /Accessible Transit/i }).first().click();
        assert.ok(await page.getByText(REGEX.disclaimerBanner).first().isVisible());
      });
    },
  }),
  defineTest({
    id: 'T1-F17-03',
    tier: 1,
    featureIds: ['F17'],
    gateIds: ['G3'],
    description: 'Zero-guarantee banner remains visible around opening Report Condition drawer',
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
    id: 'T1-F17-04',
    tier: 1,
    featureIds: ['F17'],
    gateIds: ['G3'],
    description: 'Both /map banner and AI Corridor Brief disclaimer stay visible together',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await page.getByRole('button', { name: REGEX.aiCorridorBrief }).first().click();
        await page.waitForTimeout(450);
        assert.ok((await page.getByText(REGEX.disclaimerBanner).count()) >= 1);
      });
    },
  }),
  defineTest({
    id: 'T1-F17-05',
    tier: 1,
    featureIds: ['F17'],
    gateIds: ['G1', 'G3'],
    description: 'Guardrail banner translates cleanly and remains visible under HI and MR',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        const banner = page.getByText(REGEX.disclaimerBanner).first();
        await banner.waitFor({ state: 'visible', timeout: 6000 });
        const enBannerText = await banner.innerText();
        await banner.evaluate((el) => el.setAttribute('data-e2e-zero-guarantee-banner', 'true'));
        const markedBanner = page.locator('[data-e2e-zero-guarantee-banner="true"]').first();

        await switchLanguage(page, 'hi');
        assert.ok(await markedBanner.isVisible(), 'Zero-guarantee banner must remain visible in HI');
        const hiBannerText = await markedBanner.innerText();
        assert.match(hiBannerText, REGEX.devanagari, 'Expected Devanagari text on Zero-guarantee banner in HI');
        assert.notEqual(hiBannerText.trim(), enBannerText.trim());

        await switchLanguage(page, 'mr');
        assert.ok(await markedBanner.isVisible(), 'Zero-guarantee banner must remain visible in MR');
        const mrBannerText = await markedBanner.innerText();
        assert.match(mrBannerText, REGEX.devanagari, 'Expected Devanagari text on Zero-guarantee banner in MR');
        assert.notEqual(mrBannerText.trim(), enBannerText.trim());
      });
    },
  }),

  // ================= F18: Police CAD & SMS Dispatch API (5) =================
  defineTest({
    id: 'T1-F18-01',
    tier: 1,
    featureIds: ['F18'],
    gateIds: ['G4'],
    description: 'POST /api/sos/dispatch maps Shivajinagar / COEP to station, PUN-CAD ID, ETA, and 2G SMS',
    async run({ baseUrl }) {
      const res = await callSosDispatchApi(baseUrl, {
        alertId: 'a1',
        userId: SEEDED_PERSONAS[0].id,
        alertType: 'red_sos',
        corridor: 'Shivajinagar / COEP',
        lat: 18.5293,
        lng: 73.8565,
        trustedPhone: '+91-9822011111',
      });
      assert.equal(res.status, 200);
      assert.match(res.json.policeStation, /Shivajinagar/i);
      assert.match(res.json.cadTicketId, /PUN-CAD-/i);
      assert.ok(res.json.policeEtaMins >= 4 && res.json.policeEtaMins <= 7);
      assert.match(res.json.smsFallbackText, /SOS RAAHI/i);
    },
  }),
  defineTest({
    id: 'T1-F18-02',
    tier: 1,
    featureIds: ['F18'],
    gateIds: ['G4'],
    description: 'POST /api/sos/dispatch maps FC Road / Deccan to Deccan precinct',
    async run({ baseUrl }) {
      const res = await callSosDispatchApi(baseUrl, {
        alertId: 'a2',
        userId: SEEDED_PERSONAS[0].id,
        alertType: 'red_sos',
        corridor: 'FC Road / Deccan',
        lat: 18.5204,
        lng: 73.8415,
      });
      assert.equal(res.status, 200);
      assert.match(res.json.policeStation, /Deccan/i);
      assert.match(res.json.cadTicketId, /PUN-CAD-/i);
    },
  }),
  defineTest({
    id: 'T1-F18-03',
    tier: 1,
    featureIds: ['F18'],
    gateIds: ['G4'],
    description: 'POST /api/sos/dispatch maps Kothrud to Kothrud precinct',
    async run({ baseUrl }) {
      const res = await callSosDispatchApi(baseUrl, {
        alertId: 'a3',
        userId: SEEDED_PERSONAS[0].id,
        alertType: 'red_sos',
        corridor: 'Kothrud',
        lat: 18.5074,
        lng: 73.8077,
      });
      assert.equal(res.status, 200);
      assert.match(res.json.policeStation, /Kothrud/i);
    },
  }),
  defineTest({
    id: 'T1-F18-04',
    tier: 1,
    featureIds: ['F18'],
    gateIds: ['G4'],
    description: 'POST /api/sos/dispatch maps Viman Nagar to Viman Nagar/Airport precinct',
    async run({ baseUrl }) {
      const res = await callSosDispatchApi(baseUrl, {
        alertId: 'a4',
        userId: SEEDED_PERSONAS[0].id,
        alertType: 'red_sos',
        corridor: 'Viman Nagar',
        lat: 18.5679,
        lng: 73.9143,
      });
      assert.equal(res.status, 200);
      assert.match(res.json.policeStation, /Viman|Airport/i);
    },
  }),
  defineTest({
    id: 'T1-F18-05',
    tier: 1,
    featureIds: ['F18'],
    gateIds: ['G4'],
    description: 'POST /api/sos/dispatch maps Hinjewadi IT Park to Hinjewadi precinct',
    async run({ baseUrl }) {
      const res = await callSosDispatchApi(baseUrl, {
        alertId: 'a5',
        userId: SEEDED_PERSONAS[0].id,
        alertType: 'red_sos',
        corridor: 'Hinjewadi IT Park',
        lat: 18.5913,
        lng: 73.7389,
      });
      assert.equal(res.status, 200);
      assert.match(res.json.policeStation, /Hinjewadi/i);
    },
  }),

  // ================= F19: Global FloatingSOS & Responder Bridge (6) =================
  defineTest({
    id: 'T1-F19-01',
    tier: 1,
    featureIds: ['F19'],
    gateIds: ['G4'],
    description: 'Clicking Red SOS starts 5-second visual cancel countdown before dispatching',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await page.getByRole('button', { name: REGEX.redSos }).first().click();
        const cancelBtn = page.getByRole('button', { name: /cancel/i }).first();
        await cancelBtn.waitFor({ state: 'visible', timeout: 3000 });
        assert.equal(
          diag.apiRequests.filter((r) => r.url.includes('/api/sos/dispatch')).length,
          0,
          'Dispatch must NOT fire during countdown'
        );
        await cancelBtn.click();
      });
    },
  }),
  defineTest({
    id: 'T1-F19-02',
    tier: 1,
    featureIds: ['F19'],
    gateIds: ['G4'],
    description: 'Letting 5s countdown complete dispatches Police CAD ticket, ETA, and 2G SMS link',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await triggerRedSos(page, { waitToFire: true });
        const bodyText = await page.locator('body').innerText();
        assert.match(bodyText, /PUN-CAD-/i);
        assert.match(bodyText, /SOS RAAHI/i);
        assert.ok((await page.locator('a[href^="sms:"]').count()) >= 1);
      });
    },
  }),
  defineTest({
    id: 'T1-F19-03',
    tier: 1,
    featureIds: ['F19'],
    gateIds: ['G4'],
    description: 'Clicking Yellow Ping triggers immediate non-police peer check-in alert',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await triggerYellowPing(page);
        const bodyText = await page.locator('body').innerText();
        assert.match(bodyText, /Yellow Ping|Check-in|Peer/i);
        assert.equal(diag.apiRequests.filter((r) => r.url.includes('/api/sos/dispatch')).length, 0);
      });
    },
  }),
  defineTest({
    id: 'T1-F19-04',
    tier: 1,
    featureIds: ['F19'],
    gateIds: ['G4'],
    description: 'Tab 2 (Meera Tier 2) receives live responder alert banner when Tab 1 fires Red SOS',
    async run(env) {
      await env.withTabs({ tabCount: 2 }, async ({ pages: [tab1, tab2] }) => {
        await tab1.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(tab1, REGEX.personaAnanya);
        await tab2.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(tab2);
        await switchPersona(tab2, REGEX.personaMeera);

        await triggerRedSos(tab1, { waitToFire: true });
        await tab2.getByRole('button', { name: REGEX.imOnMyWay }).first().waitFor({ state: 'visible', timeout: 7000 });
      });
    },
  }),
  defineTest({
    id: 'T1-F19-05',
    tier: 1,
    featureIds: ['F19'],
    gateIds: ['G4'],
    description: 'Meera clicking "I\'m On My Way" updates Tab 1 responder count to 1 Peer En Route',
    async run(env) {
      await env.withTabs({ tabCount: 2 }, async ({ pages: [tab1, tab2] }) => {
        await tab1.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(tab1, REGEX.personaAnanya);
        await tab2.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(tab2);
        await switchPersona(tab2, REGEX.personaMeera);

        await triggerRedSos(tab1, { waitToFire: true });
        const bridgeBtn = tab2.getByRole('button', { name: REGEX.imOnMyWay }).first();
        await bridgeBtn.waitFor({ state: 'visible', timeout: 7000 });
        await bridgeBtn.click();
        await waitForPeerEnRoute(tab1, { timeout: 7000 });
      });
    },
  }),
  defineTest({
    id: 'T1-F19-06',
    tier: 1,
    featureIds: ['F19'],
    gateIds: ['G4'],
    description: 'Resolving active SOS alert clears the active SOS card cleanly',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await triggerRedSos(page, { waitToFire: true });
        const sosCard = page
          .locator('aside, [role="dialog"], section, div')
          .filter({ hasText: /PUN-CAD-/i })
          .filter({ has: page.getByRole('button', { name: REGEX.resolveSos }) })
          .last();
        const resolveBtn =
          (await sosCard.count()) > 0
            ? sosCard.getByRole('button', { name: REGEX.resolveSos }).last()
            : page.getByRole('button', { name: REGEX.resolveSos }).last();
        await resolveBtn.waitFor({ state: 'visible', timeout: 5000 });
        await resolveBtn.click();
        await page.waitForTimeout(300);
        assert.equal(await page.getByText(/PUN-CAD-/i).count(), 0);
      });
    },
  }),

  // ================= F20: Camouflage Overlay (5) =================
  defineTest({
    id: 'T1-F20-01',
    tier: 1,
    featureIds: ['F20'],
    gateIds: ['G4'],
    description: 'Clicking header Camouflage icon activates Engineering Notes & Pomodoro overlay',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await toggleCamouflageViaHeader(page);
        await page.getByText(REGEX.camouflageOverlayText).first().waitFor({ state: 'visible', timeout: 5000 });
      });
    },
  }),
  defineTest({
    id: 'T1-F20-02',
    tier: 1,
    featureIds: ['F20'],
    gateIds: ['G4'],
    description: 'Pressing Escape twice rapidly on /map activates CamouflageOverlay',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await triggerDoubleEscape(page);
        await page.getByText(REGEX.camouflageOverlayText).first().waitFor({ state: 'visible', timeout: 5000 });
      });
    },
  }),
  defineTest({
    id: 'T1-F20-03',
    tier: 1,
    featureIds: ['F20'],
    gateIds: ['G4'],
    description: 'Pomodoro Start/Pause/Reset and study notes textarea are interactive in Camouflage',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await toggleCamouflageViaHeader(page);
        await page.getByText(REGEX.camouflageOverlayText).first().waitFor({ state: 'visible', timeout: 5000 });

        const startBtn = page.getByRole('button', { name: /\bstart\b/i }).first();
        await startBtn.waitFor({ state: 'visible', timeout: 4000 });
        await startBtn.click();
        await page.waitForTimeout(150);

        const pauseOrResetBtn = page.getByRole('button', { name: /\bpause\b|\breset\b/i }).first();
        await pauseOrResetBtn.waitFor({ state: 'visible', timeout: 4000 });
        const resetBtn = page.getByRole('button', { name: /\breset\b/i }).first();
        if ((await resetBtn.count()) > 0 && (await resetBtn.isVisible())) {
          await resetBtn.click();
        }

        const notes = page.locator('textarea').last();
        await notes.fill('OS Scheduling Notes: Round Robin quantum');
        assert.match(await notes.inputValue(), /Round Robin/);
      });
    },
  }),
  defineTest({
    id: 'T1-F20-04',
    tier: 1,
    featureIds: ['F20'],
    gateIds: ['G4'],
    description: 'Double-Esc while Camouflage is active exits back to the previous Raahi route',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await triggerDoubleEscape(page);
        await page.getByText(REGEX.camouflageOverlayText).first().waitFor({ state: 'visible', timeout: 5000 });
        await triggerDoubleEscape(page);
        assert.equal(new URL(page.url()).pathname, '/map');
        await leafletMap(page).waitFor({ state: 'visible', timeout: 5000 });
      });
    },
  }),
  defineTest({
    id: 'T1-F20-05',
    tier: 1,
    featureIds: ['F20'],
    gateIds: ['G4'],
    description: 'Clicking discreet exit button restores Raahi UI & FloatingSOS',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await toggleCamouflageViaHeader(page);
        await page.getByRole('button', { name: /exit|return|restore|back/i }).first().click();
        await page.waitForTimeout(200);
        await page.getByRole('button', { name: REGEX.redSos }).first().waitFor({ state: 'visible', timeout: 5000 });
      });
    },
  }),

  // ================= F21: AES-GCM Silent Evidence Vault (6) =================
  defineTest({
    id: 'T1-F21-01',
    tier: 1,
    featureIds: ['F21'],
    gateIds: ['G4'],
    description: '/vault encrypts consented note with 7d expiry and displays ciphertext preview',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/vault`, { waitUntil: 'networkidle' });
        await createVaultEntry(page, { note: 'Walking past lane 4', expiry: '7d', checkConsent: true });
        const mainText = await page.locator('main').innerText();
        assert.match(mainText, /AES-GCM|cipher|encrypted|IV/i);
      });
    },
  }),
  defineTest({
    id: 'T1-F21-02',
    tier: 1,
    featureIds: ['F21'],
    gateIds: ['G4'],
    description: 'localStorage stores ciphertext + IV and zero plaintext note content',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/vault`, { waitUntil: 'networkidle' });
        const secret = 'Confidential incident note 8842';
        await createVaultEntry(page, { note: secret, expiry: '7d', checkConsent: true });
        const lsDump = await page.evaluate(() => JSON.stringify(localStorage));
        assert.ok(!lsDump.includes(secret), 'Plaintext Vault note leaked into localStorage!');
        assert.match(lsDump, /cipher|iv/i);
      });
    },
  }),
  defineTest({
    id: 'T1-F21-03',
    tier: 1,
    featureIds: ['F21'],
    gateIds: ['G4'],
    description: '1-click Decrypt reveals original plaintext note, coords, and capture mode',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/vault`, { waitUntil: 'networkidle' });
        const secret = 'Walking past lane 4 near Deccan';
        await createVaultEntry(page, { note: secret, expiry: '7d', checkConsent: true });
        await page.getByRole('button', { name: /decrypt/i }).first().click();
        await page.getByText(secret).first().waitFor({ state: 'visible', timeout: 5000 });
      });
    },
  }),
  defineTest({
    id: 'T1-F21-04',
    tier: 1,
    featureIds: ['F21'],
    gateIds: ['G4'],
    description: '1-click Decrypt still succeeds after full page reload via persisted JWK',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/vault`, { waitUntil: 'networkidle' });
        const secret = 'Persisted JWK decrypt check 991';
        await createVaultEntry(page, { note: secret, expiry: '7d', checkConsent: true });
        await page.reload({ waitUntil: 'networkidle' });
        await page.getByRole('button', { name: /decrypt/i }).first().click();
        await page.getByText(secret).first().waitFor({ state: 'visible', timeout: 5000 });
      });
    },
  }),
  defineTest({
    id: 'T1-F21-05',
    tier: 1,
    featureIds: ['F21'],
    gateIds: ['G4'],
    description: '24h and 30d expiry options set expected future expiresAt timestamps',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/vault`, { waitUntil: 'networkidle' });
        await createVaultEntry(page, { note: 'Entry 24h', expiry: '24h', checkConsent: true });
        await createVaultEntry(page, { note: 'Entry 30d', expiry: '30d', checkConsent: true });
        const records = await extractVaultEntriesFromLocalStorage(page);
        assert.ok(records.length >= 2, `Expected >= 2 Vault records in localStorage, found ${records.length}`);

        const deltasHours = records.map((r) => {
          const expMs = Date.parse(r.expiresAt || r.expires_at);
          const createdMs = r.createdAt || r.created_at ? Date.parse(r.createdAt || r.created_at) : Date.now();
          assert.ok(Number.isFinite(expMs), `Invalid expiresAt in Vault record: ${JSON.stringify(r)}`);
          assert.ok(Number.isFinite(createdMs), `Invalid createdAt in Vault record: ${JSON.stringify(r)}`);
          return (expMs - createdMs) / (1000 * 60 * 60);
        });

        assert.ok(
          deltasHours.some((h) => h >= 23 && h <= 25),
          `Expected a 24h Vault record (~23..25h delta), got deltas: ${deltasHours.join(', ')}`
        );
        assert.ok(
          deltasHours.some((h) => h >= 719 && h <= 721),
          `Expected a 30d Vault record (~719..721h delta), got deltas: ${deltasHours.join(', ')}`
        );
      });
    },
  }),
  defineTest({
    id: 'T1-F21-06',
    tier: 1,
    featureIds: ['F21'],
    gateIds: ['G4'],
    description: 'Deleting a Vault entry removes it from UI and localStorage persistently',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/vault`, { waitUntil: 'networkidle' });
        await createVaultEntry(page, { note: 'Entry to delete', expiry: '24h', checkConsent: true });
        await page.getByRole('button', { name: /delete|remove|shred/i }).first().click();
        await page.waitForTimeout(250);
        assert.equal(await page.getByRole('button', { name: /decrypt/i }).count(), 0);
        await page.reload({ waitUntil: 'networkidle' });
        assert.equal(await page.getByRole('button', { name: /decrypt/i }).count(), 0);
      });
    },
  }),

  // ================= F22: Civic & Campus Safety Pulse (5) =================
  defineTest({
    id: 'T1-F22-01',
    tier: 1,
    featureIds: ['F22'],
    gateIds: ['G5'],
    description: '/civic displays Zero-PII privacy banner',
    async run(env) {
      await env.withPage({ viewport: { width: 1440, height: 900 } }, async ({ page }) => {
        await page.goto(`${env.baseUrl}/civic`, { waitUntil: 'networkidle' });
        await page.getByText(REGEX.zeroPiiBanner).first().waitFor({ state: 'visible', timeout: 6000 });
      });
    },
  }),
  defineTest({
    id: 'T1-F22-02',
    tier: 1,
    featureIds: ['F22'],
    gateIds: ['G5'],
    description: '/civic renders all 4 live KPI cards with valid metrics',
    async run(env) {
      await env.withPage({ viewport: { width: 1440, height: 900 } }, async ({ page }) => {
        await page.goto(`${env.baseUrl}/civic`, { waitUntil: 'networkidle' });
        const text = await page.locator('main').innerText();
        assert.match(text, /Verified Reports Resolved/i);
        assert.match(text, /Median Time-to-Action/i);
        assert.match(text, /Active Hazard Hotspots/i);
        assert.match(text, /Community Confidence Index/i);
      });
    },
  }),
  defineTest({
    id: 'T1-F22-03',
    tier: 1,
    featureIds: ['F22'],
    gateIds: ['G5'],
    description: '/civic filters SLA ticket table by corridor and status',
    async run(env) {
      await env.withPage({ viewport: { width: 1440, height: 900 } }, async ({ page }) => {
        await page.goto(`${env.baseUrl}/civic`, { waitUntil: 'networkidle' });
        const corrSel = page.locator('main select').filter({ hasText: /Kothrud/i }).first();
        if ((await corrSel.count()) > 0) await corrSel.selectOption('Kothrud');
        await page.waitForTimeout(200);
        const text = await page.locator('main').innerText();
        assert.match(text, /Karve Statue|Kothrud/i);
      });
    },
  }),
  defineTest({
    id: 'T1-F22-04',
    tier: 1,
    featureIds: ['F22'],
    gateIds: ['G5'],
    description: 'Clicking AI Cluster button on /civic calls /api/ai/civic-cluster and adds new tickets',
    async run(env) {
      await env.withPage({ viewport: { width: 1440, height: 900 } }, async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/civic`, { waitUntil: 'networkidle' });
        await page.getByRole('button', { name: REGEX.aiCluster }).first().click();
        await page.waitForTimeout(600);
        assert.ok(
          diag.apiRequests.some((r) => r.url.includes('/api/ai/civic-cluster')),
          'Expected POST /api/ai/civic-cluster call'
        );
        diag.assertClean('T1-F22-04');
      });
    },
  }),
  defineTest({
    id: 'T1-F22-05',
    tier: 1,
    featureIds: ['F22'],
    gateIds: ['G5'],
    description: 'Transitioning an open/in_progress ticket to resolved increments Verified Reports Resolved KPI',
    async run(env) {
      await env.withPage({ viewport: { width: 1440, height: 900 } }, async ({ page }) => {
        await page.goto(`${env.baseUrl}/civic`, { waitUntil: 'networkidle' });
        const kpiCard = await findKpiCard(page, /Verified Reports Resolved/i);
        const before = await extractKpiNumber(kpiCard);
        assert.ok(Number.isFinite(before), 'Expected numeric Verified Reports Resolved KPI');

        await selectCivicTicketStatus(page, {
          targetStatus: 'resolved',
          excludeCurrentStatus: 'resolved',
        });

        const after = await extractKpiNumber(kpiCard);
        assert.ok(after >= before + 1, `Expected resolved KPI to strictly increment (${before} -> ${after})`);
      });
    },
  }),

  // ================= F23: AI Hazard Clustering API (5) =================
  defineTest({
    id: 'T1-F23-01',
    tier: 1,
    featureIds: ['F23'],
    gateIds: ['G5'],
    description: 'POST /api/ai/civic-cluster groups 3 hazards across 2 corridor+category pairs',
    async run({ baseUrl }) {
      const res = await callCivicClusterApi(baseUrl, {
        hazards: [
          { corridor: 'Kothrud', category: 'footpath', severity: 3, description: 'Broken slab 1' },
          { corridor: 'Kothrud', category: 'footpath', severity: 4, description: 'Broken slab 2' },
          { corridor: 'Viman Nagar', category: 'transit', severity: 3, description: 'Dark auto stand' },
        ],
      });
      assert.equal(res.status, 200);
      assert.ok(Array.isArray(res.json.clusters));
      assert.equal(res.json.clusters.length, 2);
    },
  }),
  defineTest({
    id: 'T1-F23-02',
    tier: 1,
    featureIds: ['F23'],
    gateIds: ['G5'],
    description: 'Each cluster returned by /api/ai/civic-cluster has valid schema fields',
    async run({ baseUrl }) {
      const res = await callCivicClusterApi(baseUrl, {
        hazards: [{ corridor: 'Kothrud', category: 'lighting', severity: 4, description: 'Dark lane' }],
      });
      assert.equal(res.status, 200);
      const c = res.json.clusters[0];
      assert.ok(c.corridor && c.title && c.category && c.assigned_org);
      assert.ok(Number.isInteger(c.report_count) && c.report_count >= 1);
      assert.match(c.severity, /^(low|medium|high|critical)$/);
    },
  }),
  defineTest({
    id: 'T1-F23-03',
    tier: 1,
    featureIds: ['F23'],
    gateIds: ['G5'],
    description: 'POST /api/ai/civic-cluster maps severity 5 lighting to high/critical and electrical/facilities org',
    async run({ baseUrl }) {
      const res = await callCivicClusterApi(baseUrl, {
        hazards: [{ corridor: 'Hinjewadi IT Park', category: 'lighting', severity: 5, description: 'Pitch dark road' }],
      });
      assert.equal(res.status, 200);
      const c = res.json.clusters[0];
      assert.match(c.severity, /^(high|critical)$/);
      assert.match(c.assigned_org, /Electrical|Facilities|PMC|MIDC/i);
    },
  }),
  defineTest({
    id: 'T1-F23-04',
    tier: 1,
    featureIds: ['F23'],
    gateIds: ['G5'],
    description: 'POST /api/ai/civic-cluster maps harassment hazards to Police Beat / Safety Cell',
    async run({ baseUrl }) {
      const res = await callCivicClusterApi(baseUrl, {
        hazards: [{ corridor: 'FC Road / Deccan', category: 'harassment', severity: 4, description: 'Catcalling at junction' }],
      });
      assert.equal(res.status, 200);
      assert.match(res.json.clusters[0].assigned_org, /Police|Beat|Safety|Ward/i);
    },
  }),
  defineTest({
    id: 'T1-F23-05',
    tier: 1,
    featureIds: ['F23'],
    gateIds: ['G5'],
    description: 'POST /api/ai/civic-cluster deduplicates against existingTickets',
    async run({ baseUrl }) {
      const res = await callCivicClusterApi(baseUrl, {
        hazards: [{ corridor: 'Kothrud', category: 'lighting', severity: 4, description: 'Dark lane' }],
        existingTickets: [{ corridor: 'Kothrud', category: 'lighting', status: 'open', title: 'Existing lighting' }],
      });
      assert.equal(res.status, 200);
      assert.equal(res.json.clusters.length, 0);
    },
  }),
];
