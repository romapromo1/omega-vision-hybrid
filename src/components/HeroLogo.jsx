import React, { useEffect, useRef } from 'react';

// Complementary high-contrast spotlight colors (zero lime/green) paired against each active fluid color:
// 0: #4f05ff (electric indigo)   -> Luminous Pink (#FFE8FC -> #FF8FF0)
// 1: #f84cff (neon magenta)      -> Ice Sky-Aqua (#E8F8FF -> #52D6FF)
// 2: #ff8ff0 (hot pink-orchid)   -> Warm Coral-Peach (#FFECE0 -> #FF765C)
// 3: #8fbeff (sky periwinkle)    -> Neon Magenta (#FFE0FB -> #F84CFF)
const CONTRAST_PAIRS = [
  { core: [255, 232, 252], mid: [255, 143, 240] },
  { core: [232, 248, 255], mid: [82, 214, 255] },
  { core: [255, 236, 224], mid: [255, 118, 92] },
  { core: [255, 224, 251], mid: [248, 76, 255] },
];

const JET_LAG_MS = 300; // 0.3s jet-lag behind cursor and fluid color

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpRgb(cur, target, t) {
  cur[0] = lerp(cur[0], target[0], t);
  cur[1] = lerp(cur[1], target[1], t);
  cur[2] = lerp(cur[2], target[2], t);
}

