import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, getClientIp, writeAuditLog } from "@/lib/admin-auth";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  await writeAuditLog("logout", "auth", null, null, ip);

  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
