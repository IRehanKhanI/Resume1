"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import type { FilterDiscipline, SpatialArchiveState } from "@/lib/types";

const ARCHIVE_STORAGE_KEY = "rk_archive_state_v1";
const VALID_FILTERS: FilterDiscipline[] = ["All", "3D", "IoT", "Web", "Notes"];

const DEFAULT_ARCHIVE_STATE: SpatialArchiveState = {
  panX: 0,
  panY: 0,
  filter: "All",
  hasPanned: false,
};

export interface FlightPayload {
  src: string;
  alt: string;
  rect: { left: number; top: number; width: number; height: number };
  isGlobe?: boolean;
  tone?: "dark" | "light";
}

export interface NavigateOptions {
  label?: string;
  flight?: FlightPayload;
  filterOverride?: FilterDiscipline;
}

interface ScreenTransitionContextValue {
  navigate: (href: string, options?: NavigateOptions) => void;
  prefetch: (href: string) => void;
  isTransitioning: boolean;
  archiveState: SpatialArchiveState;
  setArchiveState: (
    update:
      | SpatialArchiveState
      | ((prev: SpatialArchiveState) => SpatialArchiveState)
  ) => void;
  resetArchivePan: () => void;
}

const ScreenTransitionContext =
  createContext<ScreenTransitionContextValue | null>(null);

export function useScreenTransition() {
  const ctx = useContext(ScreenTransitionContext);
  if (!ctx) {
    throw new Error(
      "useScreenTransition must be used inside ScreenTransitionProvider."
    );
  }
  return ctx;
}

function readStoredArchiveState(): SpatialArchiveState {
  let base: SpatialArchiveState = DEFAULT_ARCHIVE_STATE;
  try {
    const raw = window.sessionStorage.getItem(ARCHIVE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SpatialArchiveState>;
      const filter = VALID_FILTERS.includes(parsed.filter as FilterDiscipline)
        ? (parsed.filter as FilterDiscipline)
        : "All";
      base = {
        panX:
          typeof parsed.panX === "number" && Number.isFinite(parsed.panX)
            ? parsed.panX
            : 0,
        panY:
          typeof parsed.panY === "number" && Number.isFinite(parsed.panY)
            ? parsed.panY
            : 0,
        filter,
        hasPanned: Boolean(parsed.hasPanned),
      };
    }
  } catch {
    base = DEFAULT_ARCHIVE_STATE;
  }

  if (window.location.pathname === "/archive") {
    const rawFilter = new URLSearchParams(window.location.search).get("filter");
    if (rawFilter && VALID_FILTERS.includes(rawFilter as FilterDiscipline)) {
      return {
        panX: 0,
        panY: 0,
        filter: rawFilter as FilterDiscipline,
        hasPanned: false,
      };
    }
  }

  return base;
}

