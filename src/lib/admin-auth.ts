import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getServiceSupabase } from "./supabase";

export const ADMIN_COOKIE_NAME = "qrcraft_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const RATE_LIMIT_WINDOW_MS = 1000 * 60 * 15; // 15 minutes
const RATE_LIMIT_MAX_ATTEMPTS = 5;

export function isAdminEnvConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_SESSION_SECRET);
}

export function verifyPasswordTimingSafe(input: string, expected: string): boolean {
  const a = Buffer.from(input, "utf8");
  const b = Buffer.from(expected, "utf8");
  // Hash both to fixed 32-byte digests so length mismatch doesn't leak timing
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB) && a.length === b.length;
}

function signPayload(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createSessionToken(): string {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not configured");
  const exp = Date.now() + SESSION_TTL_MS;
  const nonce = crypto.randomBytes(16).toString("hex");
  const payload = Buffer.from(JSON.stringify({ role: "admin", exp, nonce })).toString("base64url");
  const sig = signPayload(payload, secret);
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = signPayload(payload, secret);
  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;

  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      role?: string;
      exp?: number;
    };
    if (decoded.role !== "admin") return false;
    if (!decoded.exp || decoded.exp < Date.now()) return false;
    return true;
  } catch {
    return false;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  if (!isAdminEnvConfigured()) return false;
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function requireAdminApi(): Promise<NextResponse | null> {
  if (!isAdminEnvConfigured()) {
    return NextResponse.json(
      {
        error: "Admin environment variables (ADMIN_PASSWORD, ADMIN_SESSION_SECRET) are not configured.",
        code: "ENV_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function checkLoginRateLimit(ip: string): Promise<{
  allowed: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
}> {
  const sb = getServiceSupabase();
  if (!sb) {
    return { allowed: true, remainingAttempts: RATE_LIMIT_MAX_ATTEMPTS, retryAfterSeconds: 0 };
  }

  const since = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
  const { data, error } = await sb
    .from("admin_login_attempts")
    .select("created_at")
    .eq("ip_address", ip)
    .eq("success", false)
    .gte("created_at", since)
    .order("created_at", { ascending: true });

  if (error || !data) {
    return { allowed: true, remainingAttempts: RATE_LIMIT_MAX_ATTEMPTS, retryAfterSeconds: 0 };
  }

  const failedCount = data.length;
  if (failedCount >= RATE_LIMIT_MAX_ATTEMPTS) {
    const oldest = new Date(data[0].created_at).getTime();
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - Date.now()) / 1000)
    );
    return { allowed: false, remainingAttempts: 0, retryAfterSeconds };
  }

  return {
    allowed: true,
    remainingAttempts: RATE_LIMIT_MAX_ATTEMPTS - failedCount,
    retryAfterSeconds: 0,
  };
}

export async function recordLoginAttempt(ip: string, success: boolean): Promise<void> {
  const sb = getServiceSupabase();
  if (!sb) return;
  await sb.from("admin_login_attempts").insert({
    ip_address: ip,
    success,
  });
}

export async function writeAuditLog(
  action: string,
  entityType: string,
  entityId: string | null,
  details: Record<string, unknown> | null,
  ip: string
): Promise<void> {
  const sb = getServiceSupabase();
  if (!sb) return;
  await sb.from("admin_audit_logs").insert({
    action,
    entity_type: entityType,
    entity_id: entityId,
    details,
    ip_address: ip,
  });
}
