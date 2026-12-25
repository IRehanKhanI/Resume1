import { NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
  isDevAdminEnabled,
} from "@/lib/auth";

export async function POST(req: Request) {
  if (!isDevAdminEnabled()) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    ...getSessionCookieOptions(req),
    maxAge: 0,
  });
  return res;
}
