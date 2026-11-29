import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {
  REGEX,
  findCardWithButton,
  findCivicTicketStatusSelects,
  getMainContentWithoutForms,
  languageControl,
  navLink,
  personaSelect,
  leafletMap,
} from './selectors.mjs';
import { API_ENDPOINTS, RAAHI_ROOT } from './config.mjs';

export function readRaahiFile(relPath) {
  const fullPath = path.join(RAAHI_ROOT, relPath);
  assert.ok(fs.existsSync(fullPath), `Expected deliverable file to exist: ${fullPath}`);
  return fs.readFileSync(fullPath, 'utf8');
}

export function readRaahiBuffer(relPath) {
  const fullPath = path.join(RAAHI_ROOT, relPath);
  assert.ok(fs.existsSync(fullPath), `Expected deliverable binary to exist: ${fullPath}`);
  return fs.readFileSync(fullPath);
}

export function parseEnvContent(text) {
  const vars = {};
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    vars[key] = val;
  }
  return vars;
}

export async function switchPersona(page, personaRegex) {
  const select = personaSelect(page);
  try {
    await select.waitFor({ state: 'visible', timeout: 8000 });
    await page.waitForFunction(
      () => {
        const el = document.querySelector('#raahi-persona-switcher');
        return el && el.options && el.options.length > 1;
      },
      null,
      { timeout: 8000 }
    ).catch(() => {});
  } catch {
    // fallback below
  }
  if ((await select.count()) > 0 && (await select.isVisible())) {
    const options = await select.locator('option').evaluateAll((els) =>
      els.map((el) => ({ value: el.value, text: el.textContent || '' }))
    );
    const match = options.find((o) => personaRegex.test(o.text));
    assert.ok(match, `Persona option matching ${personaRegex} not found in <select>`);
    await select.selectOption(match.value);
    await page.waitForTimeout(200);
    return;
  }

  const trigger = page
    .locator('header button:visible')
    .filter({ hasText: /Ananya|Meera|Riya|Admin|Persona|Switch/i })
    .first();
  if ((await trigger.count()) > 0 && (await trigger.isVisible())) {
    await trigger.click();
    await page.waitForTimeout(100);
  }
  const btn = page.getByRole('button', { name: personaRegex }).first();
  await btn.waitFor({ state: 'visible', timeout: 5000 });
  await btn.click();
  await page.waitForTimeout(200);
}

export async function switchLanguage(page, langCode) {
  const btn = languageControl(page, langCode);
  if ((await btn.count()) > 0 && (await btn.isVisible())) {
    await btn.click();
    await page.waitForTimeout(150);
    return;
  }
  const sel = page
    .locator('header select:visible')
    .filter({ hasText: /EN|HI|MR|हिं|मर/i })
    .first();
  if ((await sel.count()) > 0) {
    await sel.selectOption(langCode.toLowerCase());
    await page.waitForTimeout(150);
    return;
  }
  throw new Error(`Language control for "${langCode}" not found in header.`);
}

export async function navigateViaNav(page, href) {
  const link = navLink(page, href);
  await link.waitFor({ state: 'visible', timeout: 10000 });
  await link.click();
  await page.waitForURL((u) => u.pathname === href, { timeout: 10000 });
  await page.waitForTimeout(200);
}

export async function triggerDoubleEscape(page, gapMs = 80) {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(gapMs);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
}

export async function toggleCamouflageViaHeader(page) {
  const headerBtn = page
    .locator('header button:visible')
    .filter({ hasText: REGEX.camouflageTrigger })
    .first();
  if ((await headerBtn.count()) > 0 && (await headerBtn.isVisible())) {
    await headerBtn.click();
    await page.waitForTimeout(200);
    return;
  }
  const ariaBtn = page
    .locator(
      'header button[aria-label*="camouflage" i]:visible, header button[aria-label*="disguise" i]:visible, header button[aria-label*="study" i]:visible, header button[title*="camouflage" i]:visible, header button[title*="disguise" i]:visible, header button[title*="study" i]:visible'
    )
    .first();
  await ariaBtn.waitFor({ state: 'visible', timeout: 5000 });
  await ariaBtn.click();
  await page.waitForTimeout(200);
}

export async function waitForMapReady(page) {
  await leafletMap(page).waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(450);
}

