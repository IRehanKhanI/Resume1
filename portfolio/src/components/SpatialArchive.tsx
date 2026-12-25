"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FilterDiscipline, ProjectRecord } from "@/lib/types";
import FloatingNav from "./FloatingNav";
import { useScreenTransition } from "./ScreenTransitionProvider";

interface SpatialArchiveProps {
  projects: ProjectRecord[];
}

interface SlotDef {
  cx: number;
  cy: number;
  w: number;
  h: number;
}

const DRAG_THRESHOLD_PX = 6;
const INERTIA_DECAY = 0.9;
const WHEEL_FRICTION = 0.86;
const SPRING_STIFFNESS = 0.16;

// Curated asymmetric Photoyoshi studio table layout centered around (0, 0).
// Varied offsets avoid rigid columns/rows while keeping >= 42px gap with wrapped captions.
const BASE_SLOTS: Record<string, SlotDef> = {
  // Featured organic center cluster visible immediately at 1280x800+
  "mindwell-garden": { cx: -250, cy: 36, w: 298, h: 366 },
  rentify: { cx: 205, cy: -84, w: 404, h: 274 },
  "smart-room-occupancy": { cx: 285, cy: 278, w: 356, h: 252 },
  udaan: { cx: -690, cy: 112, w: 344, h: 248 },
  "flood-vision": { cx: -140, cy: 462, w: 308, h: 220 },
  // Asymmetric mid-ring prints
  "esp32-ir-range-study": { cx: 705, cy: 48, w: 252, h: 190 },
  "ai-learning-experiments": { cx: -575, cy: -272, w: 248, h: 186 },
  rise: { cx: 655, cy: -292, w: 292, h: 208 },
  trace: { cx: 745, cy: 412, w: 276, h: 198 },
  // Outer studio table prints (clear of top nav & center hint at 1280x800 and 1440x900)
  scrapnow: { cx: -145, cy: -568, w: 266, h: 190 },
  autopartpro: { cx: -1038, cy: 472, w: 260, h: 188 },
  "coop-gig-platform": { cx: -1120, cy: -88, w: 272, h: 196 },
  mindguard: { cx: 1090, cy: -124, w: 238, h: 290 },
  "smart-attendance": { cx: 1135, cy: 332, w: 256, h: 186 },
};

function getBaseSlot(project: ProjectRecord, idx: number): SlotDef {
  const curated = BASE_SLOTS[project.slug];
  if (curated) return curated;
  // Deterministic outer-ring fallback for any newly added project via /admin
  const angle = (idx * 2.39996) % (Math.PI * 2);
  const rx = 1280 + Math.floor(idx / 6) * 320;
  const ry = 620 + Math.floor(idx / 6) * 260;
  return {
    cx: Math.round(Math.cos(angle) * rx),
    cy: Math.round(Math.sin(angle) * ry),
    w: project.layoutHint === "wide" ? 310 : project.layoutHint === "tall" ? 240 : 272,
    h: project.layoutHint === "tall" ? 300 : 198,
  };
}

