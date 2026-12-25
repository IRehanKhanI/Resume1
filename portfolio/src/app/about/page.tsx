import type { Metadata } from "next";
import { isAuthenticatedAdmin } from "@/lib/auth";
import { getProjects } from "@/lib/projects-store";
import AboutScreenClient from "@/components/AboutScreenClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About & Contact — Rehan Khan",
  description:
    "Background, full-stack technical skills, and contact information for Rehan Khan.",
};

export default async function AboutPage() {
  const [projects, isAdmin] = await Promise.all([
    getProjects(),
    isAuthenticatedAdmin(),
  ]);

  return (
    <AboutScreenClient projectCount={projects.length} isAdmin={isAdmin} />
  );
}
