const PASSWORD_HASH_PREFIX = "sha256:";

function getCrypto(): Crypto | null {
  if (typeof window === "undefined") return null;
  return window.crypto ?? null;
}

export async function hashPassword(password: string): Promise<string> {
  const cryptoApi = getCrypto();
  if (!cryptoApi?.subtle) {
    throw new Error("Secure password hashing is unavailable in this browser.");
  }

  const data = new TextEncoder().encode(password);
  const digest = await cryptoApi.subtle.digest("SHA-256", data);
  const bytes = Array.from(new Uint8Array(digest));
  return `${PASSWORD_HASH_PREFIX}${bytes.map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

export async function verifyPassword(password: string, storedValue: string): Promise<boolean> {
  if (!storedValue.startsWith(PASSWORD_HASH_PREFIX)) return false;
  const candidate = await hashPassword(password);
  return candidate === storedValue;
}

export function isPasswordHash(value: string): boolean {
  return value.startsWith(PASSWORD_HASH_PREFIX);
}
