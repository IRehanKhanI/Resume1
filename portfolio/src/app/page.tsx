import { getProjects } from "@/lib/projects-store";
import LaptopHero from "@/components/LaptopHero";

export const dynamic = "force-static";

export default async function HomePage() {
  const projects = await getProjects();

  return <LaptopHero totalCount={projects.length} />;
}
