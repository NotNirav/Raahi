import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import {
  E2E_ROOT,
  PUNE_CORRIDORS,
  RAAHI_ROOT,
  detectBrowserExecutable,
  getBaseUrl,
  parseCliArgs,
} from './lib/config.mjs';
import { ensureLiveServer } from './lib/server.mjs';
import {
  attachDiagnostics,
  createContext,
  createMultiTabContext,
  launchBrowser,
} from './lib/browser.mjs';
import { auditRegistry, filterTests } from './lib/registry.mjs';
import { buildReport, printReport, writeJsonReport } from './lib/reporter.mjs';
import { tier1Tests } from './tests/tier1-feature.mjs';
import { tier2Tests } from './tests/tier2-boundary.mjs';
import { tier3Tests } from './tests/tier3-pairwise.mjs';
import { tier4Tests } from './tests/tier4-scenarios.mjs';

const allTests = [...tier1Tests, ...tier2Tests, ...tier3Tests, ...tier4Tests];

function collectMjsFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectMjsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.mjs')) {
      out.push(full);
    }
  }
  return out;
}

function checkZeroRaahiSrcImports() {
  const files = collectMjsFiles(E2E_ROOT);
  const violations = [];
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const rel = path.relative(E2E_ROOT, file);
    if (/from\s+['"][^'"]*raahi\/src/i.test(content) || /import\s*\([^)]*raahi\/src/i.test(content)) {
      violations.push(rel);
    }
  }
  return { checkedFiles: files.length, violations };
}

