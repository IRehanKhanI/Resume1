"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

interface MiniatureWorldProps {
  onReady?: () => void;
}

const INK_COLOR = 0x162220;
const OCEAN_RADIUS = 1.92;

/** Crisp 3-band cel-shading gradient map (no blurry Gouraud falloff). */
function createToonRamp(): THREE.DataTexture {
  const colors = new Uint8Array([
    102, 102, 102, 255,
    176, 176, 176, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(colors, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic smooth 3D trig-based heightfield on the unit sphere (zero NaN/jitter). */
function sampleContinentElevation(dir: THREE.Vector3): number {
  const x = dir.x;
  const y = dir.y;
  const z = dir.z;

  // Polar snow cap boosts at top (+Y) so the top horizon shows a charming icy ridge
  const northCap = Math.max(0, y - 0.62) * 1.45;

  // Main sweeping continents around equator & mid-latitudes
  const wave1 =
    Math.sin(x * 2.3 + 0.5) * Math.cos(z * 2.1 - 0.4) * 0.55 +
    Math.cos(y * 2.8 + x * 1.7) * 0.35;
  const wave2 =
    Math.sin(x * 4.7 - z * 3.4 + 1.2) * 0.22 +
    Math.cos(y * 5.2 + z * 4.1 - 0.8) * 0.16;
  const wave3 = Math.sin((x + y + z) * 6.5) * 0.08;

  // Slight bias so ~50% is scenic islands and ~50% is turquoise ocean
  return wave1 + wave2 + wave3 + northCap - 0.06;
}

function getLandRadius(dir: THREE.Vector3): number {
  const e = sampleContinentElevation(dir);
  if (e <= 0) {
    return OCEAN_RADIUS - 0.09 + Math.max(-0.08, e * 0.12);
  }
  // Stepped terrace effect for crisp miniature diorama look
  const terrace = Math.min(0.28, e * 0.32);
  return OCEAN_RADIUS + 0.02 + terrace;
}

function directionFromLatLon(latDeg: number, lonDeg: number): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - latDeg);
  const theta = THREE.MathUtils.degToRad(lonDeg + 180);
  return new THREE.Vector3(
    -Math.sin(phi) * Math.cos(theta),
    Math.cos(phi),
    Math.sin(phi) * Math.sin(theta)
  ).normalize();
}

function placeOnDir(
  obj: THREE.Object3D,
  dir: THREE.Vector3,
  radius: number,
  yawRad = 0
) {
  obj.position.copy(dir).multiplyScalar(radius);
  const quat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.clone().normalize()
  );
  const spin = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 1, 0),
    yawRad
  );
  obj.quaternion.copy(quat).multiply(spin);
}

