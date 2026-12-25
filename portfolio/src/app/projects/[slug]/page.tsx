import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isAuthenticatedAdmin } from "@/lib/auth";
import { getProjectById, getProjects } from "@/lib/projects-store";
import ProjectDetailClient from "@/components/ProjectDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata(context: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await context.params;
  const project = await getProjectById(slug);
  if (!project) return { title: "Project not found — Rehan Khan" };
  return {
    title: `${project.title} — Rehan Khan`,
    description: project.summary,
  };
}

export default async function ProjectDetailPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  const [projects, isAdmin] = await Promise.all([
    getProjects(),
    isAuthenticatedAdmin(),
  ]);

  const idx = projects.findIndex((p) => p.slug === slug || p.id === slug);
  if (idx === -1) notFound();

  const project = projects[idx];
  const nextProject =
    projects.length > 1 ? projects[(idx + 1) % projects.length] : null;

  return (
    <ProjectDetailClient
      project={project}
      allProjects={projects}
      nextProject={nextProject}
      isAdmin={isAdmin}
    />
  );
}
