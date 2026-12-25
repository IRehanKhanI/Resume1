"use client";

import { useRef, type KeyboardEvent } from "react";
import { ArrowLeft, RotateCcw } from "lucide-react";
import type { FilterDiscipline } from "@/lib/types";
import { TransitionLink } from "./ScreenTransitionProvider";

const FILTERS: FilterDiscipline[] = ["All", "3D", "IoT", "Web", "Notes"];

interface FloatingNavProps {
  theme: "dark" | "light";
  activeRoute: "home" | "archive" | "work" | "about";
  filter?: FilterDiscipline;
  onFilterChange?: (next: FilterDiscipline) => void;
  visibleCount?: number;
  totalCount?: number;
  showReset?: boolean;
  onResetView?: () => void;
}

export default function FloatingNav({
  theme,
  activeRoute,
  filter = "All",
  onFilterChange,
  visibleCount,
  totalCount,
  showReset = false,
  onResetView,
}: FloatingNavProps) {
  const isDark = theme === "dark";
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleTabKeyDown = (
    e: KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    let nextIdx = -1;
    if (e.key === "ArrowRight") {
      nextIdx = (idx + 1) % FILTERS.length;
    } else if (e.key === "ArrowLeft") {
      nextIdx = (idx - 1 + FILTERS.length) % FILTERS.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = FILTERS.length - 1;
    }
    if (nextIdx === -1) return;
    e.preventDefault();
    const nextFilter = FILTERS[nextIdx];
    onFilterChange?.(nextFilter);
    tabRefs.current[nextIdx]?.focus();
  };

  if (activeRoute === "archive") {
    return (
      <header
        aria-label="Archive navigation"
        className="pointer-events-none fixed inset-x-0 top-0 z-[var(--z-nav)] px-4 pt-4 sm:px-6 sm:pt-5"
      >
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2.5 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:items-center">
          {/* Left home pill */}
          <div className="justify-self-start">
            <TransitionLink
              href="/"
              transitionLabel="Rehan Khan"
              className="floating-pill floating-pill-light pointer-events-auto"
            >
              Rehan Khan
            </TransitionLink>
          </div>

          {/* Center discipline filter capsule + compact live count (anchored dead-center on desktop) */}
          <div className="pointer-events-auto order-3 flex w-full justify-center sm:order-2 sm:w-auto sm:justify-self-center">
            <div className="tablist-scroller">
              <div
                role="tablist"
                aria-label="Filter projects by discipline"
                className="pill-cluster-light"
              >
                {FILTERS.map((item, idx) => {
                  const selected = filter === item;
                  return (
                    <button
                      key={item}
                      ref={(el) => {
                        tabRefs.current[idx] = el;
                      }}
                      type="button"
                      role="tab"
                      tabIndex={selected ? 0 : -1}
                      aria-selected={selected}
                      aria-controls="spatial-archive-panel"
                      onKeyDown={(e) => handleTabKeyDown(e, idx)}
                      onClick={() => onFilterChange?.(item)}
                      className="pill-segment-light"
                    >
                      {item}
                    </button>
                  );
                })}
                {typeof visibleCount === "number" &&
                  typeof totalCount === "number" && (
                    <span
                      aria-live="polite"
                      className="tabular inline-flex min-h-[34px] items-center border-l border-[var(--hairline)] pr-3 pl-3 text-[13px] font-medium text-[var(--ink-muted)]"
                    >
                      {filter === "All"
                        ? `${totalCount}`
                        : `${visibleCount} / ${totalCount}`}
                    </span>
                  )}
              </div>
            </div>
          </div>

          {/* Right controls: conditional Reset view + About pill */}
          <div className="pointer-events-auto order-2 flex items-center gap-2 sm:order-3 sm:justify-self-end">
            {showReset && onResetView && (
              <button
                type="button"
                onClick={onResetView}
                className="floating-pill floating-pill-light hidden md:inline-flex"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset view</span>
              </button>
            )}
            <TransitionLink
              href="/about"
              transitionLabel="About"
              className="floating-pill floating-pill-light"
            >
              About
            </TransitionLink>
          </div>
        </div>
      </header>
    );
  }

  if (activeRoute === "work") {
    return (
      <header
        aria-label="Case study navigation"
        className="pointer-events-none fixed inset-x-0 top-0 z-[var(--z-nav)] px-4 pt-4 sm:px-6 sm:pt-5"
      >
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3">
          <TransitionLink
            href="/archive"
            transitionLabel="Archive"
            className="floating-pill floating-pill-light pointer-events-auto"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to archive</span>
          </TransitionLink>

          <nav
            aria-label="Secondary pages"
            className="pill-cluster-light pointer-events-auto"
          >
            <TransitionLink
              href="/"
              transitionLabel="Rehan Khan"
              className="pill-segment-light"
            >
              Home
            </TransitionLink>
            <TransitionLink
              href="/about"
              transitionLabel="About"
              className="pill-segment-light"
            >
              About
            </TransitionLink>
          </nav>
        </div>
      </header>
    );
  }

  return (
    <header
      aria-label="Primary navigation"
      className="pointer-events-none fixed inset-x-0 top-0 z-[var(--z-nav)] px-5 pt-5 sm:px-8 sm:pt-6"
    >
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3">
        <TransitionLink
          href="/"
          transitionLabel="Rehan Khan"
          aria-current={activeRoute === "home" ? "page" : undefined}
          className={`floating-pill pointer-events-auto ${
            isDark ? "floating-pill-dark" : "floating-pill-light"
          }`}
        >
          Rehan Khan
        </TransitionLink>

        <nav
          aria-label="Screens"
          className={`pointer-events-auto ${
            isDark ? "pill-cluster-dark" : "pill-cluster-light"
          }`}
        >
          <TransitionLink
            href="/archive"
            transitionLabel="Archive"
            className={isDark ? "pill-segment-dark" : "pill-segment-light"}
          >
            Archive
          </TransitionLink>
          <TransitionLink
            href="/about"
            transitionLabel="About"
            data-active={activeRoute === "about" ? "true" : undefined}
            aria-current={activeRoute === "about" ? "page" : undefined}
            className={isDark ? "pill-segment-dark" : "pill-segment-light"}
          >
            About
          </TransitionLink>
        </nav>
      </div>
    </header>
  );
}
