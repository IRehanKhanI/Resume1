"use client";

import { useEffect, useRef } from "react";

const STACK_GROUPS = [
  {
    label: "Languages",
    items: ["Python", "JavaScript", "HTML5", "CSS3"],
  },
  {
    label: "Frameworks",
    items: ["Django", "React", "Next.js", "Bootstrap"],
  },
  {
    label: "Databases",
    items: ["MySQL", "SQLite"],
  },
];

export default function TopographicAbout() {
  const contourRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const section = document.getElementById("about");
    const svg = contourRef.current;
    if (!section || !svg) return;

    let ticking = false;
    const update = () => {
      ticking = false;
      const rect = section.getBoundingClientRect();
      const progress = (window.innerHeight - rect.top) / (window.innerHeight + rect.height);
      const shift = Math.max(-28, Math.min(28, (progress - 0.5) * 48));
      svg.style.transform = `translate3d(0, ${shift}px, 0)`;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section
      id="about"
      className="relative overflow-hidden bg-[var(--ink)] text-[var(--color-ink-on-dark)]"
    >
      {/* Subtle topographic contour field (Lando Norris reference, olive-charcoal neutral base) */}
      <svg
        ref={contourRef}
        viewBox="0 0 1440 760"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-[112%] w-full object-cover opacity-[0.16] will-change-transform"
        preserveAspectRatio="xMidYMid slice"
      >
        <path
          d="M-60 540 C160 440, 310 610, 560 490 S980 280, 1220 390 S1460 320, 1520 260"
          stroke="#f1efe7"
          strokeWidth="1"
        />
        <path
          d="M-60 480 C180 370, 340 545, 590 420 S1010 215, 1240 325 S1470 250, 1520 190"
          stroke="#f1efe7"
          strokeWidth="1"
        />
        <path
          d="M-60 418 C205 298, 375 478, 622 352 S1035 152, 1262 260 S1470 185, 1520 130"
          stroke="#f1efe7"
          strokeWidth="1"
        />
        <path
          d="M-60 606 C140 510, 290 676, 530 560 S950 350, 1198 462 S1450 400, 1520 340"
          stroke="#f1efe7"
          strokeWidth="1"
        />
        <path
          d="M-60 674 C120 582, 265 732, 495 628 S920 425, 1172 536 S1440 480, 1520 420"
          stroke="#f1efe7"
          strokeWidth="1"
        />
        <ellipse
          cx="1095"
          cy="255"
          rx="230"
          ry="130"
          transform="rotate(-14 1095 255)"
          stroke="#f1efe7"
          strokeWidth="0.9"
        />
        <ellipse
          cx="1095"
          cy="255"
          rx="165"
          ry="92"
          transform="rotate(-14 1095 255)"
          stroke="#f1efe7"
          strokeWidth="0.9"
        />
        <ellipse
          cx="1095"
          cy="255"
          rx="98"
          ry="52"
          transform="rotate(-14 1095 255)"
          stroke="#f1efe7"
          strokeWidth="0.9"
        />
        <ellipse
          cx="285"
          cy="195"
          rx="190"
          ry="110"
          transform="rotate(18 285 195)"
          stroke="#f1efe7"
          strokeWidth="0.9"
        />
        <ellipse
          cx="285"
          cy="195"
          rx="120"
          ry="68"
          transform="rotate(18 285 195)"
          stroke="#f1efe7"
          strokeWidth="0.9"
        />
      </svg>

      <div className="relative mx-auto max-w-[1440px] px-5 py-24 sm:px-8 sm:py-32 lg:px-12 lg:py-36">
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-[0.14em] text-[var(--color-ink-muted-dark)] uppercase">
              About &amp; Background
            </p>
            <h2 className="font-display mt-5 text-[clamp(2.5rem,6vw,5.2rem)] leading-[0.98] tracking-[-0.025em] text-[var(--color-ink-on-dark)]">
              Clean systems from{" "}
              <span className="italic">database schema</span> to interface.
            </h2>
            <p className="mt-8 max-w-[60ch] text-[16px] leading-[1.7] text-[var(--color-ink-muted-dark)] sm:text-[17px]">
              I&apos;m Rehan Khan, a results-oriented Full-Stack Developer
              focused on building clean, efficient, and user-friendly web
              applications. With a strong foundation in Python and Django for
              back-end systems and React for dynamic front-end interfaces, I
              enjoy taking products from initial concept through deployment. I
              am currently open to contributing to challenging projects with a
              thoughtful engineering team.
            </p>
          </div>

          <div className="lg:col-span-5 lg:pt-10">
            <p className="mb-5 text-xs font-medium tracking-[0.14em] text-[var(--color-ink-muted-dark)] uppercase">
              Core Tech Stack
            </p>
            <div className="divide-y divide-[var(--hairline-dark)] border-y border-[var(--hairline-dark)]">
              {STACK_GROUPS.map((group) => (
                <div
                  key={group.label}
                  className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-[120px_1fr] sm:items-baseline"
                >
                  <span className="text-xs font-medium tracking-[0.1em] text-[var(--color-ink-muted-dark)] uppercase">
                    {group.label}
                  </span>
                  <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[15px] font-medium text-[var(--color-ink-on-dark)]">
                    {group.items.map((tech) => (
                      <span key={tech}>{tech}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a href="#contact" className="ticket-btn-dark">
                <span>Start a conversation</span>
                <span aria-hidden="true">→</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
