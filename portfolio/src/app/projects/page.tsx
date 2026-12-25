import type { Metadata } from "next";
import { isAuthenticatedAdmin } from "@/lib/auth";
import { getProjects } from "@/lib/projects-store";
import ProjectsReelClient from "@/components/ProjectsReelClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Projects Reel — Rehan Khan",
  description: "Full-frame case studies and software builds by Rehan Khan.",
};

export default async function ProjectsPage() {
  const [projects, isAdmin] = await Promise.all([
    getProjects(),
    isAuthenticatedAdmin(),
  ]);

  return <ProjectsReelClient initialProjects={projects} isAdmin={isAdmin} />;
}
