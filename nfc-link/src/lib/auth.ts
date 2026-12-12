import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "kazalink_session";
const LOCAL_FALLBACK_PASSWORD = "admin";

export function adminPasswordConfigured(): boolean {
  return (process.env.ADMIN_PASSWORD?.trim() ?? "") !== "";
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() || LOCAL_FALLBACK_PASSWORD;
}

export function isLocalSampleAuth(): boolean {
  return !adminPasswordConfigured();
}

function sign(value: string): string {
  return createHmac("sha256", getAdminPassword()).update(value).digest("base64url");
}

export function createSessionToken(): string {
  const issuedAt = Date.now().toString(36);
  const payload = `ok.${issuedAt}`;
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [flag, issuedAt, signature] = parts;
  if (flag !== "ok" || !issuedAt || !signature) return false;
  const payload = `${flag}.${issuedAt}`;
  const expected = sign(payload);
  try {
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export async function isAuthenticated(): Promise<boolean> {
  const jar = await cookies();
  return verifySessionToken(jar.get(SESSION_COOKIE)?.value);
}

export function passwordsMatch(provided: string): boolean {
  const expected = getAdminPassword();
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    timingSafeEqual(b, b);
    return false;
  }
  return timingSafeEqual(a, b);
}

export function assertSameOriginMutation(request: Request): Response | null {
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return null;
  if (site === "cross-site" || site === "same-site") {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }
  return null;
}
