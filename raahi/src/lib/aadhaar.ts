// Verhoeff checksum tables for valid 12-digit Aadhaar syntax verification (Zero-PII: never persisted raw)
const D_TABLE = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

const P_TABLE = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

/** Demo sandbox Aadhaar number passing Verhoeff checksum (starting >= 2). */
export const DEMO_VALID_AADHAAR = '9999 4444 8883';
export const DEMO_AADHAAR_OTP = '123456';

/** Normalizes spaces/dashes out of an Aadhaar input string. */
export function normalizeAadhaarDigits(raw: string): string {
  return raw.replace(/[\s-]+/g, '').trim();
}

/** Validates 12-digit format (cannot begin with 0 or 1) and Verhoeff checksum. */
export function isValidAadhaarNumber(raw: string): boolean {
  const digits = normalizeAadhaarDigits(raw);
  if (!/^[2-9]\d{11}$/.test(digits)) {
    return false;
  }
  let c = 0;
  const reversed = digits.split('').reverse();
  for (let i = 0; i < reversed.length; i += 1) {
    c = D_TABLE[c][P_TABLE[i % 8][Number(reversed[i])]];
  }
  return c === 0;
}

/** Extracts last 4 digits only for masked Zero-PII badge display (`XXXX-XXXX-8888`). */
export function getMaskedAadhaarLast4(raw: string): string {
  const digits = normalizeAadhaarDigits(raw);
  return digits.slice(-4);
}
