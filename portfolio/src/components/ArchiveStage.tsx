"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, LayoutGrid, List, Move, RotateCcw } from "lucide-react";
import type { ArchiveScreen, ProjectItem } from "@/lib/types";

type ViewMode = "canvas" | "grid" | "list";
type ScopeMode = "screens" | "projects";

interface ArchiveStageProps {
  projects: ProjectItem[];
  screens: ArchiveScreen[];
  onOpenProject: (projectId: string, initialSrc?: string) => void;
}

export default function ArchiveStage({
  projects,
  screens,
  onOpenProject,
}: ArchiveStageProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("canvas");
  const [scope, setScope] = useState<ScopeMode>("screens");
  const [activeFilter, setActiveFilter] = useState<string>("All");
  const [hoverPreview, setHoverPreview] = useState<{
    src: string;
    y: number;
  } | null>(null);

  // Use Grid by default on narrow touch screens so mobile browsing feels crisp immediately
  useEffect(() => {
    if (window.innerWidth < 768) {
      setViewMode("grid");
    }
  }, []);

  // Spatial canvas drag-to-pan & zoom state
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(0.88);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  // Fit spatial canvas neatly inside whatever desktop viewport opens /archive
  useEffect(() => {
    const computeFit = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight - 178; // header + toolbar + bottom dock
      const fit = Math.min(vw / 1540, vh / 1160);
      setZoom(Math.max(0.5, Math.min(0.95, Number(fit.toFixed(2)))));
    };
    computeFit();
    window.addEventListener("resize", computeFit);
    return () => window.removeEventListener("resize", computeFit);
  }, []);

  const filterOptions = useMemo(() => {
    const names = new Set<string>(["All"]);
    projects.forEach((p) => names.add(p.title));
    const categories = new Set(projects.map((p) => p.category));
    if (categories.size > 1) {
      categories.forEach((c) => names.add(c));
    }
    return Array.from(names);
  }, [projects]);

  useEffect(() => {
    if (!filterOptions.includes(activeFilter)) {
      setActiveFilter("All");
    }
  }, [filterOptions, activeFilter]);

  const filteredScreens = useMemo(() => {
    if (activeFilter === "All") return screens;
    return screens.filter(
      (s) => s.projectTitle === activeFilter || s.category === activeFilter
    );
  }, [screens, activeFilter]);

  const filteredProjects = useMemo(() => {
    if (activeFilter === "All") return projects;
    return projects.filter(
      (p) => p.title === activeFilter || p.category === activeFilter
    );
  }, [projects, activeFilter]);

  const counterCount =
    scope === "screens" ? filteredScreens.length : filteredProjects.length;
  const counterLabel = scope === "screens" ? "Screens" : "Projects";

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (viewMode !== "canvas") return;
    if ((e.target as HTMLElement).closest("button, a")) return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 6) dragRef.current.moved = true;
    setPan({
      x: Math.max(-520, Math.min(520, dragRef.current.originX + dx)),
      y: Math.max(-320, Math.min(320, dragRef.current.originY + dy)),
    });
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setTimeout(() => {
      dragRef.current.moved = false;
    }, 30);
  };

  const resetCanvas = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight - 178;
    const fit = Math.min(vw / 1540, vh / 1160);
    setPan({ x: 0, y: 0 });
    setZoom(Math.max(0.5, Math.min(0.95, Number(fit.toFixed(2)))));
  };

  const isMoved = Math.abs(pan.x) > 8 || Math.abs(pan.y) > 8;

  return (
    <div
      className={`flex flex-1 flex-col bg-[var(--paper)] ${
        viewMode === "canvas" ? "min-h-0 overflow-hidden" : "min-h-[calc(100svh-4rem)]"
      }`}
    >
      {/* Clean single-row filter & view toolbar */}
      <div className="shrink-0 border-b border-[var(--hairline)] bg-[var(--paper)]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8 lg:px-10">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter archive">
            {filterOptions.map((option) => {
              const active = activeFilter === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveFilter(option)}
                  className={`px-3 py-1.5 text-xs font-medium tracking-[0.02em] transition-colors duration-150 ${
                    active
                      ? "bg-[var(--ink)] text-[var(--paper)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <span className="tabular text-xs font-medium tracking-[0.03em] text-[var(--ink)]">
              / {String(counterCount).padStart(2, "0")} {counterLabel}
            </span>

            <div
              className="inline-flex border border-[var(--hairline)] bg-[var(--paper-soft)] p-0.5"
              role="group"
              aria-label="Archive layout mode"
            >
              <button
                type="button"
                onClick={() => setViewMode("canvas")}
                aria-pressed={viewMode === "canvas"}
                title="Spatial canvas"
                aria-label="Spatial canvas view"
                className={`inline-flex h-8 w-8 items-center justify-center transition-colors duration-150 ${
                  viewMode === "canvas"
                    ? "bg-[var(--ink)] text-[var(--paper)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                <Move size={14} strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-pressed={viewMode === "grid"}
                title="Grid view"
                aria-label="Grid view"
                className={`inline-flex h-8 w-8 items-center justify-center transition-colors duration-150 ${
                  viewMode === "grid"
                    ? "bg-[var(--ink)] text-[var(--paper)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                <LayoutGrid size={14} strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-pressed={viewMode === "list"}
                title="List view"
                aria-label="List view"
                className={`inline-flex h-8 w-8 items-center justify-center transition-colors duration-150 ${
                  viewMode === "list"
                    ? "bg-[var(--ink)] text-[var(--paper)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                <List size={14} strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mode 1: Pure Full-Screen Spatial Contact Sheet (ZERO overlapping HUD boxes!) */}
      {viewMode === "canvas" && (
        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className={`relative min-h-0 flex-1 overflow-hidden bg-[var(--paper)] select-none ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
        >
          <div
            className="absolute left-1/2 top-1/2 h-[1125px] w-[1480px] origin-center will-change-transform"
            style={{
              transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) scale(${zoom})`,
              transition: isDragging
                ? "none"
                : "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {scope === "screens"
              ? screens.map((screen) => {
                  const matches =
                    activeFilter === "All" ||
                    screen.projectTitle === activeFilter ||
                    screen.category === activeFilter;

                  return (
                    <button
                      key={screen.id}
                      type="button"
                      onClick={() => {
                        if (dragRef.current.moved) return;
                        onOpenProject(screen.projectId, screen.src);
                      }}
                      style={{
                        left: screen.pos.left,
                        top: screen.pos.top,
                        width: screen.pos.width,
                        height: screen.pos.height,
                      }}
                      className={`group absolute block overflow-hidden border border-[var(--hairline)] bg-[var(--paper-soft)] text-left transition-opacity duration-300 ${
                        matches
                          ? screen.focal
                            ? "opacity-100 hover:z-20"
                            : "opacity-80 hover:z-20 hover:opacity-100"
                          : "pointer-events-none opacity-15"
                      }`}
                    >
                      <img
                        src={screen.src}
                        alt={`${screen.projectTitle} — ${screen.caption}`}
                        draggable={false}
                        className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.025]"
                      />
                      <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-baseline justify-between gap-2 bg-[var(--ink)]/92 px-3 py-2 text-[11px] text-[var(--paper)] opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                        <span className="truncate font-medium">
                          {screen.projectTitle}
                        </span>
                        <span className="tabular shrink-0 text-[var(--color-ink-muted-dark)]">
                          {screen.year}
                        </span>
                      </span>
                    </button>
                  );
                })
              : filteredProjects.map((project, index) => {
                  const positions = [
                    { left: 250, top: 240, width: 455, height: 360 },
                    { left: 775, top: 280, width: 455, height: 360 },
                    { left: 100, top: 520, width: 340, height: 270 },
                    { left: 560, top: 540, width: 380, height: 280 },
                  ];
                  const slot = positions[index % positions.length];
                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => {
                        if (dragRef.current.moved) return;
                        onOpenProject(project.id, project.coverImage);
                      }}
                      style={{
                        left: slot.left,
                        top: slot.top,
                        width: slot.width,
                        height: slot.height,
                      }}
                      className="group absolute flex flex-col overflow-hidden border border-[var(--hairline)] bg-[var(--paper-soft)] text-left transition-colors duration-200 hover:z-20 hover:border-[var(--ink)]"
                    >
                      <div className="relative flex-1 overflow-hidden bg-[var(--paper-muted)]">
                        <img
                          src={project.coverImage}
                          alt={project.title}
                          draggable={false}
                          className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.025]"
                        />
                      </div>
                      <div className="flex items-baseline justify-between border-t border-[var(--hairline)] px-4 py-3">
                        <span className="font-display text-2xl text-[var(--ink)]">
                          {project.title}
                        </span>
                        <span className="tabular text-xs text-[var(--ink-muted)]">
                          {project.number} / {project.screenshots.length} screens
                        </span>
                      </div>
                    </button>
                  );
                })}
          </div>
        </div>
      )}

      {/* Mode 2: Contact-Sheet Grid */}
      {viewMode === "grid" && (
        <div className="mx-auto w-full max-w-[1440px] flex-1 px-5 py-10 sm:px-8 lg:px-10 lg:py-12">
          {counterCount === 0 ? (
            <div className="flex flex-col items-start gap-4 py-16">
              <p className="text-sm text-[var(--ink-muted)]">
                No items match the current filter.
              </p>
              <button
                type="button"
                onClick={() => setActiveFilter("All")}
                className="ticket-btn-outline"
              >
                Show all work
              </button>
            </div>
          ) : scope === "screens" ? (
            <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {filteredScreens.map((screen) => (
                <button
                  key={screen.id}
                  type="button"
                  onClick={() => onOpenProject(screen.projectId, screen.src)}
                  className="group flex flex-col text-left"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden border border-[var(--hairline)] bg-[var(--paper-muted)]">
                    <img
                      src={screen.src}
                      alt={`${screen.projectTitle} — ${screen.caption}`}
                      loading="lazy"
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.025]"
                    />
                  </div>
                  <div className="mt-3 flex items-baseline justify-between gap-4 border-b border-[var(--hairline)] pb-3">
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium text-[var(--ink)]">
                        {screen.projectTitle}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[var(--ink-muted)]">
                        {screen.caption}
                      </p>
                    </div>
                    <span className="tabular shrink-0 text-xs text-[var(--ink-muted)]">
                      {screen.year}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2">
              {filteredProjects.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => onOpenProject(project.id, project.coverImage)}
                  className="group flex flex-col text-left"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden border border-[var(--hairline)] bg-[var(--paper-muted)]">
                    <img
                      src={project.coverImage}
                      alt={project.title}
                      loading="lazy"
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.025]"
                    />
                  </div>
                  <div className="mt-4 flex items-baseline justify-between gap-4 border-b border-[var(--hairline)] pb-4">
                    <div>
                      <h3 className="font-display text-3xl text-[var(--ink)]">
                        {project.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 max-w-[54ch] text-sm text-[var(--ink-muted)]">
                        {project.summary}
                      </p>
                    </div>
                    <span className="tabular shrink-0 text-xs text-[var(--ink-muted)]">
                      {project.number} · {project.year}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Mode 3: Index List View */}
      {viewMode === "list" && (
        <div
          className="relative mx-auto w-full max-w-[1440px] flex-1 px-5 py-8 sm:px-8 lg:px-10 lg:py-12"
          onMouseLeave={() => setHoverPreview(null)}
        >
          <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
            {scope === "screens"
              ? filteredScreens.map((screen, idx) => (
                  <button
                    key={screen.id}
                    type="button"
                    onClick={() => onOpenProject(screen.projectId, screen.src)}
                    onMouseEnter={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      setHoverPreview({
                        src: screen.src,
                        y: rect.top + rect.height / 2,
                      });
                    }}
                    className="grid w-full grid-cols-[44px_1fr_auto] items-center gap-4 py-4 text-left transition-colors duration-150 hover:bg-[var(--paper-soft)] sm:grid-cols-[56px_220px_1fr_80px]"
                  >
                    <span className="tabular text-xs text-[var(--ink-muted)]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="truncate text-[15px] font-medium text-[var(--ink)]">
                      {screen.projectTitle}
                    </span>
                    <span className="hidden truncate text-sm text-[var(--ink-muted)] sm:block">
                      {screen.caption}
                    </span>
                    <span className="tabular text-right text-xs text-[var(--ink-muted)]">
                      {screen.year}
                    </span>
                  </button>
                ))
              : filteredProjects.map((project) => (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() =>
                      onOpenProject(project.id, project.coverImage)
                    }
                    onMouseEnter={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      setHoverPreview({
                        src: project.coverImage,
                        y: rect.top + rect.height / 2,
                      });
                    }}
                    className="grid w-full grid-cols-[44px_1fr_auto] items-center gap-4 py-6 text-left transition-colors duration-150 hover:bg-[var(--paper-soft)] sm:grid-cols-[56px_280px_1fr_90px]"
                  >
                    <span className="tabular text-xs text-[var(--ink-muted)]">
                      {project.number}
                    </span>
                    <span className="font-display text-3xl text-[var(--ink)]">
                      {project.title}
                    </span>
                    <span className="hidden truncate text-sm text-[var(--ink-muted)] sm:block">
                      {project.stack.join(" · ")}
                    </span>
                    <span className="tabular text-right text-xs text-[var(--ink-muted)]">
                      {project.year}
                    </span>
                  </button>
                ))}
          </div>

          {hoverPreview && (
            <div
              className="pointer-events-none fixed right-12 z-30 hidden w-64 border border-[var(--ink)]/20 bg-[var(--paper-soft)] p-1.5 lg:block"
              style={{
                top: Math.max(
                  88,
                  Math.min(window.innerHeight - 240, hoverPreview.y - 95)
                ),
              }}
            >
              <img
                src={hoverPreview.src}
                alt=""
                className="aspect-[4/3] w-full object-cover object-top"
              />
            </div>
          )}
        </div>
      )}

      {/* Dedicated clean bottom dock — NEVER overlaps any screenshot */}
      <div className="shrink-0 border-t border-[var(--hairline)] bg-[var(--paper)]">
        <div className="mx-auto flex min-h-[56px] max-w-[1440px] flex-wrap items-center justify-between gap-3 px-5 py-2.5 pl-14 sm:px-8 sm:pl-16 lg:px-10 lg:pl-16">
          {/* Single warm ochre scope toggle pill — high-contrast dark ink on ochre */}
          <button
            type="button"
            onClick={() =>
              setScope((prev) => (prev === "screens" ? "projects" : "screens"))
            }
            className="tabular inline-flex items-center gap-2.5 bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold tracking-[0.03em] text-[#11110f] transition-colors duration-150 hover:bg-[var(--accent-hover)] hover:text-[#f3efe6]"
          >
            <span className="font-semibold">
              {String(counterCount).padStart(2, "0")} {counterLabel}
            </span>
            <span aria-hidden="true" className="opacity-50">
              ·
            </span>
            <span className="underline underline-offset-2">
              {scope === "screens" ? "Show projects" : "Show all screens"}
            </span>
          </button>

          <div className="flex items-center gap-3">
            {viewMode === "canvas" && (
              <>
                <span className="hidden text-xs text-[var(--ink-muted)] lg:inline">
                  Drag sheet to pan · Click any frame
                </span>
                <div className="inline-flex border border-[var(--hairline)] bg-[var(--paper-soft)]">
                  <button
                    type="button"
                    onClick={() =>
                      setZoom((z) =>
                        Math.max(0.55, Number((z - 0.12).toFixed(2)))
                      )
                    }
                    aria-label="Zoom out archive canvas"
                    className="inline-flex h-8 w-8 items-center justify-center text-sm text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ink)] hover:text-[var(--paper)]"
                  >
                    −
                  </button>
                  <span className="tabular inline-flex h-8 min-w-[46px] items-center justify-center border-x border-[var(--hairline)] px-2 text-[11px] text-[var(--ink)]">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setZoom((z) =>
                        Math.min(1.4, Number((z + 0.12).toFixed(2)))
                      )
                    }
                    aria-label="Zoom in archive canvas"
                    className="inline-flex h-8 w-8 items-center justify-center text-sm text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ink)] hover:text-[var(--paper)]"
                  >
                    +
                  </button>
                </div>
                {isMoved && (
                  <button
                    type="button"
                    onClick={resetCanvas}
                    className="inline-flex h-8 items-center gap-1.5 border border-[var(--hairline)] bg-[var(--paper-soft)] px-2.5 text-xs text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ink)] hover:text-[var(--paper)]"
                  >
                    <RotateCcw size={12} strokeWidth={1.75} />
                    Reset
                  </button>
                )}
              </>
            )}

            <Link
              href="/projects"
              className="inline-flex h-8 items-center gap-2 border border-[var(--ink)] bg-[var(--ink)] px-3.5 text-xs font-medium tracking-[0.04em] text-[var(--paper)] uppercase transition-colors duration-150 hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[#11110f]"
            >
              <span>Projects Reel</span>
              <ArrowRight size={13} strokeWidth={1.8} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
