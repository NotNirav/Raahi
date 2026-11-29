import { chromium } from 'playwright-core';
import { detectBrowserExecutable, DEFAULT_TIMEOUT_MS, PUNE_CORRIDORS } from './config.mjs';

const TRANSPARENT_1X1_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
);

export async function launchBrowser() {
  const detected = detectBrowserExecutable();
  if (!detected) {
    throw new Error(
      'No Chrome or Edge executable found. Set CHROME_PATH or install Google Chrome / Microsoft Edge.'
    );
  }
  const browser = await chromium.launch({
    executablePath: detected.executablePath,
    headless: process.env.HEADLESS !== '0',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  return { browser, browserInfo: detected };
}

export async function createContext(browser, opts = {}) {
  const {
    viewport = { width: 390, height: 844 },
    geolocation = { latitude: PUNE_CORRIDORS[0].lat, longitude: PUNE_CORRIDORS[0].lng },
    grantGeolocation = true,
    stubTiles = process.env.STUB_OSM_TILES === '1',
  } = opts;

  const contextOptions = { viewport };
  if (grantGeolocation && geolocation) {
    contextOptions.permissions = ['geolocation'];
    contextOptions.geolocation = geolocation;
  }

  const ctx = await browser.newContext(contextOptions);
  ctx.setDefaultTimeout(DEFAULT_TIMEOUT_MS);

  if (stubTiles) {
    await ctx.route('**/*tile.openstreetmap.org/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'image/png',
        body: TRANSPARENT_1X1_PNG,
      });
    });
  }

  return ctx;
}

export function attachDiagnostics(page, opts = {}) {
  const consoleErrors = [];
  const pageErrors = [];
  const http500s = [];
  const http404s = [];
  const apiRequests = [];

  const ignoreConsoleRegex = opts.ignoreConsoleRegex || null;
  const ignore500Regex = opts.ignore500Regex || null;
  const trackSameOrigin404 = opts.trackSameOrigin404 ?? true;

  const onConsole = (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (ignoreConsoleRegex && ignoreConsoleRegex.test(text)) return;
      consoleErrors.push(text);
    }
  };
  const onPageError = (err) => {
    pageErrors.push(err?.message || String(err));
  };
  const onResponse = (res) => {
    const status = res.status();
    const url = res.url();
    if (status >= 500) {
      if (ignore500Regex && ignore500Regex.test(url)) return;
      http500s.push(`${status} ${url}`);
    } else if (status === 404 && trackSameOrigin404) {
      if (!url.includes('tile.openstreetmap.org') && !url.includes('favicon.ico')) {
        http404s.push(`${status} ${url}`);
      }
    }
  };
  const onRequest = (req) => {
    const url = req.url();
    if (url.includes('/api/')) {
      apiRequests.push({ method: req.method(), url, postData: req.postData() });
    }
  };

  page.on('console', onConsole);
  page.on('pageerror', onPageError);
  page.on('response', onResponse);
  page.on('request', onRequest);

  return {
    consoleErrors,
    pageErrors,
    http500s,
    http404s,
    apiRequests,
    clear() {
      consoleErrors.length = 0;
      pageErrors.length = 0;
      http500s.length = 0;
      http404s.length = 0;
      apiRequests.length = 0;
    },
    assertClean(label = 'page', { allow404 = true } = {}) {
      const issues = [];
      if (pageErrors.length > 0) issues.push(`pageerror: ${pageErrors.join(' | ')}`);
      if (consoleErrors.length > 0) issues.push(`console.error: ${consoleErrors.join(' | ')}`);
      if (http500s.length > 0) issues.push(`HTTP >=500: ${http500s.join(' | ')}`);
      if (!allow404 && http404s.length > 0) issues.push(`HTTP 404: ${http404s.join(' | ')}`);
      if (issues.length > 0) {
        throw new Error(`[${label}] Unclean browser diagnostics -> ${issues.join('; ')}`);
      }
    },
    dispose() {
      page.off('console', onConsole);
      page.off('pageerror', onPageError);
      page.off('response', onResponse);
      page.off('request', onRequest);
    },
  };
}

