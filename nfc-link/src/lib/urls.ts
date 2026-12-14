const BLOCKED = /^(javascript|data|vbscript|file):/i;
const HOST_OK = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$|^localhost$|^(?:\d{1,3}\.){3}\d{1,3}$/i;

export function normalizeDestinationUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || BLOCKED.test(trimmed)) return null;
  try {
    const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);
    const url = new URL(hasScheme ? trimmed : `https://${trimmed}`);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname || !HOST_OK.test(url.hostname)) return null;
    // Reject accidental double-scheme typing like https://https://example.com
    if (/^https?:$/i.test(url.hostname) || url.hostname.includes("://")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function isSafeRedirectUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const CODE_ALPHABET = "abcdefghijkmnopqrstuvwxyz23456789";

export function createTagCode(length = 8): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}
