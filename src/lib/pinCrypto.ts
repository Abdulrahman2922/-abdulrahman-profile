// Secure client-side PBKDF2-SHA256 helper for owner-only 4-digit PIN hashing.
// Only salted hashes are ever persisted in the owner-protected Firestore doc (/private_admin/pin_config).

const ITERATIONS = 120000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.length % 2 === 0 ? hex : `0${hex}`;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function generateSaltHex(byteLength = 16): string {
  const salt = new Uint8Array(byteLength);
  crypto.getRandomValues(salt);
  return bytesToHex(salt);
}

export async function hashPinPbkdf2(
  pin: string,
  saltHex: string,
  iterations = ITERATIONS
): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(pin),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const saltBuffer = hexToBytes(saltHex);
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBuffer as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(derivedBits));
}

export async function verifyPinPbkdf2(
  pin: string,
  storedHashHex: string,
  saltHex: string,
  iterations: number
): Promise<boolean> {
  const candidate = await hashPinPbkdf2(pin, saltHex, iterations);
  if (candidate.length !== storedHashHex.length) return false;
  let diff = 0;
  for (let i = 0; i < candidate.length; i++) {
    diff |= candidate.charCodeAt(i) ^ storedHashHex.charCodeAt(i);
  }
  return diff === 0;
}

export const PIN_PBKDF2_ITERATIONS = ITERATIONS;
