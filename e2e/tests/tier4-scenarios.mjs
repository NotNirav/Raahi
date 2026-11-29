import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { defineTest } from '../lib/registry.mjs';
import {
  PUNE_CORRIDORS,
  ROUTES,
  SEEDED_PERSONAS,
} from '../lib/config.mjs';
import { mockSpeechRecognition } from '../lib/browser.mjs';
import {
  REGEX,
  activeTrustScope,
  extractKpiNumber,
  findKpiCard,
  findPodCard,
  leafletMarkers,
  visibleNav,
  voiceInputButtons,
} from '../lib/selectors.mjs';
import {
  assertTextNotInHubFeed,
  callCivicClusterApi,
  callCorridorBriefApi,
  callModerateApi,
  callSosDispatchApi,
  composeAndSubmitHubPost,
  countHubPosts,
  createVaultEntry,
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

export const tier4Tests = [
  defineTest({
    id: 'T4-01',
    tier: 4,
    featureIds: ['F06', 'F08', 'F10', 'F11', 'F13', 'F14', 'F16', 'F17'],
    gateIds: ['G1', 'G2', 'G3'],
    description: 'Journey A: Proactive Evening Commute (Shivajinagar / COEP, Ananya)',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaAnanya);
        await page.getByRole('button', { name: /Route Talk/i }).first().click();

        const tip = 'Wellesley Rd gate bright with security guards till 11 PM.';
        await composeAndSubmitHubPost(page, {
          content: tip,
          category: 'route_talk',
          corridor: 'Shivajinagar / COEP',
        });
        await page.getByText(tip).first().waitFor({ state: 'visible', timeout: 6000 });

        await navigateViaNav(page, '/map');
        await waitForMapReady(page);
        await page.getByRole('button', { name: /Well-Lit Streets/i }).first().click();
        await page.getByRole('button', { name: REGEX.aiCorridorBrief }).first().click();
        await page.waitForTimeout(450);
        await page.getByText(REGEX.disclaimerBanner).first().waitFor({ state: 'visible' });

        await navigateViaNav(page, '/pods');
        const coepPod = await findPodCard(page, /COEP Main Gate/i, /1\s*\/\s*4/);
        await coepPod.getByRole('button', { name: /\bjoin\b/i }).first().click();
        await page.waitForTimeout(250);
        const updatedPod = await findPodCard(page, /COEP Main Gate/i, /2\s*\/\s*4/);
        assert.match(await updatedPod.innerText(), /2\s*\/\s*4/);
        diag.assertClean('T4-01');
      });
    },
  }),
  defineTest({
    id: 'T4-02',
    tier: 4,
    featureIds: ['F18', 'F19', 'F20', 'F21'],
    gateIds: ['G4'],
    description: 'Journey B: Tense Moment -> Vault -> Camouflage -> Hybrid SOS (FC Road / Deccan)',
    async run(env) {
      await env.withTabs(
        { tabCount: 2, geolocation: { latitude: 18.5204, longitude: 73.8415 } },
        async ({ pages: [tab1, tab2], diags: [d1, d2] }) => {
          await tab1.goto(`${env.baseUrl}/vault`, { waitUntil: 'networkidle' });
          await switchPersona(tab1, REGEX.personaAnanya);
          await tab2.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
          await waitForMapReady(tab2);
          await switchPersona(tab2, REGEX.personaMeera);

          const note = 'Following near FC Road Lane 4';
          await createVaultEntry(tab1, { note, expiry: '7d', checkConsent: true });
          const ls = await tab1.evaluate(() => JSON.stringify(localStorage));
          assert.ok(!ls.includes(note), 'Plaintext vault note must never appear in localStorage');

          await triggerDoubleEscape(tab1);
          await tab1.getByText(REGEX.camouflageOverlayText).first().waitFor({ state: 'visible' });
          await triggerDoubleEscape(tab1);

          await triggerRedSos(tab1, { waitToFire: true });
          await tab1.getByText(/PUN-CAD-/i).first().waitFor({ state: 'visible' });
          assert.match(await tab1.locator('body').innerText(), /SOS RAAHI/i);

          const respondBtn = tab2.getByRole('button', { name: REGEX.imOnMyWay }).first();
          await respondBtn.waitFor({ state: 'visible', timeout: 7000 });
          await respondBtn.click();
          await waitForPeerEnRoute(tab1, { timeout: 7000 });
          d1.assertClean('T4-02-tab1');
          d2.assertClean('T4-02-tab2');
        }
      );
    },
  }),
  defineTest({
    id: 'T4-03',
    tier: 4,
    featureIds: ['F06', 'F08', 'F09', 'F11', 'F12', 'F13'],
    gateIds: ['G1', 'G2'],
    description: 'Newcomer Onboarding & Web of Trust Upgrade (Kothrud, Riya Tier 1 -> Tier 2)',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaRiya);
        await switchLanguage(page, 'mr');
        assert.match(await visibleNav(page).innerText(), REGEX.devanagari);
        await switchLanguage(page, 'en');

        const postsBefore = await countHubPosts(page);
        await composeAndSubmitHubPost(page, { content: 'Call me at 9822033333 in Kothrud', category: 'daily_life' });
        await assertTextNotInHubFeed(page, '9822033333');
        assert.equal(await countHubPosts(page), postsBefore, 'Blocked phone post must not increase Hub post count');
        assert.match(await page.locator('main').innerText(), /blocked|phone|pii|privacy|moderation|allowed/i);

        const cleanQ = 'Best lighted bus stop near Kothrud Stand?';
        await composeAndSubmitHubPost(page, { content: cleanQ, category: 'daily_life', corridor: 'Kothrud' });
        await page.getByText(cleanQ).first().waitFor({ state: 'visible', timeout: 6000 });

        await navigateViaNav(page, '/pods');
        assert.match(await page.locator('main').innerText(), /Tier\s*2|vouch|locked/i);

        await navigateViaNav(page, '/');
        await switchPersona(page, REGEX.personaAnanya);
        await vouchRiya(page);
        await switchPersona(page, REGEX.personaRiya);
        await navigateViaNav(page, '/pods');
        const targetPod = await findPodCard(page, /COEP Main Gate/i, /1\s*\/\s*4/);
        await targetPod.getByRole('button', { name: /\bjoin\b/i }).first().click();
        await page.waitForTimeout(250);
        const joinedPod = await findPodCard(page, /COEP Main Gate/i, /2\s*\/\s*4/);
        assert.match(await joinedPod.innerText(), /2\s*\/\s*4/);
        diag.assertClean('T4-03');
      });
    },
  }),
  defineTest({
    id: 'T4-04',
    tier: 4,
    featureIds: ['F08', 'F14', 'F15', 'F22', 'F23'],
    gateIds: ['G3', 'G5'],
    description: 'Journey C: Late-Shift Hazard -> AI Civic Cluster -> SLA Resolution (Hinjewadi IT Park)',
    async run(env) {
      await env.withPage({ viewport: { width: 1440, height: 900 } }, async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await openReportConditionDrawer(page);
        await submitHazardReport(page, {
          corridor: 'Hinjewadi IT Park',
          category: 'footpath',
          severity: 5,
          expiry: '48h',
          description: 'Flooded unlit footpath near Phase 1 shuttle bay',
        });

        await switchPersona(page, REGEX.personaAdmin);
        await navigateViaNav(page, '/civic');
        await page.getByText(REGEX.zeroPiiBanner).first().waitFor({ state: 'visible' });

        const kpiCard = await findKpiCard(page, /Verified Reports Resolved/i);
        const before = await extractKpiNumber(kpiCard);
        assert.ok(Number.isFinite(before), 'Expected numeric Verified Reports Resolved KPI');

        await page.getByRole('button', { name: REGEX.aiCluster }).first().click();
        await page.waitForTimeout(600);

        await selectCivicTicketStatus(page, { targetStatus: 'resolved', excludeCurrentStatus: 'resolved' });
        const after = await extractKpiNumber(kpiCard);
        assert.ok(after >= before + 1, `Expected resolved KPI to increment (${before} -> ${after})`);
        diag.assertClean('T4-04');
      });
    },
  }),
  defineTest({
    id: 'T4-05',
    tier: 4,
    featureIds: ['F11', 'F14', 'F16', 'F17', 'F19'],
    gateIds: ['G2', 'G3', 'G4'],
    description: 'Viman Nagar Evening Auto Stand Flow & Yellow Ping',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const filterCorrSel = page.locator('main select:visible').filter({ hasText: /All/i }).filter({ hasText: /Viman Nagar/i }).first();
        const corrSel = (await filterCorrSel.count()) > 0
          ? filterCorrSel
          : page.locator('main select:visible').filter({ hasText: /Viman Nagar/i }).first();
        if ((await corrSel.count()) > 0) await corrSel.selectOption('Viman Nagar');

        await navigateViaNav(page, '/map');
        await waitForMapReady(page);
        await page.getByRole('button', { name: /Accessible Transit/i }).first().click();
        const mapCorrSel = page.locator('main select:visible').filter({ hasText: /Viman Nagar/i }).first();
        if ((await mapCorrSel.count()) > 0) await mapCorrSel.selectOption('Viman Nagar');
        await page.getByRole('button', { name: REGEX.aiCorridorBrief }).first().click();
        await page.waitForTimeout(450);
        await page.getByText(REGEX.disclaimerBanner).first().waitFor({ state: 'visible' });

        await triggerYellowPing(page);
        assert.equal(diag.apiRequests.filter((r) => r.url.includes('/api/sos/dispatch')).length, 0);
        diag.assertClean('T4-05');
      });
    },
  }),
  defineTest({
    id: 'T4-06',
    tier: 4,
    featureIds: ['F19', 'F20'],
    gateIds: ['G4'],
    description: 'False-Alarm / Accidental Red SOS Recovery (5s Cancel Guard + Camouflage)',
    async run(env) {
      await env.withTabs({ tabCount: 2 }, async ({ pages: [tab1, tab2], diags: [d1] }) => {
        await tab1.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        await tab2.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await switchPersona(tab2, REGEX.personaMeera);
        await switchPersona(tab1, REGEX.personaAnanya);

        await triggerRedSos(tab1, { waitToFire: false, cancelAfterMs: 1200 });
        await tab1.waitForTimeout(4500);
        assert.equal(d1.apiRequests.filter((r) => r.url.includes('/api/sos/dispatch')).length, 0);
        assert.equal(await tab2.getByRole('button', { name: REGEX.imOnMyWay }).count(), 0);

        await toggleCamouflageViaHeader(tab1);
        await tab1.getByText(REGEX.camouflageOverlayText).first().waitFor({ state: 'visible' });
      });
    },
  }),
  defineTest({
    id: 'T4-07',
    tier: 4,
    featureIds: ['F06', 'F07', 'F08', 'F09', 'F11', 'F13', 'F14', 'F15', 'F16', 'F19', 'F20', 'F21', 'F22', 'F23'],
    gateIds: ['G1', 'G2', 'G3', 'G4', 'G5'],
    description: 'Full 3-Minute Dual-Phone + Laptop Stage Demo Script (3 Browser Tabs)',
    async run(env) {
      await env.withTabs({ tabCount: 3 }, async ({ pages: [phone1, phone2, laptop], diags }) => {
        await mockSpeechRecognition(phone1, { transcript: 'Dark service lane near Metro' });
        await phone1.setViewportSize({ width: 390, height: 844 });
        await phone2.setViewportSize({ width: 390, height: 844 });
        await laptop.setViewportSize({ width: 1440, height: 900 });

        await phone1.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(phone1, REGEX.personaAnanya);
        await switchLanguage(phone1, 'hi');
        await switchLanguage(phone1, 'en');

        await phone2.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(phone2);
        await switchPersona(phone2, REGEX.personaMeera);

        await laptop.goto(`${env.baseUrl}/civic`, { waitUntil: 'networkidle' });
        await laptop.getByText(REGEX.zeroPiiBanner).first().waitFor({ state: 'visible' });

        // Phone 1 -> Pods -> Map Brief + Voice hazard -> Vault + Camouflage -> Red SOS
        await navigateViaNav(phone1, '/pods');
        await navigateViaNav(phone1, '/map');
        await waitForMapReady(phone1);
        await phone1.getByRole('button', { name: REGEX.aiCorridorBrief }).first().click();
        await phone1.waitForTimeout(400);
        await openReportConditionDrawer(phone1);
        await voiceInputButtons(phone1).first().click();
        await phone1.waitForTimeout(200);
        await phone1.locator('form button[type="submit"], aside button, [role="dialog"] button').filter({ hasText: /submit|report|save|post|publish/i }).last().click();

        await navigateViaNav(phone1, '/vault');
        await createVaultEntry(phone1, { note: 'Stage demo vault record', expiry: '7d', checkConsent: true });
        await triggerDoubleEscape(phone1);
        await phone1.getByText(REGEX.camouflageOverlayText).first().waitFor({ state: 'visible' });
        await triggerDoubleEscape(phone1);

        await triggerRedSos(phone1, { waitToFire: true });
        const respondBtn = phone2.getByRole('button', { name: REGEX.imOnMyWay }).first();
        await respondBtn.waitFor({ state: 'visible', timeout: 7000 });
        await respondBtn.click();
        await waitForPeerEnRoute(phone1, { timeout: 7000 });

        // Laptop Civic Cluster & Resolve
        const kpiCardLaptop = await findKpiCard(laptop, /Verified Reports Resolved/i);
        const kpiBeforeLaptop = await extractKpiNumber(kpiCardLaptop);
        assert.ok(Number.isFinite(kpiBeforeLaptop), 'Expected numeric Verified Reports Resolved KPI on laptop');
        await laptop.getByRole('button', { name: REGEX.aiCluster }).first().click();
        await laptop.waitForTimeout(500);
        await selectCivicTicketStatus(laptop, { targetStatus: 'resolved', excludeCurrentStatus: 'resolved' });
        const kpiAfterLaptop = await extractKpiNumber(kpiCardLaptop);
        assert.ok(kpiAfterLaptop >= kpiBeforeLaptop + 1, `Expected laptop resolved KPI to increment (${kpiBeforeLaptop} -> ${kpiAfterLaptop})`);

        diags.forEach((d, idx) => d.assertClean(`T4-07-tab${idx + 1}`));
      });
    },
  }),
  defineTest({
    id: 'T4-08',
    tier: 4,
    featureIds: ['F01', 'F02', 'F03', 'F04', 'F05', 'F06', 'F08', 'F09', 'F10'],
    gateIds: ['G1'],
    description: 'Verification Gate 1 Exhaustive Flow (Personas, EN/HI/MR, Peer Vouch Tier 1->2, Persistence)',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        for (const p of [REGEX.personaMeera, REGEX.personaRiya, REGEX.personaAdmin, REGEX.personaAnanya]) {
          await switchPersona(page, p);
        }
        for (const lang of ['hi', 'mr', 'en']) {
          await switchLanguage(page, lang);
        }
        await vouchRiya(page);
        await page.reload({ waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaRiya);
        assert.match(await activeTrustScope(page).innerText(), /Tier\s*2/i);
        diag.assertClean('T4-08');
      });
    },
  }),
  defineTest({
    id: 'T4-09',
    tier: 4,
    featureIds: ['F07', 'F11', 'F12', 'F13'],
    gateIds: ['G2'],
    description: 'Verification Gate 2 Exhaustive Flow (Hub Realtime, Moderation Block, Tier-2 Pods)',
    async run(env) {
      await env.withTabs({ tabCount: 2 }, async ({ pages: [tab1, tab2], diags }) => {
        await tab1.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await tab2.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });

        const postsBefore = await countHubPosts(tab1);
        await composeAndSubmitHubPost(tab1, { content: 'Blocked number 9876543210', category: 'route_talk' });
        await assertTextNotInHubFeed(tab1, '9876543210');
        assert.equal(await countHubPosts(tab1), postsBefore, 'Blocked phone post must not increase Hub post count');
        assert.match(await tab1.locator('main').innerText(), /blocked|phone|pii|privacy|moderation|allowed/i);

        const cleanMsg = 'Gate 2 anonymous live sync post';
        await composeAndSubmitHubPost(tab1, { content: cleanMsg, category: 'wellness', anonymous: true });
        await tab2.getByText(cleanMsg).first().waitFor({ state: 'visible', timeout: 6000 });

        await navigateViaNav(tab1, '/pods');
        await navigateViaNav(tab2, '/pods');
        const pod = await findPodCard(tab1, /COEP Main Gate/i, /1\s*\/\s*4/);
        await pod.getByRole('button', { name: /\bjoin\b/i }).first().click();
        const podT2 = await findPodCard(tab2, /COEP Main Gate/i, /2\s*\/\s*4/);
        await podT2.waitFor({ state: 'visible', timeout: 6000 });
        diags.forEach((d, idx) => d.assertClean(`T4-09-tab${idx + 1}`));
      });
    },
  }),
  defineTest({
    id: 'T4-10',
    tier: 4,
    featureIds: ['F14', 'F15', 'F16', 'F17'],
    gateIds: ['G3'],
    description: 'Verification Gate 3 Exhaustive Flow (SSR /map, 0 404s, Havens, Hazard, AI Brief, Guardrail)',
    async run(env) {
      await env.withPage({ grantGeolocation: false }, async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        assert.ok((await leafletMarkers(page).count()) >= 14);
        await page.getByText(REGEX.disclaimerBanner).first().waitFor({ state: 'visible' });

        await openReportConditionDrawer(page);
        await submitHazardReport(page, {
          category: 'lighting',
          severity: 4,
          expiry: '6h',
          description: 'Gate 3 6h hazard report',
        });
        assert.ok((await leafletMarkers(page).count()) >= 15);

        await page.getByRole('button', { name: REGEX.aiCorridorBrief }).first().click();
        await page.waitForTimeout(450);
        assert.match(await page.locator('main').innerText(), REGEX.disclaimerBanner);
        diag.assertClean('T4-10', { allow404: false });
      });
    },
  }),
  defineTest({
    id: 'T4-11',
    tier: 4,
    featureIds: ['F18', 'F19', 'F20', 'F21'],
    gateIds: ['G4'],
    description: 'Verification Gate 4 Exhaustive Flow (SOS Cancel + Fire + Bridge + Ping + Camouflage + Vault)',
    async run(env) {
      await env.withTabs({ tabCount: 2 }, async ({ pages: [tab1, tab2], diags }) => {
        await tab1.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(tab1, REGEX.personaAnanya);
        await tab2.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await switchPersona(tab2, REGEX.personaMeera);

        await triggerRedSos(tab1, { waitToFire: false, cancelAfterMs: 1000 });
        await triggerRedSos(tab1, { waitToFire: true });
        await tab2.getByRole('button', { name: REGEX.imOnMyWay }).first().click();
        await waitForPeerEnRoute(tab1, { timeout: 7000 });

        await triggerDoubleEscape(tab1);
        await tab1.getByText(REGEX.camouflageOverlayText).first().waitFor({ state: 'visible' });
        await triggerDoubleEscape(tab1);

        await navigateViaNav(tab1, '/vault');
        await createVaultEntry(tab1, { note: 'Gate 4 AES-GCM entry', expiry: '30d', checkConsent: true });
        await tab1.reload({ waitUntil: 'networkidle' });
        await tab1.getByRole('button', { name: /decrypt/i }).first().click();
        await tab1.getByText(/Gate 4 AES-GCM entry/i).first().waitFor({ state: 'visible' });
        await tab1.getByRole('button', { name: /delete|remove|shred/i }).first().click();
        await tab1.waitForTimeout(250);
        assert.equal(await tab1.getByRole('button', { name: /decrypt/i }).count(), 0, 'Expected Decrypt button count to drop to 0 after Delete');
        assert.equal(await tab1.getByText(/Gate 4 AES-GCM entry/i).count(), 0, 'Expected deleted Vault entry text to disappear');
        diags.forEach((d, idx) => d.assertClean(`T4-11-tab${idx + 1}`));
      });
    },
  }),
  defineTest({
    id: 'T4-12',
    tier: 4,
    featureIds: ['F22', 'F23'],
    gateIds: ['G5'],
    description: 'Verification Gate 5 Exhaustive Flow (Zero-PII Civic KPIs, AI Cluster, Live Cross-Tab Resolve)',
    async run(env) {
      await env.withTabs({ tabCount: 2, viewport: { width: 1440, height: 900 } }, async ({ pages: [tab1, tab2], diags }) => {
        await tab1.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(tab1);
        await openReportConditionDrawer(tab1);
        await submitHazardReport(tab1, {
          corridor: 'Viman Nagar',
          category: 'footpath',
          severity: 4,
          expiry: '24h',
          description: 'Gate 5 unclustered footpath defect',
        });

        await navigateViaNav(tab1, '/civic');
        await tab2.goto(`${env.baseUrl}/civic`, { waitUntil: 'networkidle' });
        await tab1.getByText(REGEX.zeroPiiBanner).first().waitFor({ state: 'visible' });

        const kpiT2 = await findKpiCard(tab2, /Verified Reports Resolved/i);
        const before = await extractKpiNumber(kpiT2);
        assert.ok(Number.isFinite(before), 'Expected numeric Verified Reports Resolved KPI in Tab 2');

        await tab1.getByRole('button', { name: REGEX.aiCluster }).first().click();
        await tab1.waitForTimeout(500);
        await selectCivicTicketStatus(tab1, { targetStatus: 'resolved', excludeCurrentStatus: 'resolved' });
        await tab2.waitForTimeout(500);
        const after = await extractKpiNumber(kpiT2);
        assert.ok(after >= before + 1, `Expected Tab 2 resolved KPI to increment (${before} -> ${after})`);
        diags.forEach((d, idx) => d.assertClean(`T4-12-tab${idx + 1}`));
      });
    },
  }),
  defineTest({
    id: 'T4-13',
    tier: 4,
    featureIds: ['F03', 'F12', 'F16', 'F18', 'F19', 'F21', 'F23'],
    gateIds: ['G2', 'G3', 'G4', 'G5'],
    description: '2G Low-Bandwidth & AI Outage Resilience: Fallbacks, 2G SMS SOS, and Local Vault AES-GCM',
    async run(env) {
      const mod = await callModerateApi(env.baseUrl, 'Safe check during outage');
      assert.equal(mod.status, 200);
      const brief = await callCorridorBriefApi(env.baseUrl, { corridor: 'Kothrud' });
      assert.equal(brief.status, 200);
      const cluster = await callCivicClusterApi(env.baseUrl, {
        hazards: [{ corridor: 'Kothrud', category: 'lighting', severity: 4, description: 'Outage check' }],
      });
      assert.equal(cluster.status, 200);
      const sos = await callSosDispatchApi(env.baseUrl, {
        alertId: '2g-1',
        userId: SEEDED_PERSONAS[0].id,
        alertType: 'red_sos',
        corridor: 'Kothrud',
        lat: 18.5074,
        lng: 73.8077,
      });
      assert.equal(sos.status, 200);
      assert.match(sos.json.smsFallbackText, /SOS RAAHI/i);

      await env.withPage({ stubTiles: true }, async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/vault`, { waitUntil: 'networkidle' });
        await createVaultEntry(page, { note: '2G offline vault note', expiry: '24h', checkConsent: true });
        await page.getByRole('button', { name: /decrypt/i }).first().click();
        await page.getByText(/2G offline vault note/i).first().waitFor({ state: 'visible' });
        diag.assertClean('T4-13');
      });
    },
  }),
  defineTest({
    id: 'T4-14',
    tier: 4,
    featureIds: ['F01', 'F02', 'F03', 'F04', 'F05'],
    gateIds: ['G1'],
    description: 'Pre-Deploy Static & Security Deliverables Integrity Gate',
    async run({ baseUrl, raahiRoot }) {
      const pkg = JSON.parse(readRaahiFile('package.json'));
      assert.ok(pkg.dependencies?.next && pkg.dependencies?.['@google/genai']);

      const envVars = parseEnvContent(readRaahiFile('.env.local'));
      assert.ok('NEXT_PUBLIC_SUPABASE_URL' in envVars);
      assert.ok('NEXT_PUBLIC_SUPABASE_ANON_KEY' in envVars);
      assert.ok('GEMINI_API_KEY' in envVars);
      assert.ok(!('NEXT_PUBLIC_GEMINI_API_KEY' in envVars));
      const envExample = parseEnvContent(readRaahiFile('.env.example'));
      assert.ok('NEXT_PUBLIC_SUPABASE_URL' in envExample);
      assert.ok('NEXT_PUBLIC_SUPABASE_ANON_KEY' in envExample);
      assert.ok('GEMINI_API_KEY' in envExample);

      const manifest = JSON.parse(readRaahiFile('public/manifest.json'));
      assert.equal(manifest.short_name, 'Raahi');
      assert.equal(manifest.start_url, '/');
      assert.equal(manifest.display, 'standalone');
      assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
      assert.deepEqual(readRaahiBuffer('public/icon-192.png').subarray(0, 4), Buffer.from([0x89, 0x50, 0x4e, 0x47]));
      assert.deepEqual(readRaahiBuffer('public/icon-512.png').subarray(0, 4), Buffer.from([0x89, 0x50, 0x4e, 0x47]));

      const schema = readRaahiFile('supabase/schema.sql');
      assert.match(schema, /CREATE\s+EXTENSION/i);
      assert.equal((schema.match(/ENABLE\s+ROW\s+LEVEL\s+SECURITY/gi) || []).length, 8);
      assert.match(schema, /ALTER\s+PUBLICATION\s+supabase_realtime\s+ADD\s+TABLE/i);

      const seed = readRaahiFile('supabase/seed.sql');
      for (const c of PUNE_CORRIDORS) {
        assert.ok(seed.includes(c.name));
      }
      for (const p of SEEDED_PERSONAS) {
        assert.ok(seed.includes(p.id), `Missing persona UUID ${p.id} in seed.sql`);
      }

      for (const r of ROUTES) {
        const res = await fetch(`${baseUrl}${r}`);
        assert.equal(res.status, 200);
        const html = await res.text();
        assert.ok(!html.includes('NEXT_PUBLIC_GEMINI_API_KEY'), `NEXT_PUBLIC_GEMINI_API_KEY leaked on ${r}`);
        if (envVars.GEMINI_API_KEY && envVars.GEMINI_API_KEY.length > 6 && !envVars.GEMINI_API_KEY.includes('YOUR_')) {
          assert.ok(!html.includes(envVars.GEMINI_API_KEY), `GEMINI_API_KEY leaked in HTML on ${r}`);
        }
      }
      for (const asset of ['/manifest.json', '/icon-192.png', '/icon-512.png']) {
        const res = await fetch(`${baseUrl}${asset}`);
        assert.equal(res.status, 200, `Expected HTTP 200 for ${asset}`);
      }
      const buildIdPath = path.join(raahiRoot, '.next', 'BUILD_ID');
      if (fs.existsSync(buildIdPath)) {
        assert.ok(fs.readFileSync(buildIdPath, 'utf8').trim().length > 0, '.next/BUILD_ID must be non-empty when built');
      }
    },
  }),
];
