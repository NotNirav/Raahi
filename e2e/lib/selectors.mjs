export const REGEX = {
  personaAnanya: /Ananya\s*Deshmukh/i,
  personaMeera: /Meera\s*Kulkarni/i,
  personaRiya: /Riya(\s+(Patil|Sharma))?/i,
  personaAdmin: /Pune Campus & Civic Admin|Civic Admin/i,
  disclaimerBanner: /never guarantees any route is safe|no route is guaranteed safe/i,
  zeroPiiBanner: /zero\s*pii|personal posts.*identities.*vault.*never/i,
  redSos: /^(?:red\s*sos|रेड\s*sos|sos)$/i,
  yellowPing: /^(?:yellow\s*ping|येलो\s*पिंग|यलो\s*पिंग|ping)$/i,
  imOnMyWay: /I['’]?m\s*On\s*My\s*Way|Bridge Safe Point/i,
  resolveSos: /\b(resolve|mark\s*safe|i['’]?m\s*safe|end\s*sos|close\s*sos|dismiss)\b/i,
  reportCondition: /report\s*(?:street\s*)?(condition|hazard)/i,
  aiCorridorBrief: /AI\s*Corridor\s*Brief|Corridor\s*Brief|Generate\s*Brief/i,
  aiCluster: /AI\s*Cluster|Cluster.*Tickets/i,
  vouchButton: /vouch(\s+for\s+peer)?/i,
  camouflageTrigger: /camouflage|disguise|study\s*mode|study\s*notes|hide/i,
  camouflageOverlayText: /Engineering Notes|Pomodoro|Study Timer|25:00/i,
  devanagari: /[\u0900-\u097F]/,
};

export function navLink(page, href) {
  return page.locator(`a[href="${href}"]:visible`).first();
}

export function visibleNav(page) {
  return page.locator('nav:visible').first();
}

export function appHeader(page) {
  return page.locator('[data-testid="app-header"]:visible, header:visible').first();
}

export function activeTrustScope(page) {
  return page
    .locator('[data-testid="active-trust-badge"]:visible, aside [data-trust-tier]:visible, main [data-trust-tier]:visible')
    .first();
}

export function personaSelect(page) {
  return page
    .locator('header select:visible, nav select:visible')
    .filter({ hasText: /Ananya|Meera|Riya|Loading/i })
    .first();
}

export function languageControl(page, langCode) {
  const map = {
    en: /^en$|english/i,
    hi: /^हिं$|^hi$|hindi|हिन्दी/i,
    mr: /^मर$|^mr$|marathi|मराठी/i,
  };
  const pattern = map[langCode.toLowerCase()];
  return page.getByRole('button', { name: pattern }).first();
}

export function voiceInputButtons(page) {
  return page.locator(
    '[data-testid="voice-input-button"]:visible, button[aria-label*="voice" i]:visible, button[aria-label*="mic" i]:visible, button[title*="voice" i]:visible, button[title*="mic" i]:visible, button[title*="आवाज़"]:visible, button[title*="आवाज"]:visible, button:has-text("Voice"):visible'
  );
}

export function leafletMap(page) {
  return page.locator('.leaflet-container').first();
}

export function leafletMarkers(page) {
  return page.locator('.leaflet-marker-icon, .leaflet-div-icon');
}

export function leafletDivMarkers(page) {
  return page.locator('.leaflet-div-icon');
}

/**
 * Resolves the leaf-most card/container inside <main> matching textRegex
 * and containing a matching button, excluding <form>/<textarea> wrappers.
 */
export function findCardWithButton(page, textRegex, buttonRegex, { extraTextRegex = null } = {}) {
  let loc = page
    .locator('main article:visible, main li:visible, main section:visible, main div:visible')
    .filter({ hasText: textRegex })
    .filter({ hasNot: page.locator('textarea') })
    .filter({ has: page.locator('button:visible').filter({ hasText: buttonRegex }) });
  if (extraTextRegex) {
    loc = loc.filter({ hasText: extraTextRegex });
  }
  return loc.last();
}

/**
 * Resolves the leaf-most Social Hub post card inside <main> matching postTextRegex
 * without matching the outer feed/page wrapper or <form>/<textarea>.
 */
export async function findPostCard(page, postTextRegex, { timeout = 6000 } = {}) {
  const testIdCards = page
    .locator('main [data-testid="post-card"]:visible, main article:visible')
    .filter({ hasText: postTextRegex });
  if ((await testIdCards.count()) > 0) {
    await testIdCards.first().waitFor({ state: 'visible', timeout });
    return testIdCards.first();
  }

  const base = page
    .locator('main article:visible, main li:visible, main section:visible, main div:visible')
    .filter({ hasText: postTextRegex })
    .filter({ hasNot: page.locator('textarea') });
  await base.first().waitFor({ state: 'visible', timeout });

  const withBtn = base.filter({ has: page.locator('button:visible') });
  if ((await withBtn.count()) > 0) {
    return withBtn.last();
  }
  const withMeta = base.filter({ hasText: /Anonymous|Ananya|Meera|Riya|Tier\s*[12]|Verified/i });
  if ((await withMeta.count()) > 0) {
    return withMeta.last();
  }
  return base.last();
}

/**
 * Resolves a specific Commute Pod card inside <main> without hitting outer list wrappers.
 * Supports pods whose Join button was replaced by a "Pod Full" badge (no button).
 */
export async function findPodCard(page, podOriginRegex, seatsRegex = null, { timeout = 6000 } = {}) {
  const otherOrigins = ['COEP Main Gate', 'FC Road Goodluck Chowk', 'Hinjewadi Phase 1 Gate 2']
    .filter((name) => !podOriginRegex.test(name));
  const otherRegex = otherOrigins.length > 0 ? new RegExp(otherOrigins.join('|'), 'i') : null;

  let loc = page
    .locator('main article:visible, main li:visible, main section:visible, main div:visible')
    .filter({ hasText: podOriginRegex })
    .filter({ hasNot: page.locator('textarea') });

  if (otherRegex) {
    loc = loc.filter({ hasNotText: otherRegex });
  }
  if (seatsRegex) {
    loc = loc.filter({ hasText: seatsRegex });
  }
  await loc.first().waitFor({ state: 'visible', timeout });

  const interactiveOrFull = loc.filter({
    hasText: /\/\s*\d+/,
  });
  const withBtn = interactiveOrFull.filter({ has: page.locator('button:visible') });
  if ((await withBtn.count()) > 0) {
    return withBtn.last();
  }
  const withFullBadge = interactiveOrFull.filter({ hasText: /\bFull\b|Pod\s*Full|Tier\s*2/i });
  if ((await withFullBadge.count()) > 0) {
    return withFullBadge.last();
  }
  return loc.last();
}

/**
 * Resolves a single KPI card inside <main> on /civic (excluding the outer KPI grid).
 */
export async function findKpiCard(page, labelRegex, { timeout = 6000 } = {}) {
  const allKpiLabels = [
    { key: 'resolved', re: /Verified Reports Resolved/i },
    { key: 'median', re: /Median Time-to-Action/i },
    { key: 'hotspots', re: /Active Hazard Hotspots/i },
    { key: 'confidence', re: /Community Confidence Index/i },
  ];
  const otherPatterns = allKpiLabels
    .filter((k) => k.re.source !== labelRegex.source)
    .map((k) => k.re.source);
  const excludeOthers = new RegExp(otherPatterns.join('|'), 'i');

  const loc = page
    .locator('main article:visible, main section:visible, main div:visible')
    .filter({ hasText: labelRegex })
    .filter({ hasNotText: excludeOthers })
    .filter({ hasText: /\d+/ });
  await loc.first().waitFor({ state: 'visible', timeout });

  return loc.last();
}

export async function extractKpiNumber(kpiCard) {
  const text = await kpiCard.innerText();
  const lines = text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const standalone = lines.find((l) => /^\d+$/.test(l));
  if (standalone) return parseInt(standalone, 10);
  const m = text.match(/\d+/);
  return m ? parseInt(m[0], 10) : NaN;
}

/**
 * Resolves the AI Corridor Brief output card on /map, avoiding the corridor <select>.
 */
export async function findCorridorBriefCard(page, { timeout = 6000 } = {}) {
  const base = page
    .locator('main article:visible, main section:visible, main div:visible')
    .filter({ hasText: /lighting|crowd|caution/i })
    .filter({ hasText: REGEX.disclaimerBanner })
    .filter({ hasNot: page.locator('.leaflet-container') });
  await base.first().waitFor({ state: 'visible', timeout });

  const withoutSelect = base.filter({ hasNot: page.locator('select') });
  if ((await withoutSelect.count()) > 0) {
    return withoutSelect.last();
  }
  return base.last();
}

/**
 * Returns non-form, non-select text inside a container (prevents <option> false matches).
 */
export async function getTextWithoutControls(locator) {
  return locator.evaluate((el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const parts = [];
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (parent && parent.closest('select, option, textarea, input, button')) continue;
      const t = (node.nodeValue || '').trim();
      if (t) parts.push(t);
    }
    return parts.join(' ');
  });
}

/**
 * Returns text of <main> excluding <form>, <textarea>, <input>, <select> (for feed/moderation checks).
 */
export async function getMainContentWithoutForms(page) {
  return page.locator('main').evaluate((el) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const parts = [];
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (parent && parent.closest('form, textarea, input, select')) continue;
      const t = (node.nodeValue || '').trim();
      if (t) parts.push(t);
    }
    return parts.join(' ');
  });
}

/**
 * Finds /civic ticket row status <select> elements, strictly preferring table/tbody selects
 * and NEVER matching top filter dropdowns (options containing "All").
 */
export async function findCivicTicketStatusSelects(page) {
  const tableSelects = page
    .locator('table tbody select:visible, table select:visible')
    .filter({ hasText: /resolved/i })
    .filter({ hasText: /open|in_progress|acknowledged/i })
    .filter({ hasNotText: /\ball\b/i });

  if ((await tableSelects.count()) > 0) {
    return tableSelects;
  }

  // Fallback for non-<table> ticket layouts: search main select excluding filter dropdowns
  const mainSelects = page
    .locator('main select:visible')
    .filter({ hasText: /resolved/i })
    .filter({ hasText: /open|in_progress|acknowledged/i })
    .filter({ hasNotText: /\ball\b/i });

  return mainSelects;
}