export async function resetAppState(ctx, baseUrl, route = '/') {
  const pages = ctx.pages();
  for (let i = pages.length - 1; i >= 1; i--) {
    await pages[i].close();
  }
  const page = pages[0] || (await ctx.newPage());
  await page.goto(`${baseUrl}${route}`, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.reload({ waitUntil: 'networkidle' }).catch(() =>
    page.reload({ waitUntil: 'domcontentloaded' })
  );
  await page.waitForTimeout(250);
  return page;
}

export async function createMultiTabContext(browser, opts = {}) {
  const { tabCount = 2, ...contextOpts } = opts;
  const ctx = await createContext(browser, contextOpts);
  const pages = [];
  for (let i = 0; i < tabCount; i++) {
    pages.push(await ctx.newPage());
  }
  return { ctx, pages };
}

export async function mockSpeechRecognition(page, opts = {}) {
  const { transcript = 'Dark lane near COEP', errorCode = null, delayMs = 60 } = opts;
  await page.addInitScript(
    ({ transcriptText, errCode, delay }) => {
      window.__mockSpeechCalls = [];
      class MockSpeechRecognition {
        constructor() {
          this.lang = 'en-IN';
          this.continuous = false;
          this.interimResults = false;
          this.onresult = null;
          this.onerror = null;
          this.onend = null;
          this.onstart = null;
        }
        start() {
          window.__mockSpeechCalls.push({ action: 'start', lang: this.lang });
          if (this.onstart) this.onstart();
          setTimeout(() => {
            if (errCode) {
              if (this.onerror) this.onerror({ error: errCode, message: errCode });
              if (this.onend) this.onend();
              return;
            }
            if (this.onresult) {
              const resultItem = [{ transcript: transcriptText, confidence: 0.95 }];
              resultItem.isFinal = true;
              const event = {
                resultIndex: 0,
                results: Object.assign([resultItem], { item: (i) => [resultItem][i] }),
              };
              this.onresult(event);
            }
            if (this.onend) this.onend();
          }, delay);
        }
        stop() {
          window.__mockSpeechCalls.push({ action: 'stop', lang: this.lang });
          if (this.onend) this.onend();
        }
        abort() {
          window.__mockSpeechCalls.push({ action: 'abort', lang: this.lang });
          if (this.onend) this.onend();
        }
      }
      window.SpeechRecognition = MockSpeechRecognition;
      window.webkitSpeechRecognition = MockSpeechRecognition;
    },
    { transcriptText: transcript, errCode: errorCode, delay: delayMs }
  );
}

export async function disableSpeechRecognition(page) {
  await page.addInitScript(() => {
    try {
      delete window.SpeechRecognition;
      delete window.webkitSpeechRecognition;
    } catch {
      window.SpeechRecognition = undefined;
      window.webkitSpeechRecognition = undefined;
    }
  });
}

export async function mockMediaRecorderMic(page, opts = {}) {
  const { denyMic = false } = opts;
  await page.addInitScript(({ deny }) => {
    if (deny) {
      if (!navigator.mediaDevices) navigator.mediaDevices = {};
      navigator.mediaDevices.getUserMedia = async () => {
        const err = new DOMException('Permission denied', 'NotAllowedError');
        throw err;
      };
      return;
    }
    if (!navigator.mediaDevices) navigator.mediaDevices = {};
    navigator.mediaDevices.getUserMedia = async () => ({
      getTracks: () => [{ stop: () => {} }],
    });
    window.MediaRecorder = class MockMediaRecorder {
      constructor(stream, options = {}) {
        this.stream = stream;
        this.mimeType = options.mimeType || 'audio/webm';
        this.state = 'inactive';
        this.ondataavailable = null;
        this.onstop = null;
      }
      start() {
        this.state = 'recording';
      }
      stop() {
        this.state = 'inactive';
        setTimeout(() => {
          if (this.ondataavailable) {
            this.ondataavailable({
              data: new Blob(['raahi-mock-audio-bytes'], { type: this.mimeType }),
            });
          }
          if (this.onstop) this.onstop();
        }, 30);
      }
    };
  }, { deny: denyMic });
}
