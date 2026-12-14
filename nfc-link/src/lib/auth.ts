import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "kazalink_session";

const cache = globalThis as unknown as {
  localDevPasswordPromise?: Promise<string | null>;
};

function publishedApp(): boolean {
  return (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
}

function allowsLocalDevAuth(): boolean {
  return !publishedApp() && process.env.NODE_ENV !== "production";
}

export function adminPasswordConfigured(): boolean {
  return (process.env.ADMIN_PASSWORD?.trim() ?? "") !== "";
}

async function loadOrCreateLocalDevPassword(): Promise<string | null> {
  if (!allowsLocalDevAuth()) return null;
  const fromEnv = process.env.ADMIN_PASSWORD?.trim() ?? "";
  if (fromEnv !== "") return fromEnv;

  cache.localDevPasswordPromise ??= (async () => {
    await mkdir(".pglite", { recursive: true });
    const path = ".pglite/dev-admin-password";
    try {
      const existing = (await readFile(path, "utf8")).trim();
      if (existing.length >= 12) return existing;
    } catch {
      // create below
    }
    const generated = randomBytes(18).toString("base64url");
    await writeFile(path, `${generated}\n`, { mode: 0o600 });
    return generated;
  })().catch((error: unknown) => {
    cache.localDevPasswordPromise = undefined;
    throw error;
  });

  return cache.localDevPasswordPromise;
}

export async function getAdminPassword(): Promise<string | null> {
  const fromEnv = process.env.ADMIN_PASSWORD?.trim() ?? "";
  if (fromEnv !== "") return fromEnv;
  return loadOrCreateLocalDevPassword();
}

export async function isLocalSampleAuth(): Promise<boolean> {
  if (adminPasswordConfigured() || !allowsLocalDevAuth()) return false;
  return (await loadOrCreateLocalDevPassword()) !== null;
}

export async function localSamplePasswordHint(): Promise<string | null> {
  if (!(await isLocalSampleAuth())) return null;
  return loadOrCreateLocalDevPassword();
}

function sign(value: string, secret: string): string {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export async function createSessionToken(): Promise<string | null> {
  const secret = await getAdminPassword();
  if (!secret) return null;
  const issuedAt = Date.now().toString(36);
  const payload = `ok.${issuedAt}`;
  return `${payload}.${sign(payload, secret)}`;
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  const secret = await getAdminPassword();
  if (!secret || !token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [flag, issuedAt, signature] = parts;
  if (flag !== "ok" || !issuedAt || !signature) return false;
  const payload = `${flag}.${issuedAt}`;
  const expected = sign(payload, secret);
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

export async function passwordsMatch(provided: string): Promise<boolean> {
  const expected = await getAdminPassword();
  if (!expected) return false;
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
