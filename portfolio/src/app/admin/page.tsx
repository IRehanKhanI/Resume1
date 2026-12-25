import type { Metadata } from "next";
import { isAdminConfigured, isAuthenticatedAdmin } from "@/lib/auth";
import { getProjects } from "@/lib/projects-store";
import AdminClient from "@/components/AdminClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Console — Rehan Khan Portfolio",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const [authenticated, projects] = await Promise.all([
    isAuthenticatedAdmin(),
    getProjects(),
  ]);

  return (
    <AdminClient
      initialAuthenticated={authenticated}
      configured={isAdminConfigured()}
      initialProjects={projects}
    />
  );
}