export async function postJson(baseUrl, endpoint, payload) {
  const res = await fetch(`${baseUrl}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof payload === 'string' ? payload : JSON.stringify(payload),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // non-json response
  }
  return { status: res.status, headers: res.headers, text, json };
}

export async function callModerateApi(baseUrl, content) {
  return postJson(baseUrl, API_ENDPOINTS.moderate, { content });
}

export async function callCorridorBriefApi(baseUrl, payload) {
  return postJson(baseUrl, API_ENDPOINTS.corridorBrief, payload);
}

export async function callCivicClusterApi(baseUrl, payload) {
  return postJson(baseUrl, API_ENDPOINTS.civicCluster, payload);
}

export async function callSosDispatchApi(baseUrl, payload) {
  return postJson(baseUrl, API_ENDPOINTS.sosDispatch, payload);
}

export async function composeAndSubmitHubPost(page, { content, category, corridor, anonymous = false }) {
  const textarea = page.locator('main textarea:visible, form textarea:visible').first();
  await textarea.waitFor({ state: 'visible', timeout: 8000 });

  if (category) {
    const formCat = page
      .locator('form select:visible')
      .filter({ hasText: /daily_life|Daily Life|Route Talk|Wellness/i })
      .first();
    const mainCat = page
      .locator('main select:visible')
      .filter({ hasText: /daily_life|Daily Life|Route Talk|Wellness/i })
      .first();
    const catSelect = (await formCat.count()) > 0 ? formCat : mainCat;
    if ((await catSelect.count()) > 0) {
      await catSelect.selectOption(category).catch(async () => {
        const opts = await catSelect.locator('option').evaluateAll((els) =>
          els.map((e) => ({ v: e.value, t: e.textContent || '' }))
        );
        const found = opts.find(
          (o) =>
            o.v.toLowerCase().includes(category.toLowerCase()) ||
            o.t.toLowerCase().includes(category.replace('_', ' ').toLowerCase())
        );
        if (found) await catSelect.selectOption(found.v);
      });
    }
  }

  if (corridor) {
    const formCorr = page
      .locator('form select:visible')
      .filter({ hasText: /Shivajinagar|Kothrud|Hinjewadi/i })
      .first();
    const mainCorr = page
      .locator('main select:visible')
      .filter({ hasText: /Shivajinagar|Kothrud|Hinjewadi/i })
      .first();
    const corrSelect = (await formCorr.count()) > 0 ? formCorr : mainCorr;
    if ((await corrSelect.count()) > 0) {
      await corrSelect.selectOption(corridor).catch(async () => {
        const opts = await corrSelect.locator('option').evaluateAll((els) =>
          els.map((e) => ({ v: e.value, t: e.textContent || '' }))
        );
        const found = opts.find((o) => o.t.includes(corridor) || o.v.includes(corridor));
        if (found) await corrSelect.selectOption(found.v);
      });
    }
  }

  const anonCheckbox = page
    .locator('form input[type="checkbox"], label:has-text("Anonymous") input[type="checkbox"]')
    .first();
  if ((await anonCheckbox.count()) > 0) {
    const checked = await anonCheckbox.isChecked();
    if (checked !== anonymous) {
      await anonCheckbox.setChecked(anonymous);
    }
  }

  await textarea.fill(content);
  const submitBtn = page.locator('form button[type="submit"]:visible').first();
  if ((await submitBtn.count()) > 0) {
    await submitBtn.click();
  } else {
    await page
      .locator('main button')
      .filter({ hasText: /post|share|publish|submit|साझा|शेअर/i })
      .first()
      .click();
  }
  await page.waitForTimeout(450);
}

export async function vouchRiya(page) {
  // Look for a Vouch button specifically inside Riya's leaf card/container
  const riyaCard = findCardWithButton(page, REGEX.personaRiya, REGEX.vouchButton);
  if ((await riyaCard.count()) > 0) {
    const riyaBtn = riyaCard.locator('button').filter({ hasText: REGEX.vouchButton }).first();
    if ((await riyaBtn.count()) > 0 && (await riyaBtn.isVisible())) {
      await riyaBtn.click();
      await page.waitForTimeout(250);
      return;
    }
  }
  // Fallback when active persona is Riya and TrustBadge in header/banner exposes a vouch button
  const anyVouch = page
    .locator('header button, main button')
    .filter({ hasText: REGEX.vouchButton })
    .first();
  await anyVouch.waitFor({ state: 'visible', timeout: 8000 });
  await anyVouch.click();
  await page.waitForTimeout(250);
}

export async function openReportConditionDrawer(page) {
  const existingTextarea = page
    .locator('aside textarea, [role="dialog"] textarea, form textarea')
    .last();
  if ((await existingTextarea.count()) > 0 && (await existingTextarea.isVisible().catch(() => false))) {
    return;
  }
  const btn = page.getByRole('button', { name: REGEX.reportCondition }).first();
  await btn.waitFor({ state: 'visible', timeout: 8000 });
  await btn.click();
  await page.waitForTimeout(200);
}

export async function submitHazardReport(
  page,
  { category = 'lighting', severity = 4, expiry = '24h', description, corridor }
) {
  if (corridor) {
    const pageCorrSel = page
      .locator('main select:visible')
      .filter({ hasText: /Shivajinagar|Kothrud|Hinjewadi/i })
      .first();
    if ((await pageCorrSel.count()) > 0) {
      await pageCorrSel.selectOption(corridor).catch(() => {});
      await page.waitForTimeout(150);
    }
  }

  const drawer = page.locator('[data-testid="report-drawer"]:visible').first();
  const formScope =
    (await drawer.count()) > 0
      ? drawer
      : page
          .locator('form:visible, [role="dialog"]:visible, aside:visible, section:visible')
          .filter({
            has: page.locator('textarea:visible, input[type="text"]:visible'),
          })
          .last();

  if (corridor) {
    const corrSel = formScope
      .locator('select')
      .filter({ hasText: /Shivajinagar|Kothrud|Hinjewadi/i })
      .first();
    if ((await corrSel.count()) > 0) {
      await corrSel.selectOption(corridor).catch(() => {});
    }
  }

  const catSel = formScope
    .locator('select')
    .filter({ hasText: /lighting|harassment|footpath|transit|crowd/i })
    .first();
  if ((await catSel.count()) > 0) {
    await catSel.selectOption(category).catch(async () => {
      const opts = await catSel.locator('option').evaluateAll((els) =>
        els.map((e) => ({ v: e.value, t: e.textContent || '' }))
      );
      const found = opts.find(
        (o) => o.v.toLowerCase() === category.toLowerCase() || o.t.toLowerCase().includes(category)
      );
      if (found) await catSel.selectOption(found.v);
    });
  }

  const sevRange = formScope.locator('input[type="range"], input[type="number"]').first();
  if ((await sevRange.count()) > 0) {
    await sevRange.fill(String(severity));
  } else {
    const sevSel = formScope.locator('select').filter({ hasText: /1|2|3|4|5/ }).first();
    if ((await sevSel.count()) > 0) {
      await sevSel.selectOption(String(severity)).catch(() => {});
    }
  }

  const expiryWord = String(expiry).replace(/h$/i, '\\s*(?:h|hour|hours)').replace(/d$/i, '\\s*(?:d|day|days)');
  const expRegex = new RegExp(`(?:^|\\b)(?:${expiry}|${expiryWord})(?:\\b|$)`, 'i');
  const expBtn = formScope.getByRole('button', { name: expRegex }).first();
  if ((await expBtn.count()) > 0 && (await expBtn.isVisible())) {
    await expBtn.click();
  } else {
    const expSel = formScope.locator('select').filter({ hasText: /6h|24h|48h/i }).first();
    if ((await expSel.count()) > 0) {
      const opts = await expSel.locator('option').evaluateAll((els) =>
        els.map((e) => ({ v: e.value, t: e.textContent || '' }))
      );
      const found = opts.find((o) => expRegex.test(o.v) || expRegex.test(o.t));
      if (found) await expSel.selectOption(found.v);
    }
  }

  const descInput = formScope.locator('textarea').first();
  await descInput.waitFor({ state: 'visible', timeout: 5000 });
  await descInput.fill(description);

  const submitBtn = formScope
    .locator('button[type="submit"], button')
    .filter({ hasText: /submit|report|save|post|publish/i })
    .last();
  await submitBtn.click();
  await page.waitForTimeout(450);
}

export async function triggerRedSos(page, { waitToFire = true, cancelAfterMs = null } = {}) {
  const sosBtn = page.getByRole('button', { name: REGEX.redSos }).first();
  await sosBtn.waitFor({ state: 'visible', timeout: 8000 });
  await sosBtn.click();

  if (cancelAfterMs !== null) {
    await page.waitForTimeout(cancelAfterMs);
    const cancelBtn = page
      .locator('[data-testid="sos-countdown"] button:visible')
      .or(page.getByRole('button', { name: /cancel|रद्द/i }))
      .first();
    await cancelBtn.waitFor({ state: 'visible', timeout: 4000 });
    await cancelBtn.click();
    await page.waitForTimeout(300);
    return;
  }

  if (waitToFire) {
    const cadLocator = page.getByText(/PUN-CAD-|Police Station|Police & Peer Bridge|CAD Ticket/i).first();
    await cadLocator.waitFor({ state: 'visible', timeout: 10000 });
    await page.waitForTimeout(300);
  }
}

export async function triggerYellowPing(page) {
  const pingBtn = page.getByRole('button', { name: REGEX.yellowPing }).first();
  await pingBtn.waitFor({ state: 'visible', timeout: 8000 });
  await pingBtn.click();
  await page.waitForTimeout(350);
}

export async function waitForPeerEnRoute(page, { timeout = 7000 } = {}) {
  await page.waitForFunction(
    () => {
      const clone = document.body.cloneNode(true);
      clone.querySelectorAll('header, select, option').forEach((n) => n.remove());
      const text = clone.innerText || clone.textContent || '';
      return /1\s*(Verified\s*)?Peers?\s*En\s*Route|Meera/i.test(text);
    },
    null,
    { timeout }
  );
}

export async function createVaultEntry(page, { note, expiry = '7d', checkConsent = true } = {}) {
  if (checkConsent) {
    const checkbox = page.locator('main input[type="checkbox"]').first();
    await checkbox.waitFor({ state: 'visible', timeout: 5000 });
    if (!(await checkbox.isChecked())) {
      await checkbox.check();
    }
  }

  if (expiry) {
    const expiryWord = expiry.replace(/h$/i, '\\s*(?:h|hour|hours)').replace(/d$/i, '\\s*(?:d|day|days)');
    const expRegex = new RegExp(`(?:^|\\b)(?:${expiry}|${expiryWord})(?:\\b|$)`, 'i');
    const expBtn = page.locator('main button').filter({ hasText: expRegex }).first();
    if ((await expBtn.count()) > 0 && (await expBtn.isVisible())) {
      await expBtn.click();
    } else {
      const expSel = page.locator('main select').filter({ hasText: /24\s*h|7\s*d|30\s*d/i }).first();
      if ((await expSel.count()) > 0) {
        const opts = await expSel.locator('option').evaluateAll((els) =>
          els.map((e) => ({ v: e.value, t: e.textContent || '' }))
        );
        const found = opts.find((o) => expRegex.test(o.v) || expRegex.test(o.t));
        if (found) await expSel.selectOption(found.v);
      }
    }
  }

  if (note !== undefined) {
    const input = page.locator('main textarea, main input[type="text"]').first();
    if ((await input.count()) > 0) {
      await input.fill(note);
    }
  }

  const recordBtn = page
    .locator('main button')
    .filter({ hasText: /record|encrypt|capture|save/i })
    .first();
  await recordBtn.waitFor({ state: 'visible', timeout: 5000 });
  await recordBtn.click();
  await page.waitForTimeout(700);
}

export async function countHubPosts(page) {
  return page.locator('main').evaluate((mainEl) => {
    const explicit = mainEl.querySelectorAll('article, [data-post-id]');
    if (explicit.length > 0) return explicit.length;
    const upvoteBtns = Array.from(mainEl.querySelectorAll('button')).filter((b) => {
      if (b.closest('form')) return false;
      const txt = (b.textContent || b.getAttribute('aria-label') || '').trim();
      if (/vouch/i.test(txt)) return false;
      return /\d|upvote|helpful|▲|❤|👍/i.test(txt);
    });
    if (upvoteBtns.length > 0) return upvoteBtns.length;
    const candidates = Array.from(mainEl.querySelectorAll('li, section, div')).filter((el) => {
      if (el.closest('form') || el.querySelector('textarea, form')) return false;
      const txt = el.innerText || el.textContent || '';
      return /Shivajinagar|FC Road|Kothrud|Viman Nagar|Hinjewadi/i.test(txt) && /Anonymous|Ananya|Meera|Riya/i.test(txt);
    });
    const leaves = candidates.filter((el) => !candidates.some((other) => other !== el && el.contains(other)));
    return leaves.length;
  });
}

export async function countPodCards(page) {
  return page.locator('main').evaluate((mainEl) => {
    const explicit = mainEl.querySelectorAll('article, [data-pod-id]');
    if (explicit.length > 0) return explicit.length;
    const candidates = Array.from(mainEl.querySelectorAll('li, section, div, span, p')).filter((el) => {
      if (el.closest('form') || el.querySelector('textarea, form')) return false;
      const txt = el.innerText || el.textContent || '';
      return /\b\d+\s*\/\s*\d+\b/.test(txt);
    });
    const leaves = candidates.filter((el) => !candidates.some((other) => other !== el && el.contains(other)));
    return leaves.length;
  });
}

export async function assertTextNotInHubFeed(page, needle) {
  const feedText = await getMainContentWithoutForms(page);
  assert.ok(
    !feedText.includes(needle),
    `Blocked content "${needle}" unexpectedly appeared in Hub feed`
  );
}

export async function selectCivicTicketStatus(
  page,
  { targetStatus, currentStatus = null, excludeCurrentStatus = null } = {}
) {
  const selects = await findCivicTicketStatusSelects(page);
  const count = await selects.count();
  assert.ok(count > 0, 'Expected at least 1 ticket row status <select> on /civic (excluding filter selects)');

  for (let i = 0; i < count; i++) {
    const sel = selects.nth(i);
    const val = await sel.inputValue();
    if (currentStatus && val !== currentStatus) continue;
    if (excludeCurrentStatus && val === excludeCurrentStatus) continue;
    await sel.selectOption(targetStatus);
    await page.waitForTimeout(300);
    return sel;
  }

  throw new Error(
    `No /civic ticket status <select> found matching currentStatus=${currentStatus} excludeCurrentStatus=${excludeCurrentStatus} (inspected ${count} ticket selects)`
  );
}

export async function injectHazardInLocalStorage(page, hazardObj) {
  const injected = await page.evaluate((hazard) => {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      try {
        const parsed = JSON.parse(localStorage.getItem(k) || 'null');
        if (!parsed || typeof parsed !== 'object') continue;

        if (Array.isArray(parsed) && /hazard/i.test(k)) {
          parsed.push(hazard);
          localStorage.setItem(k, JSON.stringify(parsed));
          return true;
        }
        if (Array.isArray(parsed.hazard_reports)) {
          parsed.hazard_reports.push(hazard);
          localStorage.setItem(k, JSON.stringify(parsed));
          return true;
        }
        if (Array.isArray(parsed.hazards)) {
          parsed.hazards.push(hazard);
          localStorage.setItem(k, JSON.stringify(parsed));
          return true;
        }
        if (parsed.data && Array.isArray(parsed.data.hazard_reports)) {
          parsed.data.hazard_reports.push(hazard);
          localStorage.setItem(k, JSON.stringify(parsed));
          return true;
        }
      } catch {
        // ignore non-json localStorage values
      }
    }
    return false;
  }, hazardObj);
  assert.equal(injected, true, 'Failed to locate hazard_reports store in localStorage');
}

export async function expireVaultEntriesInLocalStorage(page) {
  const updated = await page.evaluate(() => {
    const pastIso = new Date(Date.now() - 3600 * 1000).toISOString();
    let count = 0;

    function mutateArray(arr) {
      let changed = false;
      for (const item of arr) {
        if (item && typeof item === 'object' && ('expiresAt' in item || 'expires_at' in item)) {
          if ('expiresAt' in item) item.expiresAt = pastIso;
          if ('expires_at' in item) item.expires_at = pastIso;
          count += 1;
          changed = true;
        }
      }
      return changed;
    }

    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      try {
        const parsed = JSON.parse(localStorage.getItem(k) || 'null');
        if (!parsed || typeof parsed !== 'object') continue;
        if (Array.isArray(parsed)) {
          if (mutateArray(parsed)) {
            localStorage.setItem(k, JSON.stringify(parsed));
          }
        } else {
          let dirty = false;
          for (const prop of ['entries', 'vault', 'vault_entries', 'vaultEntries', 'records', 'items']) {
            if (Array.isArray(parsed[prop]) && mutateArray(parsed[prop])) {
              dirty = true;
            }
          }
          if (dirty) {
            localStorage.setItem(k, JSON.stringify(parsed));
          }
        }
      } catch {
        // ignore non-json localStorage values
      }
    }
    return count;
  });
  assert.ok(updated >= 1, 'Failed to locate any Vault entries in localStorage to expire');
  return updated;
}

export async function extractVaultEntriesFromLocalStorage(page) {
  return page.evaluate(() => {
    const entries = [];
    function collect(arr) {
      for (const item of arr) {
        if (
          item &&
          typeof item === 'object' &&
          ('expiresAt' in item || 'expires_at' in item) &&
          ('cipherBase64' in item || 'cipher' in item || 'ivBase64' in item || 'iv' in item)
        ) {
          entries.push(item);
        }
      }
    }
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      try {
        const parsed = JSON.parse(localStorage.getItem(k) || 'null');
        if (!parsed || typeof parsed !== 'object') continue;
        if (Array.isArray(parsed)) {
          collect(parsed);
        } else {
          for (const prop of ['entries', 'vault', 'vault_entries', 'vaultEntries', 'records', 'items']) {
            if (Array.isArray(parsed[prop])) collect(parsed[prop]);
          }
        }
      } catch {
        // ignore
      }
    }
    return entries;
  });
}
