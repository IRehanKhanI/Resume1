import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProjectBySlug, getProjects } from "@/lib/projects-store";
import WorkDetailClient from "@/components/WorkDetailClient";

export const dynamic = "force-static";

export async function generateStaticParams() {
  const projects = await getProjects();
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) {
    return { title: "Project not found: Rehan Khan" };
  }
  return {
    title: `${project.title}: Rehan Khan`,
    description: project.summary,
  };
}

export default async function WorkDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const projects = await getProjects();
  const idx = projects.findIndex((p) => p.slug === slug);

  if (idx === -1) {
    notFound();
  }

  const project = projects[idx];
  const prev = projects[(idx - 1 + projects.length) % projects.length];
  const next = projects[(idx + 1) % projects.length];
  const indexLabel = `${String(idx + 1).padStart(2, "0")} / ${String(
    projects.length
  ).padStart(2, "0")}`;

  return (
    <WorkDetailClient
      project={project}
      prevProject={{ slug: prev.slug, title: prev.title, year: prev.year }}
      nextProject={{ slug: next.slug, title: next.title, year: next.year }}
      indexLabel={indexLabel}
    />
  );
}