function buildCompactCluster(
  visible: ProjectRecord[],
  baseLookup: Map<string, SlotDef>
): Map<string, SlotDef> {
  const map = new Map<string, SlotDef>();
  const count = visible.length;
  if (count === 0) return map;

  if (count === 1) {
    const p = visible[0];
    const base = baseLookup.get(p.slug)!;
    const scale = 1.15;
    map.set(p.slug, {
      cx: 0,
      cy: 16,
      w: Math.round(Math.min(440, base.w * scale)),
      h: Math.round(Math.min(340, base.h * scale)),
    });
    return map;
  }

  if (count === 2) {
    const [a, b] = visible;
    const ba = baseLookup.get(a.slug)!;
    const bb = baseLookup.get(b.slug)!;
    map.set(a.slug, {
      cx: -Math.round(ba.w * 0.62 + 24),
      cy: -10,
      w: Math.round(ba.w * 1.1),
      h: Math.round(ba.h * 1.1),
    });
    map.set(b.slug, {
      cx: Math.round(bb.w * 0.62 + 24),
      cy: 34,
      w: Math.round(bb.w * 1.1),
      h: Math.round(bb.h * 1.1),
    });
    return map;
  }

  if (count === 3) {
    const [a, b, c] = visible;
    const ba = baseLookup.get(a.slug)!;
    const bb = baseLookup.get(b.slug)!;
    const bc = baseLookup.get(c.slug)!;
    const gap = 48;
    const maxItemW = 320;
    const sa = Math.min(1, maxItemW / ba.w);
    const sb = Math.min(1, maxItemW / bb.w);
    const sc = Math.min(1, maxItemW / bc.w);
    const wa = Math.round(ba.w * sa), ha = Math.round(ba.h * sa);
    const wb = Math.round(bb.w * sb), hb = Math.round(bb.h * sb);
    const wc = Math.round(bc.w * sc), hc = Math.round(bc.h * sc);
    const totalW = wa + wb + wc + gap * 2;
    const leftEdge = -totalW / 2;
    map.set(a.slug, { cx: Math.round(leftEdge + wa / 2), cy: 24, w: wa, h: ha });
    map.set(b.slug, { cx: Math.round(leftEdge + wa + gap + wb / 2), cy: -38, w: wb, h: hb });
    map.set(c.slug, { cx: Math.round(leftEdge + wa + gap + wb + gap + wc / 2), cy: 58, w: wc, h: hc });
    return map;
  }

  // Balanced asymmetric cluster centered safely below top nav for larger filtered sets
  const cols = count <= 6 ? 3 : 4;
  const rows = Math.ceil(count / cols);
  const cellW = 304;
  const cellH = 308;
  const offsetsX = [-18, 14, -10, 16, 14, -16, 18, -12, -12, 16, -14, 10];
  const offsetsY = [8, -10, 12, -6, -4, 12, -10, 10, 10, -8, 12, -4];
  visible.forEach((p, idx) => {
    const row = Math.floor(idx / cols);
    const col = idx % cols;
    const itemsInRow = row === rows - 1 ? count - row * cols : cols;
    const rowStartX = -((itemsInRow - 1) * cellW) / 2;
    const colStartY = -((rows - 1) * cellH) / 2 + 88;
    const base = baseLookup.get(p.slug)!;
    const scale = Math.min(1, 232 / base.w, 184 / base.h);
    const w = Math.round(base.w * scale);
    const h = Math.round(base.h * scale);
    map.set(p.slug, {
      cx: Math.round(rowStartX + col * cellW + offsetsX[idx % offsetsX.length]),
      cy: Math.round(colStartY + row * cellH + offsetsY[idx % offsetsY.length]),
      w,
      h,
    });
  });

  return map;
}

