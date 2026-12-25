"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import MiniatureWorld from "./MiniatureWorld";

/** Subtle hand-drawn water ripple rings matching the serene flat teal sea. */
const SEA_RIPPLES = [
  { left: "8%", top: "14%", size: 10 },
  { left: "22%", top: "24%", size: 6 },
  { left: "14%", top: "68%", size: 12 },
  { left: "28%", top: "82%", size: 7 },
  { left: "78%", top: "16%", size: 9 },
  { left: "88%", top: "32%", size: 6 },
  { left: "84%", top: "74%", size: 11 },
  { left: "71%", top: "86%", size: 6 },
  { left: "48%", top: "9%", size: 7 },
  { left: "6%", top: "42%", size: 5 },
  { left: "93%", top: "54%", size: 8 },
  { left: "36%", top: "13%", size: 5 },
];

export default function WelcomeScreen() {
  const router = useRouter();
  const [entering, setEntering] = useState(false);

  const handleEnter = useCallback(() => {
    if (entering) return;
    setEntering(true);
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      router.push("/archive");
      return;
    }
    setTimeout(() => {
      router.push("/archive");
    }, 340);
  }, [entering, router]);

  useEffect(() => {
    router.prefetch("/archive");
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === "BUTTON" || tag === "A") return;
        e.preventDefault();
        handleEnter();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleEnter, router]);

  return (
    <main className="relative flex h-[100svh] w-full flex-col items-center justify-center overflow-hidden bg-[#66bbb6] text-[#162220] select-none">
      {/* Subtle flat illustrated ocean speckles & rings — zero gradients, zero blur blobs */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {SEA_RIPPLES.map((dot, idx) => (
          <span
            key={idx}
            className="absolute rounded-full border border-[#eff9f7]/55"
            style={{
              left: dot.left,
              top: dot.top,
              width: dot.size,
              height: dot.size,
            }}
          />
        ))}
        <span className="absolute left-[16%] top-[46%] h-1.5 w-1.5 rounded-full bg-[#eff9f7]/50" />
        <span className="absolute left-[82%] top-[48%] h-1.5 w-1.5 rounded-full bg-[#eff9f7]/50" />
        <span className="absolute left-[31%] top-[64%] h-1 w-1 rounded-full bg-[#eff9f7]/60" />
        <span className="absolute left-[66%] top-[28%] h-1 w-1 rounded-full bg-[#eff9f7]/60" />
      </div>

      {/* Full-bleed draggable cel-shaded 3D miniature Earth */}
      <div className="absolute inset-0">
        <MiniatureWorld />
      </div>

      {/* Iconic centered block-extruded title over the planet equator (clean & readable) */}
      <div className="pointer-events-none relative z-10 flex flex-col items-center px-6 text-center">
        <h1
          className="font-sans text-[clamp(3.2rem,9vw,6.8rem)] font-bold uppercase leading-[0.9] tracking-[-0.03em] text-[#f7f5ee]"
          style={{
            WebkitTextStroke: "3px #162220",
            paintOrder: "stroke fill",
            textShadow: "0 6px 0 #162220, 0 10px 0 rgba(22, 34, 32, 0.2)",
          }}
        >
          Rehan
          <br />
          Khan
        </h1>
      </div>

      {/* Single crisp extruded BEGIN-style button beneath the planet */}
      <div className="absolute bottom-10 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-3.5 sm:bottom-12">
        <button
          type="button"
          onClick={handleEnter}
          className="group relative inline-flex min-w-[164px] cursor-pointer items-center justify-center border-[3px] border-[#162220] bg-[#e9a63b] px-9 py-3 text-[15px] font-bold tracking-[0.16em] text-[#162220] uppercase transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-[4px]"
          style={{
            boxShadow: "0 6px 0 #162220",
          }}
        >
          <span className="relative z-10">Begin</span>
        </button>

        <p className="text-[11px] font-medium tracking-[0.06em] text-[#162220]/75">
          Drag world to spin · Press Enter to explore
        </p>
      </div>

      {/* Clean Siena-style dual shutter curtain when transitioning to /archive */}
      {entering && (
        <div
          className="pointer-events-none fixed inset-0 z-50"
          aria-hidden="true"
        >
          <div className="welcome-exit-top absolute inset-x-0 top-0 h-1/2 bg-[#181a15]" />
          <div className="welcome-exit-bottom absolute inset-x-0 bottom-0 h-1/2 bg-[#181a15]" />
        </div>
      )}
    </main>
  );
}
