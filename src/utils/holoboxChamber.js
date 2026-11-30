import * as THREE from 'three';

/**
 * Builds the inner VisionBox chamber matching the real 3D CAD housing proportions:
 * - Physical scale ~1.12m × 1.88m × 0.515m depth (adapted dynamically to 9:16 aspect)
 * - Left, right, top, and back walls meet at straight 90° architectural corners
 * - Only the bottom-rear junction has the curved/chamfered cyclorama sweep (r ≈ 0.144m),
 *   matching `'Floor sweep, backdrop and ceiling'` from visionbox.glb
 * - Dedicated ShadowMaterial shell flush inside all walls + sweep receives soft real-time cast shadows
 */
export function createHoloboxChamber({
  theme = 'light',
  backColor,
  wallColor,
  floorColor,
  ceilingColor,
  creaseColor,
  creaseOpacity = 0.24,
  shadowColor,
  shadowOpacity,
} = {}) {
  const isLight = theme === 'light';
  const group = new THREE.Group();
  group.name = 'holobox-chamber-room';
  group.userData.ignoreShadow = true;

  const palette = {
    back: backColor ?? (isLight ? 0xe5effc : 0x0d0b1a),
    wall: wallColor ?? (isLight ? 0xcce0fa : 0x15122b),
    floor: floorColor ?? (isLight ? 0xc2d8f7 : 0x191534),
    ceiling: ceilingColor ?? (isLight ? 0xd8e7fc : 0x100e22),
    crease: creaseColor ?? (isLight ? 0x716cff : 0xbf56ff),
  };

  const makeMat = (color, roughness = 0.88, metalness = 0.04, opts = {}) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      side: THREE.FrontSide,
      ...opts,
    });

  // Single unified studio infinity-cove material (floor + curved bottom-rear bevel + back wall)
  const cycloramaMat = makeMat(0xffffff, 0.9, 0.02, { vertexColors: true });
  const leftSideMat = makeMat(0xffffff, 0.88, 0.04, { vertexColors: true });
  const rightSideMat = makeMat(0xffffff, 0.88, 0.04, { vertexColors: true });
  const topMat = makeMat(palette.ceiling, 0.86, 0.04);

  const shadowCatchMat = new THREE.ShadowMaterial({
    color: shadowColor ?? (isLight ? 0x080245 : 0x000000),
    opacity: shadowOpacity ?? (isLight ? 0.34 : 0.65),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const makeDynamicMesh = (mat, name, isShadowCatcher = false) => {
    const geo = new THREE.BufferGeometry();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.receiveShadow = isShadowCatcher;
    mesh.castShadow = false;
    mesh.userData.ignoreShadow = true;
    mesh.frustumCulled = false;
    if (isShadowCatcher) mesh.renderOrder = 2;
    return mesh;
  };

  const cycloramaMesh = makeDynamicMesh(cycloramaMat, 'chamber-cyclorama');
  const leftMesh = makeDynamicMesh(leftSideMat, 'chamber-left');
  const rightMesh = makeDynamicMesh(rightSideMat, 'chamber-right');
  const topMesh = makeDynamicMesh(topMat, 'chamber-top');

  const cycloramaShadow = makeDynamicMesh(shadowCatchMat, 'chamber-cyclorama-shadow', true);
  const leftShadow = makeDynamicMesh(shadowCatchMat, 'chamber-left-shadow', true);
  const rightShadow = makeDynamicMesh(shadowCatchMat, 'chamber-right-shadow', true);
  const topShadow = makeDynamicMesh(shadowCatchMat, 'chamber-top-shadow', true);

  // Crisp subtle edge lines ONLY on straight architectural corners (top-left, top-right, back-top, back-left, back-right)
  const lineGeo = new THREE.BufferGeometry();
  const lineMat = new THREE.LineBasicMaterial({
    color: palette.crease,
    transparent: true,
    opacity: creaseOpacity,
    depthWrite: false,
  });
  const creaseLines = new THREE.LineSegments(lineGeo, lineMat);
  creaseLines.frustumCulled = false;
  creaseLines.userData.ignoreShadow = true;

  group.add(
    cycloramaMesh,
    leftMesh,
    rightMesh,
    topMesh,
    cycloramaShadow,
    leftShadow,
    rightShadow,
    topShadow,
    creaseLines
  );

  let latestMixFactors = [];
  let lastSideMetrics = { zBack: -0.239, zOverscan: 0.72 };
  let appliedColorsKey = '';
  const scratchFloorCol = new THREE.Color();
  const scratchBackCol = new THREE.Color();
  const scratchBlendedFloor = new THREE.Color();
  const scratchTmpCol = new THREE.Color();
  const scratchBaseWall = new THREE.Color();
  const scratchLeftBase = new THREE.Color();
  const scratchRightBase = new THREE.Color();

  const updateCycloramaVertexColors = () => {
    const colorAttr = cycloramaMesh.geometry.getAttribute('color');
    if (colorAttr && latestMixFactors.length > 0) {
      scratchFloorCol.setHex(palette.floor);
      scratchBackCol.setHex(palette.back);
      // Keep front floor close to backdrop luminance so the curved bevel has zero hard brightness band
      scratchBlendedFloor.copy(scratchFloorCol).lerp(scratchBackCol, 0.58);
      for (let i = 0; i < latestMixFactors.length; i++) {
        const t = latestMixFactors[i];
        scratchTmpCol.copy(scratchBlendedFloor).lerp(scratchBackCol, t);
        colorAttr.setXYZ(i * 2, scratchTmpCol.r, scratchTmpCol.g, scratchTmpCol.b);
        colorAttr.setXYZ(i * 2 + 1, scratchTmpCol.r, scratchTmpCol.g, scratchTmpCol.b);
      }
      colorAttr.needsUpdate = true;
    }

    // Differentiate left (soft shadow side) vs right (key-lit side) wall luminance with front-to-back chiaroscuro
    scratchBaseWall.setHex(palette.wall);
    scratchBackCol.setHex(palette.back);
    scratchLeftBase.copy(scratchBaseWall).multiplyScalar(isLight ? 0.88 : 0.78);
    scratchRightBase.copy(scratchBaseWall).lerp(scratchBackCol, isLight ? 0.28 : 0.16);

    const applySideColors = (mesh, col) => {
      const posAttr = mesh.geometry.getAttribute('position');
      const colAttr = mesh.geometry.getAttribute('color');
      if (!posAttr || !colAttr) return;
      const zSpan = Math.max(0.01, lastSideMetrics.zOverscan - lastSideMetrics.zBack);
      for (let i = 0; i < posAttr.count; i++) {
        const z = posAttr.getZ(i);
        const depthT = THREE.MathUtils.clamp((z - lastSideMetrics.zBack) / zSpan, 0, 1);
        const factor = 0.88 + depthT * 0.16;
        scratchTmpCol.copy(col).multiplyScalar(factor);
        colAttr.setXYZ(i, scratchTmpCol.r, scratchTmpCol.g, scratchTmpCol.b);
      }
      colAttr.needsUpdate = true;
    };

    applySideColors(leftMesh, scratchLeftBase);
    applySideColors(rightMesh, scratchRightBase);
    appliedColorsKey = `${palette.back}|${palette.wall}|${palette.floor}|${palette.ceiling}|${palette.crease}`;
  };

  // Indexed smooth swept strip with explicit analytical normals (eliminates faceted bevel creases)
  const buildSmoothCycloramaGeometry = (mesh, ringSamples, halfW, withVertexColors = false) => {
    const n = ringSamples.length;
    const positions = new Float32Array(n * 2 * 3);
    const normals = new Float32Array(n * 2 * 3);
    const colors = withVertexColors ? new Float32Array(n * 2 * 3) : null;
    const indices = [];

    for (let i = 0; i < n; i++) {
      const { y, z, ny, nz } = ringSamples[i];
      const base = i * 6;
      positions[base] = -halfW;
      positions[base + 1] = y;
      positions[base + 2] = z;
      positions[base + 3] = halfW;
      positions[base + 4] = y;
      positions[base + 5] = z;

      normals[base] = 0;
      normals[base + 1] = ny;
      normals[base + 2] = nz;
      normals[base + 3] = 0;
      normals[base + 4] = ny;
      normals[base + 5] = nz;

      if (i < n - 1) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, d, a, d, c);
      }
    }

    mesh.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    mesh.geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    if (colors) {
      mesh.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }
    mesh.geometry.setIndex(indices);
    mesh.geometry.computeBoundingSphere();
  };

  // Flat ceiling sweep strip helper
  const buildSweepGeometry = (mesh, yzPoints, halfW) => {
    const segs = yzPoints.length - 1;
    const positions = new Float32Array(segs * 6 * 3);
    let ptr = 0;
    const pushV = (x, y, z) => {
      positions[ptr++] = x;
      positions[ptr++] = y;
      positions[ptr++] = z;
    };
    for (let i = 0; i < segs; i++) {
      const [y0, z0] = yzPoints[i];
      const [y1, z1] = yzPoints[i + 1];
      pushV(-halfW, y0, z0);
      pushV(halfW, y0, z0);
      pushV(halfW, y1, z1);
      pushV(-halfW, y0, z0);
      pushV(halfW, y1, z1);
      pushV(-halfW, y1, z1);
    }
    mesh.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    mesh.geometry.computeVertexNormals();
  };

  // Build straight side return wall polygon with curved bottom-rear fillet cutout
  const buildSideWallGeometry = (mesh, x, yzInnerEdge, yTop, zOverscanFront, isLeft, withVertexColors = false) => {
    const polyYZ = [[yTop, zOverscanFront], ...yzInnerEdge];
    const verts = [];
    const cy = 0;
    const cz = 0;
    for (let i = 0; i < polyYZ.length; i++) {
      const [y0, z0] = polyYZ[i];
      const [y1, z1] = polyYZ[(i + 1) % polyYZ.length];
      if (isLeft) {
        verts.push(x, cy, cz, x, y0, z0, x, y1, z1);
      } else {
        verts.push(x, cy, cz, x, y1, z1, x, y0, z0);
      }
    }
    mesh.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
    if (withVertexColors) {
      mesh.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(verts.length), 3));
    }
    mesh.geometry.computeVertexNormals();
  };

  const layoutForAspect = (aspect = 9 / 16, fovDeg = 72) => {
    const safeAspect = Math.max(0.4, Math.min(2.6, aspect || 9 / 16));
    // Real CAD height = 1.877m, front aperture zFront = +0.276m, back wall zBack = -0.239m (515mm depth!)
    const H = 1.877;
    const halfH = H * 0.5; // 0.9385m
    const halfW = halfH * safeAspect;
    const zFront = 0.276;
    const zBack = -0.294; // ~570mm inner depth (keeps tilted lower-third labyrinth clear of back cyclorama)
    // Front overscan forward of bezel (+0.85m) so lateral head/gyro peeking never exposes void
    const zOverscan = 0.72;
    const coveRadius = 0.21; // Smooth cyclorama cove at bottom-rear corner

    // Viewing ~1.28m from front opening so 1.877m height fills viewport at ~72deg FOV
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5));
    const camZ = zFront + halfH / tanHalfFov;

    // Unified continuous Floor -> Curved Cove -> Back Wall strip (no split seam!)
    const arcSteps = 24;
    const cycloramaRings = [];
    const mixFactors = [];
    cycloramaRings.push({ y: -halfH, z: zOverscan, ny: 0.24, nz: 0.97 });
    mixFactors.push(0);
    cycloramaRings.push({ y: -halfH, z: zBack + coveRadius, ny: 0.28, nz: 0.96 });
    mixFactors.push(0.15);

    for (let i = 1; i <= arcSteps; i++) {
      const t = i / arcSteps;
      const a = t * (Math.PI * 0.5);
      const y = -halfH + coveRadius * (1 - Math.cos(a));
      const z = zBack + coveRadius * (1 - Math.sin(a));
      // Blend normal gently into +Z so studio lighting glides seamlessly over the bevel without a dark bottom shelf
      const rawNy = Math.cos(a) * 0.35;
      const rawNz = 0.65 + 0.35 * Math.sin(a);
      const len = Math.hypot(rawNy, rawNz) || 1;
      const smoothT = t * t * (3 - 2 * t);
      cycloramaRings.push({ y, z, ny: rawNy / len, nz: rawNz / len });
      mixFactors.push(0.15 + smoothT * 0.85);
    }

    cycloramaRings.push({ y: halfH, z: zBack, ny: 0, nz: 1 });
    mixFactors.push(1);

    latestMixFactors = mixFactors;
    lastSideMetrics = { zBack, zOverscan };
    const fullWallProfile = cycloramaRings.map((r) => [r.y, r.z]);

    buildSmoothCycloramaGeometry(cycloramaMesh, cycloramaRings, halfW + 0.02, true);
    buildSweepGeometry(topMesh, [[halfH, zBack], [halfH, zOverscan]], halfW + 0.02);

    const shadowRings = cycloramaRings.map(({ y, z, ny, nz }) => ({
      y: y + Math.max(0.002, ny * 0.004),
      z: z + nz * 0.004,
      ny,
      nz,
    }));
    buildSmoothCycloramaGeometry(cycloramaShadow, shadowRings, halfW + 0.015, false);
    buildSweepGeometry(topShadow, [[halfH - 0.004, zBack + 0.004], [halfH - 0.004, zOverscan]], halfW + 0.015);

    // Straight vertical orthogonal Left & Right side walls (with matching curved bottom-rear edge)
    buildSideWallGeometry(leftMesh, -halfW, fullWallProfile, halfH, zOverscan, true, true);
    buildSideWallGeometry(rightMesh, halfW, fullWallProfile, halfH, zOverscan, false, true);
    updateCycloramaVertexColors();

    const sideShadowProfile = shadowRings.map((r) => [r.y, r.z]);
    buildSideWallGeometry(
      leftShadow,
      -halfW + 0.004,
      sideShadowProfile,
      halfH - 0.004,
      zOverscan,
      true
    );
    buildSideWallGeometry(
      rightShadow,
      halfW - 0.004,
      sideShadowProfile,
      halfH - 0.004,
      zOverscan,
      false
    );

    // Subtle straight corner seams ONLY (top-left, top-right, back-top, back-left, back-right — bottom curves seamlessly)
    const edges = [
      -halfW, halfH, zOverscan, -halfW, halfH, zBack,
      halfW, halfH, zOverscan, halfW, halfH, zBack,
      -halfW, halfH, zBack, halfW, halfH, zBack,
      -halfW, halfH, zBack, -halfW, -halfH + coveRadius, zBack,
      halfW, halfH, zBack, halfW, -halfH + coveRadius, zBack,
    ];
    lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(edges), 3));

    return {
      width: halfW * 2,
      height: H,
      halfW,
      halfH,
      zFront,
      zBack,
      coveRadius,
      camZ,
      // Neutral eye sits dead center (0) so back & side edges stay centered and parallel to screen borders
      eyeYOffset: 0,
    };
  };

  const setThemeColors = ({ back, wall, floor, ceiling, crease } = {}) => {
    const nextBack = back !== undefined ? back : palette.back;
    const nextFloor = floor !== undefined ? floor : palette.floor;
    const nextWall = wall !== undefined ? wall : palette.wall;
    const nextCeiling = ceiling !== undefined ? ceiling : palette.ceiling;
    const nextCrease = crease !== undefined ? crease : palette.crease;
    const nextKey = `${nextBack}|${nextWall}|${nextFloor}|${nextCeiling}|${nextCrease}`;
    if (nextKey === appliedColorsKey) return;

    palette.back = nextBack;
    palette.floor = nextFloor;
    palette.wall = nextWall;
    if (nextCeiling !== palette.ceiling) {
      palette.ceiling = nextCeiling;
      topMat.color.setHex(nextCeiling);
    }
    if (nextCrease !== palette.crease) {
      palette.crease = nextCrease;
      lineMat.color.setHex(nextCrease);
    }
    updateCycloramaVertexColors();
  };

  const dispose = () => {
    [cycloramaMesh, leftMesh, rightMesh, topMesh, cycloramaShadow, leftShadow, rightShadow, topShadow].forEach(
      (m) => m.geometry.dispose()
    );
    lineGeo.dispose();
    cycloramaMat.dispose();
    leftSideMat.dispose();
    rightSideMat.dispose();
    topMat.dispose();
    shadowCatchMat.dispose();
    lineMat.dispose();
  };

  return { group, layoutForAspect, setThemeColors, dispose };
}