export default function HeroLogo() {
  const wrapRef = useRef(null);
  const spotLayerRef = useRef(null);
  const targetColorIdxRef = useRef(0);
  const pendingColorTimersRef = useRef([]);
  const trailQueueRef = useRef([]);

  useEffect(() => {
    const onFluidColor = (e) => {
      const nextIdx = (e.detail?.index ?? 0) % CONTRAST_PAIRS.length;
      const tid = setTimeout(() => {
        targetColorIdxRef.current = nextIdx;
        pendingColorTimersRef.current = pendingColorTimersRef.current.filter((id) => id !== tid);
      }, JET_LAG_MS);
      pendingColorTimersRef.current.push(tid);
    };

    window.addEventListener('ov-fluid-color', onFluidColor);
    return () => {
      window.removeEventListener('ov-fluid-color', onFluidColor);
      pendingColorTimersRef.current.forEach((id) => clearTimeout(id));
      pendingColorTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    let targetSpot = { x: 50, y: 50, active: false };
    const curSpot = { x: 50, y: 50, opacity: 0 };
    const curCore = [...CONTRAST_PAIRS[0].core];
    const curMid = [...CONTRAST_PAIRS[0].mid];

    let touchFadeTimer = null;

    const pushPoint = (clientX, clientY) => {
      const el = wrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const pad = 180;
      const inZone =
        clientX >= rect.left - pad &&
        clientX <= rect.right + pad &&
        clientY >= rect.top - pad &&
        clientY <= rect.bottom + pad;

      const xPct = Math.max(
        -25,
        Math.min(125, ((clientX - rect.left) / Math.max(rect.width, 1)) * 100)
      );
      const yPct = Math.max(
        -25,
        Math.min(125, ((clientY - rect.top) / Math.max(rect.height, 1)) * 100)
      );

      trailQueueRef.current.push({
        t: performance.now(),
        x: xPct,
        y: yPct,
        active: inZone,
      });
      if (trailQueueRef.current.length > 120) {
        trailQueueRef.current.shift();
      }
    };

    const onPointerMove = (e) => {
      pushPoint(e.clientX, e.clientY);
    };

    const onTouch = (e) => {
      if (touchFadeTimer) {
        clearTimeout(touchFadeTimer);
        touchFadeTimer = null;
      }
      const t = e.touches?.[0] || e.changedTouches?.[0];
      if (t) pushPoint(t.clientX, t.clientY);
    };

    const onTouchEnd = (e) => {
      const t = e.changedTouches?.[0];
      const el = wrapRef.current;
      if (t && el) {
        const rect = el.getBoundingClientRect();
        const xPct = Math.max(
          -25,
          Math.min(125, ((t.clientX - rect.left) / Math.max(rect.width, 1)) * 100)
        );
        const yPct = Math.max(
          -25,
          Math.min(125, ((t.clientY - rect.top) / Math.max(rect.height, 1)) * 100)
        );
        if (touchFadeTimer) clearTimeout(touchFadeTimer);
        touchFadeTimer = setTimeout(() => {
          trailQueueRef.current.push({
            t: performance.now(),
            x: xPct,
            y: yPct,
            active: false,
          });
        }, 900);
      }
    };

    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Consume 0.3s-delayed cursor trail
      const q = trailQueueRef.current;
      if (q.length > 0) {
        const targetTime = now - JET_LAG_MS;
        while (q.length > 1 && q[1].t <= targetTime) {
          q.shift();
        }
        if (q[0].t <= targetTime) {
          targetSpot = q[0];
          if (q.length === 1) {
            trailQueueRef.current = [];
          }
        }
      }

      // Smooth frame-rate-independent damping for position, opacity, and RGB colors
      const posFactor = 1 - Math.exp(-dt * 9.0);
      const opacityFactor = 1 - Math.exp(-dt * 5.0);
      const colorFactor = 1 - Math.exp(-dt * 2.4);

      curSpot.x = lerp(curSpot.x, targetSpot.x, posFactor);
      curSpot.y = lerp(curSpot.y, targetSpot.y, posFactor);
      curSpot.opacity = lerp(curSpot.opacity, targetSpot.active ? 1 : 0, opacityFactor);

      const pair = CONTRAST_PAIRS[targetColorIdxRef.current] || CONTRAST_PAIRS[0];
      lerpRgb(curCore, pair.core, colorFactor);
      lerpRgb(curMid, pair.mid, colorFactor);

      const layer = spotLayerRef.current;
      if (layer) {
        const cR = Math.round(curCore[0]);
        const cG = Math.round(curCore[1]);
        const cB = Math.round(curCore[2]);
        const mR = Math.round(curMid[0]);
        const mG = Math.round(curMid[1]);
        const mB = Math.round(curMid[2]);

        layer.style.opacity = curSpot.opacity.toFixed(3);
        if (curSpot.opacity > 0.01) {
          layer.style.backgroundImage = `radial-gradient(min(240px, 28vw) circle at ${curSpot.x.toFixed(
            2
          )}% ${curSpot.y.toFixed(
            2
          )}%, rgb(${cR},${cG},${cB}) 0%, rgb(${mR},${mG},${mB}) 45%, rgba(${mR},${mG},${mB},0) 100%)`;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onPointerMove, { passive: true });
    window.addEventListener('touchstart', onTouch, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('touchstart', onTouch);
      window.removeEventListener('touchmove', onTouch);
      window.removeEventListener('touchend', onTouchEnd);
      if (touchFadeTimer) clearTimeout(touchFadeTimer);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      className="relative w-[min(86vw,54rem)] aspect-[1632/660] select-none"
    >
      <h1 className="sr-only">Omega Vision</h1>

      {/* Base Logo Layer: exact same electric blue-to-purple gradient */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: 'linear-gradient(155deg, #0038FF 0%, #5E14E8 48%, #9D1CE0 100%)',
          WebkitMaskImage: "url('./assets/omega-vision-logo.svg')",
          maskImage: "url('./assets/omega-vision-logo.svg')",
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
        }}
      />

      {/* Localized Smooth-Blending Contrast Gradient Layer (0.3s jet-lag + continuous RGB melt) */}
      <div
        ref={spotLayerRef}
        className="pointer-events-none absolute inset-0"
        style={{
          opacity: 0,
          WebkitMaskImage: "url('./assets/omega-vision-logo.svg')",
          maskImage: "url('./assets/omega-vision-logo.svg')",
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
        }}
      />
    </div>
  );
}
