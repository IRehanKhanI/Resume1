import { NextResponse } from "next/server";
import { isAdminConfigured, isAuthenticatedAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const authenticated = await isAuthenticatedAdmin();
  return NextResponse.json({
    authenticated,
    configured: isAdminConfigured(),
  });
}
