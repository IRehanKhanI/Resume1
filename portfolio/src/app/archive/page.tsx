import type { Metadata } from "next";
import { getProjects } from "@/lib/projects-store";
import SpatialArchive from "@/components/SpatialArchive";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Archive: Rehan Khan",
  description:
    "Interactive spatial contact-sheet archive of 3D interfaces, ESP32 IoT builds, web and mobile apps, and bench notes.",
};

export default async function ArchivePage() {
  const projects = await getProjects();
  return <SpatialArchive projects={projects} />;
}
