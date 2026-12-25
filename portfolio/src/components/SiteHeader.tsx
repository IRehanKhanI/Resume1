"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe, Menu, X } from "lucide-react";

interface SiteHeaderProps {
  projectCount: number;
  isAdmin: boolean;
}

const NAV_ITEMS = [
  { href: "/archive", label: "Archive", num: "02" },
  { href: "/projects", label: "Projects", num: "03" },
  { href: "/about", label: "About", num: "04" },
];

export default function SiteHeader({ projectCount, isAdmin }: SiteHeaderProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 h-16 shrink-0 border-b border-[var(--hairline)] bg-[var(--paper)]">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-10">
        <div className="flex items-center gap-3.5">
          <Link
            href="/"
            title="Back to 3D Welcome Globe"
            aria-label="Back to 3D Welcome Globe"
            className="inline-flex h-9 w-9 items-center justify-center border border-[var(--hairline)] bg-[var(--paper-soft)] text-[var(--ink)] transition-colors duration-150 hover:border-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--paper)]"
          >
            <Globe size={15} strokeWidth={1.75} />
          </Link>
          <Link
            href="/archive"
            className="flex items-baseline gap-2 text-[var(--ink)]"
          >
            <span className="text-[15px] font-semibold tracking-[-0.015em]">
              Rehan Khan
            </span>
            <span className="tabular hidden text-xs text-[var(--ink-muted)] sm:inline">
              / {String(projectCount).padStart(2, "0")} Projects
            </span>
          </Link>
        </div>

        <nav
          className="hidden items-center gap-7 md:flex"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative py-1.5 text-[13px] font-medium tracking-[0.01em] transition-colors duration-150 ${
                  active
                    ? "text-[var(--ink)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                <span className="tabular mr-1.5 text-[11px] opacity-60">
                  {item.num}
                </span>
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-[1px] h-[2px] bg-[var(--accent)] transition-opacity duration-150 ${
                    active ? "opacity-100" : "opacity-0"
                  }`}
                />
              </Link>
            );
          })}
          <Link
            href="/about#contact"
            className="py-1.5 text-[13px] font-medium tracking-[0.01em] text-[var(--ink-muted)] transition-colors duration-150 hover:text-[var(--ink)]"
          >
            Contact
          </Link>
          <Link
            href="/admin"
            className={`tabular border px-3 py-1.5 text-xs font-medium tracking-[0.04em] uppercase transition-colors duration-150 ${
              isAdmin
                ? "border-[var(--accent)] bg-[var(--accent)] text-[#11110f] hover:bg-[var(--accent-hover)] hover:text-[#f3efe6]"
                : "border-[var(--hairline)] text-[var(--ink-muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
            }`}
          >
            {isAdmin ? "Admin Active" : "Admin"}
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center border border-[var(--hairline)] text-[var(--ink)] md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          {menuOpen ? (
            <X size={19} strokeWidth={1.75} />
          ) : (
            <Menu size={19} strokeWidth={1.75} />
          )}
        </button>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav"
          className="absolute inset-x-0 top-16 border-b border-[var(--ink)]/20 bg-[var(--paper)] px-5 py-4 md:hidden"
          aria-label="Mobile navigation"
        >
          <ul className="flex flex-col divide-y divide-[var(--hairline)]">
            <li>
              <Link
                href="/"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[48px] items-center justify-between text-base font-medium text-[var(--ink)]"
              >
                <span className="inline-flex items-center gap-2">
                  <Globe size={16} strokeWidth={1.75} />
                  3D Welcome World
                </span>
                <span className="tabular text-xs text-[var(--ink-muted)]">01</span>
              </Link>
            </li>
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={`flex min-h-[48px] items-center justify-between text-base font-medium ${
                      active ? "text-[#8a5a12]" : "text-[var(--ink)]"
                    }`}
                  >
                    <span>{item.label}</span>
                    <span className="tabular text-xs opacity-60">{item.num}</span>
                  </Link>
                </li>
              );
            })}
            <li>
              <Link
                href="/about#contact"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[48px] items-center justify-between text-base font-medium text-[var(--ink)]"
              >
                <span>Contact</span>
              </Link>
            </li>
            <li>
              <Link
                href="/admin"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[48px] items-center justify-between text-base font-medium text-[#8a5a12]"
              >
                <span>{isAdmin ? "Admin Console (Signed in)" : "Admin Console"}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
