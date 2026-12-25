import { buildGlobePlates, getProjects } from "@/lib/projects-store";
import { SITE_PROFILE } from "@/lib/site-profile";
import OrbitalGlobe from "@/components/OrbitalGlobe";

export const dynamic = "force-static";

export default async function HomePage() {
  const projects = await getProjects();
  const globePlates = buildGlobePlates(projects);

  return (
    <OrbitalGlobe plates={globePlates} tagline={SITE_PROFILE.tagline} />
  );
}
