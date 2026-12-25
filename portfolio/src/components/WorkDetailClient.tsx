"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Maximize2,
  X,
} from "lucide-react";
import type { ProjectRecord } from "@/lib/types";
import FloatingNav from "./FloatingNav";
import { TransitionLink, useScreenTransition } from "./ScreenTransitionProvider";

interface WorkDetailClientProps {
  project: ProjectRecord;
  prevProject: { slug: string; title: string; year: string };
  nextProject: { slug: string; title: string; year: string };
  indexLabel: string;
}

export default function WorkDetailClient({
  project,
  prevProject,
  nextProject,
  indexLabel,
}: WorkDetailClientProps) {
  const { prefetch } = useScreenTransition();
  const lightboxRef = useRef<HTMLDialogElement>(null);
  const [lightboxIdx, setLightboxIdx] = useState(0);

  useEffect(() => {
    prefetch("/archive");
    prefetch(`/work/${prevProject.slug}`);
    prefetch(`/work/${nextProject.slug}`);
  }, [prefetch, prevProject.slug, nextProject.slug]);

  useEffect(() => {
    const dialog = lightboxRef.current;
    if (!dialog) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  const heroImage = project.images[0];
  const secondaryImages = project.images.slice(1);
  const activeLightboxImage = project.images[lightboxIdx] ?? heroImage;

  const openLightbox = (idx: number) => {
    setLightboxIdx(idx);
    if (lightboxRef.current && !lightboxRef.current.open) {
      lightboxRef.current.showModal();
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[var(--paper)] text-[var(--olive-ink)]">
      <FloatingNav theme="light" activeRoute="work" />

      <main id="main-content">
        {/* Band 1: Warm paper opening band with Jeton-inspired flat chips & hero film-gate plate */}
        <section className="bg-[var(--paper)] px-5 pt-28 pb-16 sm:px-10 sm:pt-32 sm:pb-24">
          <div className="mx-auto max-w-[1320px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex min-h-[30px] items-center rounded-full bg-[var(--olive-ink)] px-3.5 text-[13px] font-medium text-[var(--accent-lime)]">
                {project.kind === "note" ? "Field note" : project.disciplines[0]}
              </span>
              {project.disciplines
                .slice(project.kind === "note" ? 0 : 1)
                .map((d) => (
                  <span
                    key={d}
                    className="inline-flex min-h-[30px] items-center rounded-full border border-[var(--hairline-strong)] bg-[var(--paper-soft)] px-3.5 text-[13px] font-medium text-[var(--olive-ink)]"
                  >
                    {d}
                  </span>
                ))}
              <span className="tabular inline-flex min-h-[30px] items-center rounded-full bg-[var(--plate-bg)] px-3.5 text-[13px] font-medium text-[var(--olive-ink)]">
                {project.year}
              </span>
              <span className="inline-flex min-h-[30px] items-center rounded-full border border-[var(--hairline)] px-3.5 text-[13px] text-[var(--ink-muted)]">
                {project.role}
              </span>
              <span className="tabular ml-auto text-[13px] font-medium text-[var(--ink-muted)]">
                {indexLabel}
              </span>
            </div>

            <h1 className="font-display mt-6 max-w-[18ch] text-[clamp(2.85rem,7vw,5.75rem)] leading-[0.94] tracking-[-0.025em] text-[var(--olive-ink)]">
              {project.title}
            </h1>

            <p className="mt-6 max-w-[60ch] text-lg leading-[1.6] text-[var(--ink-muted)] sm:text-xl">
              {project.summary}
            </p>

            {/* Primary rounded film-gate landing frame sized cleanly to image ratio (Gecko-safe) */}
            <figure
              className="mx-auto mt-10 sm:mt-14"
              style={{
                width: `min(100%, calc(68dvh * ${(heroImage.width / heroImage.height).toFixed(4)}))`,
              }}
            >
              <div
                data-hero-plate="true"
                className="relative w-full overflow-hidden rounded-[12px] border border-[var(--hairline)] bg-[var(--plate-bg)]"
                style={{
                  aspectRatio: `${heroImage.width} / ${heroImage.height}`,
                }}
              >
                <img
                  src={heroImage.src}
                  alt={heroImage.alt}
                  width={heroImage.width}
                  height={heroImage.height}
                  className="block h-full w-full bg-[var(--plate-bg)] object-cover object-top"
                />
                <button
                  type="button"
                  onClick={() => openLightbox(0)}
                  aria-label="Expand hero plate fullscreen"
                  className="floating-pill floating-pill-light absolute right-3 bottom-3 min-h-[38px] px-3.5 text-[13px]"
                >
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Expand</span>
                </button>
              </div>
              <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-2 text-sm text-[var(--ink-muted)]">
                <span>
                  {heroImage.caption.replace(/^Placeholder plate:\s*/i, "")}
                </span>
                {heroImage.isPlaceholder && (
                  <span className="shrink-0 text-[13px] font-medium text-[var(--olive-ink)]">
                    Placeholder plate
                  </span>
                )}
              </figcaption>
            </figure>

            {/* Multi-plate visual gallery strip (real captures when available) */}
            {secondaryImages.length > 0 && (
              <div
                aria-label="Additional project plates"
                className="mt-14 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3"
              >
                {secondaryImages.map((img, idx) => (
                  <figure key={img.src} className="min-w-0">
                    <button
                      type="button"
                      onClick={() => openLightbox(idx + 1)}
                      className="spatial-plate-btn group"
                    >
                      <div className="overflow-hidden rounded-[10px] border border-[var(--hairline)] bg-[var(--plate-bg)] transition-colors duration-150 group-hover:border-[var(--olive-ink)]">
                        <img
                          src={img.src}
                          alt={img.alt}
                          width={img.width}
                          height={img.height}
                          loading="lazy"
                          className="aspect-[4/3] w-full object-cover object-top"
                        />
                      </div>
                      <figcaption className="mt-2.5 flex items-baseline justify-between gap-3 text-sm text-[var(--ink-muted)]">
                        <span className="leading-[1.45] whitespace-normal group-hover:text-[var(--olive-ink)]">
                          {img.caption}
                        </span>
                        {img.isPlaceholder && (
                          <span className="shrink-0 text-[12px] font-medium text-[var(--olive-ink)]">
                            Placeholder
                          </span>
                        )}
                      </figcaption>
                    </button>
                  </figure>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Band 2: Deep olive-charcoal color-blocked deep dive */}
        <section className="dark-surface bg-[var(--olive-ink)] px-5 py-20 text-[var(--bone)] sm:px-10 sm:py-28">
          <div className="mx-auto max-w-[1320px]">
            <div className="grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-16">
              <div>
                <h2 className="font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.02] tracking-[-0.02em] text-[var(--accent-lime)]">
                  The problem
                </h2>
                <p className="mt-4 max-w-[58ch] text-base leading-[1.7] text-[var(--bone-muted)] sm:text-[17px]">
                  {project.problem}
                </p>
              </div>
              <div>
                <h2 className="font-display text-[clamp(2rem,3.6vw,3rem)] leading-[1.02] tracking-[-0.02em] text-[var(--bone)]">
                  What I built
                </h2>
                <p className="mt-4 max-w-[58ch] text-base leading-[1.7] text-[var(--bone-muted)] sm:text-[17px]">
                  {project.solution}
                </p>
              </div>
            </div>

            {project.wiringDiagram && (
              <div className="mt-16 border-t border-[var(--hairline-dark)] pt-12">
                <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.05] text-[var(--accent-lime)]">
                  Wiring schematic
                </h2>
                <pre className="font-schematic mt-5 overflow-x-auto rounded-[10px] border border-[var(--hairline-dark-strong)] bg-[var(--olive-surface)] p-5 text-[13px] leading-[1.6] text-[var(--bone)] sm:p-7 sm:text-sm">
                  {project.wiringDiagram}
                </pre>
              </div>
            )}

            {project.architecture.length > 0 && (
              <div className="mt-16 border-t border-[var(--hairline-dark)] pt-12">
                <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.05] text-[var(--bone)]">
                  Architecture and technical choices
                </h2>
                <ul className="mt-6 divide-y divide-[var(--hairline-dark)]">
                  {project.architecture.map((item, idx) => (
                    <li
                      key={item}
                      className="flex flex-col gap-2 py-5 sm:flex-row sm:items-baseline sm:gap-8"
                    >
                      <span className="tabular shrink-0 text-sm font-medium text-[var(--accent-lime)]">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="max-w-[68ch] text-base leading-[1.65] text-[var(--bone-muted)]">
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* Band 3: Soft stone field notes & stack */}
        <section className="bg-[var(--plate-bg)] px-5 py-20 text-[var(--olive-ink)] sm:px-10 sm:py-24">
          <div
            className={`mx-auto grid max-w-[1320px] grid-cols-1 gap-14 ${
              project.fieldNotes.length > 0
                ? "lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]"
                : ""
            }`}
          >
            {project.fieldNotes.length > 0 && (
              <div>
                <h2 className="font-display text-[clamp(2rem,3.4vw,2.85rem)] leading-[1.02] tracking-[-0.02em] text-[var(--olive-ink)]">
                  Field notes
                </h2>
                <ul className="mt-6 space-y-4">
                  {project.fieldNotes.map((note) => (
                    <li
                      key={note}
                      className="max-w-[60ch] border-l-2 border-[var(--olive-ink)] pl-5 text-base leading-[1.65] text-[var(--ink-muted)]"
                    >
                      {note}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <h2 className="font-display text-[clamp(2rem,3.4vw,2.85rem)] leading-[1.02] tracking-[-0.02em] text-[var(--olive-ink)]">
                Stack and tools
              </h2>
              <ul className="mt-6 flex flex-wrap gap-2">
                {project.stack.map((item) => (
                  <li
                    key={item}
                    className="rounded-full border border-[var(--hairline-strong)] bg-[var(--paper-soft)] px-4 py-1.5 text-sm font-medium text-[var(--olive-ink)]"
                  >
                    {item}
                  </li>
                ))}
              </ul>

              {(project.liveUrl || project.repoUrl || project.modelUrl) && (
                <div className="mt-10 flex flex-wrap gap-3">
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ticket-cta ticket-cta-dark"
                    >
                      <span className="ticket-cta-face">
                        <span>Open live demo</span>
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </a>
                  )}
                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-quiet min-h-[48px] bg-[var(--paper-soft)] px-5"
                    >
                      <span>View repository</span>
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                  {project.modelUrl && (
                    <a
                      href={project.modelUrl}
                      download
                      className="btn-quiet min-h-[48px] bg-[var(--paper-soft)] px-5"
                    >
                      <span>Download 3D model</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Band 4: Full-width Prev / Next editorial bridge */}
        <nav
          aria-label="Adjacent case studies"
          className="dark-surface grid grid-cols-1 border-t border-[var(--hairline-dark)] bg-[var(--olive-ink)] text-[var(--bone)] md:grid-cols-2"
        >
          <TransitionLink
            href={`/work/${prevProject.slug}`}
            transitionLabel={prevProject.title}
            className="group flex min-h-[180px] flex-col justify-between border-b border-[var(--hairline-dark)] px-6 py-10 transition-colors duration-150 hover:bg-[var(--olive-surface)] sm:px-10 md:border-r md:border-b-0"
          >
            <span className="inline-flex items-center gap-2 text-sm text-[var(--bone-muted)] group-hover:text-[var(--accent-lime)]">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
              <span className="tabular ml-auto">{prevProject.year}</span>
            </span>
            <span className="font-display mt-6 text-[clamp(1.9rem,3.4vw,2.75rem)] leading-[1.02] tracking-[-0.02em] text-[var(--bone)] group-hover:text-[var(--accent-lime)]">
              {prevProject.title}
            </span>
          </TransitionLink>

          <TransitionLink
            href={`/work/${nextProject.slug}`}
            transitionLabel={nextProject.title}
            className="group flex min-h-[180px] flex-col justify-between px-6 py-10 text-left transition-colors duration-150 hover:bg-[var(--olive-surface)] sm:px-10 md:items-end md:text-right"
          >
            <span className="inline-flex w-full items-center gap-2 text-sm text-[var(--bone-muted)] group-hover:text-[var(--accent-lime)] md:justify-end">
              <span className="tabular mr-auto md:mr-0">{nextProject.year}</span>
              <span>Next</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display mt-6 text-[clamp(1.9rem,3.4vw,2.75rem)] leading-[1.02] tracking-[-0.02em] text-[var(--bone)] group-hover:text-[var(--accent-lime)]">
              {nextProject.title}
            </span>
          </TransitionLink>
        </nav>
      </main>

      {/* Native fullscreen image zoom lightbox (only for enlarging plates) */}
      <dialog
        ref={lightboxRef}
        aria-label={activeLightboxImage.alt}
        onClose={(e) => {
          e.currentTarget.returnValue = "";
        }}
        className="lightbox-dialog"
      >
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-[var(--bone-muted)]">
            {activeLightboxImage.caption}
          </p>
          <button
            type="button"
            onClick={() => lightboxRef.current?.close()}
            className="dark-control-btn shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Close</span>
          </button>
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <img
            src={activeLightboxImage.src}
            alt={activeLightboxImage.alt}
            width={activeLightboxImage.width}
            height={activeLightboxImage.height}
            className="max-h-[80dvh] w-auto rounded-[8px] object-contain"
          />
        </div>
      </dialog>
    </div>
  );
}
