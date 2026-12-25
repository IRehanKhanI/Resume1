import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { ArchiveScreen, ProjectItem } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const PROJECTS_FILE = path.join(DATA_DIR, "projects.json");
export const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");

function normalizeProjectNumber(index: number): string {
  return String(index + 1).padStart(2, "0");
}

export async function getProjects(): Promise<ProjectItem[]> {
  try {
    const raw = await fs.readFile(PROJECTS_FILE, "utf-8");
    const parsed = JSON.parse(raw) as ProjectItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((project, idx) => ({
      ...project,
      number: normalizeProjectNumber(idx),
    }));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }
    throw err;
  }
}

export async function getProjectById(id: string): Promise<ProjectItem | null> {
  const projects = await getProjects();
  return projects.find((p) => p.id === id || p.slug === id) ?? null;
}

async function writeProjects(projects: ProjectItem[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const numbered = projects.map((p, idx) => ({
    ...p,
    number: normalizeProjectNumber(idx),
  }));
  const tmpPath = path.join(DATA_DIR, `projects.${crypto.randomUUID()}.tmp`);
  await fs.writeFile(tmpPath, JSON.stringify(numbered, null, 2), "utf-8");
  await fs.rename(tmpPath, PROJECTS_FILE);
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export async function createProject(
  input: Omit<ProjectItem, "id" | "slug" | "number" | "createdAt">
): Promise<ProjectItem> {
  const projects = await getProjects();
  const baseSlug = slugify(input.title) || "project";
  let slug = baseSlug;
  let suffix = 2;
  while (projects.some((p) => p.slug === slug || p.id === slug)) {
    slug = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  const nextProject: ProjectItem = {
    ...input,
    id: slug,
    slug,
    number: normalizeProjectNumber(projects.length),
    createdAt: new Date().toISOString(),
  };

  await writeProjects([...projects, nextProject]);
  return nextProject;
}

export async function deleteProject(id: string): Promise<ProjectItem | null> {
  const projects = await getProjects();
  const target = projects.find((p) => p.id === id);
  if (!target) return null;

  const remaining = projects.filter((p) => p.id !== id);
  await writeProjects(remaining);

  // Clean up any user-uploaded files exclusively referenced by this project
  const referencedElsewhere = new Set(
    remaining.flatMap((p) => [p.coverImage, ...p.screenshots.map((s) => s.src)])
  );
  const candidateUrls = new Set([
    target.coverImage,
    ...target.screenshots.map((s) => s.src),
  ]);

  for (const url of candidateUrls) {
    if (url.startsWith("/api/uploads/") && !referencedElsewhere.has(url)) {
      const filename = path.basename(url);
      if (/^[a-zA-Z0-9._-]+$/.test(filename)) {
        const filePath = path.join(UPLOADS_DIR, filename);
        await fs.unlink(filePath).catch(() => undefined);
      }
    }
  }

  return target;
}

/** Deterministic spatial contact-sheet slots arranged with clean breathing room (zero overlap). */
const CANVAS_SLOTS = [
  // Row 1 (4 frames across 1480px width with generous gutters)
  { left: 48, top: 44, width: 292, height: 224, focal: true },
  { left: 392, top: 68, width: 296, height: 222, focal: true },
  { left: 744, top: 38, width: 312, height: 230, focal: true },
  { left: 1112, top: 64, width: 312, height: 226, focal: false },

  // Row 2 (4 frames slightly staggered vertically like a hand-laid table)
  { left: 78, top: 332, width: 300, height: 220, focal: true },
  { left: 432, top: 348, width: 316, height: 232, focal: true },
  { left: 800, top: 326, width: 296, height: 220, focal: true },
  { left: 1146, top: 344, width: 286, height: 224, focal: true },

  // Row 3 (4 frames)
  { left: 44, top: 616, width: 300, height: 214, focal: false },
  { left: 398, top: 628, width: 312, height: 220, focal: true },
  { left: 766, top: 610, width: 296, height: 216, focal: false },
  { left: 1116, top: 626, width: 312, height: 216, focal: false },

  // Row 4 (for 13-16 screens — clean balanced bottom strip)
  { left: 96, top: 888, width: 286, height: 204, focal: false },
  { left: 436, top: 902, width: 292, height: 204, focal: false },
  { left: 782, top: 886, width: 290, height: 204, focal: false },
  { left: 1122, top: 896, width: 282, height: 200, focal: false },
];

export function buildArchiveScreens(projects: ProjectItem[]): ArchiveScreen[] {
  const flat: Omit<ArchiveScreen, "pos" | "focal">[] = [];

  for (const project of projects) {
    const shots =
      project.screenshots.length > 0
        ? project.screenshots
        : [
            {
              src: project.coverImage,
              caption: project.title,
              aspect: "landscape" as const,
            },
          ];

    shots.forEach((shot, i) => {
      flat.push({
        id: `${project.id}-${i + 1}`,
        projectId: project.id,
        projectNumber: project.number,
        projectTitle: project.title,
        category: project.category,
        year: project.year,
        src: shot.src,
        caption: shot.caption,
        aspect: shot.aspect,
      });
    });
  }

  // Interleave shots across projects so the spatial contact sheet feels balanced
  const grouped = new Map<string, typeof flat>();
  for (const item of flat) {
    const bucket = grouped.get(item.projectId) ?? [];
    bucket.push(item);
    grouped.set(item.projectId, bucket);
  }
  const interleaved: typeof flat = [];
  let added = true;
  let round = 0;
  while (added) {
    added = false;
    for (const bucket of grouped.values()) {
      if (bucket[round]) {
        interleaved.push(bucket[round]);
        added = true;
      }
    }
    round += 1;
  }

  return interleaved.map((item, idx) => {
    const base = CANVAS_SLOTS[idx % CANVAS_SLOTS.length];
    const page = Math.floor(idx / CANVAS_SLOTS.length);
    const offsetX = page === 0 ? 0 : (page % 2 === 0 ? 24 : -24);
    const offsetY = page * 1140;

    return {
      ...item,
      focal: base.focal || idx < 8,
      pos: {
        left: Math.max(24, Math.min(1148, base.left + offsetX)),
        top: Math.max(24, base.top + offsetY),
        width: base.width,
        height: base.height,
      },
    };
  });
}
