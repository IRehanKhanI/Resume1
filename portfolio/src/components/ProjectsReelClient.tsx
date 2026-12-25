"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Globe,
  LayoutGrid,
  Menu,
  User,
  X,
} from "lucide-react";
import type { ProjectItem } from "@/lib/types";

interface ProjectsReelClientProps {
  initialProjects: ProjectItem[];
  isAdmin: boolean;
}

export default function ProjectsReelClient({
  initialProjects,
  isAdmin,
}: ProjectsReelClientProps) {
  const router = useRouter();
  const [projects] = useState<ProjectItem[]>(initialProjects);
  const [activeReelIdx, setActiveReelIdx] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [ticketFlash, setTicketFlash] = useState(false);

  // Transition states reproducing 00:02–00:03 (vertical motion-blur film rush) & 00:12 (grainy black cut)
  const [reelFlashKey, setReelFlashKey] = useState(0);
  const [showReelFlash, setShowReelFlash] = useState(false);
  const [exitingToDetail, setExitingToDetail] = useState(false);

  // Custom hollow circular "SCROLL" cursor badge (desktop pointer only)
  const cursorRef = useRef<HTMLDivElement>(null);
  const [cursorActive, setCursorActive] = useState(false);
  const [cursorHidden, setCursorHidden] = useState(false);

  const frameRefs = useRef<Array<HTMLElement | null>>([]);
  const mediaRefs = useRef<Array<HTMLImageElement | null>>([]);
  const innerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const prevIdxRef = useRef(0);

  // Prefetch all detail pages so Explore -> /projects/[slug] feels instantaneous
  useEffect(() => {
    projects.forEach((p) => router.prefetch(`/projects/${p.slug}`));
  }, [projects, router]);

  // Brief glowing film-strip vertical motion-blur shutter on initial mount (like 00:03!)
  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;
    setShowReelFlash(true);
    setReelFlashKey(1);
    const t = setTimeout(() => setShowReelFlash(false), 740);
    return () => clearTimeout(t);
  }, []);

  // Custom hollow "SCROLL" cursor follower with smooth lerp
  useEffect(() => {
    const canHover = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    ).matches;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (!canHover || prefersReduced) return;

    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let cx = mx;
    let cy = my;
    let raf = 0;

    const onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
      setCursorActive(true);
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest("button, a, nav");
      setCursorHidden(Boolean(interactive));
    };

    const onLeave = () => setCursorActive(false);

    const loop = () => {
      cx += (mx - cx) * 0.16;
      cy += (my - cy) * 0.16;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
      }
      raf = requestAnimationFrame(loop);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  // Continuous 35mm vertical filmstrip scroll parallax + active index tracking
  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId = 0;
    const updateFrames = () => {
      rafId = 0;
      const vh = window.innerHeight || 900;
      const center = vh / 2;

      let closestIdx = 0;
      let closestDist = Number.POSITIVE_INFINITY;

      frameRefs.current.forEach((frame, idx) => {
        if (!frame) return;
        const rect = frame.getBoundingClientRect();
        const frameCenter = rect.top + rect.height / 2;
        const dist = Math.abs(frameCenter - center);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = idx;
        }

        const norm = Math.max(-1.2, Math.min(1.2, (frameCenter - center) / vh));
        const absNorm = Math.abs(norm);
        const img = mediaRefs.current[idx];
        const inner = innerRefs.current[idx];

        if (!prefersReduced) {
          if (img) {
            const shiftY = norm * -12;
            const scale = 1.07 - Math.min(0.05, absNorm * 0.04);
            img.style.transform = `translate3d(0, ${shiftY}%, 0) scale(${scale})`;
          }
          if (inner) {
            const opacity = Math.max(0.42, 1 - absNorm * 0.6);
            inner.style.opacity = opacity.toFixed(3);
          }
        }
      });

      if (closestIdx < projects.length && closestIdx !== prevIdxRef.current) {
        prevIdxRef.current = closestIdx;
        setActiveReelIdx(closestIdx);
        setTicketFlash(true);
        setTimeout(() => setTicketFlash(false), 180);
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateFrames);
    };

    updateFrames();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [projects.length]);

  const activeReelProject = projects[activeReelIdx] ?? projects[0] ?? null;

  // Jump via ticket dropdown with brief Siena vertical motion-blur film-reel rush
  const jumpToProject = useCallback((idx: number) => {
    setPickerOpen(false);
    const el = frameRefs.current[idx];
    if (!el) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      el.scrollIntoView({ behavior: "auto", block: "center" });
      return;
    }
    setShowReelFlash(true);
    setReelFlashKey((k) => k + 1);
    setTimeout(() => {
      el.scrollIntoView({ behavior: "auto", block: "center" });
    }, 240);
    setTimeout(() => {
      setShowReelFlash(false);
    }, 720);
  }, []);

  // Explore click: grainy black shutter cut -> warm cream /projects/[slug] (00:11 -> 00:12 -> 00:13!)
  const openDetailPage = useCallback(
    (slug: string) => {
      if (exitingToDetail) return;
      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (prefersReduced) {
        router.push(`/projects/${slug}`);
        return;
      }
      setExitingToDetail(true);
      setTimeout(() => {
        router.push(`/projects/${slug}`);
      }, 280);
    },
    [exitingToDetail, router]
  );

  return (
    <div className="relative min-h-screen bg-[#070706] text-[#f3efe6]">
      {/* Hidden SVG filter producing real vertical-only cinema motion blur (00:03 frame) */}
      <svg className="sr-only" aria-hidden="true">
        <defs>
          <filter id="siena-vertical-blur">
            <feGaussianBlur in="SourceGraphic" stdDeviation="0 28" />
          </filter>
        </defs>
      </svg>

      {/* Motion-blurred vertical film-strip rush shutter (00:02–00:03) */}
      {showReelFlash && (
        <div
          key={`flash-${reelFlashKey}`}
          className="film-shutter-overlay pointer-events-none fixed inset-0 z-[75] overflow-hidden bg-[#070706]"
          aria-hidden="true"
        >
          <div className="film-shutter-strip mx-auto flex h-[220vh] max-w-[1440px] flex-col gap-6 px-4 py-4">
            {projects.concat(projects).slice(0, 4).map((p, i) => (
              <div
                key={`${p.id}-${i}`}
                className="relative h-[46vh] w-full shrink-0 overflow-hidden rounded-[22px] border border-[#f3efe6]/20"
              >
                <img
                  src={p.coverImage}
                  alt=""
                  className="h-full w-full object-cover object-top"
                  style={{
                    filter: "sepia(0.35) saturate(1.15) brightness(1.08) contrast(1.08)",
                  }}
                />
                <div className="absolute inset-0 bg-[#c98a29]/18" />
              </div>
            ))}
          </div>
          <div className="film-grain pointer-events-none absolute inset-0 opacity-[0.14]" />
        </div>
      )}

      {/* Grainy black shutter cut into /projects/[slug] (00:12) */}
      {exitingToDetail && (
        <div
          className="film-cut-to-black pointer-events-none fixed inset-0 z-[80] bg-[#070706]"
          aria-hidden="true"
        >
          <div className="film-grain absolute inset-0 opacity-[0.22]" />
        </div>
      )}

      {/* Subtle persistent 35mm film grain over the black reel border */}
      <div
        className="film-grain pointer-events-none fixed inset-0 z-10 opacity-[0.07]"
        aria-hidden="true"
      />

      {/* Custom hollow circular "SCROLL" cursor badge (desktop only, matches 00:00–00:11) */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className={`pointer-events-none fixed left-0 top-0 z-50 hidden h-20 w-20 flex-col items-center justify-center rounded-full border border-[#f3efe6]/65 text-[9px] font-medium tracking-[0.22em] text-[#f3efe6] uppercase transition-opacity duration-200 md:flex ${
          cursorActive && !cursorHidden && !menuOpen && !pickerOpen
            ? "opacity-90"
            : "opacity-0"
        }`}
      >
        <ChevronUp size={10} strokeWidth={1.75} className="mb-0.5 opacity-75" />
        <span>Scroll</span>
        <ChevronDown size={10} strokeWidth={1.75} className="mt-0.5 opacity-75" />
      </div>

      {/* Top-Left Brand Mark (matches Siena Film's bold white stacked logo) */}
      <div className="fixed top-5 left-5 z-40 sm:top-6 sm:left-7">
        <Link
          href="/archive"
          className="flex flex-col leading-none text-[#f3efe6] transition-opacity duration-150 hover:opacity-75"
        >
          <span className="font-display text-2xl tracking-[-0.015em] uppercase sm:text-[2rem]">
            Rehan
          </span>
          <span className="tabular mt-0.5 flex items-center gap-2 text-[9.5px] font-medium tracking-[0.26em] text-[#f3efe6]/75 uppercase">
            <span>Khan Portfolio</span>
            {activeReelProject && (
              <span className="text-[#e5a93e]">{activeReelProject.year}</span>
            )}
          </span>
        </Link>
      </div>

      {/* Top-Right Bone-Cream Perforated Ticket-Stub Switcher + Menu (exact Siena signature widget!) */}
      <div className="fixed top-4 right-4 z-40 flex items-start sm:top-5 sm:right-6">
        <div className="relative">
          <div className="ticket-surface flex bg-[#f3efe6] text-[#11110f]">
            {activeReelProject && (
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
                    src={activeReelProject.coverImage}
                    alt=""
                    className={`h-8 w-8 shrink-0 border border-[#11110f]/15 object-cover object-top transition-opacity duration-150 sm:h-9 sm:w-9 ${
                      ticketFlash ? "opacity-40" : "opacity-100"
                    }`}
                  />
                  <div className="hidden max-w-[152px] sm:block">
                    <p
                      className={`truncate text-[11px] font-bold tracking-[0.06em] uppercase leading-tight transition-opacity duration-150 ${
                        ticketFlash ? "opacity-40" : "opacity-100"
                      }`}
                    >
                      {activeReelProject.title}
                    </p>
                    <p className="tabular mt-0.5 text-[10px] text-[#5b584f]">
                      {activeReelProject.number} of{" "}
                      {String(projects.length).padStart(2, "0")}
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
                  <span className="truncate px-2.5 py-1">
                    {activeReelProject.category}
                  </span>
                  <span className="tabular px-2.5 py-1 text-center">
                    {activeReelProject.year}
                  </span>
                  <span className="tabular px-2.5 py-1 text-right">
                    SCR.{String(activeReelProject.screenshots.length).padStart(2, "0")}
                  </span>
                </div>
              </div>
            )}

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
              <p className="border-b border-[#11110f]/12 px-4 py-2 text-[10px] font-semibold tracking-[0.12em] text-[#5b584f] uppercase">
                Jump to project frame
              </p>
              <ul className="divide-y divide-[#11110f]/10">
                {projects.map((project, idx) => (
                  <li key={project.id}>
                    <button
                      type="button"
                      onClick={() => jumpToProject(idx)}
                      className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-[#e5dfd2] ${
                        idx === activeReelIdx ? "bg-[#e5dfd2]" : ""
                      }`}
                    >
                      <img
                        src={project.coverImage}
                        alt=""
                        className="h-9 w-12 shrink-0 border border-[#11110f]/15 object-cover object-top"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold uppercase tracking-[0.04em]">
                          {project.title}
                        </p>
                        <p className="tabular text-[11px] text-[#5b584f]">
                          {project.number} · {project.year} ·{" "}
                          {project.screenshots.length} screens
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

      {/* Navigation Drawer (fixed high-contrast ochre active index) */}
      {menuOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/65"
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
                aria-label="Close navigation menu"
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
                  className="flex items-center justify-between py-5 transition-opacity hover:opacity-75"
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
                  className="flex items-center justify-between py-5 transition-opacity hover:opacity-75"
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
                  className="flex items-center justify-between py-5 text-[#f3efe6]"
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
                  className="flex items-center justify-between py-5 transition-opacity hover:opacity-75"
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

      {/* Vertical 35mm Filmstrip Reel */}
      <main className="relative z-20 mx-auto max-w-[1440px] snap-y snap-proximity px-3 pt-20 pb-12 sm:px-5 sm:pt-24 sm:pb-16">
        <div className="flex flex-col gap-6 sm:gap-8">
          {projects.map((project, idx) => {
            const highlights =
              project.highlights && project.highlights.length > 0
                ? project.highlights
                : project.stack.slice(0, 3).map((s) => `Built with ${s}`);

            return (
              <article
                key={project.id}
                ref={(el) => {
                  frameRefs.current[idx] = el;
                }}
                className="snap-center"
              >
                <div
                  ref={(el) => {
                    innerRefs.current[idx] = el;
                  }}
                  className="relative h-[78svh] min-h-[540px] w-full overflow-hidden rounded-[18px] border border-[#f3efe6]/14 bg-[#141310] transition-opacity duration-200 sm:h-[82svh] sm:rounded-[24px]"
                >
                  {/* Warm-graded parallax project frame */}
                  <img
                    ref={(el) => {
                      mediaRefs.current[idx] = el;
                    }}
                    src={project.coverImage}
                    alt={`${project.title} preview frame`}
                    className="absolute inset-0 h-full w-full object-cover object-top will-change-transform"
                    style={{
                      transform: "translate3d(0, 0, 0) scale(1.06)",
                      filter: "sepia(0.18) contrast(1.05) brightness(0.72)",
                    }}
                  />

                  {/* Rich dark cinematic vignette scrim (warm celluloid charcoal) */}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(90deg, rgba(10,10,8,0.88) 0%, rgba(10,10,8,0.52) 48%, rgba(10,10,8,0.78) 100%), linear-gradient(to top, rgba(10,10,8,0.92) 0%, rgba(10,10,8,0.22) 55%, rgba(10,10,8,0.52) 100%)",
                    }}
                    aria-hidden="true"
                  />

                  {/* 3-zone Siena Editorial Film Frame Layout */}
                  <div className="relative z-10 flex h-full flex-col justify-between p-6 sm:p-10 lg:p-12">
                    {/* Top row: minimal wreath/index stamp on left */}
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex flex-col items-start">
                        <span className="tabular text-xl font-medium leading-none tracking-[0.04em] text-[#f3efe6] sm:text-2xl">
                          {project.year}
                        </span>
                        <span className="mt-1.5 text-[10px] font-medium tracking-[0.18em] text-[#e5a93e] uppercase">
                          Project {project.number} · {project.category}
                        </span>
                        <div className="mt-2 inline-flex items-center gap-2 border border-[#f3efe6]/30 px-2.5 py-1 text-[9.5px] font-medium tracking-[0.14em] text-[#f3efe6]/90 uppercase">
                          <span className="tabular">
                            {String(project.screenshots.length).padStart(2, "0")}{" "}
                            Screens Archived
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Middle/Bottom row: left title + ruled table, right editorial highlights + Explore ticket */}
                    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
                      {/* Left Column: Title with horizontal slash accents + ruled spec table */}
                      <div className="lg:col-span-7">
                        <p className="text-[11px] font-medium tracking-[0.22em] text-[#c0bcb0] uppercase">
                          {project.category}
                        </p>
                        <h1 className="font-display siena-ruled-title mt-2 text-[clamp(2.8rem,7vw,6rem)] uppercase leading-[0.9] tracking-[-0.015em] text-[#f3efe6]">
                          {project.title}
                        </h1>

                        <dl className="mt-7 max-w-lg border-t border-[#f3efe6]/42 text-[11px] tracking-[0.14em] uppercase">
                          <div className="grid grid-cols-[110px_1fr] gap-4 border-b border-[#f3efe6]/42 py-2.5">
                            <dt className="text-[#c0bcb0]">Stack</dt>
                            <dd className="truncate font-semibold text-[#f3efe6]">
                              {project.stack.slice(0, 4).join(" · ")}
                            </dd>
                          </div>
                          <div className="grid grid-cols-[110px_1fr] gap-4 border-b border-[#f3efe6]/42 py-2.5">
                            <dt className="text-[#c0bcb0]">Year</dt>
                            <dd className="tabular font-semibold text-[#f3efe6]">
                              {project.year}
                            </dd>
                          </div>
                          <div className="grid grid-cols-[110px_1fr] gap-4 border-b border-[#f3efe6]/42 py-2.5">
                            <dt className="text-[#c0bcb0]">Category</dt>
                            <dd className="font-semibold text-[#f3efe6]">
                              {project.category}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      {/* Right Column: Real project highlights + perforated EXPLORE -> button */}
                      <div className="flex flex-col items-start gap-6 lg:col-span-5 lg:items-end lg:text-right">
                        <ul className="hidden max-w-xs space-y-4 lg:block">
                          {highlights.slice(0, 3).map((item, hIdx) => (
                            <li key={hIdx} className="space-y-1">
                              <span
                                className="inline-block text-[10px] tracking-[0.25em] text-[#e5a93e]"
                                aria-hidden="true"
                              >
                                ◆ ◆ ◆
                              </span>
                              <p className="text-[11px] font-semibold tracking-[0.12em] text-[#f3efe6]/92 uppercase leading-snug">
                                {item}
                              </p>
                            </li>
                          ))}
                        </ul>

                        <button
                          type="button"
                          onClick={() => openDetailPage(project.slug)}
                          className="ticket-explore-btn"
                        >
                          <span className="px-7 py-3.5">Explore</span>
                          <span
                            className="w-px self-stretch border-l border-dashed border-current opacity-50"
                            aria-hidden="true"
                          />
                          <span className="inline-flex items-center justify-center px-4 py-3.5">
                            <ArrowRight size={15} strokeWidth={1.8} />
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}

          {/* Final reel cap frame leading to Screen 4 (/about) */}
          <section className="snap-center rounded-[18px] border border-[#f3efe6]/14 bg-[#141310] px-6 py-20 text-center sm:rounded-[24px] sm:py-28">
            <p className="text-xs font-medium tracking-[0.18em] text-[#e5a93e] uppercase">
              End of Reel — Next Screen
            </p>
            <h2 className="font-display mt-3 text-[clamp(2.4rem,6vw,4.8rem)] leading-[0.95] tracking-[-0.02em] text-[#f3efe6]">
              About, Stack &amp; <span className="italic">Contact</span>
            </h2>
            <p className="mx-auto mt-4 max-w-[48ch] text-sm leading-[1.65] text-[#c0bcb0]">
              Explore Rehan Khan&apos;s background, core engineering stack, and
              direct contact links.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 bg-[#f3efe6] px-6 py-3.5 text-xs font-semibold tracking-[0.12em] text-[#11110f] uppercase transition-colors duration-150 hover:bg-[#e5a93e]"
              >
                <span>Continue to About</span>
                <ArrowRight size={14} strokeWidth={1.9} />
              </Link>
              <Link
                href="/archive"
                className="border border-[#f3efe6]/30 px-6 py-3.5 text-xs font-medium tracking-[0.12em] text-[#f3efe6] uppercase transition-colors duration-150 hover:bg-[#f3efe6] hover:text-[#11110f]"
              >
                Back to Contact Sheet
              </Link>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
