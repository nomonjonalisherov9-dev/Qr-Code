import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  checkLoginRateLimit,
  createSessionToken,
  getClientIp,
  isAdminEnvConfigured,
  recordLoginAttempt,
  verifyPasswordTimingSafe,
  writeAuditLog,
} from "@/lib/admin-auth";

export async function POST(req: Request) {
  if (!isAdminEnvConfigured()) {
    return NextResponse.json(
      {
        error:
          "Server muhit o'zgaruvchilari (ADMIN_PASSWORD, ADMIN_SESSION_SECRET) sozlanmagan.",
      },
      { status: 503 }
    );
  }

  const ip = getClientIp(req);
  const rate = await checkLoginRateLimit(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Juda ko'p xato urinish. ${Math.ceil(rate.retryAfterSeconds / 60)} daqiqadan keyin urinib ko'ring.`,
        retryAfterSeconds: rate.retryAfterSeconds,
      },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as { password?: string };
    const password = typeof body.password === "string" ? body.password : "";
    const expected = process.env.ADMIN_PASSWORD!;

    if (!verifyPasswordTimingSafe(password, expected)) {
      await recordLoginAttempt(ip, false);
      await writeAuditLog("login_failed", "auth", null, { ip }, ip);
      return NextResponse.json(
        {
          error: `Parol noto'g'ri. Qolgan urinishlar: ${Math.max(0, rate.remainingAttempts - 1)}`,
        },
        { status: 401 }
      );
    }

    await recordLoginAttempt(ip, true);
    await writeAuditLog("login_success", "auth", null, { ip }, ip);

    const token = createSessionToken();
    const res = NextResponse.json({ ok: true });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
