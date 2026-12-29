'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface AmbientScene3DProps {
  accentColor: string;
  baseColor: string;
  enabled: boolean;
}

const _dummy = new THREE.Object3D();
const _targetAccent = new THREE.Color();
const _targetBg = new THREE.Color();
const _tmpColor = new THREE.Color();
const _whiteLed = new THREE.Color('#dbeafe');
const _redLed = new THREE.Color('#ef4444');
const _blueLed = new THREE.Color('#2563eb');
const _cyanLed = new THREE.Color('#06b6d4');
const _violetLed = new THREE.Color('#9333ea');
const _darkOff = new THREE.Color('#131926');

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface CeilingBarMeta {
  x: number;
  z: number;
  angle: number;
  diagDist: number;
  row: number;
  col: number;
  inChevron: boolean;
}

export default function AmbientScene3D({
  accentColor,
  baseColor,
  enabled,
}: AmbientScene3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const colorsRef = useRef({ accentColor, baseColor });

  useEffect(() => {
    colorsRef.current = { accentColor, baseColor };
  }, [accentColor, baseColor]);

  useEffect(() => {
    if (!enabled) return;
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialBg = new THREE.Color(colorsRef.current.baseColor || '#070b14');
    const initialAccent = new THREE.Color(colorsRef.current.accentColor || '#38bdf8');
    scene.background = initialBg.clone();
    scene.fog = new THREE.FogExp2(initialBg.getHex(), 0.036);

    const camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      90
    );
    const getBaseCamZ = () => (window.innerWidth < 768 ? 11.5 : 10.2);
    camera.position.set(0, -0.35, getBaseCamZ());

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.035);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    // Real bfit club interior atmospheric lighting: dark matte shell + overhead LED spill
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x05070d, 0.42);
    scene.add(hemiLight);

    const ceilingWashA = new THREE.PointLight(initialAccent.clone(), 16, 36, 1.8);
    ceilingWashA.position.set(0, 4.4, -3);
    scene.add(ceilingWashA);

    const ceilingWashB = new THREE.PointLight(0x6366f1, 10, 32, 1.8);
    ceilingWashB.position.set(0, 4.2, -16);
    scene.add(ceilingWashB);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    // ------------------------------------------------------------------
    // 1. Matte Charcoal Architectural Shell (Ceiling, Floor, Side Walls)
    // ------------------------------------------------------------------
    const matteCeilingMat = new THREE.MeshStandardMaterial({
      color: 0x0b0e14,
      roughness: 0.88,
      metalness: 0.12,
    });
    const darkFloorMat = new THREE.MeshStandardMaterial({
      color: 0x070a10,
      roughness: 0.36,
      metalness: 0.58,
    });
    const pillarBodyMat = new THREE.MeshStandardMaterial({
      color: 0x0d1118,
      roughness: 0.62,
      metalness: 0.42,
    });
    const deskMat = new THREE.MeshStandardMaterial({
      color: 0x11151d,
      roughness: 0.72,
      metalness: 0.25,
    });
    materials.push(matteCeilingMat, darkFloorMat, pillarBodyMat, deskMat);

    const ceilingGeo = new THREE.PlaneGeometry(44, 52);
    ceilingGeo.rotateX(Math.PI / 2);
    geometries.push(ceilingGeo);
    const ceilingMesh = new THREE.Mesh(ceilingGeo, matteCeilingMat);
    ceilingMesh.position.set(0, 5.4, -12);
    scene.add(ceilingMesh);

    const floorGeo = new THREE.PlaneGeometry(44, 52);
    floorGeo.rotateX(-Math.PI / 2);
    geometries.push(floorGeo);
    const floorMesh = new THREE.Mesh(floorGeo, darkFloorMat);
    floorMesh.position.set(0, -5.2, -12);
    scene.add(floorMesh);

    // Subtle dark architectural floor seam lines echoing the club corridor
    const seamLineGeo = new THREE.PlaneGeometry(0.035, 48);
    seamLineGeo.rotateX(-Math.PI / 2);
    geometries.push(seamLineGeo);
    const seamMat = new THREE.MeshBasicMaterial({
      color: initialAccent.clone(),
      transparent: true,
      opacity: 0.12,
    });
    materials.push(seamMat);
    [-6.2, -3.1, 0, 3.1, 6.2].forEach((sx) => {
      const seam = new THREE.Mesh(seamLineGeo, seamMat);
      seam.position.set(sx, -5.18, -12);
      scene.add(seam);
    });

    // ------------------------------------------------------------------
    // 2. Signature bfit club Diagonal Diamond LED Ceiling Matrix
    //    Inspired directly by the uploaded room video:
    //    Modular glowing X / diamond light tubes arranged in a dramatic
    //    chevron/corridor matrix that sweeps dynamically through
    //    white -> accent blue -> crimson red pulses!
    // ------------------------------------------------------------------
    const cols = isSoftwareGl ? 9 : 11;
    const rows = isSoftwareGl ? 10 : 12;
    const tileW = 2.05;
    const tileD = 2.05;
    const barLength = tileW * 1.18;

    const barMeta: CeilingBarMeta[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = (c - (cols - 1) / 2) * tileW;
        const cz = 5.5 - r * tileD;

        // Carve out the iconic chevron/diamond open band visible in the video
        const absX = Math.abs(cx);
        const isOpenDiamondBand =
          absX < 2.25 && r >= 2 && r <= 7 && Math.abs(r - 4.5) + absX * 0.72 < 2.2;
        const inChevron =
          Math.abs(absX - (r * 0.75 + 0.5)) < 2.3 || (r >= 0 && r <= 2 && absX < 6.8);

        if (isOpenDiamondBand) continue;

        // Diagonal bar pair forming each crisp X / diamond module
        barMeta.push({
          x: cx,
          z: cz,
          angle: Math.PI / 4,
          diagDist: Math.hypot(cx, cz + 4.5),
          row: r,
          col: c,
          inChevron,
        });
        barMeta.push({
          x: cx,
          z: cz,
          angle: -Math.PI / 4,
          diagDist: Math.hypot(cx, cz + 4.5),
          row: r,
          col: c,
          inChevron,
        });
      }
    }

    // Dark recessed mounting channels behind every LED tube (architectural depth)
    const housingGeo = new THREE.BoxGeometry(barLength + 0.08, 0.08, 0.16);
    const housingMat = new THREE.MeshStandardMaterial({
      color: 0x06080c,
      roughness: 0.7,
      metalness: 0.5,
    });
    geometries.push(housingGeo);
    materials.push(housingMat);

    const housingsMesh = new THREE.InstancedMesh(housingGeo, housingMat, barMeta.length);

    // Glowing modular LED tube bars (instance-colored for smooth wave animation)
    const ledBarGeo = new THREE.BoxGeometry(barLength, 0.055, 0.075);
    const ledBarMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.94,
    });
    geometries.push(ledBarGeo);
    materials.push(ledBarMat);

    const ledBarsMesh = new THREE.InstancedMesh(ledBarGeo, ledBarMat, barMeta.length);
    ledBarsMesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);

    barMeta.forEach((m, i) => {
      _dummy.position.set(m.x, 5.34, m.z);
      _dummy.rotation.set(0, m.angle, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      housingsMesh.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(m.x, 5.29, m.z);
      _dummy.updateMatrix();
      ledBarsMesh.setMatrixAt(i, _dummy.matrix);
      ledBarsMesh.setColorAt(i, initialAccent);
    });
    housingsMesh.instanceMatrix.needsUpdate = true;
    ledBarsMesh.instanceMatrix.needsUpdate = true;
    if (ledBarsMesh.instanceColor) ledBarsMesh.instanceColor.needsUpdate = true;

    scene.add(housingsMesh, ledBarsMesh);

    // Long side structural ceiling accent linear light tubes (visible in video)
    const sideLinearGeo = new THREE.BoxGeometry(0.11, 0.06, 36);
    geometries.push(sideLinearGeo);
    const sideLinearMat = new THREE.MeshBasicMaterial({
      color: _whiteLed.clone(),
      transparent: true,
      opacity: 0.72,
    });
    materials.push(sideLinearMat);
    [-11.8, 11.8].forEach((lx) => {
      const strip = new THREE.Mesh(sideLinearGeo, sideLinearMat);
      strip.position.set(lx, 5.28, -10);
      scene.add(strip);
    });

    // ------------------------------------------------------------------
    // 3. Matte Obsidian Structural Pillars with Vertical RGB LED Strips
    //    Matches the exact cyan / violet / blue vertical lit pillars in video
    // ------------------------------------------------------------------
    const pillarConfigs = [
      { x: -7.8, z: -2.2, phase: 0.0 },
      { x: 7.8, z: -2.2, phase: 1.5 },
      { x: -8.6, z: -13.5, phase: 2.9 },
      { x: 8.6, z: -13.5, phase: 4.2 },
    ];

    const pillarGeo = new THREE.BoxGeometry(0.95, 10.6, 0.95);
    const vStripGeo = new THREE.BoxGeometry(0.055, 9.6, 0.055);
    geometries.push(pillarGeo, vStripGeo);

    const pillarStrips: { mat: THREE.MeshBasicMaterial; phase: number; offset: number }[] = [];

    pillarConfigs.forEach((cfg) => {
      const pillar = new THREE.Mesh(pillarGeo, pillarBodyMat);
      pillar.position.set(cfg.x, 0.1, cfg.z);
      scene.add(pillar);

      // Four glowing corner LED tubes facing the corridor
      const corners = [
        { ox: -0.49, oz: 0.49, off: 0 },
        { ox: 0.49, oz: 0.49, off: 0.35 },
        { ox: -0.49, oz: -0.49, off: 0.7 },
        { ox: 0.49, oz: -0.49, off: 1.05 },
      ];
      corners.forEach((c) => {
        const sMat = new THREE.MeshBasicMaterial({
          color: initialAccent.clone(),
          transparent: true,
          opacity: 0.88,
        });
        materials.push(sMat);
        const strip = new THREE.Mesh(vStripGeo, sMat);
        strip.position.set(cfg.x + c.ox, 0.05, cfg.z + c.oz);
        scene.add(strip);
        pillarStrips.push({ mat: sMat, phase: cfg.phase, offset: c.off });
      });
    });

    // ------------------------------------------------------------------
    // 4. Low Gaming Booth Partition Walls & Horizontal RGB Desk Lightbars
    //    Inspired directly by the horizontal red/blue/cyan/green booth bars
    // ------------------------------------------------------------------
    const boothWallGeo = new THREE.BoxGeometry(0.22, 2.35, 16);
    const hStripGeo = new THREE.BoxGeometry(0.06, 0.065, 15.8);
    geometries.push(boothWallGeo, hStripGeo);

    const deskStrips: { mat: THREE.MeshBasicMaterial; colorA: THREE.Color; colorB: THREE.Color; phase: number }[] = [];

    const boothConfigs = [
      { x: -6.4, z: -7.5, y: -3.9, cA: _redLed, cB: initialAccent, phase: 0 },
      { x: 6.4, z: -7.5, y: -3.9, cA: _cyanLed, cB: _violetLed, phase: 1.6 },
      { x: -10.8, z: -12.0, y: -3.2, cA: _blueLed, cB: _cyanLed, phase: 3.1 },
      { x: 10.8, z: -12.0, y: -3.2, cA: _violetLed, cB: _redLed, phase: 4.5 },
    ];

    boothConfigs.forEach((b) => {
      const wall = new THREE.Mesh(boothWallGeo, deskMat);
      wall.position.set(b.x, b.y, b.z);
      scene.add(wall);

      const dMat = new THREE.MeshBasicMaterial({
        color: b.cA.clone(),
        transparent: true,
        opacity: 0.9,
      });
      materials.push(dMat);
      const topBar = new THREE.Mesh(hStripGeo, dMat);
      topBar.position.set(b.x + (b.x < 0 ? 0.14 : -0.14), b.y + 1.18, b.z);
      scene.add(topBar);
      deskStrips.push({ mat: dMat, colorA: b.cA, colorB: b.cB, phase: b.phase });
    });

    // Subtle soft atmospheric back-portal glow echoing the reception entrance light at the end of the hall
    const portalGeo = new THREE.PlaneGeometry(4.4, 5.2);
    geometries.push(portalGeo);
    const portalMat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.08,
    });
    materials.push(portalMat);
    const portal = new THREE.Mesh(portalGeo, portalMat);
    portal.position.set(0, -1.6, -27);
    scene.add(portal);

    // Subtle floating ambient dust motes (very restrained, realistic dark club haze)
    const moteCount = isSoftwareGl ? 36 : 64;
    const moteGeo = new THREE.BoxGeometry(0.055, 0.055, 0.055);
    const moteMat = new THREE.MeshBasicMaterial({
      color: initialAccent.clone(),
      transparent: true,
      opacity: 0.42,
    });
    geometries.push(moteGeo);
    materials.push(moteMat);
    const motesMesh = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    const moteSeeds = Array.from({ length: moteCount }, (_, i) => {
      const r1 = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const r2 = (Math.sin(i * 78.233) * 24634.6345) % 1;
      const r3 = (Math.sin(i * 39.425) * 19283.4712) % 1;
      return {
        x: (Math.abs(r1) - 0.5) * 20,
        y: (Math.abs(r2) - 0.5) * 8.5,
        z: 6 - Math.abs(r3) * 28,
        speed: 0.2 + Math.abs(r1) * 0.4,
        phase: Math.abs(r2) * Math.PI * 2,
      };
    });
    scene.add(motesMesh);

    // Pointer & Scroll Parallax
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const scrollState = { y: window.scrollY || 0, smoothY: window.scrollY || 0 };

    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointer.ty = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    };
    const onScroll = () => {
      scrollState.y = window.scrollY || 0;
    };
    const onResize = () => {
      const w = window.innerWidth;
      const h = Math.max(window.innerHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h);
    };

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let rafId = 0;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    // Color scene phases matching the real bfit club video ceiling cycle:
    // Admin accent (default sky/cyan) -> crisp ice-white -> fiery crimson red -> electric royal blue
    const getCeilingCycleColor = (t: number, adminAccent: THREE.Color, out: THREE.Color) => {
      const cycle = (t * 0.14) % 4; // ~28.5s full smooth club lighting cycle
      const seg = Math.floor(cycle);
      const frac = cycle - seg;
      const smooth = frac * frac * (3 - 2 * frac);

      const c0 = adminAccent;
      const c1 = _whiteLed;
      const c2 = _redLed;
      const c3 = _blueLed;

      if (seg === 0) out.copy(c0).lerp(c1, smooth);
      else if (seg === 1) out.copy(c1).lerp(c2, smooth);
      else if (seg === 2) out.copy(c2).lerp(c3, smooth);
      else out.copy(c3).lerp(c0, smooth);
      return out;
    };

    const scheduleNext = (drawMs: number) => {
      if (disposed) return;
      if (isSoftwareGl) {
        const wait = Math.min(Math.max(33, drawMs * 1.4), 180);
        timerId = setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(tick);
        }, wait);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    const _activeCeilingColor = new THREE.Color();

    const tick = (now: number) => {
      if (disposed) return;
      const tStart = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!contextLost) {
        elapsed += dt;

        // Smooth sync with Admin Theme Editor
        _targetBg.set(colorsRef.current.baseColor || '#070b14');
        _targetAccent.set(colorsRef.current.accentColor || '#38bdf8');
        if (scene.background instanceof THREE.Color) {
          scene.background.lerp(_targetBg, 0.08);
        }
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.color.lerp(_targetBg, 0.08);
        }
        seamMat.color.lerp(_targetAccent, 0.08);
        moteMat.color.lerp(_targetAccent, 0.08);

        // Real club ceiling sweeping light wave & color cycle
        getCeilingCycleColor(elapsed, _targetAccent, _activeCeilingColor);
        ceilingWashA.color.lerp(_activeCeilingColor, 0.08);
        sideLinearMat.color.lerp(_activeCeilingColor, 0.08);

        for (let i = 0; i < barMeta.length; i++) {
          const m = barMeta[i];
          // Sweeping diagonal wave traveling along the corridor just like the uploaded video
          const wave = Math.sin(elapsed * 1.65 - m.diagDist * 0.42) * 0.5 + 0.5;
          const pulse = m.inChevron
            ? Math.pow(wave, 1.35) * 0.92 + 0.16
            : Math.pow(wave, 2.2) * 0.72 + 0.08;
          _tmpColor.copy(_darkOff).lerp(_activeCeilingColor, Math.min(1, pulse));
          ledBarsMesh.setColorAt(i, _tmpColor);
        }
        if (ledBarsMesh.instanceColor) {
          ledBarsMesh.instanceColor.needsUpdate = true;
        }

        // Pillar vertical RGB strips cycling cyan -> violet -> blue -> red
        pillarStrips.forEach((ps) => {
          const v = (elapsed * 0.3 + ps.phase + ps.offset) % 3;
          if (v < 1) {
            ps.mat.color.copy(_cyanLed).lerp(_violetLed, v);
          } else if (v < 2) {
            ps.mat.color.copy(_violetLed).lerp(_redLed, v - 1);
          } else {
            ps.mat.color.copy(_redLed).lerp(_cyanLed, v - 2);
          }
          ps.mat.opacity = 0.65 + 0.28 * (Math.sin(elapsed * 1.8 + ps.phase) * 0.5 + 0.5);
        });

        // Desk horizontal LED bars subtle breathing glow
        deskStrips.forEach((ds) => {
          const f = Math.sin(elapsed * 0.65 + ds.phase) * 0.5 + 0.5;
          const colB = ds.phase === 0 ? _targetAccent : ds.colorB;
          ds.mat.color.copy(ds.colorA).lerp(colB, f);
        });

        // Subtle atmospheric camera drift inside the real club corridor
        pointer.x += (pointer.tx - pointer.x) * 0.05;
        pointer.y += (pointer.ty - pointer.y) * 0.05;
        scrollState.smoothY += (scrollState.y - scrollState.smoothY) * 0.07;
        const scrollRatio = Math.min(scrollState.smoothY / 2800, 1);

        camera.position.x = pointer.x * 1.05;
        camera.position.y = -0.35 - pointer.y * 0.45 + scrollRatio * 0.3;
        camera.position.z = getBaseCamZ() - scrollRatio * 4.5;
        // Tilt slightly upward so the iconic diamond LED ceiling shines prominently above the content
        camera.lookAt(pointer.x * 0.3, 1.35 - pointer.y * 0.25, -9.5 - scrollRatio * 4.0);

        // Drifting club haze dust motes
        for (let i = 0; i < moteCount; i++) {
          const seed = moteSeeds[i];
          const yOff = Math.sin(elapsed * seed.speed + seed.phase) * 0.55;
          _dummy.position.set(seed.x, seed.y + yOff, seed.z);
          _dummy.rotation.set(elapsed * 0.25, elapsed * 0.35, 0);
          _dummy.scale.setScalar(0.8 + Math.sin(elapsed + seed.phase) * 0.25);
          _dummy.updateMatrix();
          motesMesh.setMatrixAt(i, _dummy.matrix);
        }
        motesMesh.instanceMatrix.needsUpdate = true;

        renderer.render(scene, camera);
      }

      scheduleNext(performance.now() - tStart);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (timerId) clearTimeout(timerId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    />
  );
}
