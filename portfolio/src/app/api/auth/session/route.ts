import { NextResponse } from "next/server";
import {
  isAdminConfigured,
  isAuthenticatedAdmin,
  isDevAdminEnabled,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDevAdminEnabled()) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const authenticated = await isAuthenticatedAdmin();
  return NextResponse.json({
    authenticated,
    configured: isAdminConfigured(),
  });
}
