"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy } from "lucide-react";
import SiteHeader from "./SiteHeader";
import TopographicAbout from "./TopographicAbout";

interface AboutScreenClientProps {
  projectCount: number;
  isAdmin: boolean;
}

const CONTACT_EMAIL = "rehanmodkhn@gmail.com";

export default function AboutScreenClient({
  projectCount,
  isAdmin,
}: AboutScreenClientProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--paper)] text-[var(--ink)]">
      <SiteHeader projectCount={projectCount} isAdmin={isAdmin} />

      <main className="flex-1">
        <TopographicAbout />

        <footer
          id="contact"
          className="border-t border-[var(--hairline)] bg-[var(--paper)]"
        >
          <div className="mx-auto max-w-[1440px] px-5 pt-20 pb-12 sm:px-8 lg:px-12 lg:pt-24">
            <div className="grid grid-cols-1 gap-10 border-b border-[var(--hairline)] pb-16 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-8">
                <p className="text-xs font-medium tracking-[0.14em] text-[var(--ink-muted)] uppercase">
                  Contact
                </p>
                <h2 className="font-display mt-3 text-[clamp(2.8rem,7vw,5.8rem)] leading-[0.94] tracking-[-0.025em] text-[var(--ink)]">
                  Let&apos;s build something{" "}
                  <span className="italic">lasting.</span>
                </h2>
                <p className="mt-5 max-w-[54ch] text-[15.5px] leading-[1.68] text-[var(--ink-muted)]">
                  I&apos;m currently open to new opportunities. My inbox is
                  always open — feel free to reach out about roles, freelance
                  builds, or collaborations.
                </p>
              </div>

              <div className="flex flex-col items-start gap-4 lg:col-span-4 lg:items-end">
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="editorial-link text-xl font-medium tracking-[-0.015em] text-[var(--ink)] sm:text-2xl"
                >
                  {CONTACT_EMAIL}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-2 border border-[var(--hairline)] px-3.5 py-2 text-xs font-medium tracking-[0.04em] text-[var(--ink)] uppercase transition-colors duration-150 hover:bg-[var(--ink)] hover:text-[var(--paper)]"
                >
                  {copied ? (
                    <>
                      <Check size={13} strokeWidth={2} /> Copied to clipboard
                    </>
                  ) : (
                    <>
                      <Copy size={13} strokeWidth={1.75} /> Copy email
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-5 pt-8 text-xs text-[var(--ink-muted)] sm:flex-row sm:items-center sm:justify-between">
              <p className="tabular">© 2026 Rehan Khan. All rights reserved.</p>
              <div className="flex flex-wrap items-center gap-6">
                <Link href="/" className="transition-colors hover:text-[var(--ink)]">
                  3D Welcome World
                </Link>
                <Link
                  href="/archive"
                  className="transition-colors hover:text-[var(--ink)]"
                >
                  Archive
                </Link>
                <Link
                  href="/projects"
                  className="transition-colors hover:text-[var(--ink)]"
                >
                  Projects Reel
                </Link>
                <a
                  href="https://www.linkedin.com/in/irehankhani/"
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors hover:text-[var(--ink)]"
                >
                  LinkedIn
                </a>
                <a
                  href="https://github.com/IRehanKhanI/"
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors hover:text-[var(--ink)]"
                >
                  GitHub
                </a>
                <Link
                  href="/admin"
                  className="transition-colors hover:text-[#8a5a12]"
                >
                  {isAdmin ? "Admin Console (Signed in)" : "Admin"}
                </Link>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
