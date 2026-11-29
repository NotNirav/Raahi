import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const E2E_ROOT = path.resolve(__dirname, '..');
export const WORKSPACE_ROOT = path.resolve(E2E_ROOT, '..');
export const RAAHI_ROOT = path.resolve(WORKSPACE_ROOT, 'raahi');

export const DEFAULT_TIMEOUT_MS = Number(process.env.E2E_TIMEOUT_MS || 20000);

export const PUNE_CORRIDORS = [
  { name: 'Shivajinagar / COEP', lat: 18.5293, lng: 73.8565 },
  { name: 'FC Road / Deccan', lat: 18.5204, lng: 73.8415 },
  { name: 'Kothrud', lat: 18.5074, lng: 73.8077 },
  { name: 'Viman Nagar', lat: 18.5679, lng: 73.9143 },
  { name: 'Hinjewadi IT Park', lat: 18.5913, lng: 73.7389 },
];

export const PUNE_BBOX = {
  minLat: 18.40,
  maxLat: 18.70,
  minLng: 73.65,
  maxLng: 74.05,
};

export const SEEDED_PERSONAS = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    name: 'Ananya Deshmukh',
    nameRegex: /Ananya\s*Deshmukh/i,
    role: 'commuter',
    trustTier: 2,
    minVouchCount: 4,
    corridor: 'Shivajinagar / COEP',
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    name: 'Meera Kulkarni',
    nameRegex: /Meera\s*Kulkarni/i,
    role: 'commuter',
    trustTier: 2,
    minVouchCount: 2, // Aligned at 5 in seed.sql & PROJECT.md; >= 2 required for Tier 2
    corridor: 'FC Road / Deccan',
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    name: 'Riya Patil',
    nameRegex: /Riya(\s+(Patil|Sharma))?/i, // Primary: Riya Patil; N1 fallback for Riya Sharma
    role: 'commuter',
    trustTier: 1,
    minVouchCount: 1,
    corridor: 'Kothrud',
  },
  {
    id: '44444444-4444-4444-4444-444444444444',
    name: 'Pune Campus & Civic Admin',
    nameRegex: /Pune Campus & Civic Admin|Civic Admin/i,
    role: 'admin',
    trustTier: 2,
    minVouchCount: 10,
    corridor: 'All Pune Corridors',
  },
];

export const SEEDED_SAFE_HAVENS = [
  { name: 'COEP Main Gate Security Desk', corridor: 'Shivajinagar / COEP', phone: '+91-2025507000' },
  { name: 'Apollo 24x7 Pharmacy — JM Road', corridor: 'FC Road / Deccan', phone: '+91-2025534411' },
  { name: 'Savitri Girls Hostel Reception', corridor: 'FC Road / Deccan', phone: '+91-2025678822' },
  { name: 'Wellness Forever 24/7 — Kothrud Stand', corridor: 'Kothrud', phone: '+91-2025439900' },
  { name: 'Irani 24h Night Cafe — Viman Nagar', corridor: 'Viman Nagar', phone: '+91-2026632211' },
  { name: 'Hinjewadi Phase 1 Security Hub', corridor: 'Hinjewadi IT Park', phone: '+91-2022934455' },
];

export const SEEDED_PODS = [
  { origin: 'COEP Main Gate', destination: 'Shivajinagar Metro Station', corridor: 'Shivajinagar / COEP', initialSeats: '1/4' },
  { origin: 'FC Road Goodluck Chowk', destination: 'Deccan Bus Terminal', corridor: 'FC Road / Deccan', initialSeats: '2/3' },
  { origin: 'Hinjewadi Phase 1 Gate 2', destination: 'Wakad Bridge Shuttle Stop', corridor: 'Hinjewadi IT Park', initialSeats: '1/4' },
];

export const ROUTES = ['/', '/pods', '/map', '/vault', '/civic'];

export const API_ENDPOINTS = {
  moderate: '/api/ai/moderate',
  corridorBrief: '/api/ai/corridor-brief',
  civicCluster: '/api/ai/civic-cluster',
  sosDispatch: '/api/sos/dispatch',
};

export const FEATURES = [
  'F01', 'F02', 'F03', 'F04', 'F05', 'F06', 'F07', 'F08',
  'F09', 'F10', 'F11', 'F12', 'F13', 'F14', 'F15', 'F16',
  'F17', 'F18', 'F19', 'F20', 'F21', 'F22', 'F23',
];

export const GATES = ['G1', 'G2', 'G3', 'G4', 'G5'];

export function normalizeFeatureId(id) {
  const s = String(id).trim().toUpperCase();
  const m = s.match(/^F?(\d{1,2})$/);
  if (!m) return s;
  return `F${m[1].padStart(2, '0')}`;
}

export function normalizeGateId(id) {
  const s = String(id).trim().toUpperCase();
  const m = s.match(/^G?(\d+)$/);
  if (!m) return s;
  return `G${m[1]}`;
}

export function parseCliArgs(argv = process.argv.slice(2)) {
  const opts = {
    tier: null,
    feature: null,
    gate: null,
    baseUrl: null,
    report: null,
    json: false,
    selfCheck: false,
    help: false,
  };
  for (const arg of argv) {
    if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--self-check') {
      opts.selfCheck = true;
    } else if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg.startsWith('--tier=')) {
      const rawTier = arg.slice('--tier='.length).trim();
      if (!/^[1-4]$/.test(rawTier)) {
        throw new Error(`Invalid --tier="${rawTier}". Expected an integer 1, 2, 3, or 4.`);
      }
      opts.tier = Number(rawTier);
    } else if (arg.startsWith('--feature=')) {
      const rawFeat = arg.slice('--feature='.length).trim();
      const normFeat = normalizeFeatureId(rawFeat);
      if (!FEATURES.includes(normFeat)) {
        throw new Error(`Invalid --feature="${rawFeat}". Expected F01..F23.`);
      }
      opts.feature = normFeat;
    } else if (arg.startsWith('--gate=')) {
      const rawGate = arg.slice('--gate='.length).trim();
      const normGate = normalizeGateId(rawGate);
      if (!GATES.includes(normGate)) {
        throw new Error(`Invalid --gate="${rawGate}". Expected G1..G5.`);
      }
      opts.gate = normGate;
    } else if (arg.startsWith('--base-url=')) {
      const rawUrl = arg.slice('--base-url='.length).trim();
      let parsed;
      try {
        parsed = new URL(rawUrl);
      } catch {
        throw new Error(`Invalid --base-url="${rawUrl}". Expected a valid http(s) URL.`);
      }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error(`Invalid --base-url="${rawUrl}". Protocol must be http: or https:.`);
      }
      opts.baseUrl = rawUrl;
    } else if (arg.startsWith('--report=')) {
      const rawReport = arg.slice('--report='.length).trim();
      if (!rawReport) {
        throw new Error('Invalid --report value: filename cannot be empty.');
      }
      opts.report = rawReport;
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown CLI option "${arg}". Run with --help for usage.`);
    }
  }
  return opts;
}

export function getBaseUrl(opts = {}) {
  const raw = opts.baseUrl || process.env.BASE_URL || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export function detectBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      const lower = candidate.toLowerCase();
      return {
        executablePath: candidate,
        browserName: lower.includes('msedge') ? 'edge' : 'chrome',
      };
    }
  }
  return null;
}
