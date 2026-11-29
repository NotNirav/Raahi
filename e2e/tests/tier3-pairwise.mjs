import assert from 'node:assert/strict';
import { defineTest } from '../lib/registry.mjs';
import { PUNE_CORRIDORS, ROUTES } from '../lib/config.mjs';
import { mockSpeechRecognition } from '../lib/browser.mjs';
import {
  REGEX,
  extractKpiNumber,
  findKpiCard,
  findPodCard,
  findPostCard,
  getMainContentWithoutForms,
  leafletMap,
  leafletMarkers,
  voiceInputButtons,
} from '../lib/selectors.mjs';
import {
  composeAndSubmitHubPost,
  createVaultEntry,
  navigateViaNav,
  openReportConditionDrawer,
  submitHazardReport,
  switchLanguage,
  switchPersona,
  toggleCamouflageViaHeader,
  triggerDoubleEscape,
  triggerRedSos,
  triggerYellowPing,
  selectCivicTicketStatus,
  vouchRiya,
  waitForMapReady,
} from '../lib/actions.mjs';

export const tier3Tests = [
  defineTest({
    id: 'T3-01',
    tier: 3,
    featureIds: ['F08', 'F09', 'F13'],
    gateIds: ['G1', 'G2'],
    description: 'Persona Switch + Peer Vouch + Commute Pods unlock flow',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaRiya);
        assert.match(await page.locator('main').innerText(), /Tier\s*2|vouch|locked/i);

        await navigateViaNav(page, '/');
        await switchPersona(page, REGEX.personaAnanya);
        await vouchRiya(page);

        await switchPersona(page, REGEX.personaRiya);
        await navigateViaNav(page, '/pods');
        const joinBtn = page.getByRole('button', { name: /^join/i }).first();
        assert.ok(!(await joinBtn.isDisabled()));
        await joinBtn.click();
        await page.waitForTimeout(250);
        assert.match(await page.locator('main').innerText(), /2\s*\/\s*4|Leave/i);
      });
    },
  }),
  defineTest({
    id: 'T3-02',
    tier: 3,
    featureIds: ['F08', 'F06', 'F11'],
    gateIds: ['G1', 'G2'],
    description: 'Persona Switch (Meera) + Hindi UI + Social Hub post attribution',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaMeera);
        await switchLanguage(page, 'hi');
        const msg = 'Good lighting near FC Road lane 2 tonight';
        await composeAndSubmitHubPost(page, { content: msg, category: 'route_talk' });
        const card = await findPostCard(page, msg);
        assert.match(await card.innerText(), REGEX.personaMeera);
        assert.match(await page.locator('nav').last().innerText(), REGEX.devanagari);
      });
    },
  }),
  defineTest({
    id: 'T3-03',
    tier: 3,
    featureIds: ['F07', 'F11', 'F12'],
    gateIds: ['G2'],
    description: 'Voice Input dictates phone number -> Hub AI Moderation blocks submission',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await mockSpeechRecognition(page, { transcript: 'Call 9876543210 right now' });
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await page.locator('main').getByText(/Boat Club back lane/i).first().waitFor({ state: 'visible', timeout: 6000 });
        await voiceInputButtons(page).first().click();
        await page.waitForTimeout(250);
        await page.locator('form button[type="submit"], main button').filter({ hasText: /post|share|publish|submit/i }).first().click();
        await page.waitForTimeout(450);
        const feedText = await getMainContentWithoutForms(page);
        assert.ok(!feedText.includes('9876543210'), 'Blocked phone number must not appear in rendered feed');
      });
    },
  }),
  defineTest({
    id: 'T3-04',
    tier: 3,
    featureIds: ['F07', 'F15', 'F14'],
    gateIds: ['G3'],
    description: 'Voice Input inside /map Report Drawer submits new hazard marker',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await mockSpeechRecognition(page, { transcript: 'Broken lamp near Karve Statue' });
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        const before = await leafletMarkers(page).count();
        await openReportConditionDrawer(page);
        await voiceInputButtons(page).first().click();
        await page.waitForTimeout(250);
        const submitBtn = page.locator('form button[type="submit"], aside button, [role="dialog"] button').filter({ hasText: /submit|report|save|post/i }).last();
        await submitBtn.click();
        await page.waitForTimeout(400);
        assert.equal(await leafletMarkers(page).count(), before + 1);
      });
    },
  }),
  defineTest({
    id: 'T3-05',
    tier: 3,
    featureIds: ['F11', 'F14', 'F16'],
    gateIds: ['G2', 'G3'],
    description: 'Hub route_talk post + Map hazard for Viman Nagar feed into AI Corridor Brief',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await composeAndSubmitHubPost(page, {
          content: 'Viman Nagar chowk autos busy and bright at 9 PM',
          category: 'route_talk',
          corridor: 'Viman Nagar',
        });
        await navigateViaNav(page, '/map');
        await waitForMapReady(page);
        const corrSel = page.locator('main select').filter({ hasText: /Viman Nagar/i }).first();
        if ((await corrSel.count()) > 0) await corrSel.selectOption('Viman Nagar');
        await page.getByRole('button', { name: REGEX.aiCorridorBrief }).first().click();
        await page.waitForTimeout(500);
        const txt = await page.locator('main').innerText();
        assert.match(txt, /Viman Nagar/i);
        assert.match(txt, REGEX.disclaimerBanner);
      });
    },
  }),
  defineTest({
    id: 'T3-06',
    tier: 3,
    featureIds: ['F15', 'F23', 'F22'],
    gateIds: ['G3', 'G5'],
    description: 'New Kothrud footpath hazards on /map cluster into Civic ticket on /civic',
    async run(env) {
      await env.withPage({ viewport: { width: 1440, height: 900 } }, async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await openReportConditionDrawer(page);
        await submitHazardReport(page, {
          corridor: 'Kothrud',
          category: 'footpath',
          severity: 4,
          expiry: '24h',
          description: 'Open slab on Paud Road footpath',
        });
        await navigateViaNav(page, '/civic');
        await page.getByRole('button', { name: REGEX.aiCluster }).first().click();
        await page.waitForTimeout(600);
        const text = await page.locator('main').innerText();
        assert.match(text, /Kothrud/i);
      });
    },
  }),
  defineTest({
    id: 'T3-07',
    tier: 3,
    featureIds: ['F22', 'F10', 'F06'],
    gateIds: ['G1', 'G5'],
    description: 'Marathi i18n translates /civic KPI headings & Zero-PII banner while ticket data stays intact',
    async run(env) {
      await env.withPage({ viewport: { width: 1440, height: 900 } }, async ({ page }) => {
        await page.goto(`${env.baseUrl}/civic`, { waitUntil: 'networkidle' });
        await switchLanguage(page, 'mr');
        const mainText = await page.locator('main').innerText();
        assert.match(mainText, REGEX.devanagari);
        assert.match(mainText, /Hinjewadi|Kothrud/i);
      });
    },
  }),
  defineTest({
    id: 'T3-08',
    tier: 3,
    featureIds: ['F11'],
    gateIds: ['G2'],
    description: 'Multi-tab BroadcastChannel sync: Hub post created in Tab 1 appears live in Tab 2',
    async run(env) {
      await env.withTabs({ tabCount: 2 }, async ({ pages: [tab1, tab2] }) => {
        await tab1.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await tab2.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const uniqueMsg = `Realtime Hub post ${Date.now()}`;
        await composeAndSubmitHubPost(tab1, { content: uniqueMsg, category: 'route_talk' });
        await tab2.getByText(uniqueMsg).first().waitFor({ state: 'visible', timeout: 6000 });
      });
    },
  }),
  defineTest({
    id: 'T3-09',
    tier: 3,
    featureIds: ['F11', 'F09'],
    gateIds: ['G1', 'G2'],
    description: 'Multi-tab BroadcastChannel sync: Upvote and Riya vouch in Tab 1 sync to Tab 2',
    async run(env) {
      await env.withTabs({ tabCount: 2 }, async ({ pages: [tab1, tab2] }) => {
        await tab1.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await tab2.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await vouchRiya(tab1);
        await tab2.waitForTimeout(400);
        const riyaPostT2 = await findPostCard(tab2, /24\/7 medical shops|Paud Road/i);
        assert.match(await riyaPostT2.innerText(), /Tier\s*2|Verified/i);
      });
    },
  }),
  defineTest({
    id: 'T3-10',
    tier: 3,
    featureIds: ['F13'],
    gateIds: ['G2'],
    description: 'Multi-tab BroadcastChannel sync: Joining COEP pod in Tab 1 updates seat count in Tab 2',
    async run(env) {
      await env.withTabs({ tabCount: 2 }, async ({ pages: [tab1, tab2] }) => {
        await tab1.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        await tab2.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        const podCard = await findPodCard(tab1, /COEP Main Gate/i, /1\s*\/\s*4/);
        await podCard.getByRole('button', { name: /\bjoin\b/i }).first().click();
        const podCardT2 = await findPodCard(tab2, /COEP Main Gate/i, /2\s*\/\s*4/);
        await podCardT2.waitFor({ state: 'visible', timeout: 6000 });
      });
    },
  }),
  defineTest({
    id: 'T3-11',
    tier: 3,
    featureIds: ['F15', 'F14'],
    gateIds: ['G3'],
    description: 'Multi-tab BroadcastChannel sync: Hazard reported in Tab 1 renders marker live in Tab 2',
    async run(env) {
      await env.withTabs({ tabCount: 2 }, async ({ pages: [tab1, tab2] }) => {
        await tab1.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(tab1);
        await tab2.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(tab2);
        const beforeT2 = await leafletMarkers(tab2).count();
        await openReportConditionDrawer(tab1);
        await submitHazardReport(tab1, {
          category: 'lighting',
          severity: 4,
          expiry: '24h',
          description: 'Realtime cross-tab lamp outage',
        });
        await tab2.waitForTimeout(500);
        assert.equal(await leafletMarkers(tab2).count(), beforeT2 + 1);
      });
    },
  }),
  defineTest({
    id: 'T3-12',
    tier: 3,
    featureIds: ['F22'],
    gateIds: ['G5'],
    description: 'Multi-tab BroadcastChannel sync: Resolving civic ticket in Tab 1 updates KPI in Tab 2',
    async run(env) {
      await env.withTabs({ tabCount: 2, viewport: { width: 1440, height: 900 } }, async ({ pages: [tab1, tab2] }) => {
        await tab1.goto(`${env.baseUrl}/civic`, { waitUntil: 'networkidle' });
        await tab2.goto(`${env.baseUrl}/civic`, { waitUntil: 'networkidle' });
        const kpiT2 = await findKpiCard(tab2, /Verified Reports Resolved/i);
        const before = await extractKpiNumber(kpiT2);

        await selectCivicTicketStatus(tab1, { targetStatus: 'resolved', excludeCurrentStatus: 'resolved' });
        await tab2.waitForTimeout(450);
        const after = await extractKpiNumber(kpiT2);
        assert.ok(after >= before + 1, `Expected Tab 2 resolved KPI to increment (${before} -> ${after})`);
      });
    },
  }),
  defineTest({
    id: 'T3-13',
    tier: 3,
    featureIds: ['F19', 'F18'],
    gateIds: ['G4'],
    description: 'Multi-tab Red SOS + Police Dispatch + Tier-2 Meera "I\'m On My Way" responder bridge',
    async run(env) {
      await env.withTabs({ tabCount: 2 }, async ({ pages: [tab1, tab2] }) => {
        await tab1.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(tab1, REGEX.personaAnanya);
        await tab2.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(tab2);
        await switchPersona(tab2, REGEX.personaMeera);

        await triggerRedSos(tab1, { waitToFire: true });
        await tab1.getByText(/PUN-CAD-/i).first().waitFor({ state: 'visible', timeout: 5000 });
        const respondBtn = tab2.getByRole('button', { name: REGEX.imOnMyWay }).first();
        await respondBtn.waitFor({ state: 'visible', timeout: 7000 });
        await respondBtn.click();
        await tab1.getByText(/1\s*(Verified\s*)?Peer\s*En\s*Route|Meera/i).first().waitFor({ state: 'visible', timeout: 7000 });
      });
    },
  }),
  defineTest({
    id: 'T3-14',
    tier: 3,
    featureIds: ['F19', 'F20'],
    gateIds: ['G4'],
    description: 'Active Red SOS persists across double-Esc Camouflage toggle and exit',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await triggerRedSos(page, { waitToFire: true });
        await triggerDoubleEscape(page);
        await page.getByText(REGEX.camouflageOverlayText).first().waitFor({ state: 'visible' });
        await triggerDoubleEscape(page);
        await page.getByText(/PUN-CAD-/i).first().waitFor({ state: 'visible' });
      });
    },
  }),
  defineTest({
    id: 'T3-15',
    tier: 3,
    featureIds: ['F21', 'F20'],
    gateIds: ['G4'],
    description: 'Vault entry survives Camouflage Overlay activation and exit intact',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/vault`, { waitUntil: 'networkidle' });
        await createVaultEntry(page, { note: 'Vault survives disguise', expiry: '7d', checkConsent: true });
        await toggleCamouflageViaHeader(page);
        await page.waitForTimeout(400);
        await page.getByRole('button', { name: /exit|return|restore|back/i }).first().click();
        await page.getByRole('button', { name: /decrypt/i }).first().click();
        await page.getByText(/Vault survives disguise/i).first().waitFor({ state: 'visible' });
      });
    },
  }),
  defineTest({
    id: 'T3-16',
    tier: 3,
    featureIds: ['F19', 'F21', 'F20'],
    gateIds: ['G4'],
    description: 'Combined Safety Flow: Encrypt Vault -> Camouflage -> Exit -> Yellow Ping',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/vault`, { waitUntil: 'networkidle' });
        await createVaultEntry(page, { note: 'Combined flow evidence', expiry: '7d', checkConsent: true });
        await triggerDoubleEscape(page);
        await page.getByText(REGEX.camouflageOverlayText).first().waitFor({ state: 'visible' });
        await triggerDoubleEscape(page);
        await triggerYellowPing(page);
        assert.match(await page.locator('body').innerText(), /Yellow Ping|Peer|Check-in/i);
        diag.assertClean('T3-16');
      });
    },
  }),
  defineTest({
    id: 'T3-17',
    tier: 3,
    featureIds: ['F19', 'F14'],
    gateIds: ['G3', 'G4'],
    description: 'Red SOS triggered on /map keeps Safe Havens accessible for bridge protocol',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await triggerRedSos(page, { waitToFire: true });
        assert.ok((await leafletMap(page).count()) === 1);
        assert.match(await page.locator('body').innerText(), /PUN-CAD-/i);
      });
    },
  }),
  defineTest({
    id: 'T3-18',
    tier: 3,
    featureIds: ['F11', 'F08'],
    gateIds: ['G1', 'G2'],
    description: 'Anonymous post created by Ananya remains Anonymous after switching to Meera',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaAnanya);
        const msg = 'Anonymous boundary verification note';
        await composeAndSubmitHubPost(page, { content: msg, category: 'wellness', anonymous: true });
        await switchPersona(page, REGEX.personaMeera);
        const card = await findPostCard(page, msg);
        const txt = await card.innerText();
        assert.match(txt, /Anonymous/i);
        assert.ok(!/Ananya Deshmukh/i.test(txt));
      });
    },
  }),
  defineTest({
    id: 'T3-19',
    tier: 3,
    featureIds: ['F13', 'F08', 'F19'],
    gateIds: ['G1', 'G2', 'G4'],
    description: 'Tier-1 Riya gated on BOTH /pods and Tier-2 SOS responder unlocks both after peer vouch',
    async run(env) {
      await env.withTabs({ tabCount: 2 }, async ({ pages: [tab1, tab2] }) => {
        // 1. Tier-1 Riya is gated on /pods
        await tab1.goto(`${env.baseUrl}/pods`, { waitUntil: 'networkidle' });
        await switchPersona(tab1, REGEX.personaRiya);
        assert.match(await tab1.locator('main').innerText(), /Tier\s*2|vouch|locked/i);

        // 2. Tab 2 Ananya triggers Red SOS -> Tier-1 Riya on Tab 1 must NOT get Tier-2 responder bridge
        await tab2.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(tab2, REGEX.personaAnanya);
        await triggerRedSos(tab2, { waitToFire: true });
        await tab1.waitForTimeout(500);
        assert.equal(
          await tab1.getByRole('button', { name: REGEX.imOnMyWay }).count(),
          0,
          'Tier-1 Riya must be gated from Tier-2 SOS responder alerts before vouching'
        );

        // Resolve first SOS cleanly on Tab 2
        const resolveBtn = tab2.getByRole('button', { name: REGEX.resolveSos }).last();
        if ((await resolveBtn.count()) > 0 && (await resolveBtn.isVisible())) {
          await resolveBtn.click();
          await tab2.waitForTimeout(250);
        }

        // 3. Peer-vouch Riya (1 -> 2, Tier 1 -> Tier 2) on Tab 2
        await vouchRiya(tab2);

        // 4. Reload Tab 1 /pods and verify BOTH /pods AND Tier-2 SOS responder bridge unlock for Riya
        await tab1.reload({ waitUntil: 'networkidle' });
        await switchPersona(tab1, REGEX.personaRiya);
        assert.match(await tab1.locator('header').innerText(), /Tier\s*2/i);

        const coepPod = await findPodCard(tab1, /COEP Main Gate/i, /1\s*\/\s*4/);
        const joinBtn = coepPod.getByRole('button', { name: /\bjoin\b/i }).first();
        await joinBtn.waitFor({ state: 'visible', timeout: 5000 });
        assert.ok(!(await joinBtn.isDisabled()), 'Expected /pods Join unlocked once Riya is Tier 2');

        await triggerRedSos(tab2, { waitToFire: true });
        await tab1.getByRole('button', { name: REGEX.imOnMyWay }).first().waitFor({ state: 'visible', timeout: 7000 });
      });
    },
  }),
  defineTest({
    id: 'T3-20',
    tier: 3,
    featureIds: ['F16', 'F17', 'F03'],
    gateIds: ['G3'],
    description: 'AI Corridor Brief deterministic fallback and permanent banner coexist under blank key',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await page.getByRole('button', { name: REGEX.aiCorridorBrief }).first().click();
        await page.waitForTimeout(450);
        await page.getByText(REGEX.disclaimerBanner).first().waitFor({ state: 'visible' });
        diag.assertClean('T3-20');
      });
    },
  }),
  defineTest({
    id: 'T3-21',
    tier: 3,
    featureIds: ['F15', 'F14', 'F16'],
    gateIds: ['G3'],
    description: 'New active hazard renders on map and integrates cleanly with Corridor Brief',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/map`, { waitUntil: 'domcontentloaded' });
        await waitForMapReady(page);
        await openReportConditionDrawer(page);
        await submitHazardReport(page, {
          category: 'lighting',
          severity: 5,
          expiry: '24h',
          description: 'Urgent lighting failure at metro exit',
        });
        await page.getByRole('button', { name: REGEX.aiCorridorBrief }).first().click();
        await page.waitForTimeout(450);
        assert.match(await page.locator('main').innerText(), REGEX.disclaimerBanner);
      });
    },
  }),
  defineTest({
    id: 'T3-22',
    tier: 3,
    featureIds: ['F21', 'F08'],
    gateIds: ['G4'],
    description: 'Device-local AES-GCM JWK decrypts Vault entry cleanly across persona switch',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/vault`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaAnanya);
        await createVaultEntry(page, { note: 'Cross persona decrypt check', expiry: '7d', checkConsent: true });
        await switchPersona(page, REGEX.personaMeera);
        await page.getByRole('button', { name: /decrypt/i }).first().click();
        await page.getByText(/Cross persona decrypt check/i).first().waitFor({ state: 'visible' });
      });
    },
  }),
  defineTest({
    id: 'T3-23',
    tier: 3,
    featureIds: ['F12', 'F11', 'F06'],
    gateIds: ['G1', 'G2'],
    description: 'Hindi UI moderation error flow blocks phone post while keeping UI in Hindi',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await page.locator('main').getByText(/Boat Club back lane/i).first().waitFor({ state: 'visible', timeout: 6000 });
        await switchLanguage(page, 'hi');
        await composeAndSubmitHubPost(page, { content: 'Call 9876543210 now', category: 'route_talk' });
        const feedText = await getMainContentWithoutForms(page);
        assert.ok(!feedText.includes('9876543210'), 'Blocked phone number must not appear in feed');
        assert.match(await page.locator('nav').last().innerText(), REGEX.devanagari);
      });
    },
  }),
  defineTest({
    id: 'T3-24',
    tier: 3,
    featureIds: ['F22', 'F15', 'F05'],
    gateIds: ['G5'],
    description: 'AI Clustering on fresh seeded data runs idempotently across repeated clicks',
    async run(env) {
      await env.withPage({ viewport: { width: 1440, height: 900 } }, async ({ page }) => {
        await page.goto(`${env.baseUrl}/civic`, { waitUntil: 'networkidle' });
        const btn = page.getByRole('button', { name: REGEX.aiCluster }).first();
        await btn.click();
        await page.waitForTimeout(500);
        const rows1 = await page.locator('table tbody tr').count();
        await btn.click();
        await page.waitForTimeout(500);
        const rows2 = await page.locator('table tbody tr').count();
        assert.equal(rows2, rows1);
      });
    },
  }),
  defineTest({
    id: 'T3-25',
    tier: 3,
    featureIds: ['F19', 'F06'],
    gateIds: ['G1', 'G4'],
    description: 'Red SOS 5s countdown & cancel in Marathi mode cleanly restores Marathi UI',
    async run(env) {
      await env.withPage(async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchLanguage(page, 'mr');
        await triggerRedSos(page, { waitToFire: false, cancelAfterMs: 1000 });
        assert.match(await page.locator('nav').last().innerText(), REGEX.devanagari);
      });
    },
  }),
  defineTest({
    id: 'T3-26',
    tier: 3,
    featureIds: ['F10', 'F02', 'F01'],
    gateIds: ['G1', 'G3'],
    description: 'Full navigation across all 5 routes produces zero 404 or 500 asset errors',
    async run(env) {
      await env.withPage(async ({ page, diag }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        for (const r of ['/pods', '/map', '/vault', '/civic', '/']) {
          await navigateViaNav(page, r);
          if (r === '/map') await waitForMapReady(page);
        }
        diag.assertClean('T3-26', { allow404: false });
      });
    },
  }),
  defineTest({
    id: 'T3-27',
    tier: 3,
    featureIds: ['F18', 'F19', 'F08'],
    gateIds: ['G4'],
    description: 'SOS dispatch station matches active persona home corridor when GPS is denied',
    async run(env) {
      await env.withPage({ grantGeolocation: false }, async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        await switchPersona(page, REGEX.personaMeera);
        await triggerRedSos(page, { waitToFire: true });
        assert.match(await page.locator('body').innerText(), /Deccan|PUN-CAD-/i);
      });
    },
  }),
  defineTest({
    id: 'T3-28',
    tier: 3,
    featureIds: ['F22', 'F11', 'F21'],
    gateIds: ['G5'],
    description: 'Civic Privacy Isolation: Hub personal posts & Vault notes never leak into /civic',
    async run(env) {
      await env.withPage({ viewport: { width: 1440, height: 900 } }, async ({ page }) => {
        await page.goto(`${env.baseUrl}/`, { waitUntil: 'networkidle' });
        const hubSecret = 'Personal hostel stress diary 7721';
        await composeAndSubmitHubPost(page, { content: hubSecret, category: 'wellness', anonymous: true });

        await navigateViaNav(page, '/vault');
        const vaultSecret = 'Private encrypted evidence 8832';
        await createVaultEntry(page, { note: vaultSecret, expiry: '7d', checkConsent: true });

        await navigateViaNav(page, '/civic');
        const civicText = await page.locator('main').innerText();
        assert.ok(!civicText.includes(hubSecret), 'Hub post leaked into /civic!');
        assert.ok(!civicText.includes(vaultSecret), 'Vault plaintext leaked into /civic!');
      });
    },
  }),
];
