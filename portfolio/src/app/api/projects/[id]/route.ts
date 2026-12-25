import { NextResponse } from "next/server";
import { z } from "zod";
import { isAuthenticatedAdmin, isDevAdminEnabled } from "@/lib/auth";
import {
  deleteProject,
  getProjectBySlug,
  isValidSlug,
  updateProject,
} from "@/lib/projects-store";

export const dynamic = "force-dynamic";

const disciplineEnum = z.enum(["3D", "IoT", "Web", "Notes"]);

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

const patchSchema = z
  .object({
    title: z.string().trim().min(2).max(96).optional(),
    summary: z.string().trim().min(10).max(480).optional(),
    disciplines: z.array(disciplineEnum).min(1).max(4).optional(),
    kind: z.enum(["project", "note"]).optional(),
    year: z.string().trim().regex(/^\d{4}$/).optional(),
    role: z.string().trim().min(2).max(80).optional(),
    stack: z.array(z.string().trim().min(1).max(48)).min(1).max(20).optional(),
    featured: z.boolean().optional(),
    plateTone: z.enum(["dark", "light"]).optional(),
    layoutHint: z.enum(["wide", "tall", "standard"]).optional(),
    problem: z.string().trim().min(1).max(2000).optional(),
    solution: z.string().trim().min(1).max(2000).optional(),
    architecture: z.array(z.string().trim().min(1).max(320)).max(12).optional(),
    fieldNotes: z.array(z.string().trim().min(1).max(480)).max(12).optional(),
    wiringDiagram: z.string().max(4000).nullable().optional(),
    modelUrl: safeUrlSchema.nullable().optional(),
    liveUrl: safeUrlSchema.nullable().optional(),
    repoUrl: safeUrlSchema.nullable().optional(),
  })
  .strict();

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDevAdminEnabled()) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const { id } = await context.params;
  if (!isValidSlug(id)) {
    return NextResponse.json({ error: "Invalid slug." }, { status: 400 });
  }

  const project = await getProjectBySlug(id);
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  return NextResponse.json({ project });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id } = await context.params;
  if (!isValidSlug(id)) {
    return NextResponse.json({ error: "Invalid slug." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json(
      { error: first ? first.message : "Invalid update fields." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const patchPayload: Partial<
    Omit<import("@/lib/types").ProjectRecord, "slug">
  > = {};

  if (data.title !== undefined) patchPayload.title = data.title;
  if (data.summary !== undefined) patchPayload.summary = data.summary;
  if (data.disciplines !== undefined) patchPayload.disciplines = data.disciplines;
  if (data.kind !== undefined) patchPayload.kind = data.kind;
  if (data.year !== undefined) patchPayload.year = data.year;
  if (data.role !== undefined) patchPayload.role = data.role;
  if (data.stack !== undefined) patchPayload.stack = data.stack;
  if (data.featured !== undefined) patchPayload.featured = data.featured;
  if (data.plateTone !== undefined) patchPayload.plateTone = data.plateTone;
  if (data.layoutHint !== undefined) patchPayload.layoutHint = data.layoutHint;
  if (data.problem !== undefined) patchPayload.problem = data.problem;
  if (data.solution !== undefined) patchPayload.solution = data.solution;
  if (data.architecture !== undefined)
    patchPayload.architecture = data.architecture;
  if (data.fieldNotes !== undefined) patchPayload.fieldNotes = data.fieldNotes;

  if (Object.prototype.hasOwnProperty.call(data, "wiringDiagram")) {
    patchPayload.wiringDiagram =
      data.wiringDiagram === null || data.wiringDiagram === ""
        ? undefined
        : data.wiringDiagram;
  }
  if (Object.prototype.hasOwnProperty.call(data, "modelUrl")) {
    patchPayload.modelUrl =
      data.modelUrl === null || data.modelUrl === ""
        ? undefined
        : data.modelUrl;
  }
  if (Object.prototype.hasOwnProperty.call(data, "liveUrl")) {
    patchPayload.liveUrl =
      data.liveUrl === null || data.liveUrl === "" ? undefined : data.liveUrl;
  }
  if (Object.prototype.hasOwnProperty.call(data, "repoUrl")) {
    patchPayload.repoUrl =
      data.repoUrl === null || data.repoUrl === "" ? undefined : data.repoUrl;
  }

  const updated = await updateProject(id, patchPayload);
  if (!updated) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  return NextResponse.json({ project: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id } = await context.params;
  if (!isValidSlug(id)) {
    return NextResponse.json({ error: "Invalid slug." }, { status: 400 });
  }

  const removed = await deleteProject(id);
  if (!removed) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  return NextResponse.json({ deleted: removed.slug });
}
