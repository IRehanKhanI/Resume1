"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Globe,
  LayoutGrid,
  Menu,
  Trash2,
  User,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { ProjectItem } from "@/lib/types";

interface ProjectDetailClientProps {
  project: ProjectItem;
  allProjects: ProjectItem[];
  nextProject: ProjectItem | null;
  isAdmin: boolean;
}

export default function ProjectDetailClient({
  project,
  allProjects,
  nextProject,
  isAdmin,
}: ProjectDetailClientProps) {
  const router = useRouter();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [cutting, setCutting] = useState(false);

  const shots =
    project.screenshots.length > 0
      ? project.screenshots
      : [
          {
            src: project.coverImage,
            caption: project.title,
            aspect: "landscape" as const,
          },
        ];

  const heroBanner = shots[0];
  const secondaryBanner = shots[1] ?? shots[0];
  const stickyPreview = shots[2] ?? shots[0];

  const navigateWithCut = (href: string) => {
    setPickerOpen(false);
    setMenuOpen(false);
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      router.push(href);
      return;
    }
    setCutting(true);
    setTimeout(() => router.push(href), 250);
  };

  useEffect(() => {
    if (lightboxIdx === null) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIdx(null);
        setZoomed(false);
      } else if (e.key === "ArrowRight") {
        setLightboxIdx((i) =>
          i === null ? null : (i + 1) % shots.length
        );
        setZoomed(false);
      } else if (e.key === "ArrowLeft") {
        setLightboxIdx((i) =>
          i === null ? null : (i - 1 + shots.length) % shots.length
        );
        setZoomed(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [lightboxIdx, shots.length]);

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(
        `/api/projects/${encodeURIComponent(project.id)}`,
        { method: "DELETE" }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setDeleteError(data.error || "Could not delete project.");
        setDeleting(false);
        return;
      }
      navigateWithCut("/projects");
    } catch {
      setDeleteError("Network error while deleting.");
      setDeleting(false);
    }
  };

  const activeLightbox =
    lightboxIdx !== null ? shots[lightboxIdx] ?? null : null;

  return (
    <div className="min-h-screen bg-[#f3efe6] text-[#11110f]">
      {/* Arrival fade from grainy black (00:12 -> 00:13) */}
      <div className="pointer-events-none fixed inset-0 z-[75]" aria-hidden="true">
        <div className="archive-enter-top absolute inset-x-0 top-0 h-1/2 bg-[#070706]" />
        <div className="archive-enter-bottom absolute inset-x-0 bottom-0 h-1/2 bg-[#070706]" />
      </div>

      {cutting && (
        <div
          className="film-cut-to-black pointer-events-none fixed inset-0 z-[85] bg-[#070706]"
          aria-hidden="true"
        >
          <div className="film-grain absolute inset-0 opacity-[0.22]" />
        </div>
      )}

      {/* Top-Left <- ALL WORK + Brand Mark (matches 00:13) */}
      <div className="fixed top-4 left-4 z-40 flex flex-col items-start gap-1 sm:top-5 sm:left-6">
        <Link
          href="/projects"
          className="inline-flex items-center gap-2 border border-[#11110f]/25 bg-[#f3efe6] px-3 py-1.5 text-[10.5px] font-semibold tracking-[0.14em] text-[#11110f] uppercase transition-colors duration-150 hover:bg-[#11110f] hover:text-[#f3efe6]"
        >
          <ArrowLeft size={12} strokeWidth={2} />
          All Work
        </Link>
        <Link
          href="/archive"
          className="font-display pl-1 text-xl leading-none tracking-[-0.015em] text-[#11110f] uppercase sm:text-2xl"
        >
          Rehan Khan
        </Link>
      </div>

      {/* Top-Right Persistent Ticket-Stub Switcher (matches 00:13–00:15) */}
      <div className="fixed top-4 right-4 z-40 flex items-start sm:top-5 sm:right-6">
        <div className="relative">
          <div className="ticket-surface flex border border-[#11110f]/15 bg-[#f3efe6] text-[#11110f]">
            <div className="flex flex-col">
              <button
                type="button"
                onClick={() => {
                  setPickerOpen((o) => !o);
                  setMenuOpen(false);
                }}
                aria-expanded={pickerOpen}
                className="flex items-center gap-2.5 px-3 py-2 text-left transition-colors duration-150 hover:bg-[#e5dfd2] sm:px-3.5"
              >
                <img
                  src={project.coverImage}
                  alt=""
                  className="h-8 w-8 shrink-0 border border-[#11110f]/15 object-cover object-top sm:h-9 sm:w-9"
                />
                <div className="hidden max-w-[152px] sm:block">
                  <p className="truncate text-[11px] font-bold tracking-[0.06em] uppercase leading-tight">
                    {project.title}
                  </p>
                  <p className="tabular mt-0.5 text-[10px] text-[#5b584f]">
                    {project.number} of{" "}
                    {String(allProjects.length).padStart(2, "0")}
                  </p>
                </div>
                <ChevronDown
                  size={14}
                  strokeWidth={2}
                  className={`shrink-0 transition-transform duration-150 ${
                    pickerOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              <div className="hidden grid-cols-3 divide-x divide-[#11110f]/15 border-t border-[#11110f]/15 text-[9.5px] font-semibold tracking-[0.08em] text-[#5b584f] uppercase sm:grid">
                <span className="truncate px-2.5 py-1">{project.category}</span>
                <span className="tabular px-2.5 py-1 text-center">
                  {project.year}
                </span>
                <span className="tabular px-2.5 py-1 text-right">
                  SCR.{String(shots.length).padStart(2, "0")}
                </span>
              </div>
            </div>

            <div
              className="w-px self-stretch border-l border-dashed border-[#11110f]/35"
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={() => {
                setMenuOpen((m) => !m);
                setPickerOpen(false);
              }}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Close menu" : "Open site menu"}
              className="flex w-12 items-center justify-center transition-colors duration-150 hover:bg-[#e5dfd2] sm:w-14"
            >
              {menuOpen ? (
                <X size={18} strokeWidth={1.85} />
              ) : (
                <Menu size={18} strokeWidth={1.85} />
              )}
            </button>
          </div>

          {pickerOpen && (
            <div className="absolute right-0 mt-2 w-72 border border-[#11110f]/20 bg-[#f3efe6] text-[#11110f]">
              <ul className="divide-y divide-[#11110f]/10">
                {allProjects.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => navigateWithCut(`/projects/${item.slug}`)}
                      className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-[#e5dfd2] ${
                        item.id === project.id ? "bg-[#e5dfd2]" : ""
                      }`}
                    >
                      <img
                        src={item.coverImage}
                        alt=""
                        className="h-9 w-12 shrink-0 border border-[#11110f]/15 object-cover object-top"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold uppercase tracking-[0.04em]">
                          {item.title}
                        </p>
                        <p className="tabular text-[11px] text-[#5b584f]">
                          {item.number} · {item.year}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Drawer */}
      {menuOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/60"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <nav
            aria-label="Site screens"
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col border-l border-[#f3efe6]/18 bg-[#0e0f0c] p-7 text-[#f3efe6]"
          >
            <div className="flex items-center justify-between border-b border-[#f3efe6]/16 pb-5">
              <span className="text-xs font-medium tracking-[0.16em] text-[#c0bcb0] uppercase">
                Navigate Screens
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center border border-[#f3efe6]/24 hover:bg-[#f3efe6] hover:text-[#11110f]"
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>
            <ul className="mt-4 divide-y divide-[#f3efe6]/14">
              <li>
                <Link
                  href="/"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between py-5 hover:opacity-75"
                >
                  <span className="inline-flex items-center gap-3 font-display text-3xl">
                    <Globe size={18} strokeWidth={1.5} className="text-[#c0bcb0]" />
                    Welcome World
                  </span>
                  <span className="tabular text-xs text-[#c0bcb0]">01</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/archive"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between py-5 hover:opacity-75"
                >
                  <span className="inline-flex items-center gap-3 font-display text-3xl">
                    <LayoutGrid size={18} strokeWidth={1.5} className="text-[#c0bcb0]" />
                    Contact Sheet
                  </span>
                  <span className="tabular text-xs text-[#c0bcb0]">02</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/projects"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between py-5 hover:opacity-75"
                >
                  <span className="font-display text-3xl italic">
                    Projects Reel
                  </span>
                  <span className="tabular text-xs font-semibold text-[#e5a93e]">
                    03
                  </span>
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between py-5 hover:opacity-75"
                >
                  <span className="inline-flex items-center gap-3 font-display text-3xl">
                    <User size={18} strokeWidth={1.5} className="text-[#c0bcb0]" />
                    About &amp; Contact
                  </span>
                  <span className="tabular text-xs text-[#c0bcb0]">04</span>
                </Link>
              </li>
            </ul>
            <div className="mt-auto border-t border-[#f3efe6]/16 pt-5">
              <Link
                href="/admin"
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between text-xs font-medium tracking-[0.12em] text-[#c0bcb0] uppercase hover:text-[#e5a93e]"
              >
                <span>{isAdmin ? "Admin Console (Signed in)" : "Admin Console"}</span>
                <span>→</span>
              </Link>
            </div>
          </nav>
        </>
      )}

      {/* 1. Wide Cropped Banner + Centered Ruled Headline (00:13) */}
      <section className="pt-0">
        <div className="h-[36svh] min-h-[240px] w-full overflow-hidden border-b border-[#11110f]/15 bg-[#11110f] sm:h-[44svh]">
          <img
            src={heroBanner.src}
            alt={`${project.title} banner`}
            className="h-full w-full object-cover object-top"
            style={{ filter: "sepia(0.12) brightness(0.92)" }}
          />
        </div>

        <div className="mx-auto max-w-[1440px] px-5 pt-14 pb-10 text-center sm:px-8 sm:pt-16">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#5b584f] uppercase">
            {project.category} · {project.year}
          </p>
          <div className="mt-4 flex items-center justify-center gap-4 sm:gap-8">
            <span
              className="hidden h-px flex-1 bg-[#11110f]/35 sm:block"
              aria-hidden="true"
            />
            <h1 className="font-display text-[clamp(3rem,8vw,6.8rem)] uppercase leading-[0.88] tracking-[-0.02em] text-[#11110f]">
              {project.title}
            </h1>
            <span
              className="hidden h-px flex-1 bg-[#11110f]/35 sm:block"
              aria-hidden="true"
            />
          </div>
          <p className="mx-auto mt-6 max-w-[60ch] text-[15.5px] leading-[1.68] text-[#262520]">
            {project.summary}
          </p>
        </div>

        {/* Second rounded full-width showcase frame */}
        <div className="mx-auto max-w-[1280px] px-5 pb-16 sm:px-8 sm:pb-24">
          <button
            type="button"
            onClick={() => setLightboxIdx(shots[1] ? 1 : 0)}
            className="group relative block w-full overflow-hidden rounded-[18px] border border-[#11110f]/15 bg-[#e5dfd2] sm:rounded-[22px]"
          >
            <img
              src={secondaryBanner.src}
              alt={secondaryBanner.caption}
              className="aspect-[16/9] w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.015]"
            />
            <span className="absolute right-4 bottom-4 inline-flex items-center gap-1.5 bg-[#11110f] px-3 py-1.5 text-[11px] font-medium tracking-[0.08em] text-[#f3efe6] uppercase">
              <ZoomIn size={12} strokeWidth={1.8} />
              Inspect
            </span>
          </button>
          <p className="mt-3 text-center text-xs text-[#5b584f]">
            {secondaryBanner.caption}
          </p>
        </div>
      </section>

      {/* 2. Siena Split Credits/Specs Grid (00:14 — sticky dark left panel, black-bordered cream right grid) */}
      <section className="mx-auto max-w-[1440px] border-t border-[#11110f]">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Sticky Dark Panel */}
          <div className="flex flex-col justify-between bg-[#0b0c0a] p-6 text-[#f3efe6] lg:sticky lg:top-0 lg:col-span-4 lg:h-[100svh] lg:p-8">
            <div className="pt-2 lg:pt-14">
              <p className="font-display text-2xl uppercase tracking-[-0.01em]">
                Rehan Khan
              </p>
              <p className="tabular mt-1 text-[10px] tracking-[0.22em] text-[#c0bcb0] uppercase">
                Case Study {project.number}
              </p>
            </div>

            <div className="my-8 overflow-hidden rounded-[10px] border border-[#f3efe6]/18 bg-[#181915]">
              <img
                src={stickyPreview.src}
                alt={stickyPreview.caption}
                className="aspect-[4/3] w-full object-cover object-top"
              />
            </div>

            <div>
              <p className="text-[10px] font-medium tracking-[0.16em] text-[#c0bcb0] uppercase">
                Category / Year
              </p>
              <p className="tabular font-display mt-1 text-4xl uppercase leading-none">
                {project.category} · {project.year}
              </p>
            </div>
          </div>

          {/* Right Black-Bordered Warm Cream Specification Grid */}
          <div className="bg-[#f3efe6] text-[#11110f] lg:col-span-8">
            <div className="border-b border-[#11110f] px-6 py-10 text-center sm:px-10 sm:py-14">
              <p className="text-[10px] font-semibold tracking-[0.2em] text-[#5b584f] uppercase">
                Project Title
              </p>
              <h2 className="font-display mt-2 text-[clamp(2.6rem,5.5vw,4.6rem)] uppercase leading-[0.94]">
                {project.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 border-b border-[#11110f] sm:grid-cols-2 sm:divide-x sm:divide-[#11110f]">
              <div className="border-b border-[#11110f] px-6 py-9 text-center sm:border-b-0 sm:px-8">
                <p className="text-[10px] font-semibold tracking-[0.2em] text-[#5b584f] uppercase">
                  Year Built
                </p>
                <p className="tabular font-display mt-2 text-5xl uppercase">
                  {project.year}
                </p>
              </div>
              <div className="px-6 py-9 text-center sm:px-8">
                <p className="text-[10px] font-semibold tracking-[0.2em] text-[#5b584f] uppercase">
                  Screens Archived
                </p>
                <p className="tabular font-display mt-2 text-5xl uppercase">
                  {String(shots.length).padStart(2, "0")}
                </p>
              </div>
            </div>

            <div className="border-b border-[#11110f] px-6 py-10 text-center sm:px-10">
              <p className="text-[10px] font-semibold tracking-[0.2em] text-[#5b584f] uppercase">
                Technology Stack
              </p>
              <p className="font-display mt-3 text-[clamp(1.7rem,3.4vw,2.6rem)] uppercase leading-[1.15]">
                {project.stack.join(" · ")}
              </p>
            </div>

            {project.highlights && project.highlights.length > 0 && (
              <div className="grid grid-cols-1 divide-y divide-[#11110f] border-b border-[#11110f] md:grid-cols-3 md:divide-x md:divide-y-0">
                {project.highlights.map((item, idx) => (
                  <div key={idx} className="px-6 py-8 text-center">
                    <p className="tabular text-[10px] font-semibold tracking-[0.18em] text-[#5b584f] uppercase">
                      Highlight 0{idx + 1}
                    </p>
                    <p className="mt-2.5 text-sm font-semibold leading-[1.45] text-[#11110f]">
                      {item}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="border-b border-[#11110f] px-6 py-10 sm:px-10">
              <p className="text-[10px] font-semibold tracking-[0.2em] text-[#5b584f] uppercase">
                Overview
              </p>
              <p className="mt-3 max-w-[65ch] text-[15.5px] leading-[1.7] text-[#11110f]">
                {project.description || project.summary}
              </p>
            </div>

            <div className="border-b border-[#11110f] px-6 py-10 sm:px-10">
              <p className="text-[10px] font-semibold tracking-[0.2em] text-[#5b584f] uppercase">
                Engineering Note
              </p>
              <p className="mt-3 max-w-[65ch] border-l-2 border-[#c98a29] pl-4 text-[15px] leading-[1.68] text-[#262520]">
                {project.note}
              </p>

              {(project.liveUrl || project.repoUrl) && (
                <div className="mt-7 flex flex-wrap gap-3">
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="ticket-btn"
                    >
                      <span>Live Site</span>
                      <ExternalLink size={14} strokeWidth={1.8} />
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
                      <ExternalLink size={14} strokeWidth={1.8} />
                    </a>
                  )}
                </div>
              )}

              {isAdmin && (
                <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[#11110f]/18 pt-6">
                  <span className="text-[10px] font-semibold tracking-[0.16em] text-[#5b584f] uppercase">
                    Admin Control
                  </span>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 border border-[#b91c1c]/45 px-3 py-1.5 text-xs font-medium text-[#b91c1c] hover:bg-[#b91c1c] hover:text-white"
                    >
                      <Trash2 size={13} strokeWidth={1.75} />
                      Delete Project
                    </button>
                  ) : (
                    <>
                      <span className="text-xs text-[#b91c1c]">
                        Delete permanently?
                      </span>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={handleDelete}
                        className="bg-[#b91c1c] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-60"
                      >
                        {deleting ? "Deleting..." : "Confirm"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="border border-[#11110f]/25 px-3 py-1.5 text-xs text-[#11110f]"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                  {deleteError && (
                    <span className="text-xs text-[#b91c1c]">{deleteError}</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Dark Horizontal Film-Strip Gallery (00:15) */}
      <section className="bg-[#070706] py-14 text-[#f3efe6] sm:py-20">
        <div className="mx-auto max-w-[1440px] px-5 pb-6 sm:px-8">
          <div className="flex items-baseline justify-between gap-4">
            <p className="text-xs font-medium tracking-[0.18em] text-[#c0bcb0] uppercase">
              Full Screen Gallery
            </p>
            <span className="tabular text-xs text-[#c0bcb0]">
              {String(shots.length).padStart(2, "0")} frames · Click any to zoom
            </span>
          </div>
        </div>

        <div className="no-scrollbar flex gap-5 overflow-x-auto px-5 pb-4 sm:px-8">
          {shots.map((shot, idx) => (
            <button
              key={`${shot.src}-${idx}`}
              type="button"
              onClick={() => {
                setLightboxIdx(idx);
                setZoomed(false);
              }}
              className="group flex w-[78vw] max-w-[440px] shrink-0 flex-col text-left sm:w-[42vw]"
            >
              <div className="aspect-[16/10] w-full overflow-hidden rounded-[14px] border border-[#f3efe6]/15 bg-[#141411]">
                <img
                  src={shot.src}
                  alt={shot.caption}
                  loading="lazy"
                  className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-3">
                <p className="truncate text-xs text-[#c0bcb0]">{shot.caption}</p>
                <span className="tabular shrink-0 text-[11px] text-[#e5a93e]">
                  {String(idx + 1).padStart(2, "0")}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 4. Next Project Teaser Card on Warm Cream (00:15 bottom) */}
      {nextProject && (
        <section className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 sm:py-24">
          <button
            type="button"
            onClick={() => navigateWithCut(`/projects/${nextProject.slug}`)}
            className="group relative block w-full overflow-hidden rounded-[20px] border border-[#11110f]/15 bg-[#11110f] text-left sm:rounded-[26px]"
          >
            <img
              src={nextProject.coverImage}
              alt=""
              className="h-[340px] w-full object-cover object-top opacity-65 transition-transform duration-500 group-hover:scale-[1.02] sm:h-[420px]"
              style={{ filter: "sepia(0.18) brightness(0.62)" }}
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0b0c0a]/45 p-8 text-center text-[#f3efe6]">
              <p className="text-xs font-medium tracking-[0.22em] text-[#e5a93e] uppercase">
                Next Project · {nextProject.number}
              </p>
              <h2 className="font-display siena-ruled-title mt-3 text-[clamp(2.8rem,7vw,5.4rem)] uppercase leading-[0.92]">
                {nextProject.title}
              </h2>
              <span className="mt-6 inline-flex items-center gap-2 border border-[#f3efe6]/70 px-5 py-2.5 text-xs font-medium tracking-[0.14em] uppercase transition-colors duration-150 group-hover:bg-[#f3efe6] group-hover:text-[#11110f]">
                Open Case Study
                <ArrowRight size={14} strokeWidth={1.8} />
              </span>
            </div>
          </button>
        </section>
      )}

      {/* Full-Resolution Zoomable Lightbox */}
      {activeLightbox && lightboxIdx !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full-resolution screenshot preview"
          className="fixed inset-0 z-[90] flex flex-col bg-[#070706] text-[#f3efe6]"
        >
          <div className="flex shrink-0 items-center justify-between border-b border-[#f3efe6]/18 px-5 py-3.5 sm:px-8">
            <span className="tabular truncate text-xs text-[#c0bcb0]">
              {project.title} — {activeLightbox.caption} ({lightboxIdx + 1}/
              {shots.length})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="inline-flex items-center gap-1.5 border border-[#f3efe6]/24 px-3 py-1.5 text-xs hover:bg-[#f3efe6] hover:text-[#11110f]"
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
                  setLightboxIdx(null);
                  setZoomed(false);
                }}
                aria-label="Close preview"
                className="inline-flex h-8 w-8 items-center justify-center border border-[#f3efe6]/24 hover:bg-[#f3efe6] hover:text-[#11110f]"
              >
                <X size={15} strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <div className="relative flex flex-1 items-start justify-center overflow-auto p-4 sm:p-8">
            <img
              src={activeLightbox.src}
              alt={activeLightbox.caption}
              onClick={() => setZoomed((z) => !z)}
              className={
                zoomed
                  ? "h-auto w-[1366px] max-w-none cursor-zoom-out"
                  : "max-h-full w-auto max-w-full cursor-zoom-in object-contain"
              }
            />
            {shots.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setLightboxIdx((i) =>
                      i === null ? null : (i - 1 + shots.length) % shots.length
                    );
                    setZoomed(false);
                  }}
                  aria-label="Previous screenshot"
                  className="fixed left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center border border-[#f3efe6]/25 bg-[#070706]/90 text-[#f3efe6] hover:bg-[#e5a93e] hover:text-[#11110f]"
                >
                  <ChevronLeft size={18} strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLightboxIdx((i) =>
                      i === null ? null : (i + 1) % shots.length
                    );
                    setZoomed(false);
                  }}
                  aria-label="Next screenshot"
                  className="fixed right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center border border-[#f3efe6]/25 bg-[#070706]/90 text-[#f3efe6] hover:bg-[#e5a93e] hover:text-[#11110f]"
                >
                  <ChevronRight size={18} strokeWidth={1.75} />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
