import crypto from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "rk_portfolio_admin";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const MIN_SECRET_LENGTH = 32;

export function isDevAdminEnabled(): boolean {
  return process.env.NODE_ENV === "development";
}

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() ?? "";
}

function getSessionSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim() ?? "";
  if (secret.length < MIN_SECRET_LENGTH) {
    return null;
  }
  return secret;
}

export function isAdminConfigured(): boolean {
  return (
    isDevAdminEnabled() &&
    getAdminPassword().length > 0 &&
    getSessionSecret() !== null
  );
}

export function verifyPassword(candidate: string): boolean {
  if (!isAdminConfigured() || !candidate) return false;
  const configured = getAdminPassword();
  const a = crypto.createHash("sha256").update(candidate).digest();
  const b = crypto.createHash("sha256").update(configured).digest();
  return crypto.timingSafeEqual(a, b);
}

function signPayload(payloadB64: string): string | null {
  const secret = getSessionSecret();
  if (!secret) return null;
  return crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest("base64url");
}

export function createSessionToken(): string {
  if (!isAdminConfigured()) {
    throw new Error(
      "Admin auth requires NODE_ENV=development, ADMIN_PASSWORD, and ADMIN_SESSION_SECRET (32+ chars)."
    );
  }
  const payload = {
    role: "admin",
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    nonce: crypto.randomBytes(12).toString("base64url"),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf-8").toString(
    "base64url"
  );
  const sig = signPayload(payloadB64);
  if (!sig) {
    throw new Error("ADMIN_SESSION_SECRET must be at least 32 characters.");
  }
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token || !isAdminConfigured()) return false;
  const dot = token.indexOf(".");
  if (dot <= 0) return false;
  const payloadB64 = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = signPayload(payloadB64);
  if (!expected) return false;

  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return false;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf-8")
    ) as { role?: string; exp?: number };
    return (
      parsed.role === "admin" &&
      typeof parsed.exp === "number" &&
      parsed.exp > Math.floor(Date.now() / 1000)
    );
  } catch {
    return false;
  }
}

export async function isAuthenticatedAdmin(): Promise<boolean> {
  if (!isDevAdminEnabled()) return false;
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function getSessionCookieOptions(req?: Request) {
  const proto = req?.headers.get("x-forwarded-proto") ?? "";
  const isHttps =
    proto === "https" ||
    (req ? req.url.startsWith("https://") : false) ||
    process.env.COOKIE_SECURE === "true";

  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}
