import { TransitionLink } from "@/components/ScreenTransitionProvider";

export default function NotFound() {
  return (
    <main
      id="main-content"
      className="dark-surface flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center"
    >
      <p className="tabular text-sm font-medium text-[var(--accent-lime)]">
        404
      </p>
      <h1 className="font-display mt-3 text-[clamp(3rem,8vw,5.75rem)] leading-[0.94] tracking-[-0.025em] text-[var(--bone)]">
        Page not found
      </h1>
      <p className="mt-4 max-w-[44ch] text-base leading-[1.6] text-[var(--bone-muted)]">
        That screen is not part of this portfolio. Head back to the orbital
        entrance or jump straight into the spatial archive.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <TransitionLink
          href="/archive"
          transitionLabel="Archive"
          className="ticket-cta"
        >
          <span className="ticket-cta-face">Enter archive</span>
        </TransitionLink>
        <TransitionLink
          href="/"
          transitionLabel="Rehan Khan"
          className="floating-pill floating-pill-dark min-h-[48px] px-5"
        >
          Home
        </TransitionLink>
      </div>
    </main>
  );
}
