import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { isAuthenticatedAdmin, isDevAdminEnabled } from "@/lib/auth";
import { detectImageFormat } from "@/lib/image-validation";
import {
  UPLOADS_DIR,
  createProject,
  getProjects,
} from "@/lib/projects-store";
import type { Discipline, ProjectImage } from "@/lib/types";

export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 6 * 1024 * 1024; // 6 MB per image

const disciplineEnum = z.enum(["3D", "IoT", "Web", "Notes"]);

const projectMetaSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(96),
  summary: z
    .string()
    .trim()
    .min(10, "Summary must be at least 10 characters")
    .max(480),
  disciplines: z.array(disciplineEnum).min(1).max(4),
  kind: z.enum(["project", "note"]).default("project"),
  year: z.string().trim().regex(/^\d{4}$/, "Year must be a 4-digit year"),
  role: z.string().trim().min(2).max(80).default("Builder"),
  stack: z.array(z.string().trim().min(1).max(48)).min(1).max(20),
  featured: z.boolean().default(false),
  plateTone: z.enum(["dark", "light"]).default("light"),
  layoutHint: z.enum(["wide", "tall", "standard"]).default("standard"),
  problem: z.string().trim().min(1).max(2000),
  solution: z.string().trim().min(1).max(2000),
  architecture: z.array(z.string().trim().min(1).max(320)).max(12).default([]),
  fieldNotes: z.array(z.string().trim().min(1).max(480)).max(12).default([]),
  wiringDiagram: z.string().max(4000).optional(),
  modelUrl: z.string().trim().max(500).optional().default(""),
  liveUrl: z.string().trim().max(500).optional().default(""),
  repoUrl: z.string().trim().max(500).optional().default(""),
  coverUrl: z.string().trim().max(500).optional().default(""),
  coverAlt: z.string().trim().max(240).optional().default(""),
  coverCaption: z.string().trim().max(240).optional().default(""),
  isPlaceholder: z.boolean().default(false),
  useInGlobe: z.boolean().default(false),
});

function isSafeUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith("/") && !url.startsWith("//")) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

async function saveValidatedImage(
  file: File
): Promise<{ url: string; filePath: string }> {
  if (file.size <= 0) {
    throw new Error("Empty image file.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image exceeds the 6 MB size limit.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectImageFormat(buffer);
  if (!detected) {
    throw new Error(
      "Unsupported or invalid image file. Upload a valid PNG, JPEG, WebP, or GIF."
    );
  }

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${detected.ext}`;
  const filePath = path.join(UPLOADS_DIR, filename);
  await fs.writeFile(filePath, buffer);
  return { url: `/api/uploads/${filename}`, filePath };
}

function splitLines(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export async function GET() {
  if (!isDevAdminEnabled()) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const projects = await getProjects();
  return NextResponse.json({ projects });
}

export async function POST(req: Request) {
  if (!isDevAdminEnabled()) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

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

  const rawDisciplines = String(formData.get("disciplines") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean) as Discipline[];

  const rawStack = String(formData.get("stack") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const summary = String(formData.get("summary") ?? "").trim();

  const parsed = projectMetaSchema.safeParse({
    title: String(formData.get("title") ?? ""),
    summary,
    disciplines: rawDisciplines.length > 0 ? rawDisciplines : ["Web"],
    kind: String(formData.get("kind") ?? "project"),
    year: String(formData.get("year") ?? new Date().getFullYear()),
    role: String(formData.get("role") ?? "Builder"),
    stack: rawStack.length > 0 ? rawStack : ["Web"],
    featured: formData.get("featured") === "true",
    plateTone: String(formData.get("plateTone") ?? "light"),
    layoutHint: String(formData.get("layoutHint") ?? "standard"),
    problem: String(formData.get("problem") ?? "").trim() || summary,
    solution: String(formData.get("solution") ?? "").trim() || summary,
    architecture: splitLines(String(formData.get("architecture") ?? "")),
    fieldNotes: splitLines(String(formData.get("fieldNotes") ?? "")),
    wiringDiagram: String(formData.get("wiringDiagram") ?? "").trim() || undefined,
    modelUrl: String(formData.get("modelUrl") ?? ""),
    liveUrl: String(formData.get("liveUrl") ?? ""),
    repoUrl: String(formData.get("repoUrl") ?? ""),
    coverUrl: String(formData.get("coverUrl") ?? ""),
    coverAlt: String(formData.get("coverAlt") ?? ""),
    coverCaption: String(formData.get("coverCaption") ?? ""),
    isPlaceholder: formData.get("isPlaceholder") === "true",
    useInGlobe: formData.get("useInGlobe") === "true",
  });

  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json(
      { error: first ? first.message : "Invalid project fields." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  if (
    !isSafeUrl(data.liveUrl) ||
    !isSafeUrl(data.repoUrl) ||
    !isSafeUrl(data.modelUrl) ||
    !isSafeUrl(data.coverUrl)
  ) {
    return NextResponse.json(
      { error: "URLs must be relative or use http:// or https://." },
      { status: 400 }
    );
  }

  const coverFile = formData.get("coverFile");
  let coverSrc = "";
  const writtenFiles: string[] = [];

  try {
    if (coverFile instanceof File && coverFile.size > 0) {
      const saved = await saveValidatedImage(coverFile);
      writtenFiles.push(saved.filePath);
      coverSrc = saved.url;
    } else if (data.coverUrl) {
      coverSrc = data.coverUrl;
    } else {
      return NextResponse.json(
        { error: "Please upload a cover image or provide an image URL." },
        { status: 400 }
      );
    }

    const images: ProjectImage[] = [
      {
        src: coverSrc,
        alt: data.coverAlt || `${data.title} plate image`,
        caption: data.coverCaption || `${data.title} overview`,
        width: 1200,
        height: 900,
        isPlaceholder: data.isPlaceholder,
        useInGlobe: data.useInGlobe,
      },
    ];

    const galleryEntries = formData.getAll("galleryFiles");
    for (const entry of galleryEntries) {
      if (entry instanceof File && entry.size > 0) {
        const saved = await saveValidatedImage(entry);
        writtenFiles.push(saved.filePath);
        images.push({
          src: saved.url,
          alt: `${data.title} screen ${images.length + 1}`,
          caption: `${data.title} screen ${images.length + 1}`,
          width: 1200,
          height: 900,
          isPlaceholder: false,
          useInGlobe: false,
        });
      }
    }

    const project = await createProject({
      title: data.title,
      summary: data.summary,
      disciplines: data.disciplines,
      kind: data.kind,
      year: data.year,
      role: data.role,
      stack: data.stack,
      featured: data.featured,
      plateTone: data.plateTone,
      layoutHint: data.layoutHint,
      problem: data.problem,
      solution: data.solution,
      architecture: data.architecture,
      fieldNotes: data.fieldNotes,
      wiringDiagram: data.wiringDiagram,
      modelUrl: data.modelUrl || undefined,
      liveUrl: data.liveUrl || undefined,
      repoUrl: data.repoUrl || undefined,
      images,
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    await Promise.all(
      writtenFiles.map((filePath) => fs.unlink(filePath).catch(() => undefined))
    );
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Could not save project record.",
      },
      { status: 400 }
    );
  }
}
