import React, { useEffect, useRef } from 'react';

// Complementary high-contrast spotlight colors (zero lime/green) paired against each active fluid color:
const CONTRAST_PAIRS = [
  { core: [255, 232, 252], mid: [255, 143, 240] },
  { core: [232, 248, 255], mid: [82, 214, 255] },
  { core: [255, 236, 224], mid: [255, 118, 92] },
  { core: [255, 224, 251], mid: [248, 76, 255] },
];

const OMEGA_PATHS = [
  'M1299.71 310.518C1320.66 306.893 1334.35 301.254 1343.61 279.101L1457.2 5.21484H1474.92L1592.53 279.101C1602.2 301.657 1611.86 306.49 1632 310.518V314.545H1497.88V310.518C1523.25 306.49 1538.56 301.657 1528.89 279.101L1497.07 203.782H1388.32L1357.71 279.101C1349.66 301.254 1362.14 307.698 1390.34 310.518V314.545H1299.71V310.518ZM1393.56 191.699H1491.84L1441.89 72.8809L1393.56 191.699Z',
  'M1142.53 318.976C1060.37 318.976 983.438 267.421 983.438 171.963C983.438 78.9224 1053.92 5.21484 1153.81 5.21484C1205.37 5.21484 1240.41 26.1591 1255.71 37.034V129.269H1252.49C1248.46 53.5478 1181.2 21.3258 1131.66 21.3258C1078.9 21.3258 1045.47 64.8254 1045.47 133.7C1045.47 236.81 1099.03 299.24 1164.69 299.24C1213.02 299.24 1244.84 258.157 1244.84 213.449C1244.84 179.213 1231.95 176.394 1136.09 172.366V166.324H1273.84V314.545H1270.62L1257.73 221.102C1247.26 277.49 1200.53 318.976 1142.53 318.976Z',
  'M731.656 310.522C757.434 306.897 761.864 303.675 761.864 284.341V38.6494C761.864 18.9135 757.031 16.4969 731.656 12.4691V8.44141H935.057C935.057 31.8023 941.904 55.566 949.154 78.9269H945.932C917.335 36.2328 898.002 20.5246 869.405 20.5246H832.35C821.072 20.5246 820.267 28.1773 820.267 38.6494V147.398H856.114C872.224 147.398 881.488 132.898 897.599 105.107H900.821C894.78 119.607 892.766 141.759 892.766 152.634C892.766 167.537 894.78 186.87 900.821 201.773H897.599C879.474 173.578 872.224 159.481 856.114 159.481H820.267V284.341C820.267 296.827 822.683 302.466 832.35 302.466H873.433C896.794 302.466 925.793 291.189 954.39 240.036H957.613C950.363 267.425 943.515 294.008 943.515 314.549H731.656V310.522Z',
  'M354.634 310.522C373.161 306.494 384.842 303.674 384.842 274.675V60.3992C384.842 35.0245 380.814 23.7468 346.578 12.4691V8.44141H439.216L529.035 243.661L616.84 8.44141H701.02V12.4691C674.034 16.4969 670.812 19.3163 670.812 38.6494V284.341C670.812 303.675 674.034 306.494 701.02 310.522V314.549H582.201V310.522C607.979 306.897 612.409 303.675 612.409 284.341V59.9965L517.757 314.549H493.591L398.939 64.427V274.675C398.939 303.674 410.619 306.494 432.772 310.522V314.549H354.634V310.522Z',
  'M164.744 318.976C89.0219 318.976 20.9531 254.532 20.9531 163.908C20.9531 68.8531 91.8414 5.21484 171.994 5.21484C248.923 5.21484 319.409 70.4642 319.409 159.075C319.409 252.115 254.16 318.976 164.744 318.976ZM75.3276 111.547C75.3276 213.046 132.119 298.434 196.966 298.434C236.84 298.434 262.215 264.601 262.215 216.268C262.215 108.728 208.243 25.3536 146.619 25.3536C103.119 25.3536 75.3276 57.5755 75.3276 111.547Z',
];

