/**
 * Hashes a 4-digit transaction PIN with user-specific salt.
 * Uses Web Crypto SHA-256 when available, with a clean deterministic fallback.
 */
export async function hashTransactionPin(pin: string, userId: string): Promise<string> {
  const cleanPin = pin.replace(/\D/g, '').slice(0, 4);
  const input = `transfer:pin:v1:${userId || 'local'}:${cleanPin}`;

  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `sha256:${hex}`;
  }

  // Deterministic fallback for non-secure HTTP contexts
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `fnv:${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export async function verifyTransactionPin(
  pin: string,
  userId: string,
  storedHash?: string
): Promise<boolean> {
  if (!storedHash) return false;
  const candidate = await hashTransactionPin(pin, userId);
  return candidate === storedHash;
}
