"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Pause, Play } from "lucide-react";
import * as THREE from "three";
import type { GlobePlate } from "@/lib/types";
import FloatingNav from "./FloatingNav";
import TopoContours from "./TopoContours";
import { TransitionLink, useScreenTransition } from "./ScreenTransitionProvider";

interface OrbitalGlobeProps {
  plates: GlobePlate[];
  tagline: string;
}

const DRAG_THRESHOLD_PX = 7;
const BASE_ROT_SPEED = 0.0014;
const DAMPING = 0.92;
const SPHERE_RADIUS = 1.98;
const PLATE_RADIUS = 3.35;

const MAT_WIDTH = 1.32;
const MAT_HEIGHT = 1.02;
const IMAGE_WIDTH = 1.18;
const IMAGE_HEIGHT = 0.85;
const IMAGE_OFFSET_Y = 0.025;

const ALPHA_TEX_W = 256;
const ALPHA_TEX_H = 196;
const ALPHA_MAT_RADIUS = 18;
const ALPHA_IMG_RADIUS = 10;
const MAT_CORNER_RADIUS = (MAT_WIDTH * ALPHA_MAT_RADIUS) / ALPHA_TEX_W;

function createRoundedAlphaTexture(
  width: number,
  height: number,
  radius: number
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "rgb(0, 0, 0)";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "rgb(255, 255, 255)";
  ctx.beginPath();
  ctx.moveTo(radius, 0);
  ctx.lineTo(width - radius, 0);
  ctx.quadraticCurveTo(width, 0, width, radius);
  ctx.lineTo(width, height - radius);
  ctx.quadraticCurveTo(width, height, width - radius, height);
  ctx.lineTo(radius, height);
  ctx.quadraticCurveTo(0, height, 0, height - radius);
  ctx.lineTo(0, radius);
  ctx.quadraticCurveTo(0, 0, radius, 0);
  ctx.closePath();
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createRoundedBorderGeometry(
  width: number,
  height: number,
  radius: number,
  cornerSegments = 6
): THREE.BufferGeometry {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  const points: THREE.Vector3[] = [];
  const corners = [
    { cx: hw - r, cy: hh - r, start: 0 },
    { cx: -hw + r, cy: hh - r, start: Math.PI / 2 },
    { cx: -hw + r, cy: -hh + r, start: Math.PI },
    { cx: hw - r, cy: -hh + r, start: (Math.PI * 3) / 2 },
  ];

  for (const c of corners) {
    for (let i = 0; i <= cornerSegments; i++) {
      const a = c.start + (i / cornerSegments) * (Math.PI / 2);
      points.push(
        new THREE.Vector3(c.cx + Math.cos(a) * r, c.cy + Math.sin(a) * r, 0.014)
      );
    }
  }

  return new THREE.BufferGeometry().setFromPoints(points);
}

function buildWireframeGeometry(radius: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const latRings = 6;
  const lonLines = 10;
  const segments = 64;

  for (let i = 1; i <= latRings; i++) {
    const phi = (Math.PI * i) / (latRings + 1);
    const y = radius * Math.cos(phi);
    const r = radius * Math.sin(phi);
    for (let s = 0; s < segments; s++) {
      const a0 = (s / segments) * Math.PI * 2;
      const a1 = ((s + 1) / segments) * Math.PI * 2;
      positions.push(
        r * Math.cos(a0),
        y,
        r * Math.sin(a0),
        r * Math.cos(a1),
        y,
        r * Math.sin(a1)
      );
    }
  }

  for (let m = 0; m < lonLines; m++) {
    const theta = (m / lonLines) * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    for (let s = 0; s < segments; s++) {
      const p0 = (s / segments) * Math.PI;
      const p1 = ((s + 1) / segments) * Math.PI;
      positions.push(
        radius * Math.sin(p0) * cosT,
        radius * Math.cos(p0),
        radius * Math.sin(p0) * sinT,
        radius * Math.sin(p1) * cosT,
        radius * Math.cos(p1),
        radius * Math.sin(p1) * sinT
      );
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );
  return geometry;
}

function createRingPoints(radius: number, segments = 96): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  for (let s = 0; s <= segments; s++) {
    const a = (s / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  return pts;
}

function fibonacciSpherePoints(count: number, radius: number): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / Math.max(1, count - 1)) * 2;
    const clampedY = y * 0.72;
    const r = Math.sqrt(Math.max(0.01, 1 - clampedY * clampedY));
    const theta = goldenAngle * i;
    points.push(
      new THREE.Vector3(
        Math.cos(theta) * r * radius,
        clampedY * radius,
        Math.sin(theta) * r * radius
      )
    );
  }
  return points;
}

