import type {
  EncryptedVaultRecord,
  VaultExpiryHours,
  VaultPlaintextPayload,
} from '@/types/raahi';

const VAULT_ENTRIES_KEY = 'raahi_vault_entries_v1';
const VAULT_JWK_KEY = 'raahi_vault_jwk_v1';

function isBrowserCryptoAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.crypto !== 'undefined' &&
    typeof window.crypto.subtle !== 'undefined' &&
    typeof window.localStorage !== 'undefined'
  );
}

function assertBrowserCrypto(): void {
  if (!isBrowserCryptoAvailable()) {
    throw new Error(
      'Web Crypto AES-GCM requires a secure browser context (localhost or HTTPS).'
    );
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return window.btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function generateEntryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `vault-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function getOrCreateVaultKey(): Promise<CryptoKey> {
  assertBrowserCrypto();
  const stored = window.localStorage.getItem(VAULT_JWK_KEY);
  if (stored) {
    try {
      const jwk = JSON.parse(stored) as JsonWebKey;
      return await window.crypto.subtle.importKey(
        'jwk',
        jwk,
        { name: 'AES-GCM', length: 256 },
        true,
        ['encrypt', 'decrypt']
      );
    } catch {
      // Regenerate below if stored JWK was corrupted
    }
  }

  const key = await window.crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
  const exported = await window.crypto.subtle.exportKey('jwk', key);
  window.localStorage.setItem(VAULT_JWK_KEY, JSON.stringify(exported));
  return key;
}

function readRawVaultRecords(): EncryptedVaultRecord[] {
  if (!isBrowserCryptoAvailable()) return [];
  try {
    const raw = window.localStorage.getItem(VAULT_ENTRIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as EncryptedVaultRecord[]) : [];
  } catch {
    return [];
  }
}

function writeRawVaultRecords(records: EncryptedVaultRecord[]): void {
  if (!isBrowserCryptoAvailable()) return;
  window.localStorage.setItem(VAULT_ENTRIES_KEY, JSON.stringify(records));
}

export function pruneExpiredVaultEntries(): EncryptedVaultRecord[] {
  if (!isBrowserCryptoAvailable()) return [];
  const nowMs = Date.now();
  const existing = readRawVaultRecords();
  const active = existing.filter((entry) => Date.parse(entry.expiresAt) > nowMs);
  if (active.length !== existing.length) {
    writeRawVaultRecords(active);
  }
  return active;
}

export function listVaultEntries(): EncryptedVaultRecord[] {
  const active = pruneExpiredVaultEntries();
  return [...active].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
}

export function deleteVaultEntry(id: string): EncryptedVaultRecord[] {
  if (!isBrowserCryptoAvailable()) return [];
  const next = readRawVaultRecords().filter((entry) => entry.id !== id);
  writeRawVaultRecords(next);
  return [...next].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
}

export async function encryptVaultEntry(
  input: Omit<VaultPlaintextPayload, 'recordedAt'> & { recordedAt?: string },
  expiryHours: VaultExpiryHours
): Promise<EncryptedVaultRecord> {
  assertBrowserCrypto();
  const key = await getOrCreateVaultKey();
  const createdAt = new Date().toISOString();
  const expiresAt = new Date(
    Date.now() + expiryHours * 3600 * 1000
  ).toISOString();

  const payload: VaultPlaintextPayload = {
    note: input.note,
    audioBase64: input.audioBase64,
    mimeType: input.mimeType,
    lat: input.lat,
    lng: input.lng,
    corridor: input.corridor,
    sourceMode: input.sourceMode,
    recordedAt: input.recordedAt ?? createdAt,
  };

  const plaintextBytes = new TextEncoder().encode(JSON.stringify(payload));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encryptedBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    plaintextBytes as BufferSource
  );

  const record: EncryptedVaultRecord = {
    id: generateEntryId(),
    ivBase64: bytesToBase64(iv),
    cipherBase64: bytesToBase64(new Uint8Array(encryptedBuffer)),
    corridor: input.corridor,
    lat: input.lat,
    lng: input.lng,
    sourceMode: input.sourceMode,
    expiryHours,
    createdAt,
    expiresAt,
  };

  const active = pruneExpiredVaultEntries();
  active.unshift(record);
  writeRawVaultRecords(active);
  return record;
}

export async function decryptVaultEntry(
  record: EncryptedVaultRecord
): Promise<VaultPlaintextPayload> {
  assertBrowserCrypto();
  if (!(Date.parse(record.expiresAt) > Date.now())) {
    deleteVaultEntry(record.id);
    throw new Error('This vault record has expired and was purged.');
  }

  const key = await getOrCreateVaultKey();
  const iv = base64ToBytes(record.ivBase64);
  const cipherBytes = base64ToBytes(record.cipherBase64);

  const decryptedBuffer = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    cipherBytes as BufferSource
  );
  const jsonText = new TextDecoder().decode(decryptedBuffer);
  return JSON.parse(jsonText) as VaultPlaintextPayload;
}

const VAULT_DEMO_SEEDED_KEY = 'raahi_vault_demo_seeded_v1';

export async function seedDemoVaultEntries(options?: { force?: boolean }): Promise<EncryptedVaultRecord[]> {
  if (!isBrowserCryptoAvailable()) return [];
  const existing = pruneExpiredVaultEntries();
  const alreadySeeded = window.localStorage.getItem(VAULT_DEMO_SEEDED_KEY) === '1';

  if (!options?.force && (existing.length > 0 || alreadySeeded)) {
    return listVaultEntries();
  }

  window.localStorage.setItem(VAULT_DEMO_SEEDED_KEY, '1');

  await encryptVaultEntry(
    {
      note: 'POSITIVE Check-In: Reached Fergusson Main Gate 24/7 Security Desk safely with 2-wheeler buddy pod.',
      lat: 18.5236,
      lng: 73.8396,
      corridor: 'FC Road / Deccan',
      sourceMode: 'synthetic',
      recordedAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    },
    24
  );

  await encryptVaultEntry(
    {
      note: 'INCIDENT Snapshot: Repeated catcalling & unlit service lane near Hinjewadi Phase 1 South Gate (retained 7d for safety cell escalation).',
      lat: 18.5898,
      lng: 73.7411,
      corridor: 'Hinjewadi IT Park',
      sourceMode: 'synthetic',
      recordedAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    },
    168
  );

  return listVaultEntries();
}
