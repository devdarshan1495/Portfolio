export const SESSION_COOKIE_NAME = "portfolio_admin_session";
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

interface SessionPayload {
  sub: string;
  exp: number;
}

function getAuthSecret(): string {
  return process.env.AUTH_SECRET || "dev-portfolio-stqa-secret-change-in-prod";
}

function getAdminUsername(): string {
  return process.env.ADMIN_USERNAME || "admin";
}

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "admin123";
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array | null {
  try {
    const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(getAuthSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  return username === getAdminUsername() && password === getAdminPassword();
}

export async function createSessionToken(username: string): Promise<string> {
  const payload: SessionPayload = {
    sub: username,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoder = new TextEncoder();
  const payloadEncoded = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey();
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadEncoded));
  const sigEncoded = toBase64Url(new Uint8Array(signature));
  return `${payloadEncoded}.${sigEncoded}`;
}

export async function verifySessionToken(token?: string | null): Promise<SessionPayload | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payloadEncoded, sigEncoded] = parts;
  const sigBytes = fromBase64Url(sigEncoded);
  const payloadBytes = fromBase64Url(payloadEncoded);
  if (!sigBytes || !payloadBytes) return null;

  const key = await importHmacKey();
  const encoder = new TextEncoder();
  const valid = await crypto.subtle.verify(
    "HMAC",
    key,
    sigBytes.buffer as ArrayBuffer,
    encoder.encode(payloadEncoded)
  );
  if (!valid) return null;

  try {
    const parsed = JSON.parse(new TextDecoder().decode(payloadBytes)) as SessionPayload;
    if (!parsed.sub || typeof parsed.exp !== "number" || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
