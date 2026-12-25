export type Discipline = "3D" | "IoT" | "Web" | "Notes";

export type FilterDiscipline = "All" | Discipline;

export interface ProjectImage {
  src: string;
  globeSrc?: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
  isPlaceholder: boolean;
  useInGlobe: boolean;
}

export interface ProjectRecord {
  slug: string;
  title: string;
  summary: string;
  disciplines: Discipline[];
  kind: "project" | "note";
  year: string;
  role: string;
  stack: string[];
  featured: boolean;
  plateTone: "dark" | "light";
  layoutHint: "wide" | "tall" | "standard";
  problem: string;
  solution: string;
  architecture: string[];
  fieldNotes: string[];
  wiringDiagram?: string;
  modelUrl?: string;
  liveUrl?: string;
  repoUrl?: string;
  images: ProjectImage[];
}

export interface GlobePlate {
  id: string;
  slug: string;
  title: string;
  disciplines: Discipline[];
  src: string;
  alt: string;
  isPlaceholder: boolean;
}

export interface SpatialArchiveState {
  panX: number;
  panY: number;
  filter: FilterDiscipline;
  hasPanned: boolean;
}

export interface SiteProfile {
  name: string;
  role: string;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  tagline: string;
  bio: string;
  focusAreas: Array<{
    discipline: Discipline;
    title: string;
    detail: string;
  }>;
}
