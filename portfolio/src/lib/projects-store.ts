import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { z } from "zod";
import type { Discipline, GlobePlate, ProjectRecord } from "./types";

const PROJECTS_DIR = path.join(process.cwd(), "data", "projects");
export const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidSlug(value: string): boolean {
  return value.length >= 2 && value.length <= 72 && SLUG_RE.test(value);
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

const disciplineSchema = z.enum(["3D", "IoT", "Web", "Notes"]);

const safeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((val) => {
    if (!val) return true;
    if (val.startsWith("/") && !val.startsWith("//")) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }, "URL must be relative or use http:// or https://");

export const projectImageSchema = z.object({
  src: safeUrlSchema.refine((v) => v.length > 0, "Image src is required"),
  globeSrc: safeUrlSchema.optional(),
  alt: z.string().trim().min(2).max(240),
  caption: z.string().trim().min(1).max(240),
  width: z.number().int().positive().max(10000),
  height: z.number().int().positive().max(10000),
  isPlaceholder: z.boolean(),
  useInGlobe: z.boolean(),
});

export const projectRecordSchema = z.object({
  slug: z.string().refine(isValidSlug, "Slug must be lowercase kebab-case"),
  title: z.string().trim().min(2).max(96),
  summary: z.string().trim().min(10).max(480),
  disciplines: z.array(disciplineSchema).min(1).max(4),
  kind: z.enum(["project", "note"]),
  year: z.string().trim().regex(/^\d{4}$/, "Year must be 4 digits"),
  role: z.string().trim().min(2).max(80),
  stack: z.array(z.string().trim().min(1).max(48)).min(1).max(20),
  featured: z.boolean(),
  plateTone: z.enum(["dark", "light"]),
  layoutHint: z.enum(["wide", "tall", "standard"]),
  problem: z.string().trim().min(1).max(2000),
  solution: z.string().trim().min(1).max(2000),
  architecture: z.array(z.string().trim().min(1).max(320)).max(12),
  fieldNotes: z.array(z.string().trim().min(1).max(480)).max(12),
  wiringDiagram: z.string().max(4000).optional(),
  modelUrl: safeUrlSchema.optional(),
  liveUrl: safeUrlSchema.optional(),
  repoUrl: safeUrlSchema.optional(),
  images: z.array(projectImageSchema).min(1).max(24),
});

function sortProjects(records: ProjectRecord[]): ProjectRecord[] {
  const priorityOrder = [
    "mindwell-garden",
    "rentify",
    "smart-room-occupancy",
    "flood-vision",
    "esp32-ir-range-study",
    "ai-learning-experiments",
    "udaan",
    "trace",
    "rise",
    "coop-gig-platform",
    "autopartpro",
    "mindguard",
    "scrapnow",
    "smart-attendance",
  ];
  const rank = new Map(priorityOrder.map((slug, idx) => [slug, idx]));

  return [...records].sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    const ra = rank.get(a.slug) ?? 999;
    const rb = rank.get(b.slug) ?? 999;
    if (ra !== rb) return ra - rb;
    return a.title.localeCompare(b.title);
  });
}

function getRecordPath(slug: string): string {
  if (!isValidSlug(slug)) {
    throw new Error("Invalid project slug.");
  }
  const resolved = path.resolve(PROJECTS_DIR, `${slug}.json`);
  const base = path.resolve(PROJECTS_DIR) + path.sep;
  if (!resolved.startsWith(base)) {
    throw new Error("Invalid project path.");
  }
  return resolved;
}

export async function getProjects(): Promise<ProjectRecord[]> {
  let entries: string[];
  try {
    entries = await fs.readdir(PROJECTS_DIR);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }
    throw err;
  }

  const jsonFiles = entries.filter((name) => name.endsWith(".json")).sort();
  const records: ProjectRecord[] = [];

  for (const filename of jsonFiles) {
    const filePath = path.join(PROJECTS_DIR, filename);
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = projectRecordSchema.parse(JSON.parse(raw));
    records.push(parsed);
  }

  return sortProjects(records);
}

export async function getProjectBySlug(
  slug: string
): Promise<ProjectRecord | null> {
  if (!isValidSlug(slug)) return null;
  try {
    const raw = await fs.readFile(getRecordPath(slug), "utf-8");
    return projectRecordSchema.parse(JSON.parse(raw));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }
    throw err;
  }
}

async function writeProjectFile(record: ProjectRecord): Promise<void> {
  const validated = projectRecordSchema.parse(record);
  await fs.mkdir(PROJECTS_DIR, { recursive: true });
  const targetPath = getRecordPath(validated.slug);
  const tmpPath = path.join(
    PROJECTS_DIR,
    `.${validated.slug}.${crypto.randomUUID()}.tmp`
  );
  await fs.writeFile(
    tmpPath,
    `${JSON.stringify(validated, null, 2)}\n`,
    "utf-8"
  );
  await fs.rename(tmpPath, targetPath);
}

export async function createProject(
  input: Omit<ProjectRecord, "slug"> & { slug?: string }
): Promise<ProjectRecord> {
  const baseSlug = slugify(input.slug || input.title) || "project";
  let slug = baseSlug;
  let suffix = 2;
  while (await getProjectBySlug(slug)) {
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  const record: ProjectRecord = projectRecordSchema.parse({
    ...input,
    slug,
  });
  await writeProjectFile(record);
  return record;
}

export async function updateProject(
  slug: string,
  patch: Partial<Omit<ProjectRecord, "slug">>
): Promise<ProjectRecord | null> {
  const existing = await getProjectBySlug(slug);
  if (!existing) return null;

  const updated = projectRecordSchema.parse({
    ...existing,
    ...patch,
    slug: existing.slug,
  });
  await writeProjectFile(updated);
  return updated;
}

export async function deleteProject(
  slug: string
): Promise<ProjectRecord | null> {
  const target = await getProjectBySlug(slug);
  if (!target) return null;

  await fs.unlink(getRecordPath(slug));

  const remaining = await getProjects();
  const referencedElsewhere = new Set(
    remaining.flatMap((p) =>
      p.images.flatMap((img) => [img.src, img.globeSrc].filter(Boolean) as string[])
    )
  );
  const candidateUrls = new Set(
    target.images.flatMap((img) => [img.src, img.globeSrc].filter(Boolean) as string[])
  );

  for (const url of candidateUrls) {
    if (url.startsWith("/api/uploads/") && !referencedElsewhere.has(url)) {
      const filename = path.basename(url);
      if (/^[a-zA-Z0-9._-]+$/.test(filename) && !filename.includes("..")) {
        await fs.unlink(path.join(UPLOADS_DIR, filename)).catch(() => undefined);
      }
    }
  }

  return target;
}

export function buildGlobePlates(projects: ProjectRecord[]): GlobePlate[] {
  const plates: GlobePlate[] = [];
  for (const project of projects) {
    project.images.forEach((img, index) => {
      if (!img.useInGlobe) return;
      plates.push({
        id: `${project.slug}-globe-${index + 1}`,
        slug: project.slug,
        title: project.title,
        disciplines: project.disciplines,
        src: img.globeSrc || img.src,
        alt: img.alt,
        isPlaceholder: img.isPlaceholder,
      });
    });
  }
  return plates;
}

export const ALL_DISCIPLINES: Discipline[] = ["3D", "IoT", "Web", "Notes"];
