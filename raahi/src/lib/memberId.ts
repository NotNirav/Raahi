import type { Profile } from '@/types/raahi';

export const DEMO_MEMBER_PASSCODE = 'raahi2026';

const DETERMINISTIC_MEMBER_CODES: Record<string, string> = {
  '11111111-1111-1111-1111-111111111111': 'RAAHI-01',
  '22222222-2222-2222-2222-222222222222': 'RAAHI-02',
  '33333333-3333-3333-3333-333333333333': 'RAAHI-03',
  '44444444-4444-4444-4444-444444444444': 'RAAHI-04',
  '55555555-5555-5555-5555-555555555555': 'RAAHI-05',
  '66666666-6666-6666-6666-666666666666': 'RAAHI-06',
  '77777777-7777-7777-7777-777777777777': 'RAAHI-07',
  '88888888-8888-8888-8888-888888888888': 'RAAHI-08',
  '99999999-9999-9999-9999-999999999999': 'RAAHI-09',
};

/** Returns a short human-readable Raahi individual member code for any profile. */
export function getMemberCode(profile: Pick<Profile, 'id'>): string {
  const mapped = DETERMINISTIC_MEMBER_CODES[profile.id];
  if (mapped) return mapped;
  return `RAAHI-${profile.id.replace(/-/g, '').slice(0, 6).toUpperCase()}`;
}

/** Checks whether a member code belongs to a seeded demo persona. */
export function isSeededDemoMember(profileId: string): boolean {
  return profileId in DETERMINISTIC_MEMBER_CODES;
}

/** Resolves a member code (e.g. RAAHI-01), UUID, phone, or display name to a loaded profile. */
export function resolveMemberByQuery(
  rawQuery: string,
  personas: Profile[]
): Profile | null {
  const query = rawQuery.trim();
  if (!query || personas.length === 0) return null;

  const lower = query.toLowerCase();
  const normalizedCode = lower.startsWith('raahi-')
    ? lower
    : /^\d{1,2}$/.test(lower)
      ? `raahi-${lower.padStart(2, '0')}`
      : lower;

  const exact = personas.find((p) => {
    const code = getMemberCode(p).toLowerCase();
    return p.id.toLowerCase() === lower || code === normalizedCode;
  });
  if (exact) return exact;

  const exactName = personas.find(
    (p) => p.display_name.trim().toLowerCase() === lower
  );
  if (exactName) return exactName;

  return (
    personas.find((p) => {
      const code = getMemberCode(p).toLowerCase();
      return (
        code.includes(lower) ||
        p.id.toLowerCase().startsWith(lower) ||
        p.display_name.toLowerCase().includes(lower) ||
        p.trusted_contact_phone.toLowerCase().includes(lower)
      );
    }) ?? null
  );
}