function writeStoredArchiveState(next: SpatialArchiveState) {
  try {
    window.sessionStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function getPreviewTargetRect(aspectRatio: number) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const maxW = Math.min(vw * 0.62, 680);
  const maxH = vh * 0.56;
  let w = maxW;
  let h = w / aspectRatio;
  if (h > maxH) {
    h = maxH;
    w = h * aspectRatio;
  }
  return {
    left: (vw - w) / 2,
    top: (vh - h) / 2,
    width: w,
    height: h,
  };
}

function computeBoxTransform(
  from: { left: number; top: number; width: number; height: number },
  to: { left: number; top: number; width: number; height: number }
) {
  const fromCx = from.left + from.width / 2;
  const fromCy = from.top + from.height / 2;
  const toCx = to.left + to.width / 2;
  const toCy = to.top + to.height / 2;
  const sx = Math.max(0.05, from.width / Math.max(1, to.width));
  const sy = Math.max(0.05, from.height / Math.max(1, to.height));
  return `translate3d(${(fromCx - toCx).toFixed(2)}px, ${(fromCy - toCy).toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function ScreenTransitionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [archiveState, setArchiveStateInternal] = useState<SpatialArchiveState>(
    DEFAULT_ARCHIVE_STATE
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setArchiveStateInternal(readStoredArchiveState());
    setHydrated(true);
  }, []);

  const setArchiveState = useCallback(
    (
      update:
        | SpatialArchiveState
        | ((prev: SpatialArchiveState) => SpatialArchiveState)
    ) => {
      setArchiveStateInternal((prev) => {
        const next = typeof update === "function" ? update(prev) : update;
        writeStoredArchiveState(next);
        return next;
      });
    },
    []
  );

  const resetArchivePan = useCallback(() => {
    setArchiveState((prev) => ({
      ...prev,
      panX: 0,
      panY: 0,
      hasPanned: false,
    }));
  }, [setArchiveState]);

  // Ensure initial hydration does not overwrite stored values prematurely
  useEffect(() => {
    if (!hydrated) return;
    writeStoredArchiveState(archiveState);
  }, [archiveState, hydrated]);

  // Shutter and flying-plate state
  const shutterRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const plateRef = useRef<HTMLDivElement>(null);

  const [shutterLabel, setShutterLabel] = useState("");
  const [flightState, setFlightState] = useState<{
    src: string;
    alt: string;
    isGlobe: boolean;
    baseRect: { left: number; top: number; width: number; height: number };
  } | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const transitioningRef = useRef(false);
  const epochRef = useRef(0);
  const pendingPathRef = useRef<string | null>(null);
  const activeFlightRef = useRef<FlightPayload | null>(null);
  const flightStateRef = useRef<{
    src: string;
    alt: string;
    isGlobe: boolean;
    baseRect: { left: number; top: number; width: number; height: number };
  } | null>(null);
  const activeAnimsRef = useRef<Animation[]>([]);
  const safetyTimerRef = useRef<number | null>(null);
  const revealDelayTimerRef = useRef<number | null>(null);
  const revealStartedRef = useRef(false);
  const flightEnterStartedRef = useRef(false);

  const clearTimers = () => {
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    if (revealDelayTimerRef.current !== null) {
      window.clearTimeout(revealDelayTimerRef.current);
      revealDelayTimerRef.current = null;
    }
  };

  const cancelAnims = () => {
    for (const anim of activeAnimsRef.current) {
      try {
        anim.cancel();
      } catch {
        // Ignore already-finished animations
      }
    }
    activeAnimsRef.current = [];
  };

  const resetOverlayHard = useCallback(() => {
    epochRef.current += 1;
    clearTimers();
    cancelAnims();
    if (shutterRef.current) {
      shutterRef.current.style.clipPath = "inset(100% 0 0 0)";
      shutterRef.current.style.pointerEvents = "none";
    }
    if (labelRef.current) {
      labelRef.current.style.opacity = "0";
      labelRef.current.style.transform = "translate3d(0, 14px, 0)";
    }
    flightStateRef.current = null;
    setFlightState(null);
    setShutterLabel("");
    setIsTransitioning(false);
    transitioningRef.current = false;
    pendingPathRef.current = null;
    activeFlightRef.current = null;
    revealStartedRef.current = false;
    flightEnterStartedRef.current = false;
  }, []);

  const runReveal = useCallback((expectedEpoch: number) => {
    if (expectedEpoch !== epochRef.current) return;
    if (revealStartedRef.current) return;
    revealStartedRef.current = true;
    clearTimers();

    const shutter = shutterRef.current;
    const label = labelRef.current;
    const plate = plateRef.current;
    const flight = activeFlightRef.current;
    const currentFlight = flightStateRef.current;

    const anims: Animation[] = [];

    if (label) {
      const labelAnim = label.animate(
        [
          { opacity: 1, transform: "translate3d(0, 0, 0)" },
          { opacity: 0, transform: "translate3d(0, -16px, 0)" },
        ],
        {
          duration: 190,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        }
      );
      anims.push(labelAnim);
    }

    if (shutter) {
      const exitAnim = shutter.animate(
        [
          { clipPath: "inset(0% 0 0 0)" },
          { clipPath: "inset(0% 0 100% 0)" },
        ],
        {
          duration: 340,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        }
      );
      anims.push(exitAnim);
    }

    if (plate && flight && currentFlight) {
      const heroAnchor = document.querySelector<HTMLElement>(
        "[data-hero-plate='true']"
      );
      const heroRect = heroAnchor?.getBoundingClientRect();
      const targetRect =
        heroRect && heroRect.width > 40 && heroRect.height > 40
          ? {
              left: heroRect.left,
              top: heroRect.top,
              width: heroRect.width,
              height: heroRect.height,
            }
          : currentFlight.baseRect;

      const landTransform = computeBoxTransform(
        targetRect,
        currentFlight.baseRect
      );

      const plateAnim = plate.animate(
        [
          {
            transform: "translate3d(0, 0, 0) scale(1, 1)",
            opacity: 1,
          },
          {
            transform: landTransform,
            opacity: 0,
          },
        ],
        {
          duration: 360,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        }
      );
      anims.push(plateAnim);
    }

    activeAnimsRef.current = anims;

    if (anims.length === 0) {
      resetOverlayHard();
      return;
    }

    Promise.allSettled(anims.map((a) => a.finished)).then(() => {
      if (expectedEpoch !== epochRef.current) return;
      resetOverlayHard();
    });
  }, [resetOverlayHard]);

  // Trigger reveal once the destination route actually paints
  useEffect(() => {
    if (!transitioningRef.current) return;
    const expected = pendingPathRef.current;
    if (!expected) return;

    const expectedPathOnly = expected.split("?")[0].split("#")[0];
    if (pathname === expectedPathOnly) {
      const epoch = epochRef.current;
      // Allow React + browser layout to paint the new screen beneath the shutter
      let inner = 0;
      const outer = window.requestAnimationFrame(() => {
        if (epoch !== epochRef.current) return;
        inner = window.requestAnimationFrame(() => {
          if (epoch !== epochRef.current) return;
          revealDelayTimerRef.current = window.setTimeout(() => {
            runReveal(epoch);
          }, 40);
        });
      });
      return () => {
        window.cancelAnimationFrame(outer);
        if (inner) window.cancelAnimationFrame(inner);
      };
    }
  }, [pathname, runReveal]);

  // Clean up if user presses browser back/forward while mid-transition
  useEffect(() => {
    const onPopState = () => {
      if (transitioningRef.current) {
        resetOverlayHard();
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [resetOverlayHard]);

  const prefetch = useCallback(
    (href: string) => {
      if (!href.startsWith("/")) return;
      router.prefetch(href);
    },
    [router]
  );

  const navigate = useCallback(
    (href: string, options?: NavigateOptions) => {
      if (options?.filterOverride) {
        setArchiveState((prev) => ({
          ...prev,
          filter: options.filterOverride!,
          panX: 0,
          panY: 0,
          hasPanned: false,
        }));
      }

      const targetPathOnly = href.split("?")[0].split("#")[0];
      if (targetPathOnly === pathname && !href.includes("?")) {
        return;
      }

      if (prefersReducedMotion()) {
        router.push(href);
        return;
      }

      if (transitioningRef.current) return;
      const epoch = ++epochRef.current;
      transitioningRef.current = true;
      revealStartedRef.current = false;
      flightEnterStartedRef.current = false;
      pendingPathRef.current = href;
      activeFlightRef.current = options?.flight ?? null;

      setIsTransitioning(true);
      setShutterLabel(options?.label ?? "");
      if (options?.label) {
        setAnnouncement(`Opening ${options.label}`);
      }

      if (options?.flight) {
        const aspect = Math.max(
          0.6,
          Math.min(
            2.1,
            options.flight.rect.width / Math.max(1, options.flight.rect.height)
          )
        );
        const baseRect = getPreviewTargetRect(aspect);
        const nextFlightState = {
          src: options.flight.src,
          alt: options.flight.alt,
          isGlobe: Boolean(options.flight.isGlobe),
          baseRect,
        };
        flightStateRef.current = nextFlightState;
        setFlightState(nextFlightState);
      } else {
        flightStateRef.current = null;
        setFlightState(null);
      }

      router.prefetch(href);

      // Run cover animation for shutter and label on next frame; flying plate starts from committed effect
      window.requestAnimationFrame(() => {
        if (epoch !== epochRef.current) return;
        const shutter = shutterRef.current;
        const label = labelRef.current;
        const anims: Animation[] = [];

        if (shutter) {
          shutter.style.pointerEvents = "auto";
          const enterAnim = shutter.animate(
            [
              { clipPath: "inset(100% 0 0 0)" },
              { clipPath: "inset(0% 0 0 0)" },
            ],
            {
              duration: options?.flight ? 320 : 260,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              fill: "forwards",
            }
          );
          anims.push(enterAnim);
        }

        if (label && options?.label && !options.flight) {
          const labelAnim = label.animate(
            [
              { opacity: 0, transform: "translate3d(0, 14px, 0)" },
              { opacity: 1, transform: "translate3d(0, 0, 0)" },
            ],
            {
              duration: 210,
              delay: 70,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              fill: "forwards",
            }
          );
          anims.push(labelAnim);
        }

        activeAnimsRef.current.push(...anims);

        Promise.allSettled(anims.map((a) => a.finished)).then(() => {
          // Guard against popstate/unmount cancellation resolving Promise.allSettled
          if (epoch !== epochRef.current) return;
          router.push(href);
          if (targetPathOnly === pathname) {
            revealDelayTimerRef.current = window.setTimeout(() => {
              runReveal(epoch);
            }, 60);
            return;
          }
          // Safety exit timer so curtain can never lock shut on slow/same route pushes
          clearTimers();
          safetyTimerRef.current = window.setTimeout(() => {
            runReveal(epoch);
          }, 720);
        });
      });
    },
    [pathname, router, runReveal, setArchiveState]
  );

  // Start flying-plate enter animation strictly after React commits the clone DOM node
  useEffect(() => {
    if (!flightState || !activeFlightRef.current || flightEnterStartedRef.current) {
      return;
    }
    const plate = plateRef.current;
    if (!plate) return;
    flightEnterStartedRef.current = true;
    const startTransform = computeBoxTransform(
      activeFlightRef.current.rect,
      flightState.baseRect
    );
    const anim = plate.animate(
      [
        { transform: startTransform, opacity: 1 },
        { transform: "translate3d(0, 0, 0) scale(1, 1)", opacity: 1 },
      ],
      {
        duration: 340,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "forwards",
      }
    );
    activeAnimsRef.current.push(anim);
  }, [flightState]);

  // Also ensure shutter cleans up on unmount
  useEffect(() => {
    return () => {
      epochRef.current += 1;
      clearTimers();
      cancelAnims();
    };
  }, []);

  return (
    <ScreenTransitionContext.Provider
      value={{
        navigate,
        prefetch,
        isTransitioning,
        archiveState,
        setArchiveState,
        resetArchivePan,
      }}
    >
      {children}

      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>

      {/* Siena-style vertical olive-charcoal shutter curtain */}
      <div
        ref={shutterRef}
        aria-hidden="true"
        className="transition-shutter"
        data-active={isTransitioning ? "true" : "false"}
      >
        <div className="transition-shutter-edge" />
        <span
          ref={labelRef}
          className="font-display px-6 text-center text-[clamp(2.5rem,7vw,5.5rem)] leading-none tracking-[-0.025em] text-[var(--accent-lime)]"
          style={{ opacity: 0, transform: "translate3d(0, 14px, 0)" }}
        >
          {shutterLabel}
        </span>
      </div>

      {/* Shared-element flying plate clone (transform + opacity only) */}
      {flightState && (
        <div
          ref={plateRef}
          aria-hidden="true"
          className={`transition-flying-plate ${
            flightState.isGlobe
              ? "bg-[var(--bone)] p-2"
              : "bg-[var(--plate-bg)]"
          }`}
          style={{
            left: `${flightState.baseRect.left}px`,
            top: `${flightState.baseRect.top}px`,
            width: `${flightState.baseRect.width}px`,
            height: `${flightState.baseRect.height}px`,
          }}
        >
          <img
            src={flightState.src}
            alt=""
            className={`h-full w-full object-cover object-top ${
              flightState.isGlobe ? "rounded-[6px]" : ""
            }`}
          />
        </div>
      )}
    </ScreenTransitionContext.Provider>
  );
}

interface TransitionLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  transitionLabel?: string;
  filterOverride?: FilterDiscipline;
}

export function TransitionLink({
  href,
  transitionLabel,
  filterOverride,
  onClick,
  onMouseEnter,
  onFocus,
  children,
  ...rest
}: TransitionLinkProps) {
  const { navigate, prefetch } = useScreenTransition();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    if (
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      rest.target === "_blank"
    ) {
      return;
    }
    if (!href.startsWith("/")) return;
    e.preventDefault();
    navigate(href, {
      label: transitionLabel,
      filterOverride,
    });
  };

  return (
    <a
      href={href}
      onClick={handleClick}
      onMouseEnter={(e) => {
        onMouseEnter?.(e);
        prefetch(href);
      }}
      onFocus={(e) => {
        onFocus?.(e);
        prefetch(href);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
