"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { ProjectItem } from "@/lib/types";

interface CaseStudyDrawerProps {
  project: ProjectItem | null;
  initialSrc?: string;
  isAdmin: boolean;
  onClose: () => void;
  onStep: (dir: -1 | 1) => void;
  onDeleted: (projectId: string) => void;
}

export default function CaseStudyDrawer({
  project,
  initialSrc,
  isAdmin,
  onClose,
  onStep,
  onDeleted,
}: CaseStudyDrawerProps) {
  const [shutterKey, setShutterKey] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    if (!project) {
      setLightboxOpen(false);
      setZoomed(false);
      setConfirmDelete(false);
      setDeleteError("");
      return;
    }

    setShutterKey((k) => k + 1);
    setConfirmDelete(false);
    setDeleteError("");
    setZoomed(false);

    if (initialSrc) {
      const idx = project.screenshots.findIndex((s) => s.src === initialSrc);
      setActiveIndex(idx >= 0 ? idx : 0);
    } else {
      setActiveIndex(0);
    }
  }, [project, initialSrc]);

  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (lightboxOpen) {
          setLightboxOpen(false);
          setZoomed(false);
        } else {
          onClose();
        }
      } else if (e.key === "ArrowRight") {
        if (lightboxOpen && project.screenshots.length > 1) {
          setActiveIndex((i) => (i + 1) % project.screenshots.length);
          setZoomed(false);
        } else if (!lightboxOpen) {
          onStep(1);
        }
      } else if (e.key === "ArrowLeft") {
        if (lightboxOpen && project.screenshots.length > 1) {
          setActiveIndex(
            (i) => (i - 1 + project.screenshots.length) % project.screenshots.length
          );
          setZoomed(false);
        } else if (!lightboxOpen) {
          onStep(-1);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [project, lightboxOpen, onClose, onStep]);

  if (!project) return null;

  const shots =
    project.screenshots.length > 0
      ? project.screenshots
      : [{ src: project.coverImage, caption: project.title, aspect: "landscape" as const }];
  const currentShot = shots[activeIndex] ?? shots[0];

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}`, {
        method: "DELETE",
      });
      const payload = (await res.json()) as { error?: string };
      if (!res.ok) {
        setDeleteError(payload.error || "Could not delete project.");
        setDeleting(false);
        return;
      }
      onDeleted(project.id);
      onClose();
    } catch {
      setDeleteError("Network error while deleting project.");
      setDeleting(false);
    }
  };

  return (
    <>
      {/* Siena-inspired vertical film-shutter blades on project open */}
      <div
        key={`shutter-${shutterKey}`}
        className="pointer-events-none fixed inset-0 z-[70]"
        aria-hidden="true"
      >
        <div className="shutter-blade-top absolute inset-x-0 top-0 h-1/2 bg-[var(--ink)]" />
        <div className="shutter-blade-bottom absolute inset-x-0 bottom-0 h-1/2 bg-[var(--ink)]" />
      </div>

      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-[var(--ink)]/55 transition-opacity duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="case-study-title"
        className="fixed inset-y-0 right-0 z-[60] flex w-full max-w-[760px] flex-col border-l border-[var(--hairline)] bg-[var(--paper-soft)]"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--hairline)] px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="tabular text-xs font-medium tracking-[0.06em] text-[var(--ink-muted)] uppercase">
              {project.number} / {project.category} — {project.year}
            </span>
            <Link
              href={`/projects/${project.slug}`}
              className="hidden border border-[var(--hairline)] px-2.5 py-1 text-[11px] font-medium tracking-[0.04em] text-[var(--ink)] uppercase transition-colors duration-150 hover:bg-[var(--ink)] hover:text-[var(--paper)] sm:inline-flex"
            >
              Full Case Study →
            </Link>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 border border-[var(--hairline)] px-3 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ink)] hover:text-[var(--paper)]"
          >
            <X size={14} strokeWidth={1.75} />
            Close
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="clean-scroll flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">
          <div className="flex flex-col gap-7">
            {/* Active film frame */}
            <div>
              <div className="relative aspect-[16/10] w-full overflow-hidden border border-[var(--hairline)] bg-[var(--paper-muted)]">
                <img
                  src={currentShot.src}
                  alt={`${project.title} — ${currentShot.caption}`}
                  className="h-full w-full object-cover object-top"
                />
                {shots.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex(
                          (i) => (i - 1 + shots.length) % shots.length
                        )
                      }
                      aria-label="Previous screenshot"
                      className="absolute left-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center border border-[var(--ink)]/20 bg-[var(--paper)]/95 text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ink)] hover:text-[var(--paper)]"
                    >
                      <ChevronLeft size={16} strokeWidth={1.8} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex((i) => (i + 1) % shots.length)
                      }
                      aria-label="Next screenshot"
                      className="absolute right-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center border border-[var(--ink)]/20 bg-[var(--paper)]/95 text-[var(--ink)] transition-colors duration-150 hover:bg-[var(--ink)] hover:text-[var(--paper)]"
                    >
                      <ChevronRight size={16} strokeWidth={1.8} />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setLightboxOpen(true);
                    setZoomed(false);
                  }}
                  className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 bg-[var(--ink)] px-3 py-1.5 text-xs font-medium text-[var(--paper)] transition-colors duration-150 hover:bg-[var(--accent)]"
                  aria-label="Open full-resolution screenshot viewer"
                >
                  <ZoomIn size={13} strokeWidth={1.75} />
                  Expand
                </button>
              </div>

              <div className="mt-2.5 flex items-baseline justify-between gap-4">
                <p className="text-xs text-[var(--ink-muted)]">
                  {currentShot.caption}
                </p>
                <span className="tabular shrink-0 text-xs text-[var(--ink-muted)]">
                  {String(activeIndex + 1).padStart(2, "0")} /{" "}
                  {String(shots.length).padStart(2, "0")}
                </span>
              </div>

              {/* Thumbnail strip */}
              {shots.length > 1 && (
                <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
                  {shots.map((shot, idx) => {
                    const active = idx === activeIndex;
                    return (
                      <button
                        key={`${shot.src}-${idx}`}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        aria-label={`View screen ${idx + 1}: ${shot.caption}`}
                        className={`relative h-14 w-20 shrink-0 overflow-hidden border transition-opacity duration-150 ${
                          active
                            ? "border-[var(--accent)] opacity-100"
                            : "border-[var(--hairline)] opacity-55 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={shot.src}
                          alt=""
                          className="h-full w-full object-cover object-top"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Title & description */}
            <div>
              <h2
                id="case-study-title"
                className="font-display text-[clamp(2.2rem,5vw,3.4rem)] leading-[0.98] tracking-[-0.02em] text-[var(--ink)]"
              >
                {project.title}
              </h2>
              <p className="mt-4 max-w-[62ch] text-[15.5px] leading-[1.68] text-[var(--ink)]">
                {project.summary}
              </p>
              {project.description && project.description !== project.summary && (
                <p className="mt-3 max-w-[62ch] text-[14.5px] leading-[1.68] text-[var(--ink-muted)]">
                  {project.description}
                </p>
              )}
            </div>

            {/* Specs separated with thin 1px hairlines */}
            <dl className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
              <div className="grid grid-cols-[110px_1fr] gap-4 py-3 text-sm">
                <dt className="text-xs font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
                  Category
                </dt>
                <dd className="text-[var(--ink)]">{project.category}</dd>
              </div>
              <div className="grid grid-cols-[110px_1fr] gap-4 py-3 text-sm">
                <dt className="text-xs font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
                  Year
                </dt>
                <dd className="tabular text-[var(--ink)]">{project.year}</dd>
              </div>
              <div className="grid grid-cols-[110px_1fr] gap-4 py-3 text-sm">
                <dt className="text-xs font-medium tracking-[0.08em] text-[var(--ink-muted)] uppercase">
                  Stack
                </dt>
                <dd className="text-[var(--ink)]">{project.stack.join(", ")}</dd>
              </div>
            </dl>

            {/* Engineering note */}
            {project.note && (
              <div className="border-l-2 border-[var(--accent)] bg-[var(--paper)] px-5 py-4">
                <p className="text-[11px] font-medium tracking-[0.1em] text-[var(--ink-muted)] uppercase">
                  Engineering Note
                </p>
                <p className="mt-1.5 max-w-[60ch] text-sm leading-[1.65] text-[var(--ink)]">
                  {project.note}
                </p>
              </div>
            )}

            {/* External links if present */}
            {(project.liveUrl || project.repoUrl) && (
              <div className="flex flex-wrap gap-3">
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="ticket-btn"
                  >
                    <span>Live Site</span>
                    <ExternalLink size={14} strokeWidth={1.75} />
                  </a>
                )}
                {project.repoUrl && (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="ticket-btn-outline"
                  >
                    <span>Source Code</span>
                    <ExternalLink size={14} strokeWidth={1.75} />
                  </a>
                )}
              </div>
            )}




          </div>
        </div>

        {/* Footer step controls */}
        <div className="flex shrink-0 items-center justify-between border-t border-[var(--hairline)] px-5 py-3.5 sm:px-8">
          <button
            type="button"
            onClick={() => onStep(-1)}
            className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.04em] text-[var(--ink)] uppercase transition-opacity duration-150 hover:opacity-65"
          >
            <ArrowLeft size={14} strokeWidth={1.75} />
            Previous Project
          </button>
          <span className="hidden text-[11px] text-[var(--ink-muted)] sm:inline">
            Use ← / → keys · Esc to close
          </span>
          <button
            type="button"
            onClick={() => onStep(1)}
            className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.04em] text-[var(--ink)] uppercase transition-opacity duration-150 hover:opacity-65"
          >
            Next Project
            <ArrowRight size={14} strokeWidth={1.75} />
          </button>
        </div>
      </aside>

      {/* Full-Resolution Lightbox Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full-resolution image preview"
          className="fixed inset-0 z-[80] flex flex-col bg-[var(--ink)] text-[var(--paper)]"
        >
          <div className="flex shrink-0 items-center justify-between border-b border-[var(--hairline-dark)] px-5 py-3.5 sm:px-8">
            <span className="tabular truncate text-xs text-[var(--color-ink-muted-dark)]">
              {project.title} — {currentShot.caption} ({activeIndex + 1}/{shots.length})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="inline-flex items-center gap-1.5 border border-[var(--hairline-dark)] px-3 py-1.5 text-xs text-[var(--paper)] hover:bg-[var(--paper)] hover:text-[var(--ink)]"
              >
                {zoomed ? (
                  <>
                    <ZoomOut size={13} strokeWidth={1.75} /> Fit
                  </>
                ) : (
                  <>
                    <ZoomIn size={13} strokeWidth={1.75} /> Full Width
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false);
                  setZoomed(false);
                }}
                aria-label="Close full-resolution preview"
                className="inline-flex h-8 w-8 items-center justify-center border border-[var(--hairline-dark)] text-[var(--paper)] hover:bg-[var(--paper)] hover:text-[var(--ink)]"
              >
                <X size={15} strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <div className="relative flex flex-1 items-start justify-center overflow-auto p-4 sm:p-8">
            <img
              src={currentShot.src}
              alt={currentShot.caption}
              className={
                zoomed
                  ? "h-auto w-[1366px] max-w-none cursor-zoom-out"
                  : "max-h-full w-auto max-w-full cursor-zoom-in object-contain"
              }
              onClick={() => setZoomed((z) => !z)}
            />

            {shots.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setActiveIndex((i) => (i - 1 + shots.length) % shots.length);
                    setZoomed(false);
                  }}
                  aria-label="Previous screenshot"
                  className="fixed left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center border border-[var(--hairline-dark)] bg-[var(--ink)]/90 text-[var(--paper)] hover:bg-[var(--accent)]"
                >
                  <ChevronLeft size={18} strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveIndex((i) => (i + 1) % shots.length);
                    setZoomed(false);
                  }}
                  aria-label="Next screenshot"
                  className="fixed right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center border border-[var(--hairline-dark)] bg-[var(--ink)]/90 text-[var(--paper)] hover:bg-[var(--accent)]"
                >
                  <ChevronRight size={18} strokeWidth={1.75} />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
