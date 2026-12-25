import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  isAdminConfigured,
  isAuthenticatedAdmin,
  isDevAdminEnabled,
} from "@/lib/auth";
import { getProjects } from "@/lib/projects-store";
import DevAdminClient from "@/components/DevAdminClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Local Dev Admin: Rehan Khan Portfolio",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  if (!isDevAdminEnabled()) {
    notFound();
  }

  const [authenticated, projects] = await Promise.all([
    isAuthenticatedAdmin(),
    getProjects(),
  ]);

  return (
    <DevAdminClient
      initialAuthenticated={authenticated}
      configured={isAdminConfigured()}
      initialProjects={projects}
    />
  );
}
