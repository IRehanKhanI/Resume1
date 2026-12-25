import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--paper)] px-6 text-center text-[var(--ink)]">
      <p className="tabular text-xs font-medium tracking-[0.14em] text-[var(--ink-muted)] uppercase">
        404
      </p>
      <h1 className="font-display mt-3 text-[clamp(2.8rem,7vw,5rem)] leading-[0.95] tracking-[-0.02em]">
        Page not found
      </h1>
      <p className="mt-4 max-w-[44ch] text-sm leading-[1.6] text-[var(--ink-muted)]">
        This frame isn&apos;t in the archive. Head back to the 3D welcome world
        or explore the contact sheet.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <Link href="/" className="ticket-btn">
          Welcome World
        </Link>
        <Link href="/archive" className="ticket-btn-outline">
          Open Archive
        </Link>
      </div>
    </main>
  );
}