const VISION_PATHS = [
  'M116.985 654.566L54.9774 361.929L28 352.255L28.8053 348.225H107.322L106.516 352.255L77.1231 361.929L131.481 631.994L287.306 361.929L254.288 352.255L255.094 348.225H333.61L332.805 352.255L300.996 361.929L129.065 654.566H116.985Z',
  'M288.91 654.566L289.715 650.535L321.927 640.055L375.479 364.348L347.696 352.255L348.502 348.225H427.018L426.213 352.255L393.598 364.348L340.046 640.055L368.232 650.535L367.426 654.566H288.91Z',
  'M498.913 659C476.096 659 457.172 654.163 442.14 644.489C427.107 634.815 417.041 623.932 411.941 611.84L447.374 533.239H455.427C443.616 559.842 437.71 580.399 437.71 594.91C437.71 605.39 439.992 614.392 444.555 621.917C449.119 629.172 455.024 634.681 462.272 638.443C469.788 641.936 477.036 644.489 484.015 646.101C491.263 647.445 498.644 648.117 506.161 648.117C534.346 648.117 558.236 639.652 577.832 622.723C597.428 605.793 607.225 585.102 607.225 560.648C607.225 552.318 605.615 545.062 602.394 538.882C599.172 532.701 593.938 527.461 586.69 523.162C579.443 518.593 572.732 515.1 566.558 512.682C560.384 510.263 551.66 507.173 540.386 503.411L519.448 496.558C513.006 494.409 507.234 492.259 502.134 490.109C497.302 487.959 491.531 484.6 484.82 480.032C478.378 475.464 473.278 469.552 469.52 462.297C466.03 455.041 464.285 446.845 464.285 437.709C464.285 413.255 473.68 391.757 492.471 373.216C511.529 354.405 535.957 345 565.753 345C597.428 345 623.063 355.883 642.658 377.65L604.809 437.306H596.756C609.373 417.958 615.681 402.506 615.681 390.951C615.681 379.396 610.178 370.932 599.172 365.557C588.435 360.183 576.221 357.495 562.531 357.495C538.641 357.495 518.374 364.079 501.731 377.246C485.089 390.145 476.767 405.865 476.767 424.407C476.767 430.587 477.975 436.365 480.391 441.739C483.075 446.845 486.162 451.01 489.652 454.235C493.142 457.46 497.571 460.55 502.939 463.506C508.576 466.462 513.408 468.746 517.435 470.358C521.461 471.702 526.159 473.18 531.527 474.792L548.036 479.629C555.552 481.779 561.592 483.66 566.155 485.272C570.719 486.884 576.892 489.706 584.677 493.737C592.462 497.499 598.501 501.664 602.796 506.232C607.36 510.801 611.386 516.847 614.876 524.371C618.634 531.895 620.513 540.225 620.513 549.362C620.513 579.727 608.567 605.659 584.677 627.157C561.055 648.386 532.467 659 498.913 659Z',
  'M641.605 654.566L642.41 650.535L674.622 640.055L728.174 364.348L700.391 352.255L701.196 348.225H779.713L778.908 352.255L746.293 364.348L692.741 640.055L720.926 650.535L720.121 654.566H641.605Z',
  'M894.364 659C861.615 659 834.638 647.714 813.432 625.141C792.225 602.3 781.622 573.009 781.622 537.27C781.622 504.217 789.944 472.911 806.587 443.352C823.498 413.524 845.912 389.742 873.829 372.006C901.746 354.002 931.273 345 962.411 345C996.234 345 1024.15 356.152 1046.16 378.456C1068.44 400.759 1079.58 429.647 1079.58 465.118C1079.58 497.096 1070.72 528.133 1053.01 558.23C1035.29 588.326 1012.07 612.646 983.349 631.187C954.627 649.729 924.965 659 894.364 659ZM802.157 524.774C802.157 561.32 812.761 590.342 833.967 611.84C855.173 633.337 879.197 644.086 906.041 644.086C947.916 644.086 983.483 627.291 1012.74 593.701C1042.27 559.842 1057.03 518.862 1057.03 470.761C1057.03 435.559 1046.83 408.284 1026.43 388.936C1006.3 369.588 981.604 359.914 952.345 359.914C909.933 359.914 874.231 375.769 845.241 407.478C816.519 438.918 802.157 478.017 802.157 524.774Z',
  'M1080.81 654.566L1081.61 650.535L1113.82 640.055L1167.38 364.348L1139.59 352.255L1140.4 348.225H1189.12L1286.16 601.763L1332.46 364.348L1304.68 352.255L1305.48 348.225H1384L1383.19 352.255L1350.58 364.348L1294.21 654.566H1284.14L1181.87 384.905L1132.34 640.055L1160.13 650.535L1159.32 654.566H1080.81Z',
];

