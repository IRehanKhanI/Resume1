"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { FilterDiscipline } from "@/lib/types";
import FloatingNav from "./FloatingNav";
import {
  TransitionLink,
  useScreenTransition,
  type ExplodeMode,
} from "./ScreenTransitionProvider";

interface LaptopHeroProps {
  totalCount: number;
}

interface InteractiveKeyDef {
  id: string;
  nodeName: string;
  keyLabel: string;
  actionLabel: string;
  href?: string;
  filterOverride?: FilterDiscipline;
  explodeMode?: ExplodeMode;
  matchKeys: string[];
  pinOffsetY: number;
  showInStrip?: boolean;
}

const INTERACTIVE_KEYS: InteractiveKeyDef[] = [
  {
    id: "space",
    nodeName: "Key_Group_SPACE",
    keyLabel: "SPACE",
    actionLabel: "About",
    href: "/about",
    explodeMode: "keyboard-wave",
    matchKeys: [" "],
    pinOffsetY: 0.14,
    showInStrip: true,
  },
  {
    id: "enter",
    nodeName: "Key_ENTER",
    keyLabel: "ENTER",
    actionLabel: "Archive",
    href: "/archive",
    filterOverride: "All",
    explodeMode: "radial",
    matchKeys: ["Enter"],
    pinOffsetY: 0.15,
    showInStrip: true,
  },
  {
    id: "esc",
    nodeName: "Key_ESC",
    keyLabel: "ESC",
    actionLabel: "Explode",
    matchKeys: ["Escape"],
    pinOffsetY: 0.18,
    showInStrip: true,
  },
  {
    id: "w",
    nodeName: "Key_Group_W",
    keyLabel: "W",
    actionLabel: "Web",
    href: "/archive?filter=Web",
    filterOverride: "Web",
    explodeMode: "display-peel",
    matchKeys: ["w", "W"],
    pinOffsetY: 0.16,
  },
  {
    id: "i",
    nodeName: "Key_I",
    keyLabel: "I",
    actionLabel: "IoT",
    href: "/archive?filter=IoT",
    filterOverride: "IoT",
    explodeMode: "port-burst",
    matchKeys: ["i", "I"],
    pinOffsetY: 0.16,
  },
  {
    id: "3",
    nodeName: "Key_3",
    keyLabel: "3",
    actionLabel: "3D",
    href: "/archive?filter=3D",
    filterOverride: "3D",
    explodeMode: "helical",
    matchKeys: ["3"],
    pinOffsetY: 0.17,
  },
  {
    id: "n",
    nodeName: "Key_N",
    keyLabel: "N",
    actionLabel: "Notes",
    href: "/archive?filter=Notes",
    filterOverride: "Notes",
    explodeMode: "domino",
    matchKeys: ["n", "N"],
    pinOffsetY: 0.15,
  },
];

const MODEL_URL = "/models/rog_strix_g16.glb";
const DRAG_THRESHOLD_PX = 6;
const DAMPING = 0.9;

type PartKind =
  | "bottom"
  | "shell"
  | "deck"
  | "well"
  | "trackpad"
  | "lightbar"
  | "port-left"
  | "port-right"
  | "vent-rear"
  | "rear-trim"
  | "hinge"
  | "key"
  | "lid-shell"
  | "lid-graphic"
  | "lid-trim"
  | "display-bezel"
  | "display-logo"
  | "display-screen";

interface AnimatedPart {
  obj: THREE.Object3D;
  kind: PartKind;
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  dir: THREE.Vector3;
  worldCenter: THREE.Vector3;
  keyOrder: number;
  spaceDist: number;
  randomSeed: number;
  interactiveKeyId?: string;
}

interface ScreenColors {
  stageDeep: string;
  oliveSurface: string;
  bone: string;
  boneMuted: string;
  lime: string;
  hairlineDark: string;
}

function readToken(styles: CSSStyleDeclaration, name: string, fallback: string) {
  return styles.getPropertyValue(name).trim() || fallback;
}

function readTokenColor(
  styles: CSSStyleDeclaration,
  name: string,
  fallback: string
) {
  return new THREE.Color().setStyle(readToken(styles, name, fallback));
}

function classifyChassisPart(name: string): PartKind {
  if (name === "Bottom_Plate") return "bottom";
  if (name === "Chassis_Shell") return "shell";
  if (name === "Keyboard_Deck") return "deck";
  if (name === "Keyboard_Well") return "well";
  if (name.startsWith("Trackpad")) return "trackpad";
  if (name === "Front_Aura_Lightbar") return "lightbar";
  if (name.startsWith("Port_Left")) return "port-left";
  if (name.startsWith("Port_Right")) return "port-right";
  if (name.startsWith("Vent_Fin")) return "vent-rear";
  if (name.startsWith("Rear_Deck") || name.startsWith("Status_LED")) {
    return "rear-trim";
  }
  if (name.startsWith("Hinge_")) return "hinge";
  return "key";
}

function classifyLidPart(name: string): PartKind {
  if (name === "Display_Screen") return "display-screen";
  if (name === "Display_Logo") return "display-logo";
  if (name === "Display_Bezel") return "display-bezel";
  if (name.startsWith("Lid_Graphic")) return "lid-graphic";
  if (name.startsWith("Lid_Trim")) return "lid-trim";
  return "lid-shell";
}

function createBokehTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    g.addColorStop(0, "rgba(255,255,255,0.72)");
    g.addColorStop(0.32, "rgba(255,255,255,0.34)");
    g.addColorStop(0.68, "rgba(255,255,255,0.08)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function drawScreenCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  colors: ScreenColors,
  totalCount: number,
  hovered: InteractiveKeyDef | null,
  explodedPct: number
) {
  ctx.fillStyle = colors.stageDeep;
  ctx.fillRect(0, 0, w, h);

  // Clean horizontal/vertical architectural hairlines (zero oval spirals)
  ctx.strokeStyle = colors.hairlineDark;
  ctx.lineWidth = 1.5;
  for (let gx = 160; gx < w; gx += 160) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 160; gy < h; gy += 160) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  // Quiet top header
  ctx.fillStyle = colors.boneMuted;
  ctx.font = '500 22px "Host Grotesk", Helvetica, Arial, sans-serif';
  ctx.fillText("Rehan Khan", 68, 76);
  ctx.textAlign = "right";
  ctx.fillText(`${totalCount} builds`, w - 68, 76);
  ctx.textAlign = "left";

  // Center display graphic (no duplicate hero WELCOME copy)
  if (hovered) {
    ctx.fillStyle = colors.lime;
    ctx.fillRect(68, 256, 152, 54);
    ctx.fillStyle = colors.stageDeep;
    ctx.font = '700 26px "Host Grotesk", Helvetica, Arial, sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(hovered.keyLabel, 144, 292);
    ctx.textAlign = "left";

    ctx.fillStyle = colors.bone;
    ctx.font = '700 120px "Host Grotesk", Helvetica, Arial, sans-serif';
    ctx.fillText(hovered.actionLabel, 68, 444);

    ctx.fillStyle = colors.boneMuted;
    ctx.font = '400 28px "Host Grotesk", Helvetica, Arial, sans-serif';
    ctx.fillText(
      hovered.id === "esc"
        ? "Toggle the exploded hardware view."
        : "Click this keycap or press it on your keyboard.",
      68,
      504
    );
  } else {
    ctx.fillStyle = colors.lime;
    ctx.fillRect(68, 272, 58, 6);

    ctx.fillStyle = colors.bone;
    ctx.font = '700 144px "Host Grotesk", Helvetica, Arial, sans-serif';
    ctx.fillText("RK", 64, 434);

    ctx.fillStyle = colors.boneMuted;
    ctx.font = '400 28px "Host Grotesk", Helvetica, Arial, sans-serif';
    ctx.fillText(
      explodedPct > 0.2
        ? `Hardware separated at ${Math.round(explodedPct * 100)}%`
        : "Scroll to inspect. Hover keys to navigate.",
      68,
      502
    );
  }

  // Minimal 3-key footer bar
  ctx.fillStyle = colors.hairlineDark;
  ctx.fillRect(68, h - 114, w - 136, 1.5);
  const foot = [
    ["SPACE", "About"],
    ["ENTER", "Archive"],
    ["ESC", "Explode"],
  ];
  let x = 68;
  ctx.font = '600 20px "Host Grotesk", Helvetica, Arial, sans-serif';
  for (const [k, label] of foot) {
    const active = hovered?.keyLabel === k;
    const kw = ctx.measureText(k).width + 22;
    ctx.fillStyle = active ? colors.lime : colors.oliveSurface;
    ctx.fillRect(x, h - 82, kw, 34);
    ctx.fillStyle = active ? colors.stageDeep : colors.lime;
    ctx.fillText(k, x + 11, h - 58);
    x += kw + 12;
    ctx.fillStyle = active ? colors.bone : colors.boneMuted;
    ctx.fillText(label, x, h - 58);
    x += ctx.measureText(label).width + 44;
  }
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

function easeInOutQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

