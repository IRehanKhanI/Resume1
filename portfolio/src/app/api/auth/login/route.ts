import { NextResponse } from "next/server";
import { z } from "zod";
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  getSessionCookieOptions,
  isAdminConfigured,
  isDevAdminEnabled,
  verifyPassword,
} from "@/lib/auth";

const loginSchema = z.object({
  password: z.string().min(1, "Password is required").max(256),
});

export async function POST(req: Request) {
  if (!isDevAdminEnabled()) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  if (!isAdminConfigured()) {
    return NextResponse.json(
      {
        error:
          "Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET (32+ chars) in .env.local.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter the admin password." },
      { status: 400 }
    );
  }

  if (!verifyPassword(parsed.data.password)) {
    return NextResponse.json(
      { error: "Incorrect password." },
      { status: 401 }
    );
  }

  const token = createSessionToken();
  const res = NextResponse.json({ authenticated: true });
  res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions(req));
  return res;
}
