---
name: my-portfolio-taste
description: Project-specific editorial taste, design references, and strict anti-slop guardrails for Rehan Khan's portfolio redesign. Always apply on every design, layout, copy, and component edit in this repo.
---

# Rehan Khan Portfolio Taste

## Reference Study (Craft Only — Never Copy Literally)
- **photoyoshi.com** — Warm `#f1efe7` expansive organic spatial contact sheet, varied print sizes, zero rigid grid, pure drag/trackpad exploration, NO bottom bar.
- **siena.film** — Upright `Instrument Serif` + `Schibsted Grotesk`, rounded film-gate frames, vertical shutter cross-screen transitions, cutout ticket-stub CTA buttons.
- **landonorris.com** — Deep olive-charcoal `#171813` canvas, subtle SVG topographic contours, monumental poster type, restrained acid-lime `#d4f23c` highlights.
- **messenger.abeto.co** — Playful, damped-inertia interactive 3D miniature globe with matte cel-shaded core and ivory-matted orbiting plates.
- **mindmarket.com** — Floating flat pill navigation (no heavy sticky bar, no backdrop-blur), bold flat color-blocking, human-first tone.
- **jeton.com** — Crisp flat color-pop metadata chips on case studies (NO simulated live telemetry widget).
- **ameen-abdullah.dev** — Personality-first direct copy, careful WebGL lifecycle polish, one-click email copy with honest feedback.

## Hard Anti-Slop Rules
- Use `:root` tokens exclusively; never scatter raw `#...` hex literals or Three.js `0x...` constants in components.
- Palette locked to `#f1efe7` (`--paper`), `#f8f6f0` (`--paper-soft`), `#e6e2d7` (`--plate-bg`), `#171813` (`--olive-ink`), `#f4f1ea` (`--bone`), `#59564b` (`--ink-muted`), `#b9b5a8` (`--bone-muted`), and `#d4f23c` (`--accent-lime`, used strictly on dark surfaces or as solid button fill with `--olive-ink` text — NEVER as text on `#f1efe7`!).
- Separate dedicated screens (`/`, `/archive`, `/work/[slug]`, `/about`) connected smoothly by `ScreenTransitionProvider` (`transform`, `opacity`, `clip-path` only — Gecko/Zen Browser safe). Never reintroduce slide-in `<dialog>` detail drawers or an archive bottom bar.
- Zero purple/indigo/pink gradients, gradient text, blur blobs, neon borders, `backdrop-blur` spam, nested cardception, uniform `rounded-2xl`, or heavy drop shadows.
- Zero `transition-all`, zero animated `width`/`height`/`top`/`left`, zero `hover:scale` card bounce. Only `transform`, `opacity`, `clip-path`, and crisp color/border swaps.
- Zero fake dev chrome (`FPS: 60`, `[01 // PROTO]`, fake GPS, `STATUS: ONLINE`, simulated telemetry), zero emoji icons, zero hype copy.
- Zero middle-dot (`·`) or em-dash (`—`) separators in new UI copy, zero glued arrows (`→`) in link labels, zero tracked uppercase eyebrows, zero italic word-splits in roman display headings.
- Apply `tabular-nums` to every number, year, counter, dimension, and technical value.
- Instant `:focus-visible` everywhere, `prefers-reduced-motion: reduce`, `overflow-x: clip` on `html`/`body` (never `100vw`).
- Use `bun` and `bunx` for all JS/TS commands.
