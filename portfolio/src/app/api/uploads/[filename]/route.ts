import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { isDevAdminEnabled } from "@/lib/auth";
import { isSafeAssetFilename } from "@/lib/image-validation";
import { UPLOADS_DIR } from "@/lib/projects-store";

const CONTENT_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

export async function GET(
  _req: Request,
  context: { params: Promise<{ filename: string }> }
) {
  if (!isDevAdminEnabled()) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const { filename } = await context.params;
  if (!isSafeAssetFilename(filename)) {
    return NextResponse.json({ error: "Invalid filename." }, { status: 400 });
  }

  const ext = path.extname(filename).toLowerCase();
  const contentType = CONTENT_TYPES[ext];
  if (!contentType) {
    return NextResponse.json(
      { error: "Unsupported file type." },
      { status: 404 }
    );
  }

  const resolved = path.resolve(UPLOADS_DIR, path.basename(filename));
  const base = path.resolve(UPLOADS_DIR) + path.sep;
  if (!resolved.startsWith(base)) {
    return NextResponse.json({ error: "Invalid path." }, { status: 400 });
  }

  try {
    const data = await fs.readFile(resolved);
    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }
}