/** Deterministic PRNG so the miniature world looks identical on every visit. */
function makeRng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Hand-drawn style circular water ripples + foam flecks on the ocean texture. */
function createOceanTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#3f8d92";
    ctx.fillRect(0, 0, c.width, c.height);

    // Subtle deeper ocean bands
    ctx.fillStyle = "#327a80";
    ctx.fillRect(0, 0, c.width, 32);
    ctx.fillRect(0, 224, c.width, 32);

    // Hand-inked water ripple arcs
    const rng = makeRng(42);
    ctx.strokeStyle = "rgba(235, 249, 247, 0.36)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (let i = 0; i < 42; i++) {
      const rx = rng() * c.width;
      const ry = 22 + rng() * (c.height - 44);
      const len = 10 + rng() * 18;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.quadraticCurveTo(rx + len / 2, ry - 3, rx + len, ry);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export default function MiniatureWorld({ onReady }: MiniatureWorldProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      setFallback(true);
      onReady?.();
      return;
    }

    const scene = new THREE.Scene();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const getCameraZ = (w: number, h: number) => {
      const aspect = w / Math.max(h, 1);
      if (w < 520) return 9.6;
      if (aspect < 0.9) return 8.8;
      if (w < 960) return 7.6;
      return 6.75;
    };

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0.15, getCameraZ(width, height));

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Shared tracked resources for clean disposal
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    const toonRamp = createToonRamp();
    textures.push(toonRamp);

    const oceanTex = createOceanTexture();
    textures.push(oceanTex);

    const inkLineMat = trackMat(
      new THREE.LineBasicMaterial({ color: INK_COLOR })
    );
    const inkHullMat = trackMat(
      new THREE.MeshBasicMaterial({ color: INK_COLOR, side: THREE.BackSide })
    );

    const toonMat = (color: number, extra?: THREE.MeshToonMaterialParameters) =>
      trackMat(
        new THREE.MeshToonMaterial({
          color,
          gradientMap: toonRamp,
          ...extra,
        })
      );

    /** Adds a mesh with crisp comic edges (and optional inverted hull outline). */
    const addCrispBox = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      x = 0,
      y = 0,
      z = 0
    ) => {
      const geo = trackGeo(new THREE.BoxGeometry(w, h, d));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      const edges = new THREE.LineSegments(
        trackGeo(new THREE.EdgesGeometry(geo, 22)),
        inkLineMat
      );
      mesh.add(edges);
      parent.add(mesh);
      return mesh;
    };

    // Illustrated warm-sun + cool-sky lighting
    const hemi = new THREE.HemisphereLight(0xfefdf7, 0x2f5a5c, 1.35);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff9e6, 1.5);
    keyLight.position.set(5, 7, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xb2e7e2, 0.55);
    rimLight.position.set(-6, -2, -5);
    scene.add(rimLight);

    const planetGroup = new THREE.Group();
    planetGroup.rotation.set(0.16, 0.45, -0.05);
    scene.add(planetGroup);

    // 1. Cel-shaded ocean core + crisp outer ink rim
    const oceanGeo = trackGeo(new THREE.SphereGeometry(OCEAN_RADIUS, 48, 36));
    const oceanMat = trackMat(
      new THREE.MeshToonMaterial({
        map: oceanTex,
        gradientMap: toonRamp,
      })
    );
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    planetGroup.add(oceanMesh);

    const oceanRimGeo = trackGeo(
      new THREE.SphereGeometry(OCEAN_RADIUS + 0.045, 42, 30)
    );
    planetGroup.add(new THREE.Mesh(oceanRimGeo, inkHullMat));

    // 2. Real sculpted 3D terraced landmasses with vertex-colored elevation bands
    const terrainGeo = trackGeo(new THREE.SphereGeometry(1, 72, 54));
    const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
    const colors: number[] = [];
    const tmpDir = new THREE.Vector3();
    const cColor = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      tmpDir.fromBufferAttribute(posAttr, i).normalize();
      const e = sampleContinentElevation(tmpDir);
      const r = getLandRadius(tmpDir);
      posAttr.setXYZ(i, tmpDir.x * r, tmpDir.y * r, tmpDir.z * r);

      if (tmpDir.y > 0.72 && e > 0.04) {
        cColor.setHex(0xf3f0e6); // Snowy northern peak
      } else if (e <= 0.01) {
        cColor.setHex(0x2d747a); // Shallow submerged seabed
      } else if (e < 0.08) {
        cColor.setHex(0xe6d4a8); // Sandy coastal beach rim
      } else if (e < 0.24) {
        cColor.setHex(0x63a658); // Bright meadow green
      } else if (e < 0.42) {
        cColor.setHex(0x4a8948); // Deep lush forest green
      } else if (tmpDir.y > 0.56) {
        cColor.setHex(0xf1eee4); // High snow ridge
      } else {
        cColor.setHex(0xb9ab8c); // Warm rocky plateau
      }
      colors.push(cColor.r, cColor.g, cColor.b);
    }

    terrainGeo.setAttribute(
      "color",
      new THREE.Float32BufferAttribute(colors, 3)
    );
    terrainGeo.computeVertexNormals();

    const terrainMat = trackMat(
      new THREE.MeshToonMaterial({
        vertexColors: true,
        gradientMap: toonRamp,
      })
    );
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    planetGroup.add(terrainMesh);

    // Subtle crisp shoreline ink silhouette shell around landmasses
    const landInkGeo = trackGeo(new THREE.SphereGeometry(1, 56, 40));
    const lp = landInkGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < lp.count; i++) {
      tmpDir.fromBufferAttribute(lp, i).normalize();
      const e = sampleContinentElevation(tmpDir);
      const r = e > 0.015 ? getLandRadius(tmpDir) + 0.036 : OCEAN_RADIUS - 0.14;
      lp.setXYZ(i, tmpDir.x * r, tmpDir.y * r, tmpDir.z * r);
    }
    landInkGeo.computeVertexNormals();
    planetGroup.add(new THREE.Mesh(landInkGeo, inkHullMat));

    // Reusable palette materials matching Messenger by Abeto's charming print colors
    const matTrunk = toonMat(0x6d4a35);
    const matLeafA = toonMat(0x3f7b44);
    const matLeafB = toonMat(0x5da054);
    const matLeafC = toonMat(0x2d5e37);
    const matWallCream = toonMat(0xf0eadb);
    const matWallStone = toonMat(0xcac4b5);
    const matRoofTerracotta = toonMat(0xd3593a);
    const matRoofSlate = toonMat(0x475559);
    const matRoofMustard = toonMat(0xe7a63c);
    const matCobalt = toonMat(0x1d4ed8);
    const matWindow = trackMat(new THREE.MeshBasicMaterial({ color: 0x203133 }));
    const matRock = toonMat(0x9a9689);
    const matCloud = toonMat(0xf7f5ed);
    const matBoat = toonMat(0xd96144);

    // 3. Hand-inked stylized trees scattered organically on real land
    const rng = makeRng(2026);
    const placedDirs: THREE.Vector3[] = [];

    const canPlace = (dir: THREE.Vector3, minDist: number) => {
      for (const prev of placedDirs) {
        if (dir.distanceTo(prev) < minDist) return false;
      }
      return true;
    };

    const buildTreeCluster = (scale: number, style: number) => {
      const g = new THREE.Group();
      const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.025, 0.04, 0.18, 6));
      const trunk = new THREE.Mesh(trunkGeo, matTrunk);
      trunk.position.y = 0.08;
      g.add(trunk);

      const leafMat = style === 0 ? matLeafA : style === 1 ? matLeafB : matLeafC;
      if (style === 2) {
        // Stylized pine silhouette
        const c1Geo = trackGeo(new THREE.ConeGeometry(0.115, 0.22, 6));
        const c1 = new THREE.Mesh(c1Geo, leafMat);
        c1.position.y = 0.22;
        c1.add(
          new THREE.LineSegments(
            trackGeo(new THREE.EdgesGeometry(c1Geo, 28)),
            inkLineMat
          )
        );
        g.add(c1);

        const c2Geo = trackGeo(new THREE.ConeGeometry(0.085, 0.18, 6));
        const c2 = new THREE.Mesh(c2Geo, leafMat);
        c2.position.y = 0.34;
        g.add(c2);
      } else {
        // Fluffy clustered leafy canopy with crisp ink outline
        const blobs: Array<[number, number, number, number]> = [
          [0, 0.22, 0, 0.115],
          [0.075, 0.19, 0.03, 0.075],
          [-0.068, 0.2, -0.04, 0.08],
          [0.01, 0.29, -0.02, 0.078],
        ];
        for (const [bx, by, bz, br] of blobs) {
          const sGeo = trackGeo(new THREE.IcosahedronGeometry(br, 1));
          const sm = new THREE.Mesh(sGeo, leafMat);
          sm.position.set(bx, by, bz);
          const outGeo = trackGeo(new THREE.IcosahedronGeometry(br + 0.016, 1));
          const outMesh = new THREE.Mesh(outGeo, inkHullMat);
          outMesh.position.set(bx, by, bz);
          g.add(outMesh);
          g.add(sm);
        }
      }
      g.scale.setScalar(scale);
      return g;
    };

    // 4. Hero architectural landmarks directly on landmasses
    const findLandSpot = (targetLat: number, targetLon: number, minElev = 0.11) => {
      let best = directionFromLatLon(targetLat, targetLon);
      if (sampleContinentElevation(best) >= minElev) return best;
      for (let rad = 5; rad <= 55; rad += 5) {
        for (let a = 0; a < 360; a += 25) {
          const candidate = directionFromLatLon(
            targetLat + Math.sin(a) * rad,
            targetLon + Math.cos(a) * rad
          );
          if (sampleContinentElevation(candidate) >= minElev) {
            return candidate;
          }
        }
      }
      return best;
    };

    // Landmark A: Terracotta Maker Workshop & Smokestacks (left horizon nod!)
    const workshop = new THREE.Group();
    addCrispBox(workshop, 0.36, 0.24, 0.28, matRoofTerracotta, 0, 0.12, 0);
    addCrispBox(workshop, 0.22, 0.18, 0.22, matWallCream, -0.22, 0.09, 0.04);
    const roofGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.25, 0.14, 4));
    const roofMesh = new THREE.Mesh(roofGeo, matRoofSlate);
    roofMesh.position.set(0, 0.3, 0);
    roofMesh.rotation.y = Math.PI / 4;
    roofMesh.add(
      new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(roofGeo, 20)), inkLineMat)
    );
    workshop.add(roofMesh);
    // Twin factory chimneys
    for (const cx of [-0.09, 0.09]) {
      const chGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.042, 0.28, 8));
      const ch = new THREE.Mesh(chGeo, matRoofTerracotta);
      ch.position.set(cx, 0.38, -0.07);
      ch.add(
        new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(chGeo, 28)), inkLineMat)
      );
      workshop.add(ch);
    }
    // Tiny dark windows
    for (const wx of [-0.08, 0.08]) {
      const win = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.055, 0.065, 0.01)),
        matWindow
      );
      win.position.set(wx, 0.14, 0.142);
      workshop.add(win);
    }
    const workshopDir = findLandSpot(-6, -125, 0.12);
    placeOnDir(workshop, workshopDir, getLandRadius(workshopDir) - 0.025, 0.6);
    planetGroup.add(workshop);
    placedDirs.push(workshopDir);

    // Landmark B: Studio Houses Village + Cobalt Signal Antenna (right horizon nod!)
    const village = new THREE.Group();
    const houses: Array<[number, number, number, number, number, THREE.Material]> = [
      [0, 0, 0.22, 0.2, 0.18, matWallCream],
      [0.24, 0.05, 0.17, 0.28, 0.16, matWallStone],
      [-0.22, 0.06, 0.16, 0.15, 0.15, matWallCream],
    ];
    houses.forEach(([hx, hz, hw, hh, hd, mat], idx) => {
      addCrispBox(village, hw, hh, hd, mat, hx, hh / 2, hz);
      const rGeo = trackGeo(new THREE.ConeGeometry(Math.max(hw, hd) * 0.78, 0.14, 4));
      const rMesh = new THREE.Mesh(
        rGeo,
        idx === 1 ? matRoofSlate : idx === 2 ? matRoofMustard : matRoofTerracotta
      );
      rMesh.position.set(hx, hh + 0.07, hz);
      rMesh.rotation.y = Math.PI / 4;
      rMesh.add(
        new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(rGeo, 22)), inkLineMat)
      );
      village.add(rMesh);

      const win = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.04, 0.048, 0.01)),
        matWindow
      );
      win.position.set(hx, hh * 0.56, hz + hd / 2 + 0.004);
      village.add(win);
    });
    // Cobalt antenna mast
    const mastGeo = trackGeo(new THREE.CylinderGeometry(0.009, 0.014, 0.42, 6));
    const mast = new THREE.Mesh(mastGeo, matCobalt);
    mast.position.set(0.24, 0.52, 0.05);
    village.add(mast);
    const tipGeo = trackGeo(new THREE.SphereGeometry(0.032, 12, 12));
    const tip = new THREE.Mesh(tipGeo, matCobalt);
    tip.position.set(0.24, 0.74, 0.05);
    village.add(tip);

    const villageDir = findLandSpot(8, -10, 0.11);
    placeOnDir(village, villageDir, getLandRadius(villageDir) - 0.025, -0.4);
    planetGroup.add(village);
    placedDirs.push(villageDir);

    // Landmark C: Northern Observatory / Studio Dome with gold finial
    const domeGroup = new THREE.Group();
    const baseGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.16, 8));
    const base = new THREE.Mesh(baseGeo, matWallCream);
    base.position.y = 0.08;
    base.add(
      new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(baseGeo, 25)), inkLineMat)
    );
    domeGroup.add(base);
    const domeGeo = trackGeo(
      new THREE.SphereGeometry(0.17, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2)
    );
    const dome = new THREE.Mesh(domeGeo, matRoofSlate);
    dome.position.y = 0.16;
    domeGroup.add(dome);
    const spireGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.022, 0.16, 6));
    const spire = new THREE.Mesh(spireGeo, matRoofMustard);
    spire.position.y = 0.36;
    domeGroup.add(spire);
    const domeDir = findLandSpot(68, 12, 0.08);
    placeOnDir(domeGroup, domeDir, getLandRadius(domeDir) - 0.03, 0.2);
    planetGroup.add(domeGroup);
    placedDirs.push(domeDir);

    // Landmark D: Small hillside cobalt beacon house on opposite hemisphere
    const cabin = new THREE.Group();
    addCrispBox(cabin, 0.2, 0.16, 0.18, matWallCream, 0, 0.08, 0);
    addCrispBox(cabin, 0.23, 0.05, 0.21, matCobalt, 0, 0.185, 0);
    const cabinDir = findLandSpot(-22, 85, 0.1);
    placeOnDir(cabin, cabinDir, getLandRadius(cabinDir) - 0.02, 1.1);
    planetGroup.add(cabin);
    placedDirs.push(cabinDir);

    // Populate lush tree clusters across land surfaces
    let treeCount = 0;
    for (let attempt = 0; attempt < 420 && treeCount < 58; attempt++) {
      const lat = -68 + rng() * 136;
      const lon = -180 + rng() * 360;
      const dir = directionFromLatLon(lat, lon);
      const elev = sampleContinentElevation(dir);
      if (elev < 0.12 || elev > 0.56) continue;
      if (!canPlace(dir, 0.2)) continue;
      placedDirs.push(dir);
      const tree = buildTreeCluster(0.75 + rng() * 0.58, Math.floor(rng() * 3));
      placeOnDir(tree, dir, getLandRadius(dir) - 0.02, rng() * Math.PI * 2);
      planetGroup.add(tree);
      treeCount += 1;
    }

    // Coastal boulders / rocky outcrops
    for (let attempt = 0; attempt < 180; attempt++) {
      const lat = -70 + rng() * 140;
      const lon = -180 + rng() * 360;
      const dir = directionFromLatLon(lat, lon);
      const elev = sampleContinentElevation(dir);
      if (elev < 0.02 || elev > 0.11) continue;
      if (!canPlace(dir, 0.22)) continue;
      placedDirs.push(dir);
      const rockGeo = trackGeo(new THREE.DodecahedronGeometry(0.065 + rng() * 0.04, 0));
      const rock = new THREE.Mesh(rockGeo, matRock);
      rock.scale.set(1.2, 0.72, 1);
      rock.add(
        new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(rockGeo, 25)), inkLineMat)
      );
      placeOnDir(rock, dir, OCEAN_RADIUS + 0.01, rng() * Math.PI * 2);
      planetGroup.add(rock);
    }

    // Tiny terracotta harbor boat bobbing in open ocean
    let boatDir: THREE.Vector3 | null = null;
    for (let attempt = 0; attempt < 100; attempt++) {
      const dir = directionFromLatLon(-20 + rng() * 40, -180 + rng() * 360);
      if (sampleContinentElevation(dir) < -0.15) {
        boatDir = dir;
        break;
      }
    }
    const boatGroup = new THREE.Group();
    if (boatDir) {
      addCrispBox(boatGroup, 0.12, 0.055, 0.22, matBoat, 0, 0.028, 0);
      addCrispBox(boatGroup, 0.08, 0.06, 0.08, matWallCream, 0, 0.08, -0.02);
      placeOnDir(boatGroup, boatDir, OCEAN_RADIUS + 0.005, 0.5);
      planetGroup.add(boatGroup);
    }

    // 5. Fluffy cel-shaded clouds gently orbiting around the miniature world
    const cloudsGroup = new THREE.Group();
    planetGroup.add(cloudsGroup);
    const cloudConfigs: Array<[number, number, number, number]> = [
      [35, -70, 2.48, 1.0],
      [-28, 40, 2.52, 0.9],
      [18, 130, 2.46, 0.85],
      [-42, -145, 2.5, 0.95],
      [58, -165, 2.44, 0.8],
      [-8, -10, 2.6, 0.78],
    ];

    cloudConfigs.forEach(([lat, lon, radius, sc]) => {
      const cloud = new THREE.Group();
      const puffs: Array<[number, number, number, number]> = [
        [0, 0, 0, 0.14],
        [0.12, -0.02, 0.02, 0.105],
        [-0.12, -0.025, -0.01, 0.1],
        [0.05, 0.06, -0.03, 0.09],
      ];
      for (const [px, py, pz, pr] of puffs) {
        const pGeo = trackGeo(new THREE.IcosahedronGeometry(pr, 1));
        const pm = new THREE.Mesh(pGeo, matCloud);
        pm.position.set(px, py, pz);
        cloud.add(pm);
      }
      cloud.scale.setScalar(sc);
      const dir = directionFromLatLon(lat, lon);
      placeOnDir(cloud, dir, radius, 0);
      cloudsGroup.add(cloud);
    });

    // Pointer drag with smooth inertia
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let targetRotY = 0.45;
    let targetRotX = 0.16;
    const baseSpin = prefersReducedMotion ? 0 : 0.0024;
    let velY = baseSpin;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      container.style.cursor = "grabbing";
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetRotY += dx * 0.0068;
      targetRotX = Math.max(-0.65, Math.min(0.65, targetRotX + dy * 0.0052));
      velY = dx * 0.0014;
    };

    const onPointerUp = () => {
      if (!dragging) return;
      dragging = false;
      container.style.cursor = "grab";
    };

    const onResize = () => {
      const nw = container.clientWidth || window.innerWidth;
      const nh = container.clientHeight || window.innerHeight;
      camera.aspect = nw / nh;
      camera.position.z = getCameraZ(nw, nh);
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh, false);
    };

    container.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("resize", onResize);

    let rafId = 0;
    let elapsed = 0;
    const animate = () => {
      elapsed += prefersReducedMotion ? 0 : 0.016;
      if (!dragging) {
        targetRotY += velY;
        velY = velY * 0.96 + baseSpin * 0.04;
      }
      planetGroup.rotation.y += (targetRotY - planetGroup.rotation.y) * 0.09;
      planetGroup.rotation.x += (targetRotX - planetGroup.rotation.x) * 0.09;
      cloudsGroup.rotation.y = elapsed * 0.045;
      if (!prefersReducedMotion) {
        planetGroup.position.y = Math.sin(elapsed * 1.1) * 0.06;
      }
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    renderer.render(scene, camera);
    onReady?.();
    rafId = requestAnimationFrame(animate);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      container.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("resize", onResize);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((tx) => tx.dispose());
      renderer.dispose();
    };
  }, [onReady]);

  if (fallback) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <div className="h-72 w-72 rounded-full border-4 border-[#162220] bg-[#4a8948] sm:h-80 sm:w-80" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full cursor-grab touch-none select-none"
      aria-label="Interactive cel-shaded 3D miniature planet. Drag to rotate."
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