export default function LaptopHero({ totalCount }: LaptopHeroProps) {
  const { navigate, prefetch, registerBeforeNavigate } = useScreenTransition();

  const outerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const sceneTitleRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  const [modelReady, setModelReady] = useState(false);
  const [modelFailed, setModelFailed] = useState(false);
  const [hoveredKey, setHoveredKey] = useState<InteractiveKeyDef | null>(null);
  const [manualExploded, setManualExploded] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const navigateRef = useRef(navigate);
  const prefetchRef = useRef(prefetch);
  const manualExplodeRef = useRef(false);
  const pausedRef = useRef(false);
  const hoverAnyRef = useRef(false);
  const scrollTargetRef = useRef(0);
  const autoNavFiredRef = useRef(false);
  const reducedMotionRef = useRef(false);

  navigateRef.current = navigate;
  prefetchRef.current = prefetch;
  manualExplodeRef.current = manualExploded;
  pausedRef.current = isPaused;

  const exitExplodeFnRef = useRef<
    ((mode: ExplodeMode) => Promise<void>) | null
  >(null);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const flashKeyRef = useRef<((id: string) => void) | null>(null);

  useEffect(() => {
    prefetch("/archive");
    prefetch("/about");
    prefetch("/archive?filter=Web");
    prefetch("/archive?filter=IoT");
    prefetch("/archive?filter=3D");
    prefetch("/archive?filter=Notes");
  }, [prefetch]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReducedMotion(mq.matches);
      reducedMotionRef.current = mq.matches;
      requestRenderRef.current?.();
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    registerBeforeNavigate((_href, explodeMode) => {
      const fn = exitExplodeFnRef.current;
      if (fn) {
        return fn(explodeMode);
      }
      return undefined;
    });
    return () => registerBeforeNavigate(null);
  }, [registerBeforeNavigate]);

  // Smooth scroll progress inside the 280svh pinned runway
  useEffect(() => {
    const onScroll = () => {
      const el = outerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, -rect.top / maxScroll));
      scrollTargetRef.current = progress;
      if (progress < 0.78) {
        autoNavFiredRef.current = false;
      } else if (progress >= 0.96 && !autoNavFiredRef.current) {
        autoNavFiredRef.current = true;
        navigateRef.current("/archive", {
          label: "Archive",
          explodeMode: "radial",
        });
      }
      requestRenderRef.current?.();
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const triggerKeyAction = useCallback((def: InteractiveKeyDef) => {
    flashKeyRef.current?.(def.id);
    if (def.id === "esc") {
      setManualExploded((prev) => {
        const next = !prev;
        manualExplodeRef.current = next;
        requestRenderRef.current?.();
        return next;
      });
      return;
    }
    if (def.href) {
      navigateRef.current(def.href, {
        label: def.actionLabel,
        filterOverride: def.filterOverride,
        explodeMode: def.explodeMode,
      });
    }
  }, []);

  // Physical keyboard shortcuts matching the interactive laptop keys
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.tagName === "BUTTON" ||
          target.tagName === "A" ||
          target.isContentEditable)
      ) {
        return;
      }
      const matched = INTERACTIVE_KEYS.find((k) => k.matchKeys.includes(e.key));
      if (!matched) return;
      e.preventDefault();
      triggerKeyAction(matched);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [triggerKeyAction]);

  // Three.js low-key studio scene, scroll camera push-in, DoF bokeh specks, and explode engine
  useEffect(() => {
    const outer = outerRef.current;
    const host = canvasHostRef.current;
    if (!outer || !host) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setModelFailed(true);
      return;
    }

    const styles = getComputedStyle(document.documentElement);
    const stageDeepColor = readTokenColor(
      styles,
      "--stage-deep",
      "rgb(12, 13, 10)"
    );
    const oliveLit = readTokenColor(styles, "--olive-lit", "rgb(69, 73, 58)");
    const oliveMid = readTokenColor(styles, "--olive-mid", "rgb(47, 50, 40)");
    const boneColor = readTokenColor(styles, "--bone", "rgb(242, 239, 233)");
    const limeColor = readTokenColor(
      styles,
      "--accent-lime",
      "rgb(212, 242, 60)"
    );
    const screenColors: ScreenColors = {
      stageDeep: readToken(styles, "--stage-deep", "rgb(12, 13, 10)"),
      oliveSurface: readToken(styles, "--olive-surface", "rgb(29, 31, 25)"),
      bone: readToken(styles, "--bone", "rgb(242, 239, 233)"),
      boneMuted: readToken(styles, "--bone-muted", "rgb(179, 176, 163)"),
      lime: readToken(styles, "--accent-lime", "rgb(212, 242, 60)"),
      hairlineDark: readToken(
        styles,
        "--hairline-dark",
        "rgba(242, 239, 233, 0.16)"
      ),
    };

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(host.clientWidth || 1, host.clientHeight || 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    host.innerHTML = "";
    host.appendChild(renderer.domElement);
    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.touchAction = "pan-y";
    canvas.style.cursor = "grab";
    canvas.setAttribute("aria-hidden", "true");

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(stageDeepColor.getHex(), 0.042);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.48;

    const camera = new THREE.PerspectiveCamera(
      34,
      Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight),
      0.1,
      80
    );

    const updateCameraSize = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      camera.aspect = Math.max(0.32, w / Math.max(1, h));
      camera.updateProjectionMatrix();
      renderer?.setSize(w, h);
    };
    updateCameraSize();

    // True low-key cinematic lighting (no flat daylight wash)
    const ambient = new THREE.AmbientLight(boneColor, 0.16);
    scene.add(ambient);

    const keySpot = new THREE.SpotLight(boneColor, 34, 28, 0.46, 0.88, 1.4);
    keySpot.position.set(4.2, 6.8, 5.4);
    keySpot.target.position.set(0, 0, 0);
    scene.add(keySpot);
    scene.add(keySpot.target);

    const rimSpot = new THREE.SpotLight(limeColor, 20, 24, 0.56, 0.9, 1.4);
    rimSpot.position.set(-4.6, 4.4, -5.2);
    rimSpot.target.position.set(0, 0.2, 0);
    scene.add(rimSpot);
    scene.add(rimSpot.target);

    const fillPoint = new THREE.PointLight(boneColor, 3.8, 12, 1.6);
    fillPoint.position.set(-2.6, 0.6, 4.2);
    scene.add(fillPoint);

    // Subtle defocused close-to-camera lens-bokeh specks (adds shallow DoF without hiding alpha text behind!)
    const bokehTex = createBokehTexture();
    const bokehCount = 26;
    const bokehPos = new Float32Array(bokehCount * 3);
    for (let i = 0; i < bokehCount; i++) {
      const seed = Math.sin(i * 91.7) * 10000;
      const r1 = seed - Math.floor(seed);
      const s2 = Math.sin(i * 47.3 + 1.2) * 10000;
      const r2 = s2 - Math.floor(s2);
      const s3 = Math.sin(i * 19.1 + 3.4) * 10000;
      const r3 = s3 - Math.floor(s3);
      bokehPos[i * 3] = (r1 - 0.5) * 9.5;
      bokehPos[i * 3 + 1] = (r2 - 0.5) * 5.6;
      // Place specks in near foreground and deep background for authentic lens depth
      bokehPos[i * 3 + 2] = i % 3 === 0 ? 2.4 + r3 * 1.9 : -3.2 - r3 * 4.5;
    }
    const bokehGeo = new THREE.BufferGeometry();
    bokehGeo.setAttribute("position", new THREE.BufferAttribute(bokehPos, 3));
    const bokehMat = new THREE.PointsMaterial({
      color: boneColor,
      map: bokehTex,
      size: 0.28,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const bokehPoints = new THREE.Points(bokehGeo, bokehMat);
    scene.add(bokehPoints);

    // Master wrapper centered directly in front of the monumental REHAN KHAN background type
    const laptopRig = new THREE.Group();
    scene.add(laptopRig);

    // Live CanvasTexture for the ROG Strix display screen (flipY = true per UV math)
    const screenCanvas = document.createElement("canvas");
    screenCanvas.width = 1280;
    screenCanvas.height = 800;
    const screenCtx = screenCanvas.getContext("2d");
    const screenTex = new THREE.CanvasTexture(screenCanvas);
    screenTex.flipY = true;
    screenTex.colorSpace = THREE.SRGBColorSpace;
    screenTex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    let lastScreenSig = "";

    const updateScreenCanvas = (
      hovered: InteractiveKeyDef | null,
      explodedPct: number
    ) => {
      if (!screenCtx) return;
      const bucket = Math.round(explodedPct * 20);
      const sig = `${hovered?.id ?? "none"}_${bucket}`;
      if (sig === lastScreenSig) return;
      lastScreenSig = sig;
      drawScreenCanvas(
        screenCtx,
        screenCanvas.width,
        screenCanvas.height,
        screenColors,
        totalCount,
        hovered,
        explodedPct
      );
      screenTex.needsUpdate = true;
    };
    updateScreenCanvas(null, 0);

    const interactiveLookup = new Map<string, InteractiveKeyDef>(
      INTERACTIVE_KEYS.map((k) => [k.nodeName, k])
    );

    const parts: AnimatedPart[] = [];
    const interactiveObjs = new Map<string, THREE.Object3D>();
    const interactiveMeshes: THREE.Mesh[] = [];
    const interactiveMaterials = new Map<string, THREE.MeshStandardMaterial[]>();
    const pipMeshes: THREE.Mesh[] = [];
    const disposedGeos = new Set<THREE.BufferGeometry>([bokehGeo]);
    const disposedMats = new Set<THREE.Material>([bokehMat]);

    let rootModel: THREE.Object3D | null = null;
    let lidPivot: THREE.Object3D | null = null;
    let lidBasePos = new THREE.Vector3();
    let lidBaseRotX = 0;
    let lidPeelSign = -1;
    let disposed = false;

    let loadReveal = 0;
    let loadRevealStart = 0;
    let scrollSmooth = 0;
    let explodeLevel = 0;
    let exitMode: ExplodeMode | null = null;
    let exitProgress = 0;
    let exitStart = 0;
    let exitResolve: (() => void) | null = null;

    let yaw = -0.26;
    let pitch = 0.22;
    let targetYaw = -0.26;
    let targetPitch = 0.22;
    let velYaw = 0;
    let velPitch = 0;
    let isDragging = false;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastX = 0;
    let lastY = 0;
    let movedDist = 0;

    let hoveredDef: InteractiveKeyDef | null = null;
    const keyHoverLift: Record<string, number> = {};
    const keyFlash: Record<string, number> = {};
    for (const k of INTERACTIVE_KEYS) {
      keyHoverLift[k.id] = 0;
      keyFlash[k.id] = 0;
    }

    let inView = true;
    let tabVisible = document.visibilityState === "visible";
    let contextLost = false;
    let rafId: number | null = null;
    let lastFrameTime = performance.now();

    const tempVec = new THREE.Vector3();
    const boxTmp = new THREE.Box3();
    const centerTmp = new THREE.Vector3();
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const pipGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.008, 12);
    const pipMatBase = new THREE.MeshBasicMaterial({ color: limeColor });
    disposedGeos.add(pipGeo);
    disposedMats.add(pipMatBase);

    const registerPart = (
      obj: THREE.Object3D,
      kind: PartKind,
      idx: number,
      total: number,
      interactiveDef?: InteractiveKeyDef
    ) => {
      boxTmp.setFromObject(obj);
      boxTmp.getCenter(centerTmp);
      const dir = centerTmp.clone().sub(new THREE.Vector3(0, 0.35, -0.25));
      if (dir.lengthSq() < 0.0001) dir.set(0, 1, 0);
      dir.normalize();

      const keyOrder = THREE.MathUtils.clamp(
        ((centerTmp.x + 1.45) / 2.9) * 0.65 +
          ((centerTmp.z + 0.85) / 1.2) * 0.35,
        0,
        1
      );
      const spaceDist = Math.hypot(centerTmp.x + 0.19, centerTmp.z - 0.17);
      const seed = Math.sin(idx * 12.9898 + total * 78.233) * 43758.5453;

      parts.push({
        obj,
        kind,
        basePos: obj.position.clone(),
        baseRot: obj.rotation.clone(),
        dir,
        worldCenter: centerTmp.clone(),
        keyOrder,
        spaceDist,
        randomSeed: seed - Math.floor(seed),
        interactiveKeyId: interactiveDef?.id,
      });
    };

    const applyFrame = (nowMs: number) => {
      if (!renderer || disposed || !rootModel) return;

      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameTime) / 1000));
      lastFrameTime = nowMs;

      if (loadReveal < 1) {
        loadReveal = reducedMotionRef.current
          ? 1
          : Math.min(1, (nowMs - loadRevealStart) / 520);
      }
      const openEase = easeOutCubic(loadReveal);

      // Smooth scroll progress (drives camera push-in immediately on scroll!)
      if (reducedMotionRef.current) {
        scrollSmooth = scrollTargetRef.current;
      } else {
        scrollSmooth +=
          (scrollTargetRef.current - scrollSmooth) * Math.min(1, dt * 10);
        if (Math.abs(scrollTargetRef.current - scrollSmooth) < 0.001) {
          scrollSmooth = scrollTargetRef.current;
        }
      }

      // Explode starts early on scroll (0.12 -> 0.92) or immediately via ESC toggle
      const scrollExplode = Math.max(
        0,
        Math.min(1, (scrollSmooth - 0.1) / 0.82)
      );
      const desiredExplode = manualExplodeRef.current
        ? Math.max(scrollExplode, 1)
        : scrollExplode;

      if (reducedMotionRef.current) {
        explodeLevel = desiredExplode;
      } else {
        explodeLevel += (desiredExplode - explodeLevel) * Math.min(1, dt * 11);
        if (Math.abs(desiredExplode - explodeLevel) < 0.001) {
          explodeLevel = desiredExplode;
        }
      }

      // Exit navigation explode burst
      let exitEased = 0;
      if (exitMode) {
        exitProgress = Math.min(1, Math.max(0, (nowMs - exitStart) / 310));
        exitEased = easeOutCubic(exitProgress);
        if (exitProgress >= 1 && exitResolve) {
          const resolve = exitResolve;
          exitResolve = null;
          resolve();
        }
      }

      // Gentle breathing float + ambient bokeh drift
      const idleFloat =
        !reducedMotionRef.current && !pausedRef.current && !exitMode
          ? Math.sin(nowMs * 0.0011) * 0.04
          : 0;

      if (!reducedMotionRef.current && !pausedRef.current) {
        bokehPoints.rotation.y = Math.sin(nowMs * 0.00018) * 0.12 + yaw * 0.2;
        bokehPoints.position.y = Math.cos(nowMs * 0.00024) * 0.14;
      }

      // Orbit damping
      if (!isDragging) {
        if (
          !reducedMotionRef.current &&
          !pausedRef.current &&
          !hoverAnyRef.current &&
          !exitMode
        ) {
          targetYaw =
            -0.26 +
            Math.sin(nowMs * 0.00042) * 0.1 +
            scrollSmooth * 0.56;
          targetPitch = 0.2 + scrollSmooth * 0.18;
        }
        yaw += (targetYaw - yaw) * Math.min(1, dt * 6.5) + velYaw;
        pitch = THREE.MathUtils.clamp(
          pitch + (targetPitch - pitch) * Math.min(1, dt * 6.5) + velPitch,
          -0.2,
          0.92
        );
        velYaw *= DAMPING;
        velPitch *= DAMPING;
      }

      // Scroll camera push-in: zooms close immediately as user scrolls (0 -> 0.42),
      // then opens back slightly during full vertical explode so all 84 keys stay framed.
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      const aspect = Math.max(0.35, w / Math.max(1, h));
      const halfTan = Math.tan((34 * Math.PI) / 360);
      const baseDist = Math.max(
        6.9,
        Math.min(14.5, Math.max(2.35 / halfTan, 2.25 / (halfTan * aspect)))
      );
      const pushInPhase = Math.sin(Math.min(1, scrollSmooth * 1.45) * Math.PI);
      const explodePullback = explodeLevel * 1.15;
      const camZ = Math.max(
        5.4,
        baseDist - pushInPhase * 1.85 + explodePullback
      );
      const camY = 0.28 + scrollSmooth * 0.42;
      camera.position.set(0, camY, camZ);
      camera.lookAt(0, -0.02 + explodeLevel * 0.08, 0);

      // Rack-focus depth of field on the giant background REHAN KHAN type
      const titleEl = sceneTitleRef.current;
      if (titleEl) {
        const focusBlur = Math.min(7, scrollSmooth * 9.5 + explodeLevel * 2);
        const titleScale = 1 - scrollSmooth * 0.06;
        const titleOpacity = Math.max(0.16, 0.92 - scrollSmooth * 0.85);
        titleEl.style.filter =
          reducedMotionRef.current || focusBlur < 0.2
            ? "none"
            : `blur(${focusBlur.toFixed(1)}px)`;
        titleEl.style.opacity = titleOpacity.toFixed(3);
        titleEl.style.transform = `translate3d(${(-yaw * 18).toFixed(1)}px, ${(
          -scrollSmooth * 24
        ).toFixed(1)}px, 0) scale(${titleScale.toFixed(3)})`;
      }

      // Centered hero laptop directly in front of REHAN KHAN
      laptopRig.position.set(0, -0.18 + idleFloat + explodeLevel * 0.14, 0);
      laptopRig.rotation.set(
        pitch,
        yaw + exitEased * (exitMode === "helical" ? 0.55 : 0.1),
        0
      );

      // Lid hinge opening & explode lift
      if (lidPivot) {
        const closedOffset = (1 - openEase) * 0.62;
        const scrollLean = -explodeLevel * 0.14;
        const exitLift =
          exitMode === "keyboard-wave"
            ? exitEased * 2.4
            : exitMode === "display-peel"
            ? exitEased * 0.5
            : exitMode === "radial"
            ? exitEased * 1.15
            : exitMode === "helical"
            ? exitEased * 0.9
            : exitMode === "domino"
            ? exitEased * 0.85
            : 0;
        const exitZ =
          exitMode === "display-peel"
            ? exitEased * 1.5
            : exitMode === "radial"
            ? -exitEased * 0.9
            : 0;
        lidPivot.position.set(
          lidBasePos.x,
          lidBasePos.y + explodeLevel * 0.68 + exitLift,
          lidBasePos.z - explodeLevel * 0.3 + exitZ
        );
        lidPivot.rotation.x = lidBaseRotX + closedOffset + scrollLean;
      }

      // Subtle keycap rim highlight on mapped interactive keys
      for (const def of INTERACTIVE_KEYS) {
        const want = hoveredDef?.id === def.id ? 1 : 0;
        keyHoverLift[def.id] = reducedMotionRef.current
          ? want
          : keyHoverLift[def.id] +
            (want - keyHoverLift[def.id]) * Math.min(1, dt * 18);
        if (keyFlash[def.id] > 0) {
          keyFlash[def.id] = Math.max(0, keyFlash[def.id] - dt * 4.5);
        }

        const mats = interactiveMaterials.get(def.id);
        if (mats) {
          const glow =
            0.14 + keyHoverLift[def.id] * 0.65 + keyFlash[def.id] * 0.95;
          for (const mat of mats) {
            mat.emissive.copy(limeColor);
            mat.emissiveIntensity = glow;
          }
        }
      }

      // Apply full layered CAD explode + per-destination exit explode
      const s = easeInOutQuad(explodeLevel);
      for (const part of parts) {
        let ox = 0;
        let oy = 0;
        let oz = 0;
        let rx = 0;
        let ry = 0;
        let rz = 0;

        if (s > 0.001) {
          switch (part.kind) {
            case "bottom":
              oy -= 0.78 * s;
              break;
            case "shell":
              oy -= 0.26 * s;
              break;
            case "lightbar":
              oz += 0.78 * s;
              oy -= 0.04 * s;
              break;
            case "trackpad":
              oy += 0.46 * s;
              oz += 0.44 * s;
              break;
            case "deck":
              oy += 0.24 * s;
              break;
            case "well":
              oy += 0.48 * s;
              break;
            case "port-left":
              ox -= 0.6 * s;
              oy += (part.randomSeed - 0.5) * 0.16 * s;
              break;
            case "port-right":
              ox += 0.6 * s;
              oy += (part.randomSeed - 0.5) * 0.16 * s;
              break;
            case "vent-rear":
              oz -= 0.64 * s;
              oy += (part.randomSeed - 0.3) * 0.2 * s;
              break;
            case "rear-trim":
              oz -= 0.34 * s;
              oy += 0.4 * s;
              break;
            case "hinge":
              oy += 0.36 * s;
              ox += (part.worldCenter.x >= 0 ? 0.38 : -0.38) * s;
              break;
            case "key":
              oy += (0.68 + part.keyOrder * 0.5) * s;
              break;
            case "display-screen":
              oy += lidPeelSign * 0.42 * s;
              break;
            case "display-logo":
              oy += lidPeelSign * 0.6 * s;
              break;
            case "display-bezel":
              oy += lidPeelSign * 0.22 * s;
              break;
            case "lid-shell":
              oy -= lidPeelSign * 0.24 * s;
              break;
            case "lid-graphic":
              oy -= lidPeelSign * 0.52 * s;
              break;
            case "lid-trim":
              oy -= lidPeelSign * 0.78 * s;
              break;
          }
        }

        if (part.interactiveKeyId) {
          oy +=
            keyHoverLift[part.interactiveKeyId] * 0.06 +
            keyFlash[part.interactiveKeyId] * -0.045;
        }

        if (exitMode && exitEased > 0.001) {
          const t = exitEased;
          if (exitMode === "radial") {
            const amp = part.kind === "key" ? 2.4 : 2.9;
            ox += part.dir.x * amp * t;
            oy += (part.dir.y * amp + 0.6) * t;
            oz += part.dir.z * amp * t;
            rx += (part.randomSeed - 0.5) * 1.4 * t;
            ry += (part.randomSeed - 0.5) * 1.6 * t;
          } else if (exitMode === "keyboard-wave") {
            if (part.kind === "key") {
              const localWave = easeOutCubic(
                Math.min(1, Math.max(0, t * 1.5 - part.spaceDist * 0.25))
              );
              oy += localWave * 2.6;
              oz += (part.worldCenter.z - 0.17) * localWave * 0.55;
              rx += localWave * 0.45;
            } else if (part.kind === "bottom" || part.kind === "shell") {
              oy -= 2.2 * t;
            } else if (part.kind === "port-left") {
              ox -= 2.4 * t;
            } else if (part.kind === "port-right") {
              ox += 2.4 * t;
            } else if (part.kind === "display-screen") {
              oy += lidPeelSign * 1.8 * t;
            } else if (
              part.kind === "lid-shell" ||
              part.kind === "lid-graphic"
            ) {
              oy -= lidPeelSign * 1.4 * t;
            } else {
              oy += 0.9 * t;
            }
          } else if (exitMode === "helical") {
            const ang = t * 2.1 + part.randomSeed * 0.8 + part.keyOrder * 0.9;
            const r = 1.2 + part.spaceDist * 1.1;
            ox += Math.cos(ang) * r * t;
            oz += Math.sin(ang) * r * t;
            oy +=
              (0.5 +
                part.keyOrder * 2.1 -
                (part.kind === "bottom" ? 2.4 : 0)) *
              t;
            ry += t * 1.6;
          } else if (exitMode === "port-burst") {
            if (part.kind === "port-left") {
              ox -= 3.8 * t;
              oy += (part.randomSeed - 0.5) * 0.8 * t;
            } else if (part.kind === "port-right") {
              ox += 3.8 * t;
              oy += (part.randomSeed - 0.5) * 0.8 * t;
            } else if (part.kind === "vent-rear" || part.kind === "rear-trim") {
              oz -= 3.6 * t;
              oy += 0.45 * t;
            } else if (part.kind === "lightbar") {
              oz += 3.2 * t;
            } else if (part.kind === "hinge") {
              ox += (part.worldCenter.x >= 0 ? 2.5 : -2.5) * t;
              oy += 1.2 * t;
            } else if (part.kind === "key") {
              oy += 0.9 * t;
            } else if (part.kind === "bottom") {
              oy -= 1.4 * t;
            }
          } else if (exitMode === "display-peel") {
            if (part.kind === "display-screen") {
              oy += lidPeelSign * 3.1 * t;
            } else if (part.kind === "display-logo") {
              oy += lidPeelSign * 3.8 * t;
            } else if (part.kind === "display-bezel") {
              oy += lidPeelSign * 2.1 * t;
            } else if (part.kind === "lid-shell") {
              oy -= lidPeelSign * 1.6 * t;
            } else if (
              part.kind === "lid-graphic" ||
              part.kind === "lid-trim"
            ) {
              oy -= lidPeelSign * 2.8 * t;
            } else if (part.kind === "key") {
              oz += 1.1 * t;
              oy += 0.5 * part.keyOrder * t;
            } else if (part.kind === "trackpad" || part.kind === "lightbar") {
              oz += 2.2 * t;
            }
          } else if (exitMode === "domino") {
            const localWave = easeOutCubic(
              Math.min(1, Math.max(0, t * 1.65 - part.keyOrder * 0.65))
            );
            oy += localWave * (part.kind === "key" ? 2.5 : 1.1);
            oz += localWave * 0.35;
            rz += localWave * (part.kind === "key" ? 0.65 : 0.12);
          }
        }

        part.obj.position.set(
          part.basePos.x + ox,
          part.basePos.y + oy,
          part.basePos.z + oz
        );
        part.obj.rotation.set(
          part.baseRot.x + rx,
          part.baseRot.y + ry,
          part.baseRot.z + rz
        );
      }

      updateScreenCanvas(hoveredDef, explodeLevel);
      renderer.render(scene, camera);

      // Show ONLY the single hovered key tooltip (never overlapping multi-pin clutter!)
      const tooltipEl = tooltipRef.current;
      if (tooltipEl && hoveredDef && !exitMode) {
        laptopRig.updateMatrixWorld(true);
        const keyObj = interactiveObjs.get(hoveredDef.id);
        if (keyObj) {
          boxTmp.setFromObject(keyObj);
          boxTmp.getCenter(tempVec);
          tempVec.y += hoveredDef.pinOffsetY;
          tempVec.project(camera);
          const sx = ((tempVec.x + 1) / 2) * w;
          const sy = ((-tempVec.y + 1) / 2) * h;
          tooltipEl.style.opacity = "1";
          tooltipEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -125%)`;
        }
      } else if (tooltipEl) {
        tooltipEl.style.opacity = "0";
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const hasActiveAnimation = () =>
      loadReveal < 1 ||
      Boolean(exitMode) ||
      isDragging ||
      Math.abs(velYaw) > 0.0002 ||
      Math.abs(velPitch) > 0.0002 ||
      Math.abs(scrollTargetRef.current - scrollSmooth) > 0.002 ||
      Math.abs(
        (manualExplodeRef.current
          ? Math.max(scrollSmooth, 1)
          : Math.max(0, Math.min(1, (scrollSmooth - 0.1) / 0.82))) - explodeLevel
      ) > 0.002 ||
      INTERACTIVE_KEYS.some(
        (k) =>
          keyFlash[k.id] > 0.01 ||
          Math.abs((hoveredDef?.id === k.id ? 1 : 0) - keyHoverLift[k.id]) > 0.01
      );

    const canKeepTicking = () =>
      !disposed &&
      !contextLost &&
      inView &&
      tabVisible &&
      Boolean(rootModel) &&
      (!reducedMotionRef.current || Boolean(exitMode)) &&
      (!pausedRef.current || hasActiveAnimation());

    const tick = (nowMs: number) => {
      rafId = null;
      if (disposed || contextLost || !rootModel) return;
      applyFrame(nowMs);
      if (canKeepTicking()) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const ensureLoop = () => {
      if (
        rafId === null &&
        rootModel &&
        !disposed &&
        !contextLost &&
        inView &&
        tabVisible
      ) {
        lastFrameTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    requestRenderRef.current = () => {
      if (!rootModel || disposed || contextLost) return;
      if (reducedMotionRef.current) {
        applyFrame(performance.now());
      } else {
        ensureLoop();
      }
    };

    flashKeyRef.current = (id: string) => {
      keyFlash[id] = 1;
      ensureLoop();
    };

    exitExplodeFnRef.current = (mode: ExplodeMode) => {
      if (reducedMotionRef.current || !rootModel || disposed || contextLost) {
        return Promise.resolve();
      }
      exitMode = mode;
      exitProgress = 0;
      exitStart = performance.now();
      return new Promise<void>((resolve) => {
        exitResolve = resolve;
        ensureLoop();
        window.setTimeout(() => {
          if (exitResolve === resolve) {
            exitResolve = null;
            resolve();
          }
        }, 360);
      });
    };

    const loader = new GLTFLoader();
    loader.load(
      MODEL_URL,
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        rootModel = model;

        model.position.set(0, -1.04, 0.22);
        laptopRig.add(model);
        laptopRig.updateMatrixWorld(true);

        const chassisBase = model.getObjectByName("Chassis_Base");
        lidPivot = model.getObjectByName("Display_Lid_Pivot") ?? null;
        if (lidPivot) {
          lidBasePos = lidPivot.position.clone();
          lidBaseRotX = lidPivot.rotation.x;
        }

        const screenObj = model.getObjectByName("Display_Screen");
        const lidShellObj = model.getObjectByName("Lid_Shell");
        if (screenObj && lidShellObj) {
          lidPeelSign =
            screenObj.position.y < lidShellObj.position.y ? -1 : 1;
        }

        model.traverse((obj) => {
          if (!(obj instanceof THREE.Mesh)) return;
          disposedGeos.add(obj.geometry);
          const mats = Array.isArray(obj.material)
            ? obj.material
            : [obj.material];
          for (const m of mats) {
            disposedMats.add(m);
            if (m instanceof THREE.MeshStandardMaterial) {
              const lum =
                m.color.r * 0.2126 + m.color.g * 0.7152 + m.color.b * 0.0722;
              if (!m.map && lum < 0.045) {
                m.color.lerp(oliveLit, 0.28);
                m.roughness = Math.max(0.32, Math.min(0.54, m.roughness));
                m.metalness = Math.max(0.52, Math.min(0.76, m.metalness));
              }
              if (
                !m.map &&
                m.transparent &&
                m.color.b > m.color.r + 0.12 &&
                m.color.r > 0.45
              ) {
                m.color.copy(boneColor);
                m.opacity = 0.72;
                m.roughness = 0.4;
              }
            }
          }
        });

        const lightbar = model.getObjectByName("Front_Aura_Lightbar");
        if (lightbar instanceof THREE.Mesh) {
          const lbMat = new THREE.MeshStandardMaterial({
            color: limeColor,
            emissive: limeColor,
            emissiveIntensity: 0.78,
            roughness: 0.24,
            metalness: 0.25,
          });
          lightbar.material = lbMat;
          disposedMats.add(lbMat);
        }

        if (screenObj instanceof THREE.Mesh) {
          const screenMat = new THREE.MeshStandardMaterial({
            map: screenTex,
            emissive: boneColor,
            emissiveMap: screenTex,
            emissiveIntensity: 0.72,
            roughness: 0.22,
            metalness: 0.08,
          });
          screenObj.material = screenMat;
          disposedMats.add(screenMat);
        }

        if (chassisBase) {
          const children = [...chassisBase.children];
          children.forEach((child, idx) => {
            const def = interactiveLookup.get(child.name);
            const kind = classifyChassisPart(child.name);
            registerPart(child, kind, idx, children.length, def);

            if (def) {
              interactiveObjs.set(def.id, child);
              const clonedMats: THREE.MeshStandardMaterial[] = [];
              child.traverse((mObj) => {
                if (!(mObj instanceof THREE.Mesh)) return;
                mObj.userData.interactiveKeyDef = def;
                interactiveMeshes.push(mObj);
                const matArr = Array.isArray(mObj.material)
                  ? mObj.material
                  : [mObj.material];
                const nextArr = matArr.map((mat) => {
                  if (mat instanceof THREE.MeshStandardMaterial) {
                    const cloned = mat.clone();
                    cloned.emissive.copy(limeColor);
                    cloned.emissiveIntensity = 0.14;
                    disposedMats.add(cloned);
                    clonedMats.push(cloned);
                    return cloned;
                  }
                  return mat;
                });
                mObj.material = Array.isArray(mObj.material)
                  ? nextArr
                  : nextArr[0];
              });
              interactiveMaterials.set(def.id, clonedMats);

              child.updateWorldMatrix(true, false);
              boxTmp.setFromObject(child);
              const pip = new THREE.Mesh(pipGeo, pipMatBase);
              const localCenter = child.worldToLocal(
                new THREE.Vector3(
                  (boxTmp.min.x + boxTmp.max.x) / 2,
                  boxTmp.max.y + 0.008,
                  boxTmp.min.z + 0.025
                )
              );
              pip.position.copy(localCenter);
              pip.userData.interactiveKeyDef = def;
              child.add(pip);
              pipMeshes.push(pip);
            }
          });
        }

        const lidGroup = lidPivot?.children[0];
        if (lidGroup) {
          const lidChildren = [...lidGroup.children];
          lidChildren.forEach((child, idx) => {
            const kind = classifyLidPart(child.name);
            registerPart(child, kind, idx, lidChildren.length);
          });
        }

        const lidTrim = model.getObjectByName("Lid_Trim_Group");
        lidTrim?.traverse((o) => {
          if (
            o instanceof THREE.Mesh &&
            o.material instanceof THREE.MeshStandardMaterial
          ) {
            o.material.color.lerp(oliveMid, 0.35);
          }
        });

        loadRevealStart = performance.now();
        loadReveal = reducedMotionRef.current ? 1 : 0;
        setModelReady(true);
        applyFrame(performance.now());
        ensureLoop();
      },
      undefined,
      () => {
        if (!disposed) setModelFailed(true);
      }
    );

    const pickKey = (
      clientX: number,
      clientY: number
    ): InteractiveKeyDef | null => {
      if (!renderer || interactiveMeshes.length === 0) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(
        [...interactiveMeshes, ...pipMeshes],
        false
      );
      if (hits.length === 0) return null;
      return (
        (hits[0].object.userData.interactiveKeyDef as InteractiveKeyDef) ?? null
      );
    };

    const setHoverKey = (next: InteractiveKeyDef | null) => {
      if (hoveredDef?.id === next?.id) return;
      hoveredDef = next;
      setHoveredKey(next);
      canvas.style.cursor = next
        ? "pointer"
        : isDragging
        ? "grabbing"
        : "grab";
      if (next?.href) prefetchRef.current(next.href);
      requestRenderRef.current?.();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      isDragging = true;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      movedDist = 0;
      velYaw = 0;
      velPitch = 0;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
      ensureLoop();
    };

    const onPointerMove = (e: PointerEvent) => {
      hoverAnyRef.current = true;
      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        movedDist += Math.hypot(dx, dy);
        velYaw = dx * 0.005;
        velPitch = dy * 0.0036;
        yaw += velYaw;
        pitch = THREE.MathUtils.clamp(pitch + velPitch, -0.2, 0.92);
        targetYaw = yaw;
        targetPitch = pitch;
        requestRenderRef.current?.();
        return;
      }
      setHoverKey(pickKey(e.clientX, e.clientY));
      requestRenderRef.current?.();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
      const totalDrag = Math.max(
        movedDist,
        Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY)
      );
      if (totalDrag <= DRAG_THRESHOLD_PX) {
        const hit = pickKey(e.clientX, e.clientY);
        if (hit) triggerKeyAction(hit);
      }
      canvas.style.cursor = hoveredDef ? "pointer" : "grab";
      ensureLoop();
    };

    const onPointerCancel = (e: PointerEvent) => {
      isDragging = false;
      if (canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
      hoverAnyRef.current = false;
      setHoverKey(null);
      ensureLoop();
    };

    const onPointerLeave = () => {
      hoverAnyRef.current = false;
      setHoverKey(null);
      requestRenderRef.current?.();
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerCancel);
    canvas.addEventListener("pointerleave", onPointerLeave);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      stopLoop();
      setModelFailed(true);
    };
    const onContextRestored = () => {
      contextLost = false;
      setModelFailed(false);
      ensureLoop();
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((entry) => entry.isIntersecting);
        if (inView) ensureLoop();
        else stopLoop();
      },
      { threshold: 0.02 }
    );
    io.observe(outer);

    const onVisibility = () => {
      tabVisible = document.visibilityState === "visible";
      if (tabVisible && inView) ensureLoop();
      else stopLoop();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const onResize = () => {
      updateCameraSize();
      requestRenderRef.current?.();
    };
    window.addEventListener("resize", onResize);

    return () => {
      disposed = true;
      stopLoop();
      requestRenderRef.current = null;
      exitExplodeFnRef.current = null;
      flashKeyRef.current = null;
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", onResize);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerCancel);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      bokehTex.dispose();
      screenTex.dispose();
      envTarget.dispose();
      pmrem.dispose();
      for (const g of disposedGeos) g.dispose();
      for (const m of disposedMats) m.dispose();
      renderer?.dispose();
      if (host.contains(canvas)) host.removeChild(canvas);
    };
  }, [totalCount, triggerKeyAction]);

  const togglePause = () => {
    setIsPaused((prev) => {
      const next = !prev;
      pausedRef.current = next;
      requestRenderRef.current?.();
      return next;
    });
  };

  const stripKeys = INTERACTIVE_KEYS.filter((k) => k.showInStrip);

  return (
    <section
      ref={outerRef}
      aria-label="Rehan Khan interactive 3D showcase"
      className="dark-surface relative h-[280svh] bg-[var(--stage-deep)] text-[var(--bone)]"
    >
      <div
        ref={stageRef}
        className="hero-surface sticky top-0 flex flex-col justify-between"
      >
        {/* Low-key warm-obsidian eased backdrop + subtle studio grid + anti-banding grain */}
        <div className="studio-backdrop" aria-hidden="true" />
        <div className="studio-floor-grid" aria-hidden="true" />
        <div className="studio-grain" aria-hidden="true" />

        {/* 3-link floating navigation */}
        <FloatingNav theme="dark" activeRoute="home" />

        {/* Giant scene-scale display type sitting BEHIND the 3D laptop (rack-focus blurs on scroll) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 z-[1] flex -translate-y-1/2 justify-center px-3"
        >
          <div ref={sceneTitleRef} className="laptop-scene-title">
            REHAN KHAN
          </div>
        </div>

        {/* Full-bleed transparent WebGL ROG Strix G16 sitting IN FRONT of the giant name */}
        <div
          ref={canvasHostRef}
          className={`absolute inset-0 z-[2] transition-opacity duration-300 ${
            modelReady && !modelFailed ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Single surgical hover tooltip pinned cleanly above the hovered 3D keycap */}
        <div
          ref={tooltipRef}
          aria-hidden="true"
          className="laptop-key-tooltip"
          style={{ opacity: 0 }}
        >
          <span className="laptop-kbd-badge">
            {hoveredKey?.keyLabel ?? ""}
          </span>
          <span>{hoveredKey?.actionLabel ?? ""}</span>
        </div>

        {/* Accessible screen-reader h1 + minimal top spacing */}
        <h1 className="sr-only">Rehan Khan: 3D, hardware, and web</h1>
        <div className="h-20 shrink-0" aria-hidden="true" />

        {/* Minimal single-line bottom composition (zero clutter, zero overlapping pills) */}
        <main
          id="main-content"
          className="pointer-events-none relative z-10 mx-auto flex w-full max-w-[1600px] flex-col items-center gap-4 px-5 pb-6 text-center sm:px-8 sm:pb-8"
        >
          {!modelReady && !modelFailed && (
            <div className="laptop-load-bar" aria-label="Loading 3D model">
              <div className="laptop-load-bar-fill" />
            </div>
          )}

          {modelFailed && (
            <p className="text-sm text-[var(--bone-muted)]">
              3D preview unavailable in this browser. Open the archive below.
            </p>
          )}

          {/* One clear primary action saying what happens when clicked */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-6">
            <TransitionLink
              href="/archive"
              transitionLabel="Archive"
              explodeMode="radial"
              className="ticket-cta"
            >
              <span className="ticket-cta-face">Open archive</span>
            </TransitionLink>

            <div
              aria-label="Primary keyboard shortcuts"
              className="hidden items-center gap-4 sm:flex"
            >
              {stripKeys.map((def) => (
                <button
                  key={def.id}
                  type="button"
                  data-active={
                    hoveredKey?.id === def.id ||
                    (def.id === "esc" && manualExploded)
                      ? "true"
                      : undefined
                  }
                  onClick={() => triggerKeyAction(def)}
                  className="laptop-hint-btn"
                >
                  <span className="laptop-hint-kbd">{def.keyLabel}</span>
                  <span>
                    {def.id === "esc" && manualExploded
                      ? "Assemble"
                      : def.actionLabel}
                  </span>
                </button>
              ))}

              {!reducedMotion && !modelFailed && (
                <button
                  type="button"
                  onClick={togglePause}
                  aria-label={isPaused ? "Resume motion" : "Pause motion"}
                  className="laptop-hint-btn"
                >
                  {isPaused ? (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{isPaused ? "Resume" : "Pause"}</span>
                </button>
              )}
            </div>
          </div>
        </main>
      </div>
    </section>
  );
}