async function runSelfCheck(opts) {
  const checks = [];

  // 1. Registry audit
  const audit = auditRegistry(allTests);
  checks.push({
    name: 'registry_audit',
    passed: audit.valid,
    detail: `${audit.total} cases (T1:${audit.byTier[1]}, T2:${audit.byTier[2]}, T3:${audit.byTier[3]}, T4:${audit.byTier[4]}), ${audit.featuresCovered}/23 features, ${audit.gatesCovered}/5 gates`,
    errors: audit.errors,
  });

  // 2. Opaque-box import check
  const importAudit = checkZeroRaahiSrcImports();
  checks.push({
    name: 'opaque_box_imports',
    passed: importAudit.violations.length === 0,
    detail: `${importAudit.checkedFiles} .mjs files checked, ${importAudit.violations.length} raahi/src violations`,
    errors: importAudit.violations,
  });

  // 3. Browser executable check
  const browserExec = detectBrowserExecutable();
  checks.push({
    name: 'browser_executable',
    passed: Boolean(browserExec),
    detail: browserExec ? `${browserExec.browserName}: ${browserExec.executablePath}` : 'Not found',
    errors: browserExec ? [] : ['Chrome/Edge executable not found'],
  });

  // 4. Ephemeral http fixture + headless Chrome smoke test
  const fixtureHtml = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Raahi E2E Self-Check Fixture</title></head>
<body>
  <main><h1>Raahi Fixture</h1><p id="status">ready</p></main>
  <script>
    window.__bcMessages = [];
    const bc = new BroadcastChannel('raahi-realtime');
    bc.onmessage = (e) => window.__bcMessages.push(e.data);
  </script>
</body>
</html>`;

  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fixtureHtml);
  });

  let browser = null;
  let smokeErr = null;
  let smokeDetail = '';
  try {
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    const fixtureUrl = `http://localhost:${addr.port}`;

    const launched = await launchBrowser();
    browser = launched.browser;
    const { ctx, pages } = await createMultiTabContext(browser, {
      tabCount: 2,
      geolocation: { latitude: PUNE_CORRIDORS[0].lat, longitude: PUNE_CORRIDORS[0].lng },
      grantGeolocation: true,
      stubTiles: false,
    });

    const [p1, p2] = pages;
    const d1 = attachDiagnostics(p1);
    const d2 = attachDiagnostics(p2);

    await p1.goto(fixtureUrl, { waitUntil: 'domcontentloaded' });
    await p2.goto(fixtureUrl, { waitUntil: 'domcontentloaded' });

    const heading = await p1.locator('h1').innerText();
    assert.equal(heading, 'Raahi Fixture');

    // BroadcastChannel + localStorage same-context sync
    await p1.evaluate(() => {
      localStorage.setItem('raahi_selfcheck', 'ok');
      const bc = new BroadcastChannel('raahi-realtime');
      bc.postMessage({ table: 'sos_alerts', type: 'INSERT' });
    });
    await p2.waitForTimeout(100);
    const p2Check = await p2.evaluate(() => ({
      ls: localStorage.getItem('raahi_selfcheck'),
      bc: window.__bcMessages,
    }));
    assert.equal(p2Check.ls, 'ok');
    assert.equal(p2Check.bc.length, 1);

    // crypto.subtle AES-GCM 256-bit
    const aesOk = await p1.evaluate(async () => {
      const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const encoded = new TextEncoder().encode('Raahi AES-GCM Test');
      const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
      return new TextDecoder().decode(plain) === 'Raahi AES-GCM Test';
    });
    assert.equal(aesOk, true);

    // Geolocation override
    const geo = await p1.evaluate(
      () =>
        new Promise((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ ok: true, lat: pos.coords.latitude, lng: pos.coords.longitude }),
            (err) => resolve({ ok: false, code: err.code })
          );
        })
    );
    assert.equal(geo.ok, true);
    assert.equal(geo.lat, PUNE_CORRIDORS[0].lat);

    // Natural headless mic NotAllowedError
    const micStatus = await p1.evaluate(async () => {
      try {
        await navigator.mediaDevices.getUserMedia({ audio: true });
        return 'granted';
      } catch (e) {
        return `rejected:${e?.name || e?.message}`;
      }
    });
    assert.match(micStatus, /^rejected:/);

    d1.assertClean('self-check-p1');
    d2.assertClean('self-check-p2');
    await ctx.close();
    smokeDetail = `DOM, BroadcastChannel+localStorage, AES-GCM, geolocation (${geo.lat},${geo.lng}), mic (${micStatus})`;
  } catch (err) {
    smokeErr = err?.stack || err?.message || String(err);
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }

  checks.push({
    name: 'headless_chrome_fixture_smoke',
    passed: !smokeErr,
    detail: smokeErr ? 'Failed' : smokeDetail,
    errors: smokeErr ? [smokeErr] : [],
  });

  const allPassed = checks.every((c) => c.passed);
  const summary = { mode: 'self-check', passed: allPassed, audit, checks };

  if (opts.json) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log('\n=== Raahi E2E Self-Check ===');
    for (const c of checks) {
      console.log(`  [${c.passed ? 'PASS' : 'FAIL'}] ${c.name}: ${c.detail}`);
      for (const e of c.errors) {
        console.log(`         -> ${e}`);
      }
    }
    console.log(`Result: ${allPassed ? 'PASS' : 'FAIL'}\n`);
  }

  process.exit(allPassed ? 0 : 1);
}