/**
 * Applies an off-axis asymmetric frustum projection locked strictly parallel to the screen plane
 * (rotation = 0,0,0), keeping the front aperture pinned to the viewport corners while shifting the
 * deep chamber & 3D scene cleanly in parallax without any keystone/trapezoid skew.
 */
export function applyOffAxisCameraProjection(camera, metrics, camX, camY) {
  const { halfW, halfH, zFront, camZ } = metrics;
  const distScreen = Math.max(0.25, camZ - zFront);
  const near = camera.near || 0.1;
  const far = camera.far || 100;
  const nearOverDist = near / distScreen;

  camera.position.set(camX, camY, camZ);
  camera.rotation.set(0, 0, 0);
  camera.up.set(0, 1, 0);

  const left = (-halfW - camX) * nearOverDist;
  const right = (halfW - camX) * nearOverDist;
  const bottom = (-halfH - camY) * nearOverDist;
  const top = (halfH - camY) * nearOverDist;

  camera.projectionMatrix.makePerspective(left, right, top, bottom, near, far);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

/**
 * Gimbal-lock-free W3C DeviceOrientation decoder using 3D Quaternions (R_z(a) * R_x(b) * R_y(g)).
 * Eliminates the beta=90deg Euler flip/inversion on upright smartphones, absorbs magnetometer jumps
 * without twisting the frame, uses dt-independent smoothing across 20Hz-120Hz sensors, and softly
 * tracks posture shifts so parallax never gets pinned at a clamped edge.
 */
export function createQuaternionGyroDecoder({
  deadbandDeg = 0.35,
  responseHz = 18,
  maxRangeDeg = 28,
  driftRecenterSec = 8.5,
} = {}) {
  const AXIS_X = new THREE.Vector3(1, 0, 0);
  const AXIS_Y = new THREE.Vector3(0, 1, 0);
  const AXIS_Z = new THREE.Vector3(0, 0, 1);
  const D2R = Math.PI / 180;
  const R2D = 180 / Math.PI;
  const maxRangeRad = maxRangeDeg ? maxRangeDeg * D2R : 0;

  const qZ = new THREE.Quaternion();
  const qX = new THREE.Quaternion();
  const qY = new THREE.Quaternion();
  const qScr = new THREE.Quaternion();
  const qCurr = new THREE.Quaternion();
  const qRel = new THREE.Quaternion();
  const qTmp = new THREE.Quaternion();
  const zNow = new THREE.Vector3();

  let baseQuat = null;
  let prevQuat = null;
  let useAlpha = null;
  let warmup = 0;
  let emaX = 0;
  let emaY = 0;
  let initializedEma = false;
  let lastSampleAt = 0;

  const recalibrate = () => {
    baseQuat = null;
    prevQuat = null;
    warmup = 0;
    emaX = 0;
    emaY = 0;
    initializedEma = false;
    lastSampleAt = 0;
  };

  const update = (e) => {
    if (typeof e.gamma !== 'number' || typeof e.beta !== 'number') return null;
    if (Number.isNaN(e.gamma) || Number.isNaN(e.beta)) return null;

    const hasAlpha = typeof e.alpha === 'number' && !Number.isNaN(e.alpha);
    // Reject phantom all-zero desktop orientation events, but allow legitimately flat phones with real alpha
    if (
      Math.abs(e.gamma) < 0.005 &&
      Math.abs(e.beta) < 0.005 &&
      (!hasAlpha || Math.abs(e.alpha) < 0.005)
    ) {
      return null;
    }

    if (useAlpha === null) useAlpha = hasAlpha;
    const aRad = (useAlpha && hasAlpha ? e.alpha : 0) * D2R;
    const bRad = e.beta * D2R;
    const gRad = e.gamma * D2R;

    const screenAngle =
      (typeof window !== 'undefined' &&
        (window.screen?.orientation?.angle ?? window.orientation)) ||
      0;

    qZ.setFromAxisAngle(AXIS_Z, aRad);
    qX.setFromAxisAngle(AXIS_X, bRad);
    qY.setFromAxisAngle(AXIS_Y, gRad);
    qCurr.copy(qZ).multiply(qX).multiply(qY);
    if (screenAngle) {
      qScr.setFromAxisAngle(AXIS_Z, -screenAngle * D2R);
      qCurr.multiply(qScr);
    }
    qCurr.normalize();

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const dt = lastSampleAt ? Math.min(0.1, Math.max(0.004, (now - lastSampleAt) / 1000)) : 0.016;
    lastSampleAt = now;

    warmup += 1;
    if (!baseQuat) {
      if (warmup < 2) {
        if (!prevQuat) prevQuat = qCurr.clone();
        else prevQuat.copy(qCurr);
        return null;
      }
      baseQuat = qCurr.clone();
      prevQuat = qCurr.clone();
      emaX = 0;
      emaY = 0;
      initializedEma = true;
      return { degX: 0, degY: 0, rawX: 0, rawY: 0 };
    }

    // Absorb sudden >32deg/frame magnetometer recalibration jumps while preserving exact relative tilt:
    // We want baseNew^-1 * qCurr === baseOld^-1 * prevQuat => baseNew = qCurr * prevQuat^-1 * baseOld
    if (prevQuat && qCurr.angleTo(prevQuat) > 0.56) {
      qTmp.copy(prevQuat).invert().multiply(baseQuat);
      baseQuat.copy(qCurr).multiply(qTmp).normalize();
    }
    prevQuat.copy(qCurr);

    // Gentle posture drift recentering + elastic range follower so parallax never stays pinned at clamp
    if (maxRangeRad > 0 || driftRecenterSec > 0) {
      const totalAngle = baseQuat.angleTo(qCurr);
      if (maxRangeRad > 0 && totalAngle > maxRangeRad) {
        const pullT = Math.min(1, (totalAngle - maxRangeRad) / Math.max(totalAngle, 0.001));
        baseQuat.slerp(qCurr, pullT).normalize();
      } else if (driftRecenterSec > 0 && totalAngle > 0.0005) {
        const driftT = 1 - Math.exp(-dt / driftRecenterSec);
        baseQuat.slerp(qCurr, driftT).normalize();
      }
    }

    qRel.copy(baseQuat).invert().multiply(qCurr);
    zNow.set(0, 0, 1).applyQuaternion(qRel);

    // rawX < 0 when turning/tilting phone LEFT; rawY > 0 when tilting screen up/flatter
    const rawX = Math.asin(THREE.MathUtils.clamp(zNow.x, -1, 1)) * R2D;
    const rawY = Math.asin(THREE.MathUtils.clamp(zNow.y, -1, 1)) * R2D;

    if (!initializedEma) {
      emaX = rawX;
      emaY = rawY;
      initializedEma = true;
    } else {
      const alpha = 1 - Math.exp(-responseHz * dt);
      emaX += (rawX - emaX) * alpha;
      emaY += (rawY - emaY) * alpha;
    }

    const degX = Math.abs(emaX) < deadbandDeg ? 0 : emaX - Math.sign(emaX) * deadbandDeg;
    const degY = Math.abs(emaY) < deadbandDeg ? 0 : emaY - Math.sign(emaY) * deadbandDeg;

    return { degX, degY, rawX: emaX, rawY: emaY };
  };

  return { update, recalibrate };
}

/**
 * Tracks mouse + mobile DeviceOrientation parallax ONLY for 3D scene camera & objects.
 */
export function createHoloboxParallaxTracker({ damp = 10.5 } = {}) {
  const state = {
    pointerX: 0,
    pointerY: 0,
    gyroX: 0,
    gyroY: 0,
    hasGyro: false,
    x: 0,
    y: 0,
  };

  const decoder = createQuaternionGyroDecoder({
    deadbandDeg: 0.35,
    responseHz: 18,
    maxRangeDeg: 28,
    driftRecenterSec: 9.0,
  });
  const isTouchPrimary =
    typeof window !== 'undefined' &&
    (('ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0) &&
      !window.matchMedia?.('(pointer: fine)')?.matches);
  let lastGyroAt = 0;
  let lastMouseAt = 0;

  const onPointerMove = (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    if (lastGyroAt && Date.now() - lastGyroAt < 4000) return;
    if (isTouchPrimary) return;
    lastMouseAt = Date.now();
    state.hasGyro = false;
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    state.pointerX = THREE.MathUtils.clamp(((e.clientX / w) - 0.5) * 2, -1, 1);
    state.pointerY = THREE.MathUtils.clamp(((e.clientY / h) - 0.5) * 2, -1, 1);
  };

  const onDeviceOrientation = (e) => {
    const res = decoder.update(e);
    if (!res) return;
    // Ignore sub-degree laptop sensor noise when user is actively driving via mouse
    if (!state.hasGyro && !isTouchPrimary) {
      const recentMouse = lastMouseAt && Date.now() - lastMouseAt < 2000;
      if (recentMouse || Math.hypot(res.rawX, res.rawY) < 3.5) return;
    }
    lastGyroAt = Date.now();
    state.hasGyro = true;
    // Left turn/tilt (degX < 0) => positive gyroX => camera shifts RIGHT, revealing LEFT inner wall
    state.gyroX = THREE.MathUtils.clamp(-res.degX / 22, -1, 1);
    state.gyroY = THREE.MathUtils.clamp(-res.degY / 22, -1, 1);
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });

  const requestPermission = async () => {
    if (
      typeof DeviceOrientationEvent !== 'undefined' &&
      typeof DeviceOrientationEvent.requestPermission === 'function'
    ) {
      try {
        const res = await DeviceOrientationEvent.requestPermission();
        decoder.recalibrate();
        return res === 'granted';
      } catch {
        return false;
      }
    }
    decoder.recalibrate();
    return true;
  };

  const step = (dt) => {
    const targetX = state.hasGyro ? state.gyroX : state.pointerX * 0.72;
    const targetY = state.hasGyro ? state.gyroY : state.pointerY * 0.55;
    const alpha = 1 - Math.exp(-damp * Math.min(dt, 0.05));
    state.x += (targetX - state.x) * alpha;
    state.y += (targetY - state.y) * alpha;
    return state;
  };

  const dispose = () => {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('deviceorientation', onDeviceOrientation);
  };

  return { state, step, requestPermission, recalibrate: decoder.recalibrate, dispose };
}
