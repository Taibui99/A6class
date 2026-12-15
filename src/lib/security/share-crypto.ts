import crypto from "crypto";

const BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

function getShareKey(): Buffer {
  const secret =
    process.env.SHARE_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.NEON_AUTH_COOKIE_SECRET ||
    process.env.DATABASE_URL ||
    "a6class-share-fallback-2026";
  // Derive a 256-bit AES key using SHA-256 with domain separation
  return crypto.createHash("sha256").update(`a6class:share:aes256gcm:v1:${secret}`).digest();
}

/**
 * Generates an ultra-compact, cryptographically random Base62 share code (9 chars).
 * 62^9 ≈ 1.35 × 10^16 combinations — impossible to enumerate, super clean URLs like /s/k8Xp2mQ7v.
 */
export function generateShareCode(length = 9): string {
  const bytes = crypto.randomBytes(length * 2);
  let out = "";
  for (let i = 0; i < bytes.length && out.length < length; i++) {
    // Rejection sampling to avoid modulo bias (248 = 62 * 4)
    if (bytes[i] < 248) {
      out += BASE62[bytes[i] % 62];
    }
  }
  while (out.length < length) {
    const b = crypto.randomBytes(1)[0];
    if (b < 248) out += BASE62[b % 62];
  }
  return out;
}

/**
 * Encrypts a postId with AES-256-GCM (12-byte IV + 16-byte AuthTag + ciphertext).
 * Used for tamper-proof stateless encrypted share tokens.
 */
export function encryptShareToken(postId: string): string {
  const key = getShareKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(postId, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

/**
 * Verifies & decrypts an AES-256-GCM share token. Returns null if tampered or invalid.
 */
export function decryptShareToken(token: string): string | null {
  try {
    const raw = Buffer.from(token, "base64url");
    if (raw.length < 29) return null; // 12 IV + 16 Tag + >=1 byte
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const ciphertext = raw.subarray(28);
    const key = getShareKey();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
    return decrypted || null;
  } catch {
    return null;
  }
}

/**
 * Validates that an image string is strictly a safe raster base64 data URL (JPEG/PNG/WebP).
 * Blocks SVG (XSS vector) and arbitrary external URLs.
 */
export function isSafeImageDataUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (value.length > 950_000) return false;
  return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}

/**
 * Parses a validated raster data URL into { mime, buffer, sha256 }.
 */
export function parseImageDataUrl(
  dataUrl: string
): { mime: string; buffer: Buffer; sha256: string } | null {
  const m = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) return null;
  const mime = m[1] === "image/jpg" ? "image/jpeg" : m[1];
  const buffer = Buffer.from(m[2], "base64");
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  return { mime, buffer, sha256 };
}

/**
 * Encrypts binary media with AES-256-GCM (12-byte IV + 16-byte AuthTag + ciphertext).
 * Eliminates +33% base64 overhead and protects stored images at rest.
 */
export function encryptMediaBuffer(plain: Buffer): Buffer {
  const key = getShareKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]);
}

/**
 * Decrypts AES-256-GCM binary media. Returns null if tampered.
 */
export function decryptMediaBuffer(packed: Buffer): Buffer | null {
  try {
    if (packed.length < 29) return null;
    const iv = packed.subarray(0, 12);
    const tag = packed.subarray(12, 28);
    const ciphertext = packed.subarray(28);
    const key = getShareKey();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  } catch {
    return null;
  }
}

/**
 * Strips null bytes and unsafe control characters from user text.
 */
export function sanitizeUserText(input: unknown, maxLength: number): string {
  return String(input ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLength);
}