function createToonGradientTexture(): THREE.DataTexture {
  const data = new Uint8Array([
    105, 105, 105, 255,
    176, 176, 176, 255,
    248, 248, 248, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function readTokenColor(styles: CSSStyleDeclaration, name: string, fallback: string) {
  const raw = styles.getPropertyValue(name).trim() || fallback;
  return new THREE.Color().setStyle(raw);
}

export default function OrbitalGlobe({ plates, tagline }: OrbitalGlobeProps) {
  const { navigate, prefetch } = useScreenTransition();
  const sectionRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);

  const [webglReady, setWebglReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [hoveredTitle, setHoveredTitle] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const pausedRef = useRef(false);
  const hoverPauseRef = useRef(false);
  const navigateRef = useRef(navigate);
  const prefetchRef = useRef(prefetch);
  navigateRef.current = navigate;
  prefetchRef.current = prefetch;
  pausedRef.current = isPaused;

  useEffect(() => {
    prefetch("/archive");
    prefetch("/about");
  }, [prefetch]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    const host = canvasHostRef.current;
    if (!section || !host) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const styles = getComputedStyle(document.documentElement);
    const oliveLit = readTokenColor(styles, "--olive-lit", "rgb(74, 78, 61)");
    const oliveMid = readTokenColor(styles, "--olive-mid", "rgb(52, 55, 43)");
    const boneColor = readTokenColor(styles, "--bone", "rgb(244, 241, 234)");
    const limeColor = readTokenColor(
      styles,
      "--accent-lime",
      "rgb(212, 242, 60)"
    );

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(host.clientWidth || 1, host.clientHeight || 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "pan-y";
    renderer.domElement.setAttribute("aria-hidden", "true");

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight),
      0.1,
      60
    );

    const updateCameraDistance = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      const aspect = Math.max(0.3, w / Math.max(1, h));
      camera.aspect = aspect;
      const halfTan = Math.tan((40 * Math.PI) / 360);
      const zForHeight = 3.3 / halfTan;
      const zForWidth = 3.25 / (halfTan * aspect);
      camera.position.z = Math.max(9.1, Math.min(20.5, Math.max(zForHeight, zForWidth)));
      camera.updateProjectionMatrix();
      renderer?.setSize(w, h);
    };
    updateCameraDistance();

    // Soft cel-shading lighting rig (Abeto Messenger miniature world feel)
    const ambient = new THREE.AmbientLight(boneColor, 0.72);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(boneColor, 1.25);
    keyLight.position.set(5, 6, 7);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(limeColor, 0.52);
    rimLight.position.set(-6, -2, -4);
    scene.add(rimLight);

    const orbitGroup = new THREE.Group();
    scene.add(orbitGroup);

    // Matte cel-shaded olive-stone sphere core
    const toonMap = createToonGradientTexture();
    const coreGeo = new THREE.SphereGeometry(SPHERE_RADIUS, 40, 32);
    const coreMat = new THREE.MeshToonMaterial({
      color: oliveLit,
      gradientMap: toonMap,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    orbitGroup.add(coreMesh);

    // Crisp bone-white latitude/longitude wireframe cage floating just off the core
    const wireGeo = buildWireframeGeometry(SPHERE_RADIUS * 1.035);
    const wireMat = new THREE.LineBasicMaterial({
      color: boneColor,
      transparent: true,
      opacity: 0.22,
    });
    const wireframe = new THREE.LineSegments(wireGeo, wireMat);
    orbitGroup.add(wireframe);

    // Acid-lime tilted orbital track + bone meridian ring (zero neon glow)
    const eqGeo = new THREE.BufferGeometry().setFromPoints(
      createRingPoints(SPHERE_RADIUS * 1.38)
    );
    const eqMat = new THREE.LineBasicMaterial({
      color: limeColor,
      transparent: true,
      opacity: 0.68,
    });
    const eqRing = new THREE.Line(eqGeo, eqMat);
    eqRing.rotation.x = 0.26;
    eqRing.rotation.z = -0.14;
    orbitGroup.add(eqRing);

    const secondaryRingGeo = new THREE.BufferGeometry().setFromPoints(
      createRingPoints(SPHERE_RADIUS * 1.24)
    );
    const secondaryRingMat = new THREE.LineBasicMaterial({
      color: boneColor,
      transparent: true,
      opacity: 0.2,
    });
    const secondaryRing = new THREE.Line(secondaryRingGeo, secondaryRingMat);
    secondaryRing.rotation.x = 1.08;
    secondaryRing.rotation.z = 0.32;
    orbitGroup.add(secondaryRing);

    // Tiny matte orbital satellite markers pinned to the equator track
    const beadGeo = new THREE.SphereGeometry(0.068, 12, 12);
    const beadMatLime = new THREE.MeshBasicMaterial({ color: limeColor });
    const beadMatBone = new THREE.MeshBasicMaterial({ color: boneColor });
    [0.4, 2.2, 4.1, 5.5].forEach((angle, idx) => {
      const bead = new THREE.Mesh(
        beadGeo,
        idx % 2 === 0 ? beadMatLime : beadMatBone
      );
      const r = SPHERE_RADIUS * 1.38;
      bead.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
      eqRing.add(bead);
    });

    const loader = new THREE.TextureLoader();
    const matAlpha = createRoundedAlphaTexture(
      ALPHA_TEX_W,
      ALPHA_TEX_H,
      ALPHA_MAT_RADIUS
    );
    const imgAlpha = createRoundedAlphaTexture(
      ALPHA_TEX_W,
      ALPHA_TEX_H,
      ALPHA_IMG_RADIUS
    );

    const matGeo = new THREE.PlaneGeometry(MAT_WIDTH, MAT_HEIGHT);
    const imgGeo = new THREE.PlaneGeometry(IMAGE_WIDTH, IMAGE_HEIGHT);
    const borderGeo = createRoundedBorderGeometry(
      MAT_WIDTH,
      MAT_HEIGHT,
      MAT_CORNER_RADIUS
    );

    const worldPos = new THREE.Vector3();
    const parentQuatInv = new THREE.Quaternion();
    const cornerVec = new THREE.Vector3();

    const plateEntries: Array<{
      group: THREE.Group;
      hitMesh: THREE.Mesh;
      imgMesh: THREE.Mesh;
      border: THREE.LineLoop;
      matMeshMat: THREE.MeshBasicMaterial;
      imgMeshMat: THREE.MeshBasicMaterial;
      borderMat: THREE.LineBasicMaterial;
      texture: THREE.Texture;
      plate: GlobePlate;
    }> = [];

    const positions = fibonacciSpherePoints(plates.length, PLATE_RADIUS);
    let disposed = false;

    const renderFrame = () => {
      if (!renderer || disposed) return;
      orbitGroup.updateMatrixWorld(true);
      parentQuatInv.copy(orbitGroup.quaternion).invert();

      for (const entry of plateEntries) {
        entry.group.quaternion.copy(parentQuatInv).multiply(camera.quaternion);
        entry.group.getWorldPosition(worldPos);
        const depthNorm = THREE.MathUtils.clamp(
          (worldPos.z + PLATE_RADIUS) / (PLATE_RADIUS * 2),
          0,
          1
        );
        const eased = depthNorm * depthNorm;
        const scale = 0.8 + eased * 0.24;
        entry.group.scale.set(scale, scale, 1);
        entry.matMeshMat.opacity = 0.48 + eased * 0.52;
        entry.imgMeshMat.opacity = 0.52 + eased * 0.48;
        entry.borderMat.opacity = 0.25 + eased * 0.7;
        const baseOrder = 10 + Math.round(depthNorm * 200) * 3;
        entry.hitMesh.renderOrder = baseOrder;
        entry.imgMesh.renderOrder = baseOrder + 1;
        entry.border.renderOrder = baseOrder + 2;
      }

      renderer.render(scene, camera);
    };

    plates.forEach((plate, idx) => {
      const texture = loader.load(plate.src, () => {
        if (!disposed) renderFrame();
      });
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;

      const group = new THREE.Group();
      group.position.copy(positions[idx]);

      // Ivory film-gate mat backing makes dark schematics pop sharply off olive-charcoal
      const matMeshMat = new THREE.MeshBasicMaterial({
        color: boneColor,
        alphaMap: matAlpha ?? undefined,
        alphaTest: 0.4,
        transparent: true,
        opacity: 0.94,
        side: THREE.FrontSide,
        depthWrite: false,
      });
      const matMesh = new THREE.Mesh(matGeo, matMeshMat);
      matMesh.userData = { slug: plate.slug, title: plate.title };
      group.add(matMesh);

      const imgMeshMat = new THREE.MeshBasicMaterial({
        map: texture,
        alphaMap: imgAlpha ?? undefined,
        transparent: true,
        opacity: 0.96,
        side: THREE.FrontSide,
        depthWrite: false,
      });
      const imgMesh = new THREE.Mesh(imgGeo, imgMeshMat);
      imgMesh.position.set(0, IMAGE_OFFSET_Y, 0.008);
      imgMesh.userData = { slug: plate.slug, title: plate.title };
      group.add(imgMesh);

      const borderMat = new THREE.LineBasicMaterial({
        color: oliveMid,
        transparent: true,
        opacity: 0.5,
      });
      const border = new THREE.LineLoop(borderGeo, borderMat);
      group.add(border);

      orbitGroup.add(group);
      plateEntries.push({
        group,
        hitMesh: matMesh,
        imgMesh,
        border,
        matMeshMat,
        imgMeshMat,
        borderMat,
        texture,
        plate,
      });
    });

    orbitGroup.rotation.set(0.16, -0.32, 0);
    setWebglReady(true);

    let isDragging = false;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastX = 0;
    let lastY = 0;
    let velX = 0;
    let velY = 0;
    let movedDist = 0;
    let inView = true;
    let tabVisible = document.visibilityState === "visible";
    let contextLost = false;
    let rafId: number | null = null;
    let hoveredEntry: (typeof plateEntries)[number] | null = null;

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const prefersReduced = () =>
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const canAnimate = () =>
      !disposed &&
      !contextLost &&
      inView &&
      tabVisible &&
      !prefersReduced() &&
      (!pausedRef.current ||
        isDragging ||
        Math.abs(velX) > 0.0001 ||
        Math.abs(velY) > 0.0001);

    const tick = () => {
      rafId = null;
      if (!canAnimate()) return;

      if (!isDragging) {
        if (!pausedRef.current && !hoverPauseRef.current) {
          orbitGroup.rotation.y += BASE_ROT_SPEED;
        }
        orbitGroup.rotation.y += velX;
        orbitGroup.rotation.x = THREE.MathUtils.clamp(
          orbitGroup.rotation.x + velY,
          -0.8,
          0.8
        );
        velX *= DAMPING;
        velY *= DAMPING;
      }

      renderFrame();
      rafId = requestAnimationFrame(tick);
    };

    const ensureLoop = () => {
      if (rafId === null && canAnimate()) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const pickEntry = (
      clientX: number,
      clientY: number
    ): (typeof plateEntries)[number] | null => {
      if (!renderer) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      orbitGroup.updateMatrixWorld(true);
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(
        [coreMesh, ...plateEntries.map((p) => p.hitMesh)],
        false
      );
      if (hits.length === 0 || hits[0].object === coreMesh) return null;
      const found = plateEntries.find((p) => p.hitMesh === hits[0].object);
      if (!found) return null;
      return found;
    };

    const projectPlateRect = (entry: (typeof plateEntries)[number]) => {
      if (!renderer) return null;
      const canvasRect = renderer.domElement.getBoundingClientRect();
      entry.group.updateMatrixWorld(true);
      const hw = MAT_WIDTH / 2;
      const hh = MAT_HEIGHT / 2;
      const corners = [
        [-hw, -hh],
        [hw, -hh],
        [hw, hh],
        [-hw, hh],
      ];
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;

      for (const [lx, ly] of corners) {
        cornerVec.set(lx, ly, 0).applyMatrix4(entry.group.matrixWorld);
        cornerVec.project(camera);
        const sx = canvasRect.left + ((cornerVec.x + 1) / 2) * canvasRect.width;
        const sy = canvasRect.top + ((-cornerVec.y + 1) / 2) * canvasRect.height;
        minX = Math.min(minX, sx);
        minY = Math.min(minY, sy);
        maxX = Math.max(maxX, sx);
        maxY = Math.max(maxY, sy);
      }

      return {
        left: minX,
        top: minY,
        width: Math.max(60, maxX - minX),
        height: Math.max(48, maxY - minY),
      };
    };

    const setHighlight = (next: (typeof plateEntries)[number] | null) => {
      if (hoveredEntry === next) return;
      hoveredEntry = next;
      hoverPauseRef.current = next !== null;
      for (const entry of plateEntries) {
        entry.borderMat.color.copy(entry === next ? limeColor : oliveMid);
        entry.matMeshMat.color.copy(entry === next ? limeColor : boneColor);
      }
      if (next) {
        prefetchRef.current(`/work/${next.plate.slug}`);
      }
      setHoveredTitle(next ? next.plate.title : null);
      if (renderer) {
        renderer.domElement.style.cursor = next
          ? "pointer"
          : isDragging
          ? "grabbing"
          : "grab";
      }
      renderFrame();
      if (next === null) {
        ensureLoop();
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      isDragging = true;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      movedDist = 0;
      velX = 0;
      velY = 0;
      renderer?.domElement.setPointerCapture(e.pointerId);
      if (renderer) renderer.domElement.style.cursor = "grabbing";
      ensureLoop();
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        movedDist += Math.hypot(dx, dy);
        const speed = 0.0046;
        velX = dx * speed;
        velY = dy * speed * 0.65;
        orbitGroup.rotation.y += velX;
        orbitGroup.rotation.x = THREE.MathUtils.clamp(
          orbitGroup.rotation.x + velY,
          -0.8,
          0.8
        );
        renderFrame();
        return;
      }
      setHighlight(pickEntry(e.clientX, e.clientY));
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (renderer?.domElement.hasPointerCapture(e.pointerId)) {
        renderer.domElement.releasePointerCapture(e.pointerId);
      }
      if (renderer) {
        renderer.domElement.style.cursor = hoveredEntry ? "pointer" : "grab";
      }
      const totalDrag = Math.max(
        movedDist,
        Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY)
      );
      if (totalDrag <= DRAG_THRESHOLD_PX) {
        const hit = pickEntry(e.clientX, e.clientY);
        if (hit) {
          const rect = projectPlateRect(hit);
          navigateRef.current(`/work/${hit.plate.slug}`, {
            label: hit.plate.title,
            flight: rect
              ? {
                  src: hit.plate.src,
                  alt: hit.plate.alt,
                  rect,
                  isGlobe: true,
                }
              : undefined,
          });
        }
      }
      ensureLoop();
    };

    const handlePointerCancel = (e: PointerEvent) => {
      isDragging = false;
      if (renderer?.domElement.hasPointerCapture(e.pointerId)) {
        renderer.domElement.releasePointerCapture(e.pointerId);
      }
      setHighlight(null);
      ensureLoop();
    };

    const handlePointerLeave = () => {
      setHighlight(null);
    };

    const canvas = renderer.domElement;
    canvas.style.cursor = "grab";
    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerup", handlePointerUp);
    canvas.addEventListener("pointercancel", handlePointerCancel);
    canvas.addEventListener("pointerleave", handlePointerLeave);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      stopLoop();
      setWebglFailed(true);
    };

    const handleContextRestored = () => {
      contextLost = false;
      setWebglFailed(false);
      renderFrame();
      ensureLoop();
    };

    canvas.addEventListener("webglcontextlost", handleContextLost);
    canvas.addEventListener("webglcontextrestored", handleContextRestored);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
        if (inView) {
          renderFrame();
          ensureLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.05 }
    );
    io.observe(section);

    const handleVisibility = () => {
      tabVisible = document.visibilityState === "visible";
      if (tabVisible && inView) {
        renderFrame();
        ensureLoop();
      } else {
        stopLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleMotionPrefChange = () => {
      if (motionMq.matches) {
        stopLoop();
        renderFrame();
      } else {
        ensureLoop();
      }
    };
    motionMq.addEventListener("change", handleMotionPrefChange);

    const handleResize = () => {
      updateCameraDistance();
      renderFrame();
    };
    window.addEventListener("resize", handleResize);

    const handleMotionToggle = () => {
      if (pausedRef.current) {
        stopLoop();
        renderFrame();
      } else {
        ensureLoop();
      }
    };
    section.addEventListener("orbital-toggle", handleMotionToggle);

    renderFrame();
    ensureLoop();

    return () => {
      disposed = true;
      stopLoop();
      io.disconnect();
      motionMq.removeEventListener("change", handleMotionPrefChange);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("resize", handleResize);
      section.removeEventListener("orbital-toggle", handleMotionToggle);
      canvas.removeEventListener("pointerdown", handlePointerDown);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerup", handlePointerUp);
      canvas.removeEventListener("pointercancel", handlePointerCancel);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);

      toonMap.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      eqGeo.dispose();
      eqMat.dispose();
      secondaryRingGeo.dispose();
      secondaryRingMat.dispose();
      beadGeo.dispose();
      beadMatLime.dispose();
      beadMatBone.dispose();
      matGeo.dispose();
      imgGeo.dispose();
      borderGeo.dispose();
      matAlpha?.dispose();
      imgAlpha?.dispose();
      for (const entry of plateEntries) {
        entry.texture.dispose();
        entry.matMeshMat.dispose();
        entry.imgMeshMat.dispose();
        entry.borderMat.dispose();
      }
      renderer?.dispose();
      if (host.contains(canvas)) {
        host.removeChild(canvas);
      }
    };
  }, [plates]);

  const togglePause = () => {
    setIsPaused((prev) => {
      const next = !prev;
      pausedRef.current = next;
      sectionRef.current?.dispatchEvent(new Event("orbital-toggle"));
      return next;
    });
  };

  return (
    <main
      id="main-content"
      ref={sectionRef}
      className="hero-surface dark-surface flex min-h-[100dvh] flex-col justify-between"
    >
      <TopoContours variant="hero" />

      <FloatingNav theme="dark" activeRoute="home" />

      {/* Three.js interactive globe mount */}
      <div
        ref={canvasHostRef}
        className={`absolute inset-0 z-[1] transition-opacity duration-300 ${
          webglReady && !webglFailed ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Crisp static ivory-matted fallback (pre-hydration or WebGL unavailable) */}
      {(!webglReady || webglFailed) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center overflow-hidden"
        >
          <div className="relative h-[min(78vw,560px)] w-[min(78vw,560px)] rounded-full border border-[var(--hairline-dark-strong)]">
            <div className="absolute inset-[14%] rounded-full border border-[var(--accent-lime)] opacity-45" />
            {plates.slice(0, 8).map((plate, idx) => {
              const angle = (idx / 8) * Math.PI * 2;
              const x = 50 + Math.cos(angle) * 44;
              const y = 50 + Math.sin(angle) * 44;
              return (
                <div
                  key={plate.id}
                  className="absolute -translate-x-1/2 -translate-y-1/2 rounded-[8px] bg-[var(--bone)] p-1.5"
                  style={{ left: `${x}%`, top: `${y}%` }}
                >
                  <img
                    src={plate.src}
                    alt=""
                    width={96}
                    height={72}
                    className="h-[64px] w-[88px] rounded-[4px] object-cover"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Soft text-core readability veil that preserves cel-shaded sphere depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--olive-ink) 52%, transparent) 0%, color-mix(in srgb, var(--olive-ink) 16%, transparent) 28%, transparent 50%)",
        }}
      />

      {/* Top breathing spacer under floating pills */}
      <div className="h-20 shrink-0" aria-hidden="true" />

      {/* Center monumental lockup (separate stacked display lines, zero italic splits) */}
      <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-[1100px] flex-col items-center px-6 text-center">
        <h1 className="font-display tracking-[-0.03em]">
          <span className="block text-[clamp(2rem,4.6vw,3.6rem)] leading-[0.98] text-[var(--bone)]">
            Rehan Khan
          </span>
          <span className="mt-1 block text-[clamp(4.25rem,13.5vw,11.5rem)] leading-[0.86] text-[var(--accent-lime)]">
            WELCOME
          </span>
        </h1>
        <p className="mt-5 max-w-[46ch] text-base leading-[1.55] text-[var(--bone-muted)] sm:text-lg">
          {tagline}
        </p>
        <div className="pointer-events-auto mt-8">
          <TransitionLink
            href="/archive"
            transitionLabel="Archive"
            className="ticket-cta"
          >
            <span className="ticket-cta-face">
              <span>Enter archive</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </TransitionLink>
        </div>
      </div>

      {/* Bottom-right control cluster only (keeps bottom-left clear of Next.js dev indicator) */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1600px] flex-wrap items-center justify-end gap-3 px-5 pb-5 sm:px-8 sm:pb-6">
        <span
          aria-live="polite"
          className="text-sm font-medium text-[var(--bone)]"
        >
          {hoveredTitle ? hoveredTitle : ""}
        </span>
        <span className="tabular text-sm text-[var(--bone-muted)]">
          {plates.length} plates
        </span>
        {!reducedMotion && !webglFailed && (
          <button
            type="button"
            onClick={togglePause}
            className="dark-control-btn"
          >
            {isPaused ? (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Resume orbit</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pause orbit</span>
              </>
            )}
          </button>
        )}
      </div>
    </main>
  );
}
