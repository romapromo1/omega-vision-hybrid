import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  applyOffAxisCameraProjection,
  createHoloboxChamber,
  createHoloboxParallaxTracker,
} from '../utils/holoboxChamber';

const CAM_FOV = 70;

export default function AmbientInteractiveStage({ mode = 'holo-portal' }) {
  const canvasRef = useRef(null);
  const hostRef = useRef(null);
  const overlayRef = useRef(null);
  const pulseRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return undefined;

    let disposed = false;
    let rafId = 0;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07060e);

    const r = host.getBoundingClientRect();
    const w = Math.max(r.width, 320);
    const h = Math.max(r.height, 420);
    const aspect = w / h;

    const isMobile =
      typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    const camera = new THREE.PerspectiveCamera(CAM_FOV, aspect, 0.1, 150);
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: isMobile ? 'default' : 'high-performance',
    });
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const chamber = createHoloboxChamber({
      theme: 'dark',
      backColor: 0x0c0b18,
      wallColor: 0x15122b,
      floorColor: 0x1a1536,
      ceilingColor: 0x0f0d22,
      creaseColor: 0xbf56ff,
      creaseOpacity: 0.45,
    });
    scene.add(chamber.group);
    let metrics = chamber.layoutForAspect(aspect, CAM_FOV);
    applyOffAxisCameraProjection(camera, metrics, 0, 0);

    scene.add(new THREE.AmbientLight(0xdcd6ff, 0.55));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
    keyLight.position.set(-1.35, 1.9, 2.6);
    keyLight.target.position.set(0, -0.08, -0.24);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
    keyLight.shadow.radius = 4;
    keyLight.shadow.camera.left = -1.6;
    keyLight.shadow.camera.right = 1.6;
    keyLight.shadow.camera.top = 1.9;
    keyLight.shadow.camera.bottom = -1.9;
    keyLight.shadow.camera.near = 0.2;
    keyLight.shadow.camera.far = 6.5;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.012;
    scene.add(keyLight, keyLight.target);

    const violetLight = new THREE.PointLight(0xbf56ff, 8, 8);
    violetLight.position.set(0.8, 0.7, 0.6);
    const cyanLight = new THREE.PointLight(0x3b82f6, 7, 8);
    cyanLight.position.set(-0.8, -0.5, 0.6);
    scene.add(violetLight, cyanLight);

    // Centerpiece Interactive Group scaled inside the 1:1 CAD 515mm chamber
    const coreGroup = new THREE.Group();
    coreGroup.position.set(0, 0, 0.02);
    coreGroup.scale.setScalar(0.32);
    scene.add(coreGroup);

    const cleanups = [];
    const ringRefs = [];

    if (mode === 'holo-portal') {
      const knotGeo = new THREE.TorusKnotGeometry(1.05, 0.28, 140, 24);
      const knotMat = new THREE.MeshPhysicalMaterial({
        color: 0x4f05ff,
        emissive: 0x240088,
        emissiveIntensity: 0.35,
        metalness: 0.85,
        roughness: 0.14,
        clearcoat: 1,
      });
      const knot = new THREE.Mesh(knotGeo, knotMat);
      knot.castShadow = true;
      coreGroup.add(knot);
      cleanups.push(() => { knotGeo.dispose(); knotMat.dispose(); });

      [1.65, 2.08].forEach((rad, i) => {
        const tg = new THREE.TorusGeometry(rad, 0.045, 16, 80);
        const tm = new THREE.MeshStandardMaterial({
          color: i === 0 ? 0xe300c6 : 0xbf56ff,
          emissive: i === 0 ? 0x9e24c8 : 0x4f05ff,
          emissiveIntensity: 0.55,
          metalness: 0.9,
          roughness: 0.15,
        });
        const ring = new THREE.Mesh(tg, tm);
        ring.castShadow = true;
        ring.rotation.set(i === 0 ? Math.PI / 3 : Math.PI / 2, i * 0.4, 0);
        coreGroup.add(ring);
        ringRefs.push(ring);
        cleanups.push(() => { tg.dispose(); tm.dispose(); });
      });
    } else {
      const icoGeo = new THREE.IcosahedronGeometry(1.18, 1);
      const icoMat = new THREE.MeshPhysicalMaterial({
        color: 0xbf56ff,
        emissive: 0x3b058a,
        emissiveIntensity: 0.32,
        metalness: 0.88,
        roughness: 0.12,
        clearcoat: 1,
      });
      const ico = new THREE.Mesh(icoGeo, icoMat);
      ico.castShadow = true;
      coreGroup.add(ico);

      const wireGeo = new THREE.IcosahedronGeometry(1.48, 1);
      const wireMat = new THREE.MeshStandardMaterial({
        color: 0xddff68,
        emissive: 0x82b814,
        emissiveIntensity: 0.35,
        wireframe: true,
      });
      const wire = new THREE.Mesh(wireGeo, wireMat);
      coreGroup.add(wire);
      ringRefs.push(wire);

      const ringGeo = new THREE.TorusGeometry(1.92, 0.04, 16, 72);
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xe300c6,
        emissive: 0xe300c6,
        emissiveIntensity: 0.5,
        metalness: 0.88,
        roughness: 0.2,
      });
      const orbitRing = new THREE.Mesh(ringGeo, ringMat);
      orbitRing.castShadow = true;
      coreGroup.add(orbitRing);
      ringRefs.push(orbitRing);

      cleanups.push(() => {
        icoGeo.dispose(); icoMat.dispose();
        wireGeo.dispose(); wireMat.dispose();
        ringGeo.dispose(); ringMat.dispose();
      });
    }

    const parallax = createHoloboxParallaxTracker({ damp: 10.5 });

    const onResize = () => {
      if (!host) return;
      const nr = host.getBoundingClientRect();
      const nw = Math.max(nr.width, 280);
      const nh = Math.max(nr.height, 420);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh, false);
      metrics = chamber.layoutForAspect(nw / nh, CAM_FOV);
    };
    window.addEventListener('resize', onResize);
    const resizeObs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObs?.observe(host);

    let lastAt = performance.now();
    const tick = (now) => {
      if (disposed) return;
      if (document.hidden) {
        lastAt = now;
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastAt) / 1000));
      lastAt = now;

      const p = parallax.step(dt);
      applyOffAxisCameraProjection(camera, metrics, p.x * 0.24, -p.y * 0.18);

      pulseRef.current = Math.max(0, pulseRef.current - dt * 1.6);
      const burst = 1 + pulseRef.current * 0.22;

      const rotAlpha = 1 - Math.exp(-8.0 * dt);
      coreGroup.rotation.y += dt * (0.55 + pulseRef.current * 2.2);
      coreGroup.rotation.x += (-p.y * 0.35 - coreGroup.rotation.x) * rotAlpha;
      coreGroup.rotation.z += (p.x * 0.35 - coreGroup.rotation.z) * rotAlpha;
      coreGroup.position.y = Math.sin(now * 0.0016) * 0.035;
      coreGroup.scale.setScalar(burst * 0.3 * (camera.aspect < 0.75 ? 0.85 : 1.0));

      ringRefs.forEach((ring, i) => {
        ring.rotation.z += dt * (i % 2 === 0 ? 0.9 : -0.75) * burst;
        ring.rotation.x += dt * 0.45;
      });

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObs?.disconnect();
      window.removeEventListener('resize', onResize);
      cleanups.forEach((fn) => fn());
      parallax.dispose();
      chamber.dispose();
      renderer.dispose();
    };
  }, [mode]);

  return (
    <div
      ref={hostRef}
      onClick={() => {
        pulseRef.current = 1.0;
      }}
      className="relative h-full w-full overflow-hidden select-none cursor-pointer"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
      <div
        ref={overlayRef}
        className="pointer-events-none absolute inset-x-0 bottom-20 flex flex-col items-center gap-2 px-4 text-center will-change-transform"
      >
        <div className="rounded-full border border-white/15 bg-black/50 px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#F9F9F9]/85 backdrop-blur-xl">
          Наклоняй смартфон или двигай курсор для параллакса · Нажми для импульса
        </div>
      </div>
    </div>
  );
}
