"use client";

import { useEffect, useMemo, useState } from "react";
import type { ArchiveScreen, ProjectItem } from "@/lib/types";
import SiteHeader from "./SiteHeader";
import ArchiveStage from "./ArchiveStage";
import CaseStudyDrawer from "./CaseStudyDrawer";

interface ArchiveScreenClientProps {
  initialProjects: ProjectItem[];
  initialScreens: ArchiveScreen[];
  isAdmin: boolean;
}

export default function ArchiveScreenClient({
  initialProjects,
  initialScreens,
  isAdmin,
}: ArchiveScreenClientProps) {
  const [projects, setProjects] = useState<ProjectItem[]>(initialProjects);
  const [screens, setScreens] = useState<ArchiveScreen[]>(initialScreens);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [activeInitialSrc, setActiveInitialSrc] = useState<string | undefined>(
    undefined
  );

  // Sync deep-link hash (#project=<id>)
  useEffect(() => {
    const syncFromHash = () => {
      const match = window.location.hash.match(/^#project=([^&]+)$/);
      if (match) {
        const target = projects.find(
          (p) => p.id === decodeURIComponent(match[1])
        );
        if (target) {
          setActiveProjectId(target.id);
          setActiveInitialSrc(target.coverImage);
        }
      }
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, [projects]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId]
  );

  const openProject = (projectId: string, initialSrc?: string) => {
    setActiveProjectId(projectId);
    setActiveInitialSrc(initialSrc);
    window.history.replaceState(
      null,
      "",
      `#project=${encodeURIComponent(projectId)}`
    );
  };

  const closeProject = () => {
    setActiveProjectId(null);
    if (window.location.hash.startsWith("#project=")) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  };

  const stepProject = (dir: -1 | 1) => {
    if (!activeProjectId || projects.length === 0) return;
    const idx = projects.findIndex((p) => p.id === activeProjectId);
    const next = (idx + dir + projects.length) % projects.length;
    openProject(projects[next].id, projects[next].coverImage);
  };

  const handleDeleted = (deletedId: string) => {
    setProjects((prev) =>
      prev
        .filter((p) => p.id !== deletedId)
        .map((p, idx) => ({ ...p, number: String(idx + 1).padStart(2, "0") }))
    );
    setScreens((prev) => prev.filter((s) => s.projectId !== deletedId));
    closeProject();
  };

  return (
    <div className="flex min-h-[100svh] flex-col bg-[var(--paper)] text-[var(--ink)] md:h-[100svh]">
      {/* Arrival shutter opening cleanly from Screen 1 */}
      <div className="pointer-events-none fixed inset-0 z-[75]" aria-hidden="true">
        <div className="archive-enter-top absolute inset-x-0 top-0 h-1/2 bg-[#181a15]" />
        <div className="archive-enter-bottom absolute inset-x-0 bottom-0 h-1/2 bg-[#181a15]" />
      </div>

      <SiteHeader projectCount={projects.length} isAdmin={isAdmin} />

      <main className="flex min-h-0 flex-1 flex-col">
        <ArchiveStage
          projects={projects}
          screens={screens}
          onOpenProject={openProject}
        />
      </main>

      <CaseStudyDrawer
        project={activeProject}
        initialSrc={activeInitialSrc}
        isAdmin={isAdmin}
        onClose={closeProject}
        onStep={stepProject}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
