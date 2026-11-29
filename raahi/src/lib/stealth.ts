/**
 * Stealth settings: how Raahi hides itself on a shared / watched device.
 * Stored locally only. PINs are kept as SHA-256 hashes, never in plain text.
 */

export interface StealthSettings {
  /** Master switch: neutral tab title/icon/app name, opens straight into the disguise. */
  enabled: boolean;
  /** Re-hide automatically when the tab/app goes to the background. */
  autoHide: boolean;
  /** SHA-256 of the unlock PIN. When set, the disguise can only be left through the calculator. */
  pinHash: string | null;
  /** SHA-256 of the duress PIN. Looks like a normal calculator result but silently sends an SOS. */
  duressHash: string | null;
}

export const STEALTH_STORAGE_KEY = 'raahi_stealth_v1';
export const STEALTH_COOKIE = 'raahi_stealth';
export const STEALTH_EVENT = 'raahi-stealth-changed';
export const DISGUISE_NAME = 'StudyDesk';
export const DISGUISE_TITLE = 'StudyDesk — Lecture Notes';

export const DEFAULT_STEALTH: StealthSettings = {
  enabled: false,
  autoHide: false,
  pinHash: null,
  duressHash: null,
};

export function loadStealth(): StealthSettings {
  if (typeof window === 'undefined') return DEFAULT_STEALTH;
  try {
    const raw = window.localStorage.getItem(STEALTH_STORAGE_KEY);
    if (!raw) return DEFAULT_STEALTH;
    return { ...DEFAULT_STEALTH, ...(JSON.parse(raw) as Partial<StealthSettings>) };
  } catch {
    return DEFAULT_STEALTH;
  }
}

export function saveStealth(settings: StealthSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STEALTH_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // storage unavailable
  }
  // The cookie lets /api/manifest serve the disguised app name + icon for "Install app".
  document.cookie = `${STEALTH_COOKIE}=${settings.enabled ? '1' : '0'}; path=/; max-age=31536000; SameSite=Lax`;
  window.dispatchEvent(new Event(STEALTH_EVENT));
}

export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`raahi-stealth:${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** Plain notebook glyph used as the favicon while disguised. */
export const DISGUISE_FAVICON =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1e293b"/><rect x="18" y="12" width="30" height="40" rx="3" fill="#f8fafc"/><rect x="14" y="16" width="6" height="4" rx="2" fill="#94a3b8"/><rect x="14" y="26" width="6" height="4" rx="2" fill="#94a3b8"/><rect x="14" y="36" width="6" height="4" rx="2" fill="#94a3b8"/><path d="M24 24h18M24 31h18M24 38h12" stroke="#64748b" stroke-width="2.4" stroke-linecap="round"/></svg>'
  );
