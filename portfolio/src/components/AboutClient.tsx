"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check, Copy, ExternalLink } from "lucide-react";
import type { Discipline, SiteProfile } from "@/lib/types";
import FloatingNav from "./FloatingNav";
import { TransitionLink, useScreenTransition } from "./ScreenTransitionProvider";

interface AboutClientProps {
  profile: SiteProfile;
  disciplineCounts: Record<Discipline, number>;
  totalCount: number;
}

export default function AboutClient({
  profile,
  disciplineCounts,
  totalCount,
}: AboutClientProps) {
  const { prefetch } = useScreenTransition();
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">(
    "idle"
  );

  useEffect(() => {
    prefetch("/");
    prefetch("/archive");
  }, [prefetch]);

  const copyEmail = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(profile.email);
        setCopyStatus("copied");
        return;
      }
    } catch {
      // Fall through to execCommand fallback
    }

    try {
      const textarea = document.createElement("textarea");
      textarea.value = profile.email;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopyStatus(ok ? "copied" : "failed");
    } catch {
      setCopyStatus("failed");
    }
  };

  return (
    <div className="dark-surface relative min-h-[100svh] overflow-x-clip bg-[var(--stage-deep)] text-[var(--bone)]">
      <div className="studio-backdrop" aria-hidden="true" />
      <div className="studio-floor-grid" aria-hidden="true" />
      <div className="studio-grain" aria-hidden="true" />
      <FloatingNav theme="dark" activeRoute="about" />

      <main
        id="main-content"
        className="relative z-10 mx-auto max-w-[1320px] px-5 pt-32 pb-24 sm:px-10 sm:pt-36"
      >
        <section aria-labelledby="about-heading">
          <h1
            id="about-heading"
            className="font-display tracking-[-0.025em]"
          >
            <span className="block text-[clamp(3rem,7.2vw,5.75rem)] leading-[0.94] text-[var(--bone)]">
              {profile.name}
            </span>
            <span className="mt-1 block text-[clamp(2.4rem,5.4vw,4.2rem)] leading-[0.96] text-[var(--accent-lime)]">
              Software, sensors, 3D.
            </span>
          </h1>

          <p className="mt-8 max-w-[58ch] text-lg leading-[1.68] text-[var(--bone-muted)] sm:text-xl">
            {profile.bio}
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={copyEmail}
              className="ticket-cta"
            >
              <span className="ticket-cta-face">
                {copyStatus === "copied" ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Email copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Copy email</span>
                  </>
                )}
              </span>
            </button>

            <a
              href={`mailto:${profile.email}`}
              className="text-base font-medium text-[var(--bone)] underline decoration-[var(--hairline-dark-strong)] underline-offset-4 transition-colors duration-150 hover:text-[var(--accent-lime)] hover:decoration-[var(--accent-lime)]"
            >
              {profile.email}
            </a>
          </div>

          <p
            aria-live="polite"
            className="mt-3 min-h-[22px] text-sm text-[var(--bone-muted)]"
          >
            {copyStatus === "copied"
              ? `${profile.email} is now on your clipboard.`
              : copyStatus === "failed"
              ? `Could not copy automatically. Select ${profile.email} above.`
              : ""}
          </p>
        </section>

        {/* Social & contact links */}
        <section
          aria-labelledby="links-heading"
          className="mt-16 border-t border-[var(--hairline-dark)] pt-12"
        >
          <h2
            id="links-heading"
            className="font-display text-[clamp(1.85rem,3.2vw,2.6rem)] leading-[1.04] text-[var(--bone)]"
          >
            Elsewhere
          </h2>

          <div className="mt-6 divide-y divide-[var(--hairline-dark)] border-b border-[var(--hairline-dark)]">
            <a
              href={profile.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-h-[60px] items-center justify-between gap-4 py-4 text-[var(--bone)] transition-colors duration-150 hover:text-[var(--accent-lime)]"
            >
              <span className="text-lg font-medium">GitHub</span>
              <span className="flex min-w-0 items-center gap-2.5 text-sm text-[var(--bone-muted)] group-hover:text-[var(--accent-lime)]">
                <span className="truncate">github.com/IRehanKhanI</span>
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              </span>
            </a>
            <a
              href={profile.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-h-[60px] items-center justify-between gap-4 py-4 text-[var(--bone)] transition-colors duration-150 hover:text-[var(--accent-lime)]"
            >
              <span className="text-lg font-medium">LinkedIn</span>
              <span className="flex min-w-0 items-center gap-2.5 text-sm text-[var(--bone-muted)] group-hover:text-[var(--accent-lime)]">
                <span className="truncate">linkedin.com/in/irehankhani</span>
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
              </span>
            </a>
          </div>
        </section>

        {/* Discipline index routing straight into filtered spatial contact sheet */}
        <section
          aria-labelledby="disciplines-heading"
          className="mt-20 border-t border-[var(--hairline-dark)] pt-12"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2
              id="disciplines-heading"
              className="font-display text-[clamp(1.85rem,3.2vw,2.6rem)] leading-[1.04] text-[var(--bone)]"
            >
              Jump by discipline
            </h2>
            <TransitionLink
              href="/archive"
              transitionLabel="Archive"
              filterOverride="All"
              className="tabular inline-flex items-center gap-2 text-sm font-medium text-[var(--accent-lime)] underline decoration-[var(--hairline-dark-strong)] underline-offset-4 hover:decoration-[var(--accent-lime)]"
            >
              <span>View all {totalCount}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </TransitionLink>
          </div>

          <div className="mt-6 divide-y divide-[var(--hairline-dark)] border-b border-[var(--hairline-dark)]">
            {profile.focusAreas.map((area) => (
              <TransitionLink
                key={area.discipline}
                href={`/archive?filter=${encodeURIComponent(area.discipline)}`}
                transitionLabel={area.discipline}
                filterOverride={area.discipline}
                className="group grid min-h-[84px] grid-cols-1 gap-2 py-6 transition-colors duration-150 sm:grid-cols-[220px_minmax(0,1fr)_auto] sm:items-center sm:gap-8"
              >
                <span className="font-display text-[clamp(1.6rem,2.6vw,2.1rem)] leading-[1.05] text-[var(--bone)] group-hover:text-[var(--accent-lime)]">
                  {area.title}
                </span>
                <span className="max-w-[56ch] text-sm leading-[1.6] text-[var(--bone-muted)] sm:text-base">
                  {area.detail}
                </span>
                <span className="inline-flex items-center gap-3 text-sm font-medium text-[var(--bone-muted)] group-hover:text-[var(--accent-lime)]">
                  <span className="tabular">
                    {disciplineCounts[area.discipline]}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </TransitionLink>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
