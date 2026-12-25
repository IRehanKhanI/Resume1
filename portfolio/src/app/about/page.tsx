import type { Metadata } from "next";
import { getProjects } from "@/lib/projects-store";
import { SITE_PROFILE } from "@/lib/site-profile";
import type { Discipline } from "@/lib/types";
import AboutClient from "@/components/AboutClient";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "About: Rehan Khan",
  description:
    "About Rehan Khan, contact details, and discipline index for 3D interfaces, ESP32 hardware, web apps, and field notes.",
};

export default async function AboutPage() {
  const projects = await getProjects();
  const disciplineCounts: Record<Discipline, number> = {
    "3D": 0,
    IoT: 0,
    Web: 0,
    Notes: 0,
  };

  for (const project of projects) {
    for (const d of project.disciplines) {
      disciplineCounts[d] += 1;
    }
  }

  return (
    <AboutClient
      profile={SITE_PROFILE}
      disciplineCounts={disciplineCounts}
      totalCount={projects.length}
    />
  );
}
