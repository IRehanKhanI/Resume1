# DESIGN.md — Rehan Khan Portfolio

## Visual Thesis

Four dedicated full-screen editorial rooms connected smoothly by a vertical film-gate shutter and shared-element flying plates, engineered to run smoothly in Zen Browser (Gecko), Chromium, and WebKit. Warm archival contact sheet (`#f1efe7`) meets deep olive-charcoal topographic space (`#171813`) and restrained acid-lime highlights (`#d4f23c`).

## Reference Craft

- **Photoyoshi (`photoyoshi.com`)**: Expansive warm `#f1efe7` spatial contact sheet with organic varied print sizes, zero rigid grid, generous breathing room, and pure drag/trackpad exploration without a bottom bar.
- **Siena Film Foundation (`siena.film`)**: Upright `Instrument Serif` paired with `Schibsted Grotesk`, rounded film-gate plates, vertical shutter transitions, and cutout ticket-stub buttons.
- **Lando Norris (`landonorris.com`)**: Deep olive-charcoal ground with subtle topographic contour lines, monumental poster typography, and acid-lime accent energy.
- **Messenger by Abeto (`messenger.abeto.co`)**: Playful, damped-inertia interactive 3D miniature globe with matte cel-shaded core and orbiting ivory-matted frames.
- **MindMarket (`mindmarket.com`)**: Floating flat pill navigation and confident flat color-blocked sections.
- **Jeton (`jeton.com`)**: Clean flat color-pop metadata chips on case study pages (no fake live telemetry widgets).
- **Ameen Abdullah (`ameen-abdullah.dev`)**: Personality-first direct copy, careful WebGL lifecycle pausing, and one-click email copy with honest feedback.

## Palette & Surfaces

Every color flows through `:root` CSS custom properties in `src/app/globals.css`. No raw hex literals in components.

| Token | Value | Role | WCAG 2.1 Contrast |
|---|---|---|---|
| `--paper` | `#f1efe7` | Primary archive contact sheet and case-study hero ground | Base warm light surface |
| `--paper-soft` | `#f8f6f0` | Floating light pills, inputs, stack chips | Soft light surface |
| `--plate-bg` | `#e6e2d7` | Image plate ground, field-notes band, tonal chips | Quiet stone step |
| `--olive-ink` | `#171813` | Deep dark room ground and primary ink on paper | `15.50:1` on `--paper` |
| `--olive-surface` | `#22241c` | Elevated flat olive surface (dark pills, schematic block) | Subtle dark step |
| `--olive-mid` | `#34372b` | Cel-shaded globe mid-tone ramp | 3D tonal step |
| `--olive-lit` | `#4a4e3d` | Cel-shaded globe lit ramp | 3D tonal step |
| `--ink-muted` | `#59564b` | Metadata, captions, secondary text on `--paper` | `6.38:1` on `--paper`, `5.68:1` on `--plate-bg` |
| `--bone` | `#f4f1ea` | Primary ink on `--olive-ink`, ivory film-gate globe mats | `15.82:1` on `--olive-ink` |
| `--bone-muted` | `#b9b5a8` | Secondary text on `--olive-ink` | `8.70:1` on `--olive-ink`, `7.66:1` on `--olive-surface` |
| `--accent-lime` | `#d4f23c` | Solid CTA fill, active pill fill, dark-surface highlight | `14.08:1` with `--olive-ink` |
| `--accent-lime-hover` | `#c5e32b` | Hover/active acid-lime fill with `--olive-ink` ink | `12.24:1` with `--olive-ink` |
| `--hairline` | `rgba(23, 24, 19, 0.14)` | 1px structural rules on light surfaces | Structural rule |
| `--hairline-dark` | `rgba(244, 241, 234, 0.18)` | 1px structural rules on dark surfaces | Structural rule |

Usage rule: `--accent-lime` is used strictly on `--olive-ink` dark surfaces or as a solid button/chip fill carrying `--olive-ink` text. Never use `--accent-lime` as text on `#f1efe7` paper.

## Typography

