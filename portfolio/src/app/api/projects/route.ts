import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isAuthenticatedAdmin } from "@/lib/auth";
import {
  UPLOADS_DIR,
  createProject,
  getProjects,
} from "@/lib/projects-store";
import type { ProjectScreenshot } from "@/lib/types";

export const dynamic = "force-dynamic";

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

const MAX_UPLOAD_BYTES = 6 * 1024 * 1024; // 6 MB per image

const projectMetaSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(80),
  category: z.string().trim().min(2).max(32),
  year: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Year must be a 4-digit year"),
  summary: z
    .string()
    .trim()
    .min(10, "Summary must be at least 10 characters")
    .max(420),
  description: z.string().trim().max(2000).optional().default(""),
  note: z.string().trim().max(1000).optional().default(""),
  stack: z.array(z.string().trim().min(1).max(32)).min(1).max(16),
  liveUrl: z.string().trim().max(500).optional().default(""),
  repoUrl: z.string().trim().max(500).optional().default(""),
  featured: z.boolean().optional().default(true),
  coverAspect: z
    .enum(["landscape", "square", "portrait"])
    .optional()
    .default("landscape"),
  coverCaption: z.string().trim().max(160).optional().default(""),
  coverUrl: z.string().trim().max(500).optional().default(""),
});

function isSafeUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith("/")) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

async function saveUploadedFile(file: File): Promise<string> {
  const ext = ALLOWED_IMAGE_TYPES[file.type];
  if (!ext) {
    throw new Error(
      `Unsupported image type (${file.type || "unknown"}). Use PNG, JPEG, WebP, or GIF.`
    );
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image exceeds the 6 MB size limit.");
  }

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(path.join(UPLOADS_DIR, filename), buffer);
  return `/api/uploads/${filename}`;
}

export async function GET() {
  const projects = await getProjects();
  return NextResponse.json({ projects });
}

export async function POST(req: Request) {
  const authed = await isAuthenticatedAdmin();
  if (!authed) {
    return NextResponse.json(
      { error: "Admin authentication required." },
      { status: 401 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart form data." },
      { status: 400 }
    );
  }

  const rawStack = String(formData.get("stack") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const parsed = projectMetaSchema.safeParse({
    title: String(formData.get("title") ?? ""),
    category: String(formData.get("category") ?? "Full-Stack"),
    year: String(formData.get("year") ?? new Date().getFullYear()),
    summary: String(formData.get("summary") ?? ""),
    description: String(formData.get("description") ?? ""),
    note: String(formData.get("note") ?? ""),
    stack: rawStack.length > 0 ? rawStack : ["Web"],
    liveUrl: String(formData.get("liveUrl") ?? ""),
    repoUrl: String(formData.get("repoUrl") ?? ""),
    featured: formData.get("featured") !== "false",
    coverAspect: String(formData.get("coverAspect") ?? "landscape"),
    coverCaption: String(formData.get("coverCaption") ?? ""),
    coverUrl: String(formData.get("coverUrl") ?? ""),
  });

  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json(
      { error: first ? first.message : "Invalid project fields." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (!isSafeUrl(data.liveUrl) || !isSafeUrl(data.repoUrl)) {
    return NextResponse.json(
      { error: "Live and repository URLs must use http:// or https://." },
      { status: 400 }
    );
  }
  if (data.coverUrl && !isSafeUrl(data.coverUrl)) {
    return NextResponse.json(
      { error: "Cover image URL must be relative or use http(s)://." },
      { status: 400 }
    );
  }

  const coverFile = formData.get("coverFile");
  let coverImage = "";
  try {
    if (coverFile instanceof File && coverFile.size > 0) {
      coverImage = await saveUploadedFile(coverFile);
    } else if (data.coverUrl) {
      coverImage = data.coverUrl;
    } else {
      return NextResponse.json(
        { error: "Please upload a cover screenshot or provide an image URL." },
        { status: 400 }
      );
    }

    const screenshots: ProjectScreenshot[] = [
      {
        src: coverImage,
        caption: data.coverCaption || `${data.title} overview`,
        aspect: data.coverAspect,
      },
    ];

    const galleryEntries = formData.getAll("galleryFiles");
    for (const entry of galleryEntries) {
      if (entry instanceof File && entry.size > 0) {
        const src = await saveUploadedFile(entry);
        screenshots.push({
          src,
          caption: `${data.title} screen ${screenshots.length + 1}`,
          aspect: "landscape",
        });
      }
    }

    const project = await createProject({
      title: data.title,
      category: data.category,
      year: data.year,
      summary: data.summary,
      description: data.description || data.summary,
      note:
        data.note ||
        "Added via the admin console. Update field notes as the project evolves.",
      stack: data.stack,
      coverImage,
      screenshots,
      liveUrl: data.liveUrl || undefined,
      repoUrl: data.repoUrl || undefined,
      featured: data.featured,
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not save project image.",
      },
      { status: 400 }
    );
  }
}