async function runLiveSuite(opts) {
  const baseUrl = getBaseUrl(opts);
  const selected = filterTests(allTests, opts);
  if (selected.length === 0) {
    console.error('No tests matched the provided filter arguments.');
    process.exit(1);
  }

  let serverHandle = null;
  let browser = null;

  try {
    serverHandle = await ensureLiveServer(baseUrl);
    const launched = await launchBrowser();
    browser = launched.browser;

    const startedAt = new Date().toISOString();
    const results = [];

    const env = {
      baseUrl,
      browser,
      raahiRoot: RAAHI_ROOT,
      e2eRoot: E2E_ROOT,
      async withPage(pageOptsOrFn, maybeFn) {
        const pageOpts = typeof pageOptsOrFn === 'function' ? {} : pageOptsOrFn || {};
        const fn = typeof pageOptsOrFn === 'function' ? pageOptsOrFn : maybeFn;
        const ctx = await createContext(browser, pageOpts);
        const page = await ctx.newPage();
        const diag = attachDiagnostics(page, pageOpts.diagOpts);
        try {
          return await fn({ ctx, page, diag });
        } finally {
          diag.dispose();
          await ctx.close();
        }
      },
      async withTabs(tabOptsOrFn, maybeFn) {
        const tabOpts = typeof tabOptsOrFn === 'function' ? {} : tabOptsOrFn || {};
        const fn = typeof tabOptsOrFn === 'function' ? tabOptsOrFn : maybeFn;
        const { ctx, pages } = await createMultiTabContext(browser, tabOpts);
        const diags = pages.map((p) => attachDiagnostics(p, tabOpts.diagOpts));
        try {
          return await fn({ ctx, pages, diags });
        } finally {
          diags.forEach((d) => d.dispose());
          await ctx.close();
        }
      },
    };

    for (const test of selected) {
      const t0 = Date.now();
      try {
        await test.run(env);
        const durationMs = Date.now() - t0;
        results.push({
          id: test.id,
          tier: test.tier,
          featureIds: test.featureIds,
          gateIds: test.gateIds,
          description: test.description,
          status: 'passed',
          durationMs,
        });
        if (!opts.json) {
          console.log(`[PASS] ${test.id} (${durationMs}ms) - ${test.description}`);
        }
      } catch (err) {
        const durationMs = Date.now() - t0;
        const message = err?.message || String(err);
        results.push({
          id: test.id,
          tier: test.tier,
          featureIds: test.featureIds,
          gateIds: test.gateIds,
          description: test.description,
          status: 'failed',
          durationMs,
          error: message,
        });
        if (!opts.json) {
          console.error(`[FAIL] ${test.id} (${durationMs}ms) - ${test.description}\n       ${message}`);
        }
      }
    }

    const finishedAt = new Date().toISOString();
    const report = buildReport({ baseUrl, results, startedAt, finishedAt });
    const isFiltered = Boolean(opts.tier || opts.feature || opts.gate);
    if (opts.report) {
      writeJsonReport(report, opts.report);
    } else if (!isFiltered) {
      writeJsonReport(report, 'report.json');
    }
    printReport(report, { jsonOnly: opts.json });

    process.exitCode = report.summary.failed === 0 && report.summary.total > 0 ? 0 : 1;
  } catch (err) {
    console.error(`[E2E ERROR] ${err?.message || err}`);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (serverHandle) await serverHandle.stop().catch(() => {});
  }
}

function printHelp() {
  console.log(`Raahi Opaque-Box E2E Runner

Usage:
  node run-e2e.mjs [options]

Options:
  --self-check        Validate syntax, 282-case registry, opaque-box imports, Chrome & ephemeral fixture smoke
  --tier=1|2|3|4      Run only tests in specified tier
  --feature=F01..F23  Run only tests mapped to specified feature
  --gate=G1..G5       Run only tests mapped to specified verification gate
  --base-url=URL      Target running app URL (default: process.env.BASE_URL || http://localhost:3000)
  --report=FILE       Write JSON report to custom filename (filtered runs do not overwrite report.json)
  --json              Emit structured JSON report to stdout

Environment:
  AUTO_START=1        Auto-start ../raahi if BASE_URL is unreachable (cleaned up on exit)
  STUB_OSM_TILES=1    Stub tile.openstreetmap.org requests with 1x1 PNG for offline speed
  CHROME_PATH=...     Override Chrome/Edge executable path
`);
}

let opts;
try {
  opts = parseCliArgs();
} catch (err) {
  console.error(`[E2E ERROR] ${err?.message || err}`);
  process.exit(1);
}
if (opts.help) {
  printHelp();
  process.exit(0);
}
if (opts.selfCheck) {
  await runSelfCheck(opts);
} else {
  await runLiveSuite(opts);
}
