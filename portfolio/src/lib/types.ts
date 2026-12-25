export interface ProjectScreenshot {
  src: string;
  caption: string;
  aspect: "landscape" | "square" | "portrait";
}

export interface ProjectItem {
  id: string;
  slug: string;
  number: string;
  title: string;
  category: string;
  year: string;
  summary: string;
  description: string;
  note: string;
  stack: string[];
  highlights?: string[];
  coverImage: string;
  screenshots: ProjectScreenshot[];
  liveUrl?: string;
  repoUrl?: string;
  featured: boolean;
  createdAt: string;
}

export interface ArchiveScreen {
  id: string;
  projectId: string;
  projectNumber: string;
  projectTitle: string;
  category: string;
  year: string;
  src: string;
  caption: string;
  aspect: "landscape" | "square" | "portrait";
  /** Deterministic spatial canvas placement on 1480x920 contact sheet */
  pos: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
  focal: boolean;
}