const JET_LAG_MS = 300;

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpRgb(cur, target, t) {
  cur[0] = lerp(cur[0], target[0], t);
  cur[1] = lerp(cur[1], target[1], t);
  cur[2] = lerp(cur[2], target[2], t);
}

export default function HeroLogo({
  omegaWrapRef,
  visionWrapRef,
  omegaMaskRef,
  visionMaskRef,
}) {
  const stageRef = useRef(null);
  const omegaRowRef = useRef(null);
  const visionRowRef = useRef(null);

  const omegaSpotGroupRef = useRef(null);
  const visionSpotGroupRef = useRef(null);
  const omegaGradRef = useRef(null);
  const visionGradRef = useRef(null);
  const omegaStopsRef = useRef([]);
  const visionStopsRef = useRef([]);

  const targetColorIdxRef = useRef(0);
  const queueRef = useRef([]);

  useEffect(() => {
    let colorTid = 0;
    const onFluidColor = (e) => {
      if (document.hidden || Number(document.body?.dataset?.heroStep || '0') >= 1) return;
      const nextIdx = (e.detail?.index ?? 0) % CONTRAST_PAIRS.length;
      if (colorTid) clearTimeout(colorTid);
      colorTid = setTimeout(() => {
        targetColorIdxRef.current = nextIdx;
        colorTid = 0;
      }, JET_LAG_MS);
    };

    window.addEventListener('ov-fluid-color', onFluidColor);
    return () => {
      window.removeEventListener('ov-fluid-color', onFluidColor);
      if (colorTid) clearTimeout(colorTid);
    };
  }, []);

  useEffect(() => {
    let targetPoint = { clientX: 0, clientY: 0, active: false };
    const curCore = [...CONTRAST_PAIRS[0].core];
    const curMid = [...CONTRAST_PAIRS[0].mid];
    const omegaState = { x: 50, y: 50, op: 0, lastOp: '0', lastCx: '', lastCy: '' };
    const visionState = { x: 50, y: 50, op: 0, lastOp: '0', lastCx: '', lastCy: '' };
    let touchFadeTimer = null;
    let omegaRect = null;
    let visionRect = null;
    let rectsDirty = true;
    let lastTime = performance.now();
    let rafId = 0;
    let stopped = false;

    const refreshRectsIfNeeded = () => {
      if (!rectsDirty) return;
      rectsDirty = false;
      omegaRect = omegaRowRef.current?.getBoundingClientRect() || null;
      visionRect = visionRowRef.current?.getBoundingClientRect() || null;
    };

    const isHeroInteractive = () =>
      !document.hidden &&
      Number(document.body?.dataset?.heroStep || '0') === 0 &&
      window.scrollY < (window.innerHeight || 900);

    const ensureLoop = () => {
      if (stopped || rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const pushPoint = (clientX, clientY) => {
      if (!isHeroInteractive()) return;
      queueRef.current.push({
        t: performance.now(),
        clientX,
        clientY,
        active: true,
      });
      if (queueRef.current.length > 60) queueRef.current.shift();
      ensureLoop();
    };

    const onPointerMove = (e) => {
      if (e.pointerType === 'touch') return;
      pushPoint(e.clientX, e.clientY);
    };
    const onTouch = (e) => {
      if (!isHeroInteractive()) return;
      if (touchFadeTimer) {
        clearTimeout(touchFadeTimer);
        touchFadeTimer = null;
      }
      const t = e.touches?.[0] || e.changedTouches?.[0];
      if (t) pushPoint(t.clientX, t.clientY);
    };
    const onTouchEnd = (e) => {
      const t = e.changedTouches?.[0];
      if (t) {
        if (touchFadeTimer) clearTimeout(touchFadeTimer);
        touchFadeTimer = setTimeout(() => {
          queueRef.current.push({
            t: performance.now(),
            clientX: t.clientX,
            clientY: t.clientY,
            active: false,
          });
          ensureLoop();
        }, 700);
      }
    };
    const markRectsDirty = () => {
      rectsDirty = true;
    };

    const updateRowSpotlight = (rect, state, gradEl, groupEl, stopsArr, posFactor, opacityFactor, cStr, mStr) => {
      if (!rect || !gradEl || !groupEl) return;
      const pad = 170;
      const inZone =
        targetPoint.active &&
        rect.width > 10 &&
        targetPoint.clientX >= rect.left - pad &&
        targetPoint.clientX <= rect.right + pad &&
        targetPoint.clientY >= rect.top - pad &&
        targetPoint.clientY <= rect.bottom + pad;

      const xPct = Math.max(-25, Math.min(125, ((targetPoint.clientX - rect.left) / Math.max(rect.width, 1)) * 100));
      const yPct = Math.max(-35, Math.min(135, ((targetPoint.clientY - rect.top) / Math.max(rect.height, 1)) * 100));

      state.x = lerp(state.x, xPct, posFactor);
      state.y = lerp(state.y, yPct, posFactor);
      state.op = lerp(state.op, inZone ? 1 : 0, opacityFactor);
      if (!inZone && state.op < 0.004) state.op = 0;

      const opStr = state.op === 0 ? '0' : state.op.toFixed(3);
      if (opStr !== state.lastOp) {
        state.lastOp = opStr;
        groupEl.setAttribute('opacity', opStr);
      }
      if (state.op > 0.01) {
        const cx = `${state.x.toFixed(2)}%`;
        const cy = `${state.y.toFixed(2)}%`;
        if (cx !== state.lastCx) {
          state.lastCx = cx;
          gradEl.setAttribute('cx', cx);
          gradEl.setAttribute('fx', cx);
        }
        if (cy !== state.lastCy) {
          state.lastCy = cy;
          gradEl.setAttribute('cy', cy);
          gradEl.setAttribute('fy', cy);
        }
        stopsArr[0]?.setAttribute('stop-color', cStr);
        stopsArr[1]?.setAttribute('stop-color', mStr);
        stopsArr[2]?.setAttribute('stop-color', mStr);
      }
    };

    function tick(now) {
      rafId = 0;
      if (stopped) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const q = queueRef.current;
      if (q.length > 0) {
        const targetTime = now - JET_LAG_MS;
        while (q.length > 1 && q[1].t <= targetTime) q.shift();
        if (q[0].t <= targetTime) {
          targetPoint = q[0];
          if (q.length === 1) queueRef.current = [];
        }
      }

      if (!isHeroInteractive()) {
        targetPoint = { clientX: 0, clientY: 0, active: false };
        queueRef.current = [];
      }

      refreshRectsIfNeeded();

      const posFactor = 1 - Math.exp(-dt * 9.0);
      const opacityFactor = 1 - Math.exp(-dt * 5.0);
      const colorFactor = 1 - Math.exp(-dt * 2.4);

      const pair = CONTRAST_PAIRS[targetColorIdxRef.current] || CONTRAST_PAIRS[0];
      lerpRgb(curCore, pair.core, colorFactor);
      lerpRgb(curMid, pair.mid, colorFactor);

      const cStr = `rgb(${Math.round(curCore[0])},${Math.round(curCore[1])},${Math.round(curCore[2])})`;
      const mStr = `rgb(${Math.round(curMid[0])},${Math.round(curMid[1])},${Math.round(curMid[2])})`;

      updateRowSpotlight(
        omegaRect,
        omegaState,
        omegaGradRef.current,
        omegaSpotGroupRef.current,
        omegaStopsRef.current,
        posFactor,
        opacityFactor,
        cStr,
        mStr
      );
      updateRowSpotlight(
        visionRect,
        visionState,
        visionGradRef.current,
        visionSpotGroupRef.current,
        visionStopsRef.current,
        posFactor,
        opacityFactor,
        cStr,
        mStr
      );

      // Sleep completely when spotlight has faded out and queue is empty (0% CPU/layout cost!)
      const stillActive =
        queueRef.current.length > 0 ||
        targetPoint.active ||
        omegaState.op > 0.004 ||
        visionState.op > 0.004;
      if (stillActive) {
        rafId = requestAnimationFrame(tick);
      }
    }

    window.addEventListener('pointerdown', onPointerMove, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchstart', onTouch, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('resize', markRectsDirty, { passive: true });
    window.addEventListener('ov-hero-step', markRectsDirty);

    return () => {
      stopped = true;
      window.removeEventListener('pointerdown', onPointerMove);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchstart', onTouch);
      window.removeEventListener('touchmove', onTouch);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('resize', markRectsDirty);
      window.removeEventListener('ov-hero-step', markRectsDirty);
      if (touchFadeTimer) clearTimeout(touchFadeTimer);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={stageRef}
      style={{ touchAction: 'pan-y' }}
      className="relative flex h-full w-full items-center justify-center select-none pointer-events-none"
    >
      <h1 className="sr-only">Omega Vision</h1>

      {/* TOP WORD: Full-viewport mask container prevents vertical top/bottom clipping while sliding horizontally */}
      <div
        ref={omegaMaskRef}
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div
          ref={omegaWrapRef}
          className="w-[min(88vw,54rem)] will-change-transform"
        >
          <div ref={omegaRowRef} className="w-full aspect-[1632/326]">
            <svg
              viewBox="0 0 1632 326"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-full block overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="ovOmegaBase" x1="0%" y1="15%" x2="100%" y2="85%">
                  <stop offset="0%" stopColor="#2E1DFF" />
                  <stop offset="34%" stopColor="#6D1BFF" />
                  <stop offset="70%" stopColor="#B822FA" />
                  <stop offset="100%" stopColor="#F028CF" />
                </linearGradient>
                <radialGradient id="ovOmegaBloom" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#F8C4FF" stopOpacity="0.82" />
                  <stop offset="42%" stopColor="#DF6BFF" stopOpacity="0.44" />
                  <stop offset="100%" stopColor="#8F26FF" stopOpacity="0" />
                </radialGradient>
                <clipPath id="ovOmegaClip">
                  {OMEGA_PATHS.map((d, i) => (
                    <path key={`oc-${i}`} d={d} />
                  ))}
                </clipPath>
                <radialGradient ref={omegaGradRef} id="ovOmegaSpot" cx="50%" cy="50%" r="28%" fx="50%" fy="50%">
                  <stop ref={(el) => (omegaStopsRef.current[0] = el)} offset="0%" stopColor="rgb(255,232,252)" stopOpacity="1" />
                  <stop ref={(el) => (omegaStopsRef.current[1] = el)} offset="48%" stopColor="rgb(255,143,240)" stopOpacity="0.92" />
                  <stop ref={(el) => (omegaStopsRef.current[2] = el)} offset="100%" stopColor="rgb(255,143,240)" stopOpacity="0" />
                </radialGradient>
              </defs>
              <g
                fill="url(#ovOmegaBase)"
                style={{ filter: 'drop-shadow(0 0 20px rgba(176, 42, 255, 0.45))' }}
              >
                {OMEGA_PATHS.map((d, i) => (
                  <path key={`ob-${i}`} d={d} />
                ))}
              </g>
              {/* Selective lighter lilac-pink accents on specific strokes for depth & contrast */}
              <g clipPath="url(#ovOmegaClip)" opacity="0.72">
                <circle cx="112" cy="112" r="92" fill="url(#ovOmegaBloom)" />
                <circle cx="520" cy="248" r="102" fill="url(#ovOmegaBloom)" />
                <circle cx="826" cy="96" r="88" fill="url(#ovOmegaBloom)" />
                <circle cx="1148" cy="252" r="104" fill="url(#ovOmegaBloom)" />
                <circle cx="1444" cy="116" r="92" fill="url(#ovOmegaBloom)" />
              </g>
              <g ref={omegaSpotGroupRef} fill="url(#ovOmegaSpot)" opacity="0">
                {OMEGA_PATHS.map((d, i) => (
                  <path key={`os-${i}`} d={d} />
                ))}
              </g>
            </svg>
          </div>
        </div>
      </div>

      {/* BOTTOM WORD: Full-viewport mask container prevents vertical top/bottom clipping while sliding horizontally */}
      <div
        ref={visionMaskRef}
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div
          ref={visionWrapRef}
          className="w-[min(88vw,54rem)] will-change-transform"
        >
          <div ref={visionRowRef} className="w-full aspect-[1632/326]">
            <svg
              viewBox="0 334 1632 326"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-full block overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="ovVisionBase" x1="0%" y1="20%" x2="100%" y2="80%">
                  <stop offset="0%" stopColor="#F22CD4" />
                  <stop offset="36%" stopColor="#A624FF" />
                  <stop offset="70%" stopColor="#5D22FF" />
                  <stop offset="100%" stopColor="#3124FF" />
                </linearGradient>
                <radialGradient id="ovVisionBloom" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#F5B8FF" stopOpacity="0.78" />
                  <stop offset="44%" stopColor="#CC66FF" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#6D28FF" stopOpacity="0" />
                </radialGradient>
                <clipPath id="ovVisionClip">
                  {VISION_PATHS.map((d, i) => (
                    <path key={`vc-${i}`} d={d} />
                  ))}
                </clipPath>
                <radialGradient ref={visionGradRef} id="ovVisionSpot" cx="50%" cy="50%" r="28%" fx="50%" fy="50%">
                  <stop ref={(el) => (visionStopsRef.current[0] = el)} offset="0%" stopColor="rgb(255,232,252)" stopOpacity="1" />
                  <stop ref={(el) => (visionStopsRef.current[1] = el)} offset="48%" stopColor="rgb(255,143,240)" stopOpacity="0.92" />
                  <stop ref={(el) => (visionStopsRef.current[2] = el)} offset="100%" stopColor="rgb(255,143,240)" stopOpacity="0" />
                </radialGradient>
              </defs>
              <g
                fill="url(#ovVisionBase)"
                style={{ filter: 'drop-shadow(0 0 20px rgba(176, 42, 255, 0.42))' }}
              >
                {VISION_PATHS.map((d, i) => (
                  <path key={`vb-${i}`} d={d} />
                ))}
              </g>
              {/* Selective lighter violet-pink highlights on VISION strokes */}
              <g clipPath="url(#ovVisionClip)" opacity="0.68">
                <circle cx="155" cy="450" r="96" fill="url(#ovVisionBloom)" />
                <circle cx="536" cy="540" r="106" fill="url(#ovVisionBloom)" />
                <circle cx="968" cy="435" r="102" fill="url(#ovVisionBloom)" />
                <circle cx="1295" cy="560" r="94" fill="url(#ovVisionBloom)" />
              </g>
              <g ref={visionSpotGroupRef} fill="url(#ovVisionSpot)" opacity="0">
                {VISION_PATHS.map((d, i) => (
                  <path key={`vs-${i}`} d={d} />
                ))}
              </g>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