export default function SpatialArchive({ projects }: SpatialArchiveProps) {
  const { navigate, prefetch, archiveState, setArchiveState } =
    useScreenTransition();

  const [isDesktop, setIsDesktop] = useState(true);
  const [dragging, setDragging] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const panRef = useRef({ x: archiveState.panX, y: archiveState.panY });
  const velRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);
  const persistTimerRef = useRef<number | null>(null);
  const dragRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    originX: 0,
    originY: 0,
    moved: false,
  });
  const suppressClickRef = useRef(false);
  const targetPanRef = useRef<{ x: number; y: number } | null>(null);
  const boundsRef = useRef({ minX: -900, maxX: 900, minY: -500, maxY: 420 });

  useEffect(() => {
    prefetch("/");
    prefetch("/about");
  }, [prefetch]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const activeFilter = archiveState.filter;

  const baseLookup = useMemo(() => {
    const map = new Map<string, SlotDef>();
    projects.forEach((p, idx) => map.set(p.slug, getBaseSlot(p, idx)));
    return map;
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (activeFilter === "All") return projects;
    return projects.filter((p) => p.disciplines.includes(activeFilter));
  }, [projects, activeFilter]);

  const visibleSlugSet = useMemo(
    () => new Set(filteredProjects.map((p) => p.slug)),
    [filteredProjects]
  );

  const activeLayoutMap = useMemo(() => {
    if (activeFilter === "All") return baseLookup;
    return buildCompactCluster(filteredProjects, baseLookup);
  }, [activeFilter, baseLookup, filteredProjects]);

  // Compute safe pan bounds relative to current visible layout and viewport size
  const updateBounds = useCallback(() => {
    const vp = viewportRef.current;
    const vw = vp?.clientWidth || 1280;
    const vh = vp?.clientHeight || 800;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const p of filteredProjects) {
      const slot = activeLayoutMap.get(p.slug);
      if (!slot) continue;
      minX = Math.min(minX, slot.cx - slot.w / 2);
      maxX = Math.max(maxX, slot.cx + slot.w / 2);
      minY = Math.min(minY, slot.cy - slot.h / 2);
      maxY = Math.max(maxY, slot.cy + slot.h / 2 + 84);
    }

    if (!Number.isFinite(minX)) {
      boundsRef.current = { minX: 0, maxX: 0, minY: 0, maxY: 0 };
      return;
    }

    const padX = 140;
    const padTop = 128;
    const padBottom = 110;

    const spanX = Math.max(0, maxX - minX + padX * 2 - vw);
    const maxPanX = Math.max(120, Math.round(spanX / 2 + 60));
    const minPanX = -maxPanX;

    const extraTop = Math.max(0, -minY + padTop - vh / 2);
    const extraBottom = Math.max(0, maxY + padBottom - vh / 2);
    const maxPanY = Math.max(80, Math.round(extraTop + 40));
    const minPanY = -Math.max(80, Math.round(extraBottom + 40));

    boundsRef.current = {
      minX: minPanX,
      maxX: maxPanX,
      minY: minPanY,
      maxY: maxPanY,
    };
  }, [filteredProjects, activeLayoutMap]);

  const applyTransform = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.style.transform = `translate3d(${panRef.current.x.toFixed(1)}px, ${panRef.current.y.toFixed(1)}px, 0)`;
  }, []);

  const schedulePersist = useCallback(() => {
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
    }
    persistTimerRef.current = window.setTimeout(() => {
      const rx = Math.round(panRef.current.x);
      const ry = Math.round(panRef.current.y);
      const moved = Math.hypot(rx, ry) > 12;
      setArchiveState((prev) => {
        if (prev.panX === rx && prev.panY === ry && prev.hasPanned === moved) {
          return prev;
        }
        return {
          ...prev,
          panX: rx,
          panY: ry,
          hasPanned: moved,
        };
      });
    }, 90);
  }, [setArchiveState]);

  const clampHard = (x: number, y: number) => {
    const b = boundsRef.current;
    return {
      x: Math.max(b.minX, Math.min(b.maxX, x)),
      y: Math.max(b.minY, Math.min(b.maxY, y)),
    };
  };

  const softRubber = (val: number, min: number, max: number) => {
    if (val < min) return min + (val - min) * 0.28;
    if (val > max) return max + (val - max) * 0.28;
    return val;
  };

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const runLoop = useCallback(() => {
    rafRef.current = null;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const b = boundsRef.current;
    let keepGoing = false;

    if (targetPanRef.current) {
      const tx = targetPanRef.current.x;
      const ty = targetPanRef.current.y;
      if (reduced) {
        panRef.current = { x: tx, y: ty };
        targetPanRef.current = null;
      } else {
        const dx = tx - panRef.current.x;
        const dy = ty - panRef.current.y;
        panRef.current.x += dx * 0.2;
        panRef.current.y += dy * 0.2;
        if (Math.abs(dx) > 0.6 || Math.abs(dy) > 0.6) {
          keepGoing = true;
        } else {
          panRef.current = { x: tx, y: ty };
          targetPanRef.current = null;
        }
      }
    } else if (!dragRef.current.active) {
      if (reduced) {
        velRef.current = { x: 0, y: 0 };
        panRef.current = clampHard(panRef.current.x, panRef.current.y);
      } else {
        panRef.current.x += velRef.current.x;
        panRef.current.y += velRef.current.y;
        velRef.current.x *= INERTIA_DECAY;
        velRef.current.y *= INERTIA_DECAY;

        if (panRef.current.x < b.minX) {
          panRef.current.x += (b.minX - panRef.current.x) * SPRING_STIFFNESS;
          velRef.current.x *= 0.65;
          keepGoing = true;
        } else if (panRef.current.x > b.maxX) {
          panRef.current.x += (b.maxX - panRef.current.x) * SPRING_STIFFNESS;
          velRef.current.x *= 0.65;
          keepGoing = true;
        }

        if (panRef.current.y < b.minY) {
          panRef.current.y += (b.minY - panRef.current.y) * SPRING_STIFFNESS;
          velRef.current.y *= 0.65;
          keepGoing = true;
        } else if (panRef.current.y > b.maxY) {
          panRef.current.y += (b.maxY - panRef.current.y) * SPRING_STIFFNESS;
          velRef.current.y *= 0.65;
          keepGoing = true;
        }

        if (
          Math.abs(velRef.current.x) > 0.18 ||
          Math.abs(velRef.current.y) > 0.18
        ) {
          keepGoing = true;
        } else {
          velRef.current = { x: 0, y: 0 };
        }
      }
    }

    applyTransform();
    if (keepGoing) {
      rafRef.current = requestAnimationFrame(runLoop);
    } else {
      schedulePersist();
    }
  }, [applyTransform, schedulePersist]);

  const ensureLoop = useCallback(() => {
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(runLoop);
    }
  }, [runLoop]);

  // Restore saved pan position cleanly after hydration / route return without fighting active drag or glide
  useEffect(() => {
    if (!isDesktop) return;
    updateBounds();
    if (dragRef.current.active || rafRef.current !== null || targetPanRef.current) {
      return;
    }
    panRef.current = clampHard(archiveState.panX, archiveState.panY);
    applyTransform();
  }, [
    isDesktop,
    archiveState.panX,
    archiveState.panY,
    updateBounds,
    applyTransform,
  ]);

  // Resize observer keeps bounds accurate across Zen Browser sidebar open/close!
  useEffect(() => {
    if (!isDesktop) return;
    const vp = viewportRef.current;
    if (!vp) return;
    const ro = new ResizeObserver(() => {
      updateBounds();
      panRef.current = clampHard(panRef.current.x, panRef.current.y);
      applyTransform();
    });
    ro.observe(vp);
    return () => ro.disconnect();
  }, [isDesktop, updateBounds, applyTransform]);

  // Native non-passive wheel listener: normalizes Firefox/Zen deltaMode and prevents swipe-back hijack
  useEffect(() => {
    if (!isDesktop) return;
    const vp = viewportRef.current;
    if (!vp) return;

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      targetPanRef.current = null;

      let dx = e.deltaX;
      let dy = e.deltaY;
      if (e.deltaMode === 1) {
        dx *= 32;
        dy *= 32;
      } else if (e.deltaMode === 2) {
        dx *= window.innerWidth * 0.8;
        dy *= window.innerHeight * 0.8;
      }

      // Shift+wheel pans horizontally cleanly for standard scroll-wheel mice
      if (e.shiftKey && Math.abs(dx) < 0.1) {
        dx = dy;
        dy = 0;
      }

      const b = boundsRef.current;
      panRef.current.x = softRubber(panRef.current.x - dx, b.minX, b.maxX);
      panRef.current.y = softRubber(panRef.current.y - dy, b.minY, b.maxY);
      velRef.current.x = -dx * (1 - WHEEL_FRICTION);
      velRef.current.y = -dy * (1 - WHEEL_FRICTION);

      applyTransform();
      ensureLoop();
    };

    vp.addEventListener("wheel", onWheel, { passive: false });
    return () => vp.removeEventListener("wheel", onWheel);
  }, [isDesktop, applyTransform, ensureLoop]);

  // Keyboard arrow panning on desktop canvas
  useEffect(() => {
    if (!isDesktop) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.getAttribute("role") === "tab" ||
          target.isContentEditable)
      ) {
        return;
      }
      const step = 180;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        const next = clampHard(panRef.current.x + step, panRef.current.y);
        targetPanRef.current = next;
        ensureLoop();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        const next = clampHard(panRef.current.x - step, panRef.current.y);
        targetPanRef.current = next;
        ensureLoop();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const next = clampHard(panRef.current.x, panRef.current.y + step);
        targetPanRef.current = next;
        ensureLoop();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        const next = clampHard(panRef.current.x, panRef.current.y - step);
        targetPanRef.current = next;
        ensureLoop();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDesktop, ensureLoop]);

  // Cleanup timers and animation frame on unmount
  useEffect(() => {
    return () => {
      stopLoop();
      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
      }
    };
  }, [stopLoop]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    targetPanRef.current = null;
    velRef.current = { x: 0, y: 0 };
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTime: performance.now(),
      originX: panRef.current.x,
      originY: panRef.current.y,
      moved: false,
    };
    suppressClickRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const dxTotal = e.clientX - state.startX;
    const dyTotal = e.clientY - state.startY;
    const now = performance.now();
    const dt = Math.max(8, now - state.lastTime);

    if (!state.moved && Math.hypot(dxTotal, dyTotal) > DRAG_THRESHOLD_PX) {
      state.moved = true;
      suppressClickRef.current = true;
      setDragging(true);
      viewportRef.current?.setPointerCapture(e.pointerId);
    }

    if (state.moved) {
      const b = boundsRef.current;
      panRef.current.x = softRubber(state.originX + dxTotal, b.minX, b.maxX);
      panRef.current.y = softRubber(state.originY + dyTotal, b.minY, b.maxY);

      const frameDx = e.clientX - state.lastX;
      const frameDy = e.clientY - state.lastY;
      // Convert to per-frame (~16ms) velocity for natural inertia release
      const scale = 16 / dt;
      velRef.current = {
        x: Math.max(-44, Math.min(44, frameDx * scale * 0.85)),
        y: Math.max(-44, Math.min(44, frameDy * scale * 0.85)),
      };

      applyTransform();
    }

    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.lastTime = now;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;
    state.active = false;
    setDragging(false);
    if (viewportRef.current?.hasPointerCapture(e.pointerId)) {
      viewportRef.current.releasePointerCapture(e.pointerId);
    }
    if (state.moved) {
      ensureLoop();
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }
  };

  const handleFilterChange = (next: FilterDiscipline) => {
    setArchiveState({
      panX: 0,
      panY: 0,
      filter: next,
      hasPanned: false,
    });
    panRef.current = { x: 0, y: 0 };
    velRef.current = { x: 0, y: 0 };
    targetPanRef.current = { x: 0, y: 0 };
    ensureLoop();

    // Update URL cleanly without triggering Next.js router scroll/re-render
    const url = next === "All" ? "/archive" : `/archive?filter=${encodeURIComponent(next)}`;
    window.history.replaceState(null, "", url);
  };

  const handleResetView = () => {
    targetPanRef.current = { x: 0, y: 0 };
    velRef.current = { x: 0, y: 0 };
    ensureLoop();
    setArchiveState((prev) => ({
      ...prev,
      panX: 0,
      panY: 0,
      hasPanned: false,
    }));
  };

  const handleFocusPlate = (slot: SlotDef) => {
    if (!isDesktop) return;
    targetPanRef.current = clampHard(-slot.cx, -slot.cy + 20);
    ensureLoop();
  };

  const openProject = (
    project: ProjectRecord,
    imgEl: HTMLImageElement | null
  ) => {
    const cover = project.images[0];
    const rect = imgEl?.getBoundingClientRect();
    // Save current exact pan right before leaving the spatial canvas
    if (isDesktop) {
      const rx = Math.round(panRef.current.x);
      const ry = Math.round(panRef.current.y);
      setArchiveState((prev) => ({
        ...prev,
        panX: rx,
        panY: ry,
        hasPanned: Math.hypot(rx, ry) > 12,
      }));
    }
    navigate(`/work/${project.slug}`, {
      label: project.title,
      flight: rect
        ? {
            src: cover.src,
            alt: cover.alt,
            rect: {
              left: rect.left,
              top: rect.top,
              width: rect.width,
              height: rect.height,
            },
            isGlobe: false,
          }
        : undefined,
    });
  };

  return (
    <div className="min-h-[100dvh] bg-[var(--paper)] text-[var(--olive-ink)]">
      <FloatingNav
        theme="light"
        activeRoute="archive"
        filter={activeFilter}
        onFilterChange={handleFilterChange}
        visibleCount={filteredProjects.length}
        totalCount={projects.length}
        showReset={archiveState.hasPanned}
        onResetView={handleResetView}
      />

      <main id="main-content">
        {/* Desktop: pure full-viewport spatial contact sheet (zero bottom bar) */}
        <section
          id="spatial-archive-panel"
          className="hidden md:block"
          aria-label="Spatial contact-sheet archive"
        >
          <div
            ref={viewportRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`spatial-stage select-none ${
              dragging ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            <h1 className="sr-only">Project and field-note spatial archive</h1>

            {/* Quiet top hint that disappears automatically once you filter or explore */}
            <p
              aria-hidden="true"
              className={`pointer-events-none fixed top-[74px] left-1/2 z-20 -translate-x-1/2 text-[13px] text-[var(--ink-muted)] transition-opacity duration-300 ${
                archiveState.hasPanned || activeFilter !== "All"
                  ? "opacity-0"
                  : "opacity-80"
              }`}
            >
              Drag or scroll to wander the contact sheet
            </p>

            {/* Moving canvas origin anchored cleanly at viewport center */}
            <div
              ref={stageRef}
              className="absolute top-1/2 left-1/2 will-change-transform"
            >
              {projects.map((project, idx) => {
                const cover = project.images[0];
                const visible = visibleSlugSet.has(project.slug);
                const targetSlot =
                  activeLayoutMap.get(project.slug) ??
                  baseLookup.get(project.slug) ??
                  getBaseSlot(project, idx);
                const x = targetSlot.cx - targetSlot.w / 2;
                const y = targetSlot.cy - targetSlot.h / 2;
                const isNote = project.kind === "note";

                return (
                  <figure
                    key={project.slug}
                    aria-hidden={!visible}
                    className="spatial-plate-item"
                    style={{
                      width: `${targetSlot.w}px`,
                      opacity: visible ? 1 : 0,
                      transform: visible
                        ? `translate3d(${x}px, ${y}px, 0) scale(1)`
                        : `translate3d(${x}px, ${y}px, 0) scale(0.92)`,
                      pointerEvents: visible ? "auto" : "none",
                    }}
                  >
                    <button
                      type="button"
                      tabIndex={visible ? 0 : -1}
                      data-note={isNote ? "true" : undefined}
                      onMouseEnter={() => prefetch(`/work/${project.slug}`)}
                      onFocus={() => {
                        prefetch(`/work/${project.slug}`);
                        handleFocusPlate(targetSlot);
                      }}
                      onClick={(e) => {
                        if (suppressClickRef.current) {
                          e.preventDefault();
                          return;
                        }
                        const img = e.currentTarget.querySelector("img");
                        openProject(project, img);
                      }}
                      className="spatial-plate-btn group"
                    >
                      <div
                        className="spatial-plate-frame"
                        style={{
                          aspectRatio: `${targetSlot.w} / ${targetSlot.h}`,
                        }}
                      >
                        <img
                          src={cover.src}
                          alt={cover.alt}
                          width={cover.width}
                          height={cover.height}
                          draggable={false}
                          loading={project.featured ? "eager" : "lazy"}
                          className="h-full w-full object-cover object-top"
                        />
                      </div>
                      <figcaption className="mt-2.5 flex items-start justify-between gap-3">
                        <span className="text-[14px] leading-[1.35] font-medium whitespace-normal text-[var(--olive-ink)] transition-colors duration-150 group-hover:underline group-hover:underline-offset-4">
                          {project.title}
                        </span>
                        <span className="tabular shrink-0 pt-[1px] text-[13px] text-[var(--ink-muted)]">
                          {project.year}
                        </span>
                      </figcaption>
                      <p className="mt-0.5 text-[13px] leading-[1.4] text-[var(--ink-muted)]">
                        {project.disciplines.join(", ")}
                      </p>
                    </button>
                  </figure>
                );
              })}
            </div>
          </div>
        </section>

        {/* Mobile (<768px): staggered editorial spatial stack (vertical scroll, zero bottom bar) */}
        <section
          className="px-5 pt-32 pb-16 md:hidden"
          aria-label="Mobile spatial archive"
        >
          <p className="font-display text-[clamp(2.5rem,11vw,3.5rem)] leading-[0.96] tracking-[-0.025em] text-[var(--olive-ink)]">
            Archive
          </p>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">
            Tap any plate to open the full case study.
          </p>

          <div className="mt-10 flex flex-col gap-12">
            {filteredProjects.map((project, idx) => {
              const cover = project.images[0];
              const offsetClass =
                idx % 3 === 0 ? "pr-6" : idx % 3 === 1 ? "pl-8" : "px-3";

              return (
                <figure key={project.slug} className={offsetClass}>
                  <button
                    type="button"
                    data-note={project.kind === "note" ? "true" : undefined}
                    onClick={(e) => {
                      const img = e.currentTarget.querySelector("img");
                      openProject(project, img);
                    }}
                    className="spatial-plate-btn group"
                  >
                    <div
                      className="spatial-plate-frame"
                      style={{
                        aspectRatio:
                          project.layoutHint === "tall" ? "4 / 5" : "4 / 3",
                      }}
                    >
                      <img
                        src={cover.src}
                        alt={cover.alt}
                        width={cover.width}
                        height={cover.height}
                        loading={idx < 3 ? "eager" : "lazy"}
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <figcaption className="mt-2.5 flex items-start justify-between gap-3">
                      <span className="text-[15px] leading-[1.35] font-medium whitespace-normal text-[var(--olive-ink)]">
                        {project.title}
                      </span>
                      <span className="tabular shrink-0 pt-[2px] text-[13px] text-[var(--ink-muted)]">
                        {project.year}
                      </span>
                    </figcaption>
                    <p className="mt-0.5 text-[13px] text-[var(--ink-muted)]">
                      {project.disciplines.join(", ")}
                    </p>
                  </button>
                </figure>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
