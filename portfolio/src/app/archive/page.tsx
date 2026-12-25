import { isAuthenticatedAdmin } from "@/lib/auth";
import { buildArchiveScreens, getProjects } from "@/lib/projects-store";
import ArchiveScreenClient from "@/components/ArchiveScreenClient";

export const dynamic = "force-dynamic";

export default async function ArchivePage() {
  const [projects, isAdmin] = await Promise.all([
    getProjects(),
    isAuthenticatedAdmin(),
  ]);
  const screens = buildArchiveScreens(projects);

  return (
    <ArchiveScreenClient
      initialProjects={projects}
      initialScreens={screens}
      isAdmin={isAdmin}
    />
  );
}
