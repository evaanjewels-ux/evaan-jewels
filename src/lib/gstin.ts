/**
 * Validate Indian GSTIN format + checksum.
 * Format: 2 digit state + 10 char PAN + entity + Z + checksum
 */
export function isValidGstinFormat(gstin: string): boolean {
  const cleaned = gstin.trim().toUpperCase();
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(
    cleaned
  );
}

/** GSTIN checksum (mod 36) */
export function verifyGstinChecksum(gstin: string): boolean {
  const cleaned = gstin.trim().toUpperCase();
  if (!isValidGstinFormat(cleaned)) return false;

  const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let factor = 1;
  let sum = 0;

  for (let i = 0; i < 14; i++) {
    const codePoint = chars.indexOf(cleaned[i]);
    if (codePoint < 0) return false;
    let digit = factor * codePoint;
    factor = factor === 1 ? 2 : 1;
    digit = Math.floor(digit / 36) + (digit % 36);
    sum += digit;
  }

  const checkCodePoint = (36 - (sum % 36)) % 36;
  return chars[checkCodePoint] === cleaned[14];
}

export function normalizeGstin(gstin: string): string {
  return gstin.trim().toUpperCase();
}

export function verifyGstin(gstin: string): {
  valid: boolean;
  normalized: string;
  message: string;
} {
  const normalized = normalizeGstin(gstin);
  if (!normalized) {
    return { valid: false, normalized: "", message: "GSTIN is empty" };
  }
  if (!isValidGstinFormat(normalized)) {
    return {
      valid: false,
      normalized,
      message: "Invalid GSTIN format",
    };
  }
  if (!verifyGstinChecksum(normalized)) {
    return {
      valid: false,
      normalized,
      message: "GSTIN checksum failed",
    };
  }
  return {
    valid: true,
    normalized,
    message: "GSTIN format verified",
  };
}