- **Display face**: `Instrument Serif` (weight `400`, upright only — **waiver recorded**: pairs serif display with neo-grotesque body per owner direction, waiving `no-slop-ui` single-family rule).
- **UI & body face**: `Schibsted Grotesk` (weights `400`, `500`, `600`).
- **Tabular figures**: `font-variant-numeric: tabular-nums` on every counter, year, dimension, and index.
- **Scale**:
  - Opening monumental lockup: `clamp(3.8rem, 13.5vw, 12rem)`, line-height `0.86`, tracking `-0.03em`, upright only, distinct stacked color lines (zero italic word-splits).
  - Case study & About `<h1>`: `clamp(2.8rem, 7vw, 5.75rem)`, line-height `0.95`, tracking `-0.025em`.
  - Contact-sheet plate titles: `0.9375rem` (`15px`), `Schibsted Grotesk`, weight `500`, full untruncated wrapping (`whitespace-normal`).
  - Body prose: `1rem` (`16px`) to `1.125rem` (`18px`), line-height `1.6`, max measure `62ch`.
  - Pills, filters, captions: `0.8125rem` (`13px`) to `0.875rem` (`14px`), sentence case, **untracked**.
- **Mono**: Used strictly inside the ESP32 IR ASCII wiring schematic `<pre>` block.

## Screen Architecture

1. **`/` — Opening Orbital World**: `100dvh`, `--olive-ink` ground, SVG topographic contours, matte cel-shaded miniature Three.js globe with bone wireframe rings, acid-lime orbital track, and 12 orbiting project plates mounted on crisp `--bone` ivory film-gate mats. Monumental `Rehan Khan` + `WELCOME` lockup, confident single line, acid-lime ticket-stub `Enter archive` CTA, and bottom-right `Pause orbit` toggle.
2. **`/archive` — Pure Spatial Contact Sheet**: `100dvh` desktop warm `--paper` studio table (`2400 × 1480`) with zero bottom bar and zero Grid/Filmstrip toggles. Hand-laid varied print sizes, zero overlaps, full untruncated titles, silky pointer-drag + 2-finger wheel inertia panning (Gecko `deltaMode` normalized, `overscroll-behavior: contain`), keyboard arrow & Tab auto-center panning, smooth discipline re-clustering, and `sessionStorage` pan/filter restoration. Graceful staggered editorial stack on mobile (`<768px`).
3. **`/work/[slug]` — Full-Screen Case Study**: Dedicated static page (all 14 entries) with flat color-blocked bands (`--paper` hero & gallery strip, `--olive-ink` deep dive & schematic, `--plate-bg` field notes & stack, `--olive-ink` prev/next editorial bridge), Jeton-inspired flat metadata chips, subtle `Placeholder plate` note inside `<figcaption>` when `isPlaceholder === true`, and native `<dialog>` fullscreen image lightbox.
4. **`/about` — Full-Screen Editorial About**: Dedicated `--olive-ink` screen with SVG topographic contours, personality-first bio, acid-lime ticket-stub one-click `Copy email` button (`rehanmodkhn@gmail.com`) with `aria-live="polite"` feedback, GitHub/LinkedIn hairline rows, and live discipline index linking into `/archive?filter=<discipline>`.

## Motion & Cross-Screen Transitions

- Powered by `ScreenTransitionProvider.tsx` using compositor-only `transform`, `opacity`, and `clip-path` (zero `allow-discrete`, zero scroll-timeline masks, zero `backdrop-blur` glassmorphism).
- Siena-style vertical olive-charcoal shutter wipe connects all 4 routes; clicking a project plate on `/` or `/archive` adds a shared-element flying plate portal gliding onto `/work/[slug]`.
- Zero `transition-all`, zero animated `width`/`height`/`top`/`left`, zero `hover:scale` card bounce.
- Respects `prefers-reduced-motion: reduce` everywhere (instant route push, single static globe frame, no idle loop).
- WebGL pauses automatically on `IntersectionObserver` exit, `visibilitychange`, `webglcontextlost`, or explicit `Pause orbit`.

## Strict Anti-Slop Guardrails

- No purple, indigo, or pink gradients; no `bg-clip-text`; no blur blobs, neon borders, or `backdrop-blur` spam.
- No nested cardception, uniform `rounded-2xl` soup, or heavy drop shadows.
- No bottom bar anywhere on `/archive` or other screens.
- No fake dev chrome (`FPS: 60`, `[01 // PROTO]`, simulated telemetry widgets), emoji icons, or hype copy.
- No middle-dot (`·`) or em-dash (`—`) separators in UI copy; no glued arrows (`→`) inside link labels; no tracked uppercase eyebrows; no italic word-splits in roman display headings.
- Instant `:focus-visible` outlines (`2px solid var(--olive-ink)` on light, `2px solid var(--accent-lime)` on dark, `outline-offset: 3px`).
- `overflow-x: clip` on `html` and `body` (never `100vw`).
