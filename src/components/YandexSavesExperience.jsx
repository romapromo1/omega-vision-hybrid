import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import QRCode from 'qrcode';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  applyOffAxisCameraProjection,
  createHoloboxChamber,
  createHoloboxParallaxTracker,
  createQuaternionGyroDecoder,
} from '../utils/holoboxChamber';

const YS_BASE = './showcase/yandex-saves';

const LEVELS = [
  { id: '01', asset: `${YS_BASE}/source/fixed/labirint2.fbx`, save: { x: 5.3, z: 1.8 } },
  { id: '02', asset: `${YS_BASE}/source/fixed/labirint3.fbx`, save: { x: -2.95, z: -2.95 } },
  { id: '03', asset: `${YS_BASE}/source/fixed/labirint5.fbx`, save: { x: 2.9, z: -0.55 } },
  { id: '04', asset: `${YS_BASE}/source/fixed/labirint7.fbx`, save: { x: 4.15, z: -1.8 } },
];

const TEAMS = [
  { id: 'spain', name: 'ИСПАНИЯ', asset: `${YS_BASE}/flags/spain_ball.fbx` },
  { id: 'argentina', name: 'АРГЕНТИНА', asset: `${YS_BASE}/flags/argentina_ball.fbx` },
];

const GAME_DURATION_S = 60;
const MAX_TILT_RAD = (13 * Math.PI) / 180;
const BASE_MAZE_VIEW_RAD = THREE.MathUtils.degToRad(15);
const CAM_FOV = 36; // ~3.0m viewer distance from 2.2m Holobox screen (1.88m viewport height)

// Shared singleton asset cache so switching back and forth is instantaneous
let cachedSaveDecorTemplate = null;
let cachedSaveGameTemplate = null;
let cachedFootballTemplate = null;
let cachedNormalMap = null;
let cachedMazeTemplates = null;
let cachedTeamBallTemplates = null;
let cachedLabyrinthAssetsPromise = null;

// Single-flight Rapier WASM initializer across React StrictMode double-mounts and Vite HMR
function getRapierOnce() {
  const g = typeof globalThis !== 'undefined' ? globalThis : {};
  if (g.__omegaRapierInstance) {
    return Promise.resolve(g.__omegaRapierInstance);
  }
  if (!g.__omegaRapierPromise) {
    g.__omegaRapierPromise = import('@dimforge/rapier3d-compat')
      .then(async (mod) => {
        const rapier = mod.default;
        await rapier.init();
        g.__omegaRapierInstance = rapier;
        return rapier;
      })
      .catch((err) => {
        g.__omegaRapierPromise = null;
        throw err;
      });
  }
  return g.__omegaRapierPromise;
}

function loadLabyrinthAssetsOnce(fbxLoader, gltfLoader, texLoader) {
  if (
    cachedSaveGameTemplate &&
    cachedFootballTemplate &&
    cachedNormalMap &&
    cachedMazeTemplates
  ) {
    return Promise.resolve();
  }
  if (!cachedLabyrinthAssetsPromise) {
    cachedLabyrinthAssetsPromise = Promise.all([
      cachedSaveGameTemplate
        ? Promise.resolve(cachedSaveGameTemplate)
        : fbxLoader.loadAsync(`${YS_BASE}/source/save.fbx`),
      cachedFootballTemplate
        ? Promise.resolve({ scene: cachedFootballTemplate })
        : gltfLoader.loadAsync(`${YS_BASE}/source/football.glb`),
      cachedNormalMap
        ? Promise.resolve(cachedNormalMap)
        : texLoader.loadAsync(`${YS_BASE}/textures/DefaultMaterial_Normal_OpenGL.png`),
      ...(cachedMazeTemplates
        ? cachedMazeTemplates.map((m) => Promise.resolve(m))
        : LEVELS.map((lvl) => fbxLoader.loadAsync(lvl.asset))),
    ])
      .then(([saveFbx, footballGltf, normalMap, ...mazes]) => {
        cachedSaveGameTemplate = saveFbx;
        cachedFootballTemplate = footballGltf.scene;
        cachedNormalMap = normalMap;
        cachedNormalMap.wrapS = THREE.RepeatWrapping;
        cachedNormalMap.wrapT = THREE.RepeatWrapping;
        cachedMazeTemplates = mazes;
      })
      .catch((err) => {
        cachedLabyrinthAssetsPromise = null;
        throw err;
      });
  }
  return cachedLabyrinthAssetsPromise;
}

function disposeHierarchy(obj) {
  if (!obj) return;
  obj.traverse((child) => {
    if (child.isMesh) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => m?.dispose());
    }
  });
}

function getBoundingBox(object) {
  const box = new THREE.Box3();
  if (!object) return box;
  let hasMesh = false;
  object.traverse((child) => {
    if (child.isMesh && child.geometry) {
      if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
      child.updateMatrixWorld(true);
      const b = child.geometry.boundingBox.clone().applyMatrix4(child.matrixWorld);
      if (!hasMesh) {
        box.copy(b);
        hasMesh = true;
      } else {
        box.union(b);
      }
    }
  });
  return box;
}

export default function YandexSavesExperience({ autoStartAfterZoom = false }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const uiLayerRef = useRef(null);

  // React UI State
  const [screen, setScreen] = useState('start'); // 'start' | 'transition' | 'team' | 'photo' | 'labyrinth' | 'result'
  const [hoveredTeam, setHoveredTeam] = useState(null);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [teamSelectionReady, setTeamSelectionReady] = useState(false);

  const [photoCountdown, setPhotoCountdown] = useState(null);
  const [photoFlash, setPhotoFlash] = useState(false);
  const [photoConfirmed, setPhotoConfirmed] = useState(false);

  const [labyrinthPhase, setLabyrinthPhase] = useState('loading'); // 'loading' | 'instruction' | 'countdown' | 'playing' | 'celebration' | 'done'
  const [countdownNum, setCountdownNum] = useState(3);
  const [levelIndex, setLevelIndex] = useState(0);
  const [savesCollected, setSavesCollected] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION_S);
  const [celebrationMsg, setCelebrationMsg] = useState('');
  const [isWin, setIsWin] = useState(false);
  const [showGeneratedModal, setShowGeneratedModal] = useState(false);
  const [generatedReady, setGeneratedReady] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [runtimeError, setRuntimeError] = useState('');
  const tiltDotRef = useRef(null);
  const [stageScale, setStageScale] = useState(() =>
    typeof window !== 'undefined' ? Math.min(window.innerWidth, (window.innerHeight * 9) / 16) / 2160 : 0.28
  );

  // Mutable 3D / physics loop refs synced without re-mounting WebGL
  const stateRef = useRef({
    screen: 'start',
    labyrinthPhase: 'loading',
    showGeneratedModal: false,
    selectedTeam: null,
    hoveredTeam: null,
    levelIndex: 0,
    savesCollected: 0,
    timeLeft: GAME_DURATION_S,
    transitionRequested: null,
    resetRequested: false,
    tiltInput: { x: 0, y: 0 }, // normalized -1..1 (x = roll, y = pitch)
    keys: { up: false, down: false, left: false, right: false },
    pointerNdc: { active: false, x: 0, y: 0 },
    pointerTilt: { active: false, x: 0, y: 0 },
    gyroTilt: { active: false, x: 0, y: 0, baseBeta: null },
  });

  stateRef.current.screen = screen;
  stateRef.current.labyrinthPhase = labyrinthPhase;
  stateRef.current.hoveredTeam = hoveredTeam;
  stateRef.current.showGeneratedModal = showGeneratedModal;

  const teamKey = selectedTeam === 'argentina' ? 'argentina' : 'spain';
  const generatedCutoutSrc = `${YS_BASE}/samples/generated-guest-cutout.png`;
  const generatedPosterSrc = `${YS_BASE}/samples/my-team-character-guest.png`;

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    let active = true;
    const downloadAbsUrl = new URL(generatedPosterSrc, window.location.href).href;
    QRCode.toDataURL(downloadAbsUrl, {
      width: 360,
      margin: 1,
      color: { dark: '#080245', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [generatedPosterSrc]);

  const parallaxTrackerRef = useRef(null);

  // Set up persistent Three.js Holobox Chamber + Yandex Saves 3D Engine
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = containerRef.current;
    if (!canvas || !host) return undefined;

    let disposed = false;
    let rafId = 0;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xc5dffc);

    const rect = host.getBoundingClientRect();
    const width = Math.max(rect.width, 320);
    const height = Math.max(rect.height, 420);
    const aspect = width / height;

    const isMobile =
      typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    const camera = new THREE.PerspectiveCamera(CAM_FOV, aspect, 0.1, 200);
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: isMobile ? 'default' : 'high-performance',
    });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;

    // 3D Holobox Interior Chamber matching real CAD proportions (1.06m x 1.88m x 0.515m depth, curved bottom-rear sweep)
    const chamber = createHoloboxChamber({
      theme: 'light',
      backColor: 0xdbe9fd,
      wallColor: 0xc5dbf9,
      floorColor: 0xbcd4f6,
      ceilingColor: 0xd3e3fb,
      creaseColor: 0x716cff,
      creaseOpacity: 0.22,
    });
    scene.add(chamber.group);
    let chamberMetrics = chamber.layoutForAspect(aspect, CAM_FOV);
    applyOffAxisCameraProjection(camera, chamberMetrics, 0, 0);

    // Studio Lights + Real Soft Cast Shadows with distinct left/right chiaroscuro inside Holobox
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambientLight);

    const keyShadowLight = new THREE.DirectionalLight(0xffffff, 1.32);
    keyShadowLight.position.set(-1.55, 2.0, 2.55);
    keyShadowLight.target.position.set(0, -0.08, -0.24);
    keyShadowLight.castShadow = true;
    keyShadowLight.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
    keyShadowLight.shadow.radius = 4;
    keyShadowLight.shadow.camera.left = -1.6;
    keyShadowLight.shadow.camera.right = 1.6;
    keyShadowLight.shadow.camera.top = 1.9;
    keyShadowLight.shadow.camera.bottom = -1.9;
    keyShadowLight.shadow.camera.near = 0.2;
    keyShadowLight.shadow.camera.far = 6.5;
    keyShadowLight.shadow.bias = -0.0005;
    keyShadowLight.shadow.normalBias = 0.012;
    scene.add(keyShadowLight, keyShadowLight.target);

    const fillLight = new THREE.DirectionalLight(0xdbe8ff, 0.58);
    fillLight.position.set(2.15, 1.35, 2.4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xeef3ff, 0.72);
    rimLight.position.set(0, 1.8, -1.2);
    scene.add(rimLight);

    // Subtle procedural studio environment for metallic/glass materials
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0xeef4ff);
    const pGeo = new THREE.BoxGeometry(20, 20, 1);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    [[-18, 12, 0], [18, 12, 0], [0, 20, 12]].forEach(([x, y, z]) => {
      const m = new THREE.Mesh(pGeo, pMat);
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      envScene.add(m);
    });
    const envRT = pmrem.fromScene(envScene);
    scene.environment = envRT.texture;
    pGeo.dispose();
    pMat.dispose();
    pmrem.dispose();

    const parallax = createHoloboxParallaxTracker({ damp: 10.5 });
    parallaxTrackerRef.current = parallax;

    // 3D Sub-groups for Start Saves, Team Balls, Labyrinth Stage
    const startSavesGroup = new THREE.Group();
    const teamBallsGroup = new THREE.Group();
    teamBallsGroup.visible = false;
    const mazeContainer = new THREE.Group();
    mazeContainer.visible = false;
    scene.add(startSavesGroup, teamBallsGroup, mazeContainer);

    const fbxLoader = new FBXLoader();
    const gltfLoader = new GLTFLoader();
    const texLoader = new THREE.TextureLoader();

    // Load Start Screen Decorative Saves (left large, right small — matches StartSaveDecorations.ts)
    const startSaveItems = [];
    const loadStartDecorations = async () => {
      if (!cachedSaveDecorTemplate) {
        cachedSaveDecorTemplate = await fbxLoader.loadAsync(`${YS_BASE}/3d/save2.fbx`);
      }
      if (disposed) return;
      const bounds = getBoundingBox(cachedSaveDecorTemplate);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const normScale = 0.34 / Math.max(size.x, size.y, size.z, 0.001);

      const defs = [
        { pos: new THREE.Vector3(-0.27, -0.34, 0.05), scale: 1.06, phase: 0, exitDir: -1 },
        { pos: new THREE.Vector3(0.31, -0.44, -0.02), scale: 0.84, phase: 0.85, exitDir: 1 },
      ];
      defs.forEach((def) => {
        const anchor = new THREE.Group();
        anchor.position.copy(def.pos);
        anchor.scale.setScalar(def.scale);
        const motion = new THREE.Group();
        const norm = new THREE.Group();
        norm.scale.setScalar(normScale);
        const clone = cachedSaveDecorTemplate.clone(true);
        clone.position.copy(center).multiplyScalar(-1);
        const mats = [];
        clone.traverse((ch) => {
          if (ch.isMesh) {
            ch.castShadow = true;
            ch.receiveShadow = false;
            const mat = new THREE.MeshStandardMaterial({
              color: 0x716cff,
              emissive: 0x2f2d66,
              roughness: 0.36,
              metalness: 0.14,
              transparent: true,
              opacity: 1,
            });
            ch.material = mat;
            mats.push(mat);
          }
        });
        norm.add(clone);
        motion.add(norm);
        anchor.add(motion);
        startSavesGroup.add(anchor);
        startSaveItems.push({ anchor, motion, mats, phase: def.phase, exitDir: def.exitDir, basePos: def.pos.clone() });
      });
    };

    // Load Team Selection FBX Footballs
    const teamBalls = new Map();
    const loadTeamBalls = async () => {
      if (!cachedTeamBallTemplates) {
        const entries = await Promise.all(
          TEAMS.map(async (t) => [t.id, await fbxLoader.loadAsync(t.asset)])
        );
        cachedTeamBallTemplates = new Map(entries);
      }
      if (disposed) return;
      TEAMS.forEach((t, idx) => {
        const tpl = cachedTeamBallTemplates.get(t.id);
        const root = new THREE.Group();
        const model = tpl.clone(true);
        const mats = [];
        model.traverse((ch) => {
          if (ch.isMesh) {
            ch.castShadow = true;
            ch.receiveShadow = false;
            ch.userData.teamId = t.id;
            const src = Array.isArray(ch.material) ? ch.material : [ch.material];
            const cloned = src.map((m) => {
              const nm = m.clone();
              nm.transparent = true;
              nm.opacity = 1;
              mats.push(nm);
              return nm;
            });
            ch.material = Array.isArray(ch.material) ? cloned : cloned[0];
          }
        });
        const box = getBoundingBox(model);
        const sz = box.getSize(new THREE.Vector3());
        const sc = 0.36 / Math.max(sz.x, sz.y, sz.z, 0.001);
        model.scale.setScalar(sc);
        model.updateMatrixWorld(true);
        const c = getBoundingBox(model).getCenter(new THREE.Vector3());
        model.position.sub(c);

        const baseX = idx === 0 ? -0.26 : 0.26;
        root.position.set(baseX, -0.02, 0.06);
        root.add(model);
        teamBallsGroup.add(root);
        teamBalls.set(t.id, { team: t, root, mats, basePos: root.position.clone(), hoverScale: 1 });
      });
    };

    // Rapier & Labyrinth Runtime State
    let RAPIER = null;
    let physicsWorld = null;
    let mazeBody = null;
    let ballBody = null;
    let ballMesh = null;
    let saveMesh = null;
    let mazeGroup = null;
    let mazeSize = new THREE.Vector3(12, 2, 12);
    let mazeBounds = new THREE.Box3();
    const mazeCenterLocal = new THREE.Vector3(0, 1, 0);
    let mazeHalfX = 6;
    let mazeHalfZ = 6;
    let floorTopY = 0;
    let ballRadius = 0.28;
    let finishPos = new THREE.Vector3();
    let startPos = new THREE.Vector3();
    let physicsAccum = 0;
    let isSaveCollected = false;
    let resetCount = 0;
    let aliveTime = 0;
    let currentPitch = 0;
    let currentRoll = 0;
    let activeLoadedLevel = -1;
    let gameRuntimeReady = false;
    let gameRuntimeLoading = null;

    const cleanupLevel = (skipPhysicsRemoval = false) => {
      if (!skipPhysicsRemoval && !disposed && physicsWorld) {
        try {
          if (ballBody) physicsWorld.removeRigidBody(ballBody);
          if (mazeBody) physicsWorld.removeRigidBody(mazeBody);
        } catch {
          // Ignore if world is resetting or already released
        }
      }
      ballBody = null;
      mazeBody = null;
      disposeHierarchy(mazeContainer);
      while (mazeContainer.children.length > 0) {
        mazeContainer.remove(mazeContainer.children[0]);
      }
      ballMesh = null;
      saveMesh = null;
      mazeGroup = null;
      physicsAccum = 0;
    };

    const ensureLabyrinthRuntime = async () => {
      if (disposed) return;
      if (gameRuntimeReady && physicsWorld && RAPIER) return;
      if (!gameRuntimeLoading) {
        gameRuntimeLoading = (async () => {
          const [rapier] = await Promise.all([
            getRapierOnce(),
            loadLabyrinthAssetsOnce(fbxLoader, gltfLoader, texLoader),
          ]);
          if (disposed) return;
          RAPIER = rapier;
          if (!physicsWorld) {
            physicsWorld = new RAPIER.World({ x: 0, y: -35, z: 0 });
          }
          gameRuntimeReady = true;
        })().catch((err) => {
          gameRuntimeLoading = null;
          throw err;
        });
      }
      await gameRuntimeLoading;
    };

    const buildLevel = (idx) => {
      if (disposed || !gameRuntimeReady || !physicsWorld || !RAPIER) return;
      cleanupLevel(false);
      activeLoadedLevel = idx;
      isSaveCollected = false;
      resetCount = 0;
      aliveTime = 0;
      currentPitch = 0;
      currentRoll = 0;
      mazeContainer.quaternion.set(0, 0, 0, 1);

      const mazeMat = new THREE.MeshPhysicalMaterial({
        color: 0x4b42ff,
        opacity: 0.9,
        transparent: true,
        depthWrite: true,
        roughness: 0.42,
        metalness: 0.04,
        clearcoat: 0.22,
        clearcoatRoughness: 0.34,
        envMapIntensity: 0.14,
        normalMap: cachedNormalMap,
        normalScale: new THREE.Vector2(0.24, 0.24),
        side: THREE.DoubleSide,
      });

      const floorMat = new THREE.MeshStandardMaterial({
        color: 0xbce628,
        roughness: 0.88,
        metalness: 0.02,
        emissive: 0x4d6b05,
        emissiveIntensity: 0.04,
        envMapIntensity: 0.04,
        side: THREE.DoubleSide,
      });

      mazeGroup = cachedMazeTemplates[idx].clone(true);
      mazeGroup.traverse((ch) => {
        const lower = (ch.name || '').toLowerCase();
        if (lower === 'start' || lower === 'finish') {
          ch.visible = false;
          return;
        }
        if (ch.isMesh) {
          const isFloor =
            lower.includes('floor') ||
            lower.includes('ground') ||
            lower.includes('plane') ||
            lower.includes('cube.001') ||
            lower.includes('floor2');
          ch.material = isFloor ? floorMat : mazeMat;
          ch.castShadow = true;
          ch.receiveShadow = false;
        }
      });

      const rawBox = getBoundingBox(mazeGroup);
      const rawSize = rawBox.getSize(new THREE.Vector3());
      const scaleFactor = 12.0 / Math.max(rawSize.x, rawSize.z, 0.001);
      mazeGroup.scale.setScalar(scaleFactor);
      mazeGroup.updateMatrixWorld(true);
      const scaledBox = getBoundingBox(mazeGroup);
      const center = scaledBox.getCenter(new THREE.Vector3());
      mazeGroup.position.set(-center.x, -center.y, -center.z);
      mazeGroup.updateMatrixWorld(true);

      mazeContainer.add(mazeGroup);
      mazeBounds = getBoundingBox(mazeGroup);
      mazeBounds.getSize(mazeSize);
      // Top plane covering tops of maze walls for intuitive cursor-weight tilt control
      mazeCenterLocal.set(
        (mazeBounds.min.x + mazeBounds.max.x) * 0.5,
        mazeBounds.max.y,
        (mazeBounds.min.z + mazeBounds.max.z) * 0.5
      );
      mazeHalfX = Math.max(0.5, (mazeBounds.max.x - mazeBounds.min.x) * 0.5);
      mazeHalfZ = Math.max(0.5, (mazeBounds.max.z - mazeBounds.min.z) * 0.5);

      // Build static Rapier trimesh colliders
      mazeBody = physicsWorld.createRigidBody(RAPIER.RigidBodyDesc.fixed());
      floorTopY = mazeBounds.min.y;
      mazeGroup.traverse((ch) => {
        if (!ch.isMesh) return;
        const lower = (ch.name || '').toLowerCase();
        const isFloor =
          lower.includes('floor') ||
          lower.includes('ground') ||
          lower.includes('plane') ||
          lower.includes('cube.001') ||
          lower.includes('floor2');
        if (isFloor) {
          const fb = getBoundingBox(ch);
          floorTopY = Math.max(floorTopY, fb.max.y);
          return;
        }
        if (lower === 'start' || lower === 'finish') return;

        const geom = ch.geometry;
        const pos = geom?.attributes?.position;
        if (!pos) return;
        ch.updateMatrixWorld(true);
        const verts = new Float32Array(pos.count * 3);
        const v = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
          v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(ch.matrixWorld);
          verts[i * 3] = v.x;
          verts[i * 3 + 1] = v.y;
          verts[i * 3 + 2] = v.z;
        }
        const indices = geom.index
          ? new Uint32Array(geom.index.array)
          : Uint32Array.from({ length: pos.count }, (_, i) => i);
        try {
          const flags =
            RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES |
            RAPIER.TriMeshFlags.DELETE_DEGENERATE_TRIANGLES |
            RAPIER.TriMeshFlags.DELETE_DUPLICATE_TRIANGLES;
          const desc = RAPIER.ColliderDesc.trimesh(verts, indices, flags)
            .setFriction(0.1)
            .setRestitution(0.0);
          physicsWorld.createCollider(desc, mazeBody);
        } catch {
          // Skip malformed submesh gracefully
        }
      });

      const floorThickness = 0.24;
      const physicsFloorY = floorTopY + 0.03;
      const floorDesc = RAPIER.ColliderDesc.cuboid(
        mazeSize.x * 0.5 + 1.0,
        floorThickness * 0.5,
        mazeSize.z * 0.5 + 1.0
      )
        .setTranslation(0, physicsFloorY - floorThickness * 0.5, 0)
        .setFriction(0.35)
        .setRestitution(0.15);
      physicsWorld.createCollider(floorDesc, mazeBody);

      // Ball & collectible Save
      const maxDim = Math.max(mazeSize.x, mazeSize.z);
      ballRadius = maxDim * 0.024;
      startPos.set(mazeBounds.min.x + 1.0, physicsFloorY + ballRadius + 0.05, mazeBounds.min.z + 1.0);
      const saveCoord = LEVELS[idx].save;
      finishPos.set(saveCoord.x, physicsFloorY + 0.1, saveCoord.z);

      ballMesh = cachedFootballTemplate.clone(true);
      const bBox = getBoundingBox(ballMesh);
      const bSz = bBox.getSize(new THREE.Vector3());
      const bScale = (ballRadius * 2.0) / Math.max(bSz.x, bSz.y, bSz.z, 0.001);
      ballMesh.scale.setScalar(bScale);
      ballMesh.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.receiveShadow = false;
        }
      });
      mazeContainer.add(ballMesh);

      const ballDesc = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(startPos.x, startPos.y, startPos.z)
        .setLinearDamping(0.28)
        .setAngularDamping(0.28)
        .setCanSleep(false);
      ballBody = physicsWorld.createRigidBody(ballDesc);
      ballBody.enableCcd(true);
      physicsWorld.createCollider(
        RAPIER.ColliderDesc.ball(ballRadius).setRestitution(0.05).setFriction(0.55),
        ballBody
      );

      saveMesh = cachedSaveGameTemplate.clone(true);
      const sBox = getBoundingBox(saveMesh);
      const sSz = sBox.getSize(new THREE.Vector3());
      const sTarget = ballRadius * 1.65;
      saveMesh.scale.setScalar(sTarget / Math.max(sSz.x, sSz.y, sSz.z, 0.001));
      saveMesh.position.copy(finishPos);
      saveMesh.position.y += sTarget * 0.58;
      saveMesh.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.receiveShadow = false;
          c.material = new THREE.MeshStandardMaterial({
            color: 0x0b055e,
            emissive: 0x160f70,
            emissiveIntensity: 0.22,
            roughness: 0.38,
            metalness: 0.18,
          });
        }
      });
      mazeContainer.add(saveMesh);

      // Place maze cleanly in the lower third of the 2.2m Holobox viewed from ~3m away at 1.6m height, sized so tilt never exits edges
      const camAspect = camera.aspect || 9 / 16;
      const mazeZ = 0.02;
      const visW = 2 * (chamberMetrics.camZ - mazeZ) * Math.tan(THREE.MathUtils.degToRad(CAM_FOV * 0.5)) * camAspect;
      const mazeScale = THREE.MathUtils.clamp((visW * 0.52) / 12.0, 0.036, 0.14);
      mazeContainer.position.set(0, -0.52, mazeZ);
      mazeContainer.scale.setScalar(mazeScale);
      mazeContainer.rotation.set(BASE_MAZE_VIEW_RAD, 0, 0, 'YXZ');
    };

    // Expose controller triggers via stateRef
    stateRef.current.ensureLabyrinth = async () => {
      try {
        setRuntimeError(null);
        setLabyrinthPhase('loading');
        await ensureLabyrinthRuntime();
        if (disposed) return;
        const targetIdx = stateRef.current.levelIndex || 0;
        if (activeLoadedLevel !== targetIdx) {
          buildLevel(targetIdx);
        }
        setLabyrinthPhase('instruction');
      } catch (err) {
        if (!disposed) {
          setRuntimeError(err?.message || 'Не удалось загрузить 3D-лабиринт.');
        }
      }
    };

    stateRef.current.rebuildLevel = (idx) => {
      buildLevel(idx);
    };

    // Click raycast on Team Balls
    const raycaster = new THREE.Raycaster();
    const pointerVec = new THREE.Vector2();
    const onCanvasPointerDown = (e) => {
      if (stateRef.current.screen === 'team' && !stateRef.current.selectedTeam) {
        const r = canvas.getBoundingClientRect();
        pointerVec.set(
          ((e.clientX - r.left) / r.width) * 2 - 1,
          -((e.clientY - r.top) / r.height) * 2 + 1
        );
        raycaster.setFromCamera(pointerVec, camera);
        const hits = raycaster.intersectObjects(teamBallsGroup.children, true);
        const teamId = hits[0]?.object?.userData?.teamId;
        if (teamId) {
          stateRef.current.triggerTeamSelect?.(teamId);
        }
      }
    };
    canvas.addEventListener('pointerdown', onCanvasPointerDown);

    // Resize observer
    const handleResize = () => {
      if (!host) return;
      const r = host.getBoundingClientRect();
      const nw = Math.max(r.width, 280);
      const nh = Math.max(r.height, 420);
      const nextScale = nw / 2160;
      setStageScale(nextScale);
      if (uiLayerRef.current) {
        uiLayerRef.current.style.transform = `scale(${nextScale})`;
      }
      const nextAspect = nw / nh;
      camera.aspect = nextAspect;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh, false);
      chamberMetrics = chamber.layoutForAspect(nextAspect, CAM_FOV);
      if (stateRef.current.screen === 'labyrinth' && mazeContainer.visible) {
        const mazeZ = 0.02;
        const visW = 2 * (chamberMetrics.camZ - mazeZ) * Math.tan(THREE.MathUtils.degToRad(CAM_FOV * 0.5)) * nextAspect;
        const mazeScale = THREE.MathUtils.clamp((visW * 0.52) / 12.0, 0.036, 0.14);
        mazeContainer.position.set(0, -0.52, mazeZ);
        mazeContainer.scale.setScalar(mazeScale);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    const resizeObs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObs?.observe(host);

    // Preload start & team assets right away
    void loadStartDecorations();
    void loadTeamBalls();
    void ensureLabyrinthRuntime().catch(() => {});

    let lastAt = performance.now();
    let timerAccum = 0;
    let exitStartAt = 0;
    let selectStartAt = 0;
    let activeSelectId = null;
    let eyeHeightBias = 0;

    const baseViewQuat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(BASE_MAZE_VIEW_RAD, 0, 0, 'YXZ')
    );
    const playTiltEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    const playTiltQuat = new THREE.Quaternion();
    const topPlaneRaycaster = new THREE.Raycaster();
    const pointerNdcVec = new THREE.Vector2();
    const restMazeMatrix = new THREE.Matrix4();
    const restMazeInvMatrix = new THREE.Matrix4();
    const localPlaneUp = new THREE.Vector3(0, 1, 0);
    const topPlaneWorld = new THREE.Plane();
    const hitWorldVec = new THREE.Vector3();
    const hitLocalVec = new THREE.Vector3();
    const selectedBallTarget = new THREE.Vector3(0, -0.02, 0.34);

    const tick = (now) => {
      if (disposed) return;
      if (document.hidden) {
        lastAt = now;
        rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastAt) / 1000));
      lastAt = now;

      const s = stateRef.current;
      const p = parallax.step(dt);

      // Update off-axis camera projection strictly parallel to screen edges (no lookAt keystone tilt):
      // In labyrinth mode, camera sits at ~1.6m physical height (+0.46m above 1.1m chamber center) at ~3m distance
      const showingPoster = s.showGeneratedModal || s.screen === 'result';
      const inLabyrinth = s.screen === 'labyrinth' && !showingPoster;
      const targetEyeY = inLabyrinth ? 0.46 : 0;
      eyeHeightBias += (targetEyeY - eyeHeightBias) * (1 - Math.exp(-6 * dt));

      const parallaxAmp = inLabyrinth && s.labyrinthPhase === 'playing' ? 0.35 : 1.0;
      const camX = p.x * 0.42 * parallaxAmp;
      const camY = -p.y * 0.30 * parallaxAmp + eyeHeightBias;
      applyOffAxisCameraProjection(camera, chamberMetrics, camX, camY);

      // Tame lighting in labyrinth so violet corridors & lime floor stay saturated and glare-free
      ambientLight.intensity = inLabyrinth ? 0.32 : 0.72;
      keyShadowLight.intensity = inLabyrinth ? 0.76 : 1.32;
      fillLight.intensity = inLabyrinth ? 0.16 : 0.58;
      rimLight.intensity = inLabyrinth ? 0.12 : 0.62;
      renderer.toneMappingExposure = inLabyrinth ? 0.82 : 1.0;

      // Visibility per screen
      startSavesGroup.visible = s.screen === 'start' || s.screen === 'transition';
      teamBallsGroup.visible = s.screen === 'team';
      mazeContainer.visible =
        inLabyrinth &&
        ['instruction', 'countdown', 'playing', 'celebration'].includes(s.labyrinthPhase);

      if (s.screen === 'start') {
        exitStartAt = 0;
        scene.background.setHex(0xc5dffc);
        chamber.setThemeColors({ back: 0xd8e8fd, wall: 0xc5dffc, floor: 0xb9d4f7, ceiling: 0xd0e2fb });
        const waveT = now * 0.0013;
        startSaveItems.forEach((item) => {
          item.anchor.position.copy(item.basePos);
          const w = waveT + item.phase;
          item.motion.position.set(Math.sin(w * 0.73) * 0.016, Math.sin(w) * 0.032, Math.cos(w * 0.6) * 0.018);
          item.motion.rotation.set(Math.sin(w * 0.67) * 0.05, Math.cos(w * 0.53) * 0.07, Math.sin(w * 0.79) * 0.04);
          for (let i = 0; i < item.mats.length; i++) item.mats[i].opacity = 1;
        });
      } else if (s.screen === 'transition') {
        if (!exitStartAt) exitStartAt = now;
        const prog = Math.min(1, (now - exitStartAt) / 1400);
        const eased = prog * prog * prog;
        const op = Math.max(0, 1 - eased);
        startSaveItems.forEach((item) => {
          item.motion.position.x = item.exitDir * 0.65 * eased;
          item.motion.position.y += 0.02 * dt;
          for (let i = 0; i < item.mats.length; i++) item.mats[i].opacity = op;
        });
      } else if (s.screen === 'team') {
        scene.background.setHex(0xf3f7ff);
        chamber.setThemeColors({ back: 0xf4f7fe, wall: 0xe2ebfa, floor: 0xd6e3f8, ceiling: 0xeef3fd });
        const waveT = now * 0.0021;
        if (s.selectedTeam && activeSelectId !== s.selectedTeam) {
          activeSelectId = s.selectedTeam;
          selectStartAt = now;
        } else if (!s.selectedTeam) {
          activeSelectId = null;
          selectStartAt = 0;
        }

        teamBalls.forEach((entry, tid) => {
          if (!activeSelectId) {
            const hoverTarget = s.hoveredTeam === tid ? 1.15 : 1.0;
            entry.hoverScale += (hoverTarget - entry.hoverScale) * (1 - Math.exp(-10 * dt));
            entry.root.scale.setScalar(entry.hoverScale);
            entry.root.position.copy(entry.basePos);
            entry.root.position.y += Math.sin(waveT - (tid === 'spain' ? 0 : 0.7)) * 0.02;
            entry.root.rotation.set(0, Math.sin(waveT * 0.55) * 0.25, Math.sin(waveT * 0.7) * 0.04);
            entry.mats.forEach((m) => (m.opacity = 1));
          } else {
            const pSel = Math.min(1, (now - selectStartAt) / 1350);
            const eased = pSel < 0.5 ? 4 * pSel * pSel * pSel : 1 - Math.pow(-2 * pSel + 2, 3) / 2;
            if (tid === activeSelectId) {
              entry.root.position.lerpVectors(entry.basePos, selectedBallTarget, eased);
              entry.root.scale.setScalar(THREE.MathUtils.lerp(entry.hoverScale, 1.65, eased));
              entry.root.rotation.y = Math.PI * 2 * eased;
              entry.mats.forEach((m) => (m.opacity = 1));
            } else {
              const fade = Math.max(0, 1 - pSel / 0.38);
              entry.root.scale.setScalar(fade);
              entry.mats.forEach((m) => (m.opacity = fade));
            }
          }
        });
      } else if (showingPoster) {
        // Pure studio white parallax Holobox chamber behind the transparent player cutout
        scene.background.setHex(0xffffff);
        chamber.setThemeColors({ back: 0xffffff, wall: 0xecf1fa, floor: 0xf4f7fc, ceiling: 0xf7f9fe });
      } else if (s.screen === 'labyrinth') {
        scene.background.setHex(0xffffff);
        chamber.setThemeColors({ back: 0xffffff, wall: 0xecf1fa, floor: 0xf4f7fc, ceiling: 0xf8faff });

        if (activeLoadedLevel !== s.levelIndex && gameRuntimeReady) {
          buildLevel(s.levelIndex);
        }

        if (saveMesh && s.labyrinthPhase !== 'celebration') {
          saveMesh.rotation.y += 2.8 * dt;
          saveMesh.position.y =
            floorTopY + 0.03 + ballRadius * 1.65 * 0.58 + Math.sin(now * 0.003) * 0.04;
        }

        if (inLabyrinth && s.labyrinthPhase === 'playing' && physicsWorld && ballBody && ballMesh) {
          // Raycast cursor onto the top plane touching tops of all maze walls ("cursor weight" lever)
          if (s.pointerNdc.active) {
            camera.updateMatrixWorld();
            restMazeMatrix.compose(mazeContainer.position, baseViewQuat, mazeContainer.scale);
            restMazeInvMatrix.copy(restMazeMatrix).invert();
            topPlaneWorld.set(localPlaneUp, -mazeCenterLocal.y).applyMatrix4(restMazeMatrix);
            pointerNdcVec.set(s.pointerNdc.x, s.pointerNdc.y);
            topPlaneRaycaster.setFromCamera(pointerNdcVec, camera);
            if (topPlaneRaycaster.ray.intersectPlane(topPlaneWorld, hitWorldVec)) {
              hitLocalVec.copy(hitWorldVec).applyMatrix4(restMazeInvMatrix);
              s.pointerTilt.active = true;
              s.pointerTilt.x = THREE.MathUtils.clamp((hitLocalVec.x - mazeCenterLocal.x) / mazeHalfX, -1, 1);
              s.pointerTilt.y = THREE.MathUtils.clamp((hitLocalVec.z - mazeCenterLocal.z) / mazeHalfZ, -1, 1);
            } else {
              s.pointerTilt.active = true;
              s.pointerTilt.x = THREE.MathUtils.clamp(s.pointerNdc.x * 1.4, -1, 1);
              s.pointerTilt.y = -1;
            }
          }

          // Combine gyroscope (if active), pointer top-plane weight, and WASD
          let kRoll = (s.keys.right ? 1 : 0) - (s.keys.left ? 1 : 0);
          let kPitch = (s.keys.down ? 1 : 0) - (s.keys.up ? 1 : 0);
          const pRoll = s.pointerTilt.active ? s.pointerTilt.x : 0;
          const pPitch = s.pointerTilt.active ? s.pointerTilt.y : 0;
          const gRoll = s.gyroTilt.active ? s.gyroTilt.x : 0;
          const gPitch = s.gyroTilt.active ? s.gyroTilt.y : 0;

          const targetRoll = THREE.MathUtils.clamp(kRoll + pRoll + gRoll, -1, 1);
          const targetPitch = THREE.MathUtils.clamp(kPitch + pPitch + gPitch, -1, 1);

          const smooth = 1 - Math.exp(-8.5 * dt);
          currentRoll += (targetRoll - currentRoll) * smooth;
          currentPitch += (targetPitch - currentPitch) * smooth;

          s.tiltInput.x = currentRoll;
          s.tiltInput.y = currentPitch;
          if (tiltDotRef.current) {
            tiltDotRef.current.style.transform = `translate3d(${(currentRoll * 30).toFixed(1)}px, ${(currentPitch * 30).toFixed(1)}px, 0) translate(-50%, -50%)`;
          }

          physicsWorld.gravity = {
            x: currentRoll * 32.0,
            y: -35.0,
            z: currentPitch * 32.0,
          };

          playTiltEuler.set(currentPitch * MAX_TILT_RAD, 0, -currentRoll * MAX_TILT_RAD, 'YXZ');
          playTiltQuat.setFromEuler(playTiltEuler);
          mazeContainer.quaternion.copy(baseViewQuat).multiply(playTiltQuat);

          physicsAccum = Math.min(physicsAccum + dt, (1 / 60) * 3);
          while (physicsAccum >= 1 / 60) {
            physicsWorld.step();
            physicsAccum -= 1 / 60;
          }

          const bPos = ballBody.translation();
          const bRot = ballBody.rotation();
          ballMesh.position.set(bPos.x, bPos.y, bPos.z);
          ballMesh.quaternion.set(bRot.x, bRot.y, bRot.z, bRot.w);

          // Countdown timer
          timerAccum += dt;
          if (timerAccum >= 1) {
            timerAccum -= 1;
            const nextT = Math.max(0, s.timeLeft - 1);
            s.timeLeft = nextT;
            setTimeLeft(nextT);
            if (nextT <= 0) {
              s.onGameEnd?.(false);
            }
          }

          // Fall guard reset
          if (bPos.y < mazeBounds.min.y - 2.5) {
            resetCount += 1;
            const sx = resetCount > 2 ? 0 : startPos.x;
            const sz = resetCount > 2 ? 0 : startPos.z;
            ballBody.setTranslation({ x: sx, y: startPos.y, z: sz }, true);
            ballBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
            ballBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
          }

          // Collectible Save detection
          if (!isSaveCollected && saveMesh) {
            const dx = bPos.x - saveMesh.position.x;
            const dz = bPos.z - saveMesh.position.z;
            if (Math.hypot(dx, dz) < ballRadius + ballRadius * 1.45) {
              isSaveCollected = true;
              s.onSaveCollected?.();
            }
          }
        } else if (ballBody && ballMesh) {
          mazeContainer.quaternion.copy(baseViewQuat);
          const bPos = ballBody.translation();
          ballMesh.position.set(bPos.x, bPos.y, bPos.z);
        }
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      gameRuntimeReady = false;
      activeLoadedLevel = -1;
      cancelAnimationFrame(rafId);
      resizeObs?.disconnect();
      canvas.removeEventListener('pointerdown', onCanvasPointerDown);
      window.removeEventListener('resize', handleResize);
      cleanupLevel(true);
      if (physicsWorld) {
        try {
          physicsWorld.free?.();
        } catch {
          // Ignore WASM disposal error during interrupted unmount
        }
        physicsWorld = null;
      }
      parallax.dispose();
      chamber.dispose();
      envRT.dispose();
      renderer.dispose();
    };
  }, []);

  // Keyboard (WASD + Arrows for maze ONLY when playing) & DeviceOrientation gyro for labyrinth
  useEffect(() => {
    const onKeyDown = (e) => {
      if (stateRef.current.screen !== 'labyrinth' || stateRef.current.labyrinthPhase !== 'playing') return;
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') { stateRef.current.keys.up = true; e.preventDefault(); }
      if (k === 's' || e.key === 'ArrowDown') { stateRef.current.keys.down = true; e.preventDefault(); }
      if (k === 'a' || e.key === 'ArrowLeft') { stateRef.current.keys.left = true; e.preventDefault(); }
      if (k === 'd' || e.key === 'ArrowRight') { stateRef.current.keys.right = true; e.preventDefault(); }
    };
    const onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') stateRef.current.keys.up = false;
      if (k === 's' || e.key === 'ArrowDown') stateRef.current.keys.down = false;
      if (k === 'a' || e.key === 'ArrowLeft') stateRef.current.keys.left = false;
      if (k === 'd' || e.key === 'ArrowRight') stateRef.current.keys.right = false;
    };
    const labyrinthGyroDecoder = createQuaternionGyroDecoder({
      deadbandDeg: 0.6,
      responseHz: 20,
      maxRangeDeg: 0,
      driftRecenterSec: 0,
    });
    const onGyro = (e) => {
      if (stateRef.current.screen !== 'labyrinth' || stateRef.current.labyrinthPhase !== 'playing') {
        labyrinthGyroDecoder.recalibrate();
        return;
      }
      const res = labyrinthGyroDecoder.update(e);
      if (!res) return;
      stateRef.current.gyroTilt.active = true;
      stateRef.current.gyroTilt.x = THREE.MathUtils.clamp(res.degX / 24, -1, 1);
      stateRef.current.gyroTilt.y = THREE.MathUtils.clamp(-res.degY / 24, -1, 1);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('deviceorientation', onGyro, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('deviceorientation', onGyro);
    };
  }, []);

  // Step 1 -> Step 2 (Team Selection)
  const handleStart = useCallback(() => {
    if (stateRef.current.screen !== 'start') return;
    setScreen('transition');
    setTimeout(() => {
      setScreen('team');
    }, 1050);
  }, []);

  // Automatically continue into team selection right after zooming in from small 3D VisionBox "НАЧАТЬ" click
  const didAutoStartRef = useRef(false);
  useEffect(() => {
    if (!autoStartAfterZoom || didAutoStartRef.current) return;
    didAutoStartRef.current = true;
    const t = setTimeout(() => {
      handleStart();
    }, 180);
    return () => clearTimeout(t);
  }, [autoStartAfterZoom, handleStart]);

  // Step 2 (Team Selected -> Auto Photo screen)
  const handleSelectTeam = useCallback((teamId) => {
    if (stateRef.current.screen !== 'team' || stateRef.current.selectedTeam) return;
    stateRef.current.selectedTeam = teamId;
    setSelectedTeam(teamId);
    setTeamSelectionReady(false);
    setTimeout(() => {
      setTeamSelectionReady(true);
    }, 1150);
  }, []);

  stateRef.current.triggerTeamSelect = handleSelectTeam;

  // Step 3: Auto-Photo Screen (automatic countdown/snap with sample guest-photo.jpg)
  const triggerAutoPhotoSnap = useCallback(() => {
    setPhotoConfirmed(false);
    setPhotoCountdown(3);
    setTimeout(() => setPhotoCountdown(2), 550);
    setTimeout(() => setPhotoCountdown(1), 1100);
    setTimeout(() => {
      setPhotoCountdown(null);
      setPhotoFlash(true);
      setPhotoConfirmed(true);
      setTimeout(() => setPhotoFlash(false), 320);
    }, 1650);
  }, []);

  const handleOpenPhoto = useCallback(() => {
    setScreen('photo');
    triggerAutoPhotoSnap();
  }, [triggerAutoPhotoSnap]);

  // Step 4: Confirm photo -> background AI jersey generation -> enter Labyrinth
  const handleConfirmPhoto = useCallback(() => {
    setGeneratedReady(false);
    // Simulate background OpenRouter avatar generation (readies well before finish)
    setTimeout(() => setGeneratedReady(true), 2400);

    stateRef.current.levelIndex = 0;
    stateRef.current.savesCollected = 0;
    stateRef.current.timeLeft = GAME_DURATION_S;
    setRuntimeError(null);
    setLevelIndex(0);
    setSavesCollected(0);
    setTimeLeft(GAME_DURATION_S);
    setIsWin(false);
    setShowGeneratedModal(false);
    setScreen('labyrinth');
    void stateRef.current.ensureLabyrinth?.();
  }, []);

  // Press Start on Labyrinth instruction overlay -> 3-2-1 countdown -> play!
  const handleStartLabyrinth = useCallback(async () => {
    await parallaxTrackerRef.current?.requestPermission?.();
    stateRef.current.gyroTilt.baseBeta = null;
    setLabyrinthPhase('countdown');
    setCountdownNum(3);
    setTimeout(() => setCountdownNum(2), 750);
    setTimeout(() => setCountdownNum(1), 1500);
    setTimeout(() => {
      setLabyrinthPhase('playing');
    }, 2250);
  }, []);

  const advanceLevelOrFinish = useCallback((nextSaves, currIdx) => {
    if (nextSaves >= LEVELS.length) {
      setIsWin(true);
      setLabyrinthPhase('done');
      setScreen('result');
      setShowGeneratedModal(true);
    } else {
      const nextIdx = (currIdx + 1) % LEVELS.length;
      stateRef.current.levelIndex = nextIdx;
      setLevelIndex(nextIdx);
      stateRef.current.rebuildLevel?.(nextIdx);
      setLabyrinthPhase('playing');
    }
  }, []);

  stateRef.current.onSaveCollected = () => {
    const nextSaves = stateRef.current.savesCollected + 1;
    stateRef.current.savesCollected = nextSaves;
    setSavesCollected(nextSaves);
    const rem = Math.max(0, LEVELS.length - nextSaves);
    const word = nextSaves === 1 ? 'СЕЙВ' : 'СЕЙВА';
    setCelebrationMsg(
      rem > 0
        ? `ТЫ СОБРАЛ ${nextSaves} ${word}, ${rem === 1 ? 'ОСТАЛСЯ' : 'ОСТАЛОСЬ'} ${rem}`
        : `ТЫ СОБРАЛ ВСЕ ${nextSaves} СЕЙВА!`
    );
    setLabyrinthPhase('celebration');
    setTimeout(() => {
      advanceLevelOrFinish(nextSaves, stateRef.current.levelIndex);
    }, 1500);
  };

  stateRef.current.onGameEnd = (won) => {
    setIsWin(won);
    setLabyrinthPhase('done');
    setScreen('result');
    setShowGeneratedModal(true);
  };

  const handleRestartExperience = useCallback(() => {
    stateRef.current.selectedTeam = null;
    stateRef.current.savesCollected = 0;
    stateRef.current.levelIndex = 0;
    stateRef.current.timeLeft = GAME_DURATION_S;
    stateRef.current.pointerNdc = { active: false, x: 0, y: 0 };
    stateRef.current.pointerTilt = { active: false, x: 0, y: 0 };
    stateRef.current.gyroTilt = { active: false, x: 0, y: 0, baseBeta: null };
    setSelectedTeam(null);
    setHoveredTeam(null);
    setTeamSelectionReady(false);
    setPhotoConfirmed(false);
    setSavesCollected(0);
    setLevelIndex(0);
    setTimeLeft(GAME_DURATION_S);
    setShowGeneratedModal(false);
    setGeneratedReady(false);
    setRuntimeError(null);
    setScreen('start');
  }, []);

  // Mouse / Touch weight lever mapped onto the top surface of the maze walls
  const handleStagePointerTilt = useCallback((e) => {
    if (stateRef.current.screen !== 'labyrinth' || stateRef.current.labyrinthPhase !== 'playing') return;
    // When smartphone gyroscope is active, ignore incidental touch taps on HUD/buttons so touch never fights gyro
    if (e.pointerType === 'touch' && stateRef.current.gyroTilt.active) return;
    if (e.target && typeof e.target.closest === 'function' && e.target.closest('button')) return;
    if (!containerRef.current) return;
    const r = containerRef.current.getBoundingClientRect();
    const ndcX = ((e.clientX - r.left) / Math.max(r.width, 1)) * 2 - 1;
    const ndcY = -(((e.clientY - r.top) / Math.max(r.height, 1)) * 2 - 1);
    stateRef.current.pointerNdc.active = true;
    stateRef.current.pointerNdc.x = THREE.MathUtils.clamp(ndcX, -1, 1);
    stateRef.current.pointerNdc.y = THREE.MathUtils.clamp(ndcY, -1, 1);
  }, []);

  const handleStagePointerLeave = useCallback(() => {
    stateRef.current.pointerNdc.active = false;
    stateRef.current.pointerTilt.active = false;
    stateRef.current.pointerTilt.x = 0;
    stateRef.current.pointerTilt.y = 0;
  }, []);

  return (
    <div
      ref={containerRef}
      onPointerMove={handleStagePointerTilt}
      onPointerDown={handleStagePointerTilt}
      onPointerUp={handleStagePointerLeave}
      onPointerCancel={handleStagePointerLeave}
      onPointerLeave={handleStagePointerLeave}
      className="relative h-full w-full overflow-hidden select-none"
      style={{ fontFamily: "'YS Text Cond', 'Onest', sans-serif" }}
    >
      {/* WebGL Scene: True 3D Beveled Holobox Chamber (2/3 Eye Perspective + Gyro/Cursor Parallax + Cast Shadows) */}
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* Exact 2160x3840 Virtual Exhibition UI Layer scaled proportionally to the 9:16 stage (keeps SVGs/UI rock-solid static) */}
      <div
        ref={uiLayerRef}
        style={{
          width: '2160px',
          height: '3840px',
          transform: `scale(${stageScale})`,
          transformOrigin: 'top left',
        }}
        className="pointer-events-none absolute top-0 left-0 z-10 overflow-hidden"
      >
        {/* SCREEN 1: START & SPLIT TRANSITION (2160x3840 coordinates from desktop.css) */}
        {(screen === 'start' || screen === 'transition') && (
          <div
            className={`pointer-events-auto relative flex h-full w-full flex-col items-center justify-between transition-opacity duration-700 ${
              screen === 'transition' ? 'opacity-0' : 'opacity-100'
            }`}
            style={{ padding: '230px 115px 140px' }}
          >
            <img
              src={`${YS_BASE}/images/upper.svg`}
              alt="Сейвы"
              className="object-contain"
              style={{ marginTop: '76px', maxWidth: '90%', maxHeight: '672px', transform: 'scale(0.7)' }}
            />

            <div className="flex w-full flex-col items-center my-auto" style={{ gap: '84px' }}>
              <div className="relative aspect-[8828/1548]" style={{ width: '92%' }}>
                <img
                  src={`${YS_BASE}/123321.svg`}
                  alt="Показываем, как приумножать впечатления"
                  className={`absolute inset-0 h-full w-full object-contain transition-transform duration-1000 ${
                    screen === 'transition' ? '-translate-x-[120%] opacity-0' : 'translate-x-0 opacity-100'
                  }`}
                  style={{ clipPath: 'inset(0 0 52% 0)' }}
                />
                <img
                  src={`${YS_BASE}/123321.svg`}
                  alt=""
                  className={`absolute inset-0 h-full w-full object-contain transition-transform duration-1000 ${
                    screen === 'transition' ? 'translate-x-[120%] opacity-0' : 'translate-x-0 opacity-100'
                  }`}
                  style={{ clipPath: 'inset(48% 0 0 0)' }}
                />
              </div>

              <button
                type="button"
                onClick={handleStart}
                className="btn-press cursor-pointer rounded-full bg-[#C5DFFC] font-black uppercase tracking-wider text-[#080245] shadow-[0_38px_115px_rgba(8,2,69,0.16)] transition-all hover:bg-[#DDFF68] hover:text-[#716CFF] hover:border-[#DDFF68]"
                style={{
                  marginTop: '38px',
                  padding: '84px 250px',
                  fontSize: '123px',
                  border: '12px solid #080245',
                }}
              >
                НАЧАТЬ
              </button>
            </div>

            <div className="flex flex-col items-center" style={{ marginBottom: '76px' }}>
              <img
                src={`${YS_BASE}/images/lower.svg`}
                alt="от Яндекс Pay"
                className="object-contain"
                style={{ maxWidth: '88%', maxHeight: '380px', transform: 'scale(0.55)' }}
              />
            </div>
          </div>
        )}

        {/* SCREEN 2: TEAM SELECTION (2160x3840 exact pixel coordinates) */}
        {screen === 'team' && (
          <div className="pointer-events-none relative h-full w-full">
            <img
              src={`${YS_BASE}/images/upper.svg`}
              alt="Сейвы"
              className={`absolute left-0 right-0 mx-auto object-contain transition-opacity duration-500 ${
                selectedTeam ? 'opacity-0' : 'opacity-100'
              }`}
              style={{ top: '307px', width: '88%', maxHeight: '730px', transform: 'scale(0.7)' }}
            />

            <div
              className={`absolute left-0 right-0 text-center transition-opacity duration-500 ${
                selectedTeam ? 'opacity-0' : 'opacity-100'
              }`}
              style={{ top: '980px' }}
            >
              <h2
                className="font-black uppercase text-[#080245]"
                style={{ fontSize: '96px', lineHeight: '0.94', letterSpacing: '-0.02em' }}
              >
                ГОТОВ УВИДЕТЬ СЕБЯ В ФОРМЕ
                <br />
                ЛЮБИМОЙ КОМАНДЫ?
              </h2>
              <p
                className="font-black italic uppercase text-[#716CFF]"
                style={{ marginTop: '68px', fontSize: '142px', lineHeight: '1' }}
              >
                ВЫБЕРИ, ЗА КОГО БОЛЕЕШЬ
              </p>
            </div>

            {/* Hitboxes over 3D Footballs */}
            {!selectedTeam && (
              <>
                <div
                  className="pointer-events-auto absolute grid grid-cols-2"
                  style={{ top: '1382px', left: '15%', width: '70%', height: '845px', gap: '1%' }}
                >
                  {TEAMS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onMouseEnter={() => setHoveredTeam(t.id)}
                      onMouseLeave={() => setHoveredTeam(null)}
                      onClick={() => handleSelectTeam(t.id)}
                      className="h-full w-full cursor-pointer rounded-full bg-transparent focus:outline-none"
                      aria-label={`Выбрать ${t.name}`}
                    />
                  ))}
                </div>

                <div
                  className="pointer-events-auto absolute grid grid-cols-2"
                  style={{ top: '2476px', left: '10%', width: '80%', gap: '1%' }}
                >
                  {TEAMS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onMouseEnter={() => setHoveredTeam(t.id)}
                      onMouseLeave={() => setHoveredTeam(null)}
                      onClick={() => handleSelectTeam(t.id)}
                      className="cursor-pointer py-8 font-black italic uppercase text-[#080245] transition-transform hover:scale-105 hover:text-[#716CFF]"
                      style={{ fontSize: '92px', lineHeight: '1' }}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* Selected team CTA */}
            {selectedTeam && teamSelectionReady && (
              <div
                className="pointer-events-auto absolute left-1/2 -translate-x-1/2 -translate-y-1/2"
                style={{ top: '43%', minWidth: '75%' }}
              >
                <button
                  type="button"
                  onClick={handleOpenPhoto}
                  className="btn-press animate-fade-in w-full cursor-pointer rounded-full bg-[#DDFF68] font-black uppercase text-[#080245] shadow-[0_48px_120px_rgba(8,2,69,0.28)] transition-all hover:bg-[#716CFF] hover:text-white hover:border-[#716CFF]"
                  style={{
                    padding: '64px 120px',
                    fontSize: '116px',
                    border: '10px solid #080245',
                  }}
                >
                  СДЕЛАТЬ ФОТО
                </button>
              </div>
            )}

            <img
              src={`${YS_BASE}/images/lower.svg`}
              alt="от Яндекс Pay"
              className={`absolute left-0 right-0 mx-auto object-contain transition-opacity duration-500 ${
                selectedTeam ? 'opacity-0' : 'opacity-100'
              }`}
              style={{ bottom: '280px', width: '74%', maxHeight: '460px', transform: 'scale(0.55)' }}
            />
          </div>
        )}

        {/* SCREEN 3: AUTO PHOTO (2160x3840 exact coordinates) */}
        {screen === 'photo' && (
          <div className="pointer-events-auto relative h-full w-full">
            <img
              src={`${YS_BASE}/images/upper.svg`}
              alt="Сейвы"
              className="absolute left-0 right-0 mx-auto object-contain"
              style={{ top: '210px', width: '88%', maxHeight: '640px', transform: 'scale(0.64)' }}
            />

            {/* Vertically dead-centered between bottom of Сейвы (626px) and top of Photo frame (1120px) */}
            <div
              className="absolute left-[4%] right-[4%] flex flex-col items-center justify-center text-center text-[#080245]"
              style={{ top: '626px', height: '494px', fontSize: '112px', lineHeight: '0.96', letterSpacing: '-0.02em' }}
            >
              <div className="whitespace-nowrap font-black uppercase">ПОКА ВЫ ФОТОГРАФИРУЕТЕСЬ,</div>
              <div className="whitespace-nowrap font-black italic uppercase text-[#716CFF]" style={{ marginTop: '14px' }}>
                ПРОЦЕНТЫ ПРИХОДЯТ
              </div>
            </div>

            <div
              className="absolute overflow-hidden bg-[#080245]"
              style={{
                top: '1120px',
                left: '6%',
                right: '6%',
                aspectRatio: '16 / 9',
                borderRadius: '84px',
                border: '8px solid rgba(8,2,69,0.22)',
                boxShadow: '0 46px 134px rgba(8, 2, 69, 0.18)',
              }}
            >
              <img
                src={`${YS_BASE}/samples/guest-photo.jpg`}
                alt="Авто-фото участника"
                className={`h-full w-full object-cover transition-all duration-500 ${
                  photoConfirmed ? 'opacity-100 scale-100' : 'opacity-70 blur-[6px] scale-105'
                }`}
              />
              {photoFlash && <div className="absolute inset-0 bg-white animate-pulse" />}
              {photoCountdown !== null && (
                <div
                  className="absolute inset-0 grid place-items-center bg-[#080245]/25 font-black text-white"
                  style={{ fontSize: '430px', textShadow: '0 24px 70px rgba(8,2,69,0.65)' }}
                >
                  {photoCountdown}
                </div>
              )}
              <div
                className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#080245]/82 font-bold uppercase tracking-wider text-white backdrop-blur-md"
                style={{ bottom: '48px', padding: '24px 52px', fontSize: '44px' }}
              >
                {photoConfirmed ? 'Фото автоматически загружено для демо' : 'Подготовка кадра…'}
              </div>
            </div>

            <div
              className="absolute left-[4%] right-[4%] flex justify-center"
              style={{ top: '2300px', gap: '64px' }}
            >
              <button
                type="button"
                onClick={triggerAutoPhotoSnap}
                className="btn-press cursor-pointer rounded-full bg-white/92 font-black uppercase text-[#080245] hover:bg-[#C5DFFC]"
                style={{ minWidth: '38%', padding: '48px 72px', fontSize: '76px', border: '8px solid #080245' }}
              >
                ПЕРЕСНЯТЬ
              </button>
              <button
                type="button"
                onClick={handleConfirmPhoto}
                className="btn-press cursor-pointer rounded-full bg-[#DDFF68] font-black uppercase text-[#080245] shadow-2xl hover:bg-[#716CFF] hover:text-white hover:border-[#716CFF]"
                style={{ minWidth: '38%', padding: '48px 72px', fontSize: '76px', border: '8px solid #080245' }}
              >
                ПОДТВЕРДИТЬ
              </button>
            </div>

            <img
              src={`${YS_BASE}/images/lower.svg`}
              alt="от Яндекс Pay"
              className="absolute left-0 right-0 mx-auto object-contain"
              style={{ bottom: '240px', width: '74%', height: '460px', transform: 'scale(0.55)' }}
            />
          </div>
        )}

        {/* SCREEN 4: LABYRINTH HUD & OVERLAYS (2160x3840 exact scale=2.5 top HUD layout!) */}
        {screen === 'labyrinth' && !showGeneratedModal && (
          <div className="pointer-events-none relative flex h-full w-full flex-col justify-between" style={{ padding: '100px' }}>
            {/* Top HUD matching desktop.css `.hud-top` (2.5x scaled proportion at 2160px width) */}
            <div className="pointer-events-auto flex w-full items-center justify-between" style={{ paddingTop: '130px' }}>
              <div className="flex items-center" style={{ gap: '42px' }}>
                <div
                  className="rounded-3xl bg-white/82 text-center backdrop-blur-md"
                  style={{ padding: '20px 44px', border: '3px solid rgba(8,2,69,0.12)' }}
                >
                  <div className="font-bold uppercase tracking-widest text-[#5E5E64]" style={{ fontSize: '28px' }}>
                    ЛАБИРИНТ
                  </div>
                  <div className="font-black leading-none text-[#716CFF]" style={{ fontSize: '72px' }}>
                    0{levelIndex + 1}
                  </div>
                </div>

                <div
                  className="rounded-3xl bg-white/82 text-center backdrop-blur-md"
                  style={{ padding: '20px 48px', border: '3px solid rgba(8,2,69,0.12)' }}
                >
                  <div className="font-bold uppercase tracking-widest text-[#5E5E64]" style={{ fontSize: '28px' }}>
                    ВРЕМЯ
                  </div>
                  <div className="font-black leading-none text-[#080245] tabular-nums" style={{ fontSize: '72px' }}>
                    {timeLeft}
                  </div>
                </div>

                <div
                  className="rounded-3xl bg-white/82 backdrop-blur-md"
                  style={{ padding: '20px 44px', border: '3px solid rgba(8,2,69,0.12)' }}
                >
                  <div className="font-bold uppercase tracking-widest text-[#5E5E64]" style={{ fontSize: '28px' }}>
                    СЕЙВЫ
                  </div>
                  <div className="flex items-center" style={{ gap: '20px', marginTop: '8px', minHeight: '76px' }}>
                    {Array.from({ length: LEVELS.length }).map((_, idx) => (
                      <img
                        key={idx}
                        src={`${YS_BASE}/source/save.svg`}
                        alt=""
                        style={{ height: '72px', width: 'auto' }}
                        className={`transition-all ${
                          idx < savesCollected ? 'opacity-100 scale-115' : 'opacity-20 grayscale'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center" style={{ gap: '28px' }}>
                {generatedReady && (
                  <button
                    type="button"
                    onClick={() => setShowGeneratedModal(true)}
                    className="btn-press rounded-full bg-[#DDFF68] font-black uppercase text-[#080245] shadow-lg hover:bg-[#716CFF] hover:text-white"
                    style={{ padding: '26px 52px', fontSize: '36px', border: '5px solid #080245' }}
                  >
                    ОБРАЗ ГОТОВ ✨
                  </button>
                )}
                {labyrinthPhase === 'playing' && (
                  <button
                    type="button"
                    onClick={() => stateRef.current.onSaveCollected?.()}
                    className="btn-press rounded-full bg-white/88 font-black uppercase text-[#080245] hover:bg-[#C5DFFC]"
                    style={{ padding: '26px 46px', fontSize: '34px', border: '5px solid rgba(8,2,69,0.35)' }}
                    title="Демо-пропуск текущего лабиринта"
                  >
                    Сейв ✓
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleRestartExperience}
                  className="btn-press rounded-full bg-[#C5DFFC] font-black uppercase text-[#080245] hover:bg-[#DDFF68] hover:text-[#716CFF]"
                  style={{ padding: '26px 52px', fontSize: '34px', border: '5px solid #080245' }}
                >
                  Начать заново
                </button>
              </div>
            </div>

            {/* Loading / Instruction / Countdown / Celebration Cards at exact 2160x3840 scale */}
            {labyrinthPhase === 'loading' && (
              <div
                className="pointer-events-auto m-auto flex flex-col items-center rounded-[54px] bg-white/90 text-center backdrop-blur-2xl shadow-2xl"
                style={{ padding: '108px', gap: '42px', border: '4px solid rgba(8,2,69,0.16)' }}
              >
                {runtimeError ? (
                  <p className="font-black text-red-700" style={{ fontSize: '52px' }}>{runtimeError}</p>
                ) : (
                  <>
                    <div
                      className="animate-spin rounded-full border-[#716CFF]/20 border-t-[#716CFF] border-r-[#DDFF68]"
                      style={{ width: '136px', height: '136px', borderWidth: '12px' }}
                    />
                    <p className="font-black uppercase tracking-wider text-[#080245]" style={{ fontSize: '54px' }}>
                      Загружаем лабиринт…
                    </p>
                  </>
                )}
              </div>
            )}

            {labyrinthPhase === 'instruction' && (
              <div
                className="pointer-events-auto m-auto text-center backdrop-blur-2xl"
                style={{
                  width: 'min(88%, 1480px)',
                  padding: '108px 90px',
                  borderRadius: '64px',
                  background: 'linear-gradient(135deg, rgba(255,255,255,0.78), rgba(197,223,252,0.42))',
                  border: '3px solid rgba(255,255,255,0.85)',
                  boxShadow: '0 68px 172px rgba(8,2,69,0.22)',
                  fontFamily: "'YS Text Cond', sans-serif",
                }}
              >
                <p className="font-black uppercase text-[#080245]" style={{ fontSize: '78px', lineHeight: '0.98' }}>
                  ДЕРЖИТЕ СМАРТФОН ГОРИЗОНТАЛЬНО,
                  <br />
                  ПАРАЛЛЕЛЬНО ПЛОСКОСТИ ЗЕМЛИ,
                </p>
                <p
                  className="font-black italic uppercase text-[#716CFF]"
                  style={{ marginTop: '36px', fontSize: '68px', lineHeight: '1' }}
                >
                  ЛИБО УПРАВЛЯЙТЕ КУРСОРОМ
                </p>
                <p
                  className="font-black uppercase tracking-wide text-[#080245]/75"
                  style={{ marginTop: '28px', fontSize: '42px' }}
                >
                  СОБЕРИТЕ ВСЕ 4 СЕЙВА ЗА 60 СЕКУНД
                </p>
                <button
                  type="button"
                  onClick={handleStartLabyrinth}
                  className="btn-press cursor-pointer rounded-full bg-[#DDFF68] font-black uppercase text-[#080245] shadow-xl hover:bg-[#716CFF] hover:text-white"
                  style={{
                    minWidth: '640px',
                    marginTop: '78px',
                    padding: '44px 120px',
                    fontSize: '72px',
                    border: '8px solid #080245',
                  }}
                >
                  СТАРТ
                </button>
              </div>
            )}

            {labyrinthPhase === 'countdown' && (
              <div
                className="m-auto font-black italic text-[#716CFF]"
                style={{ fontSize: '360px', filter: 'drop-shadow(0 30px 70px rgba(8,2,69,0.28))' }}
              >
                {countdownNum}
              </div>
            )}

            {labyrinthPhase === 'celebration' && (
              <div
                className="m-auto text-center backdrop-blur-2xl"
                style={{
                  width: 'min(90%, 1520px)',
                  padding: '108px',
                  borderRadius: '64px',
                  background: 'linear-gradient(135deg, rgba(255,255,255,0.84), rgba(197,223,252,0.45))',
                  border: '3px solid rgba(255,255,255,0.88)',
                  boxShadow: '0 68px 172px rgba(8,2,69,0.22)',
                }}
              >
                <p className="font-black uppercase text-[#080245]" style={{ fontSize: '92px', lineHeight: '1' }}>
                  {celebrationMsg}
                </p>
              </div>
            )}

            {/* Bottom Live Virtual Gyroscope Crosshair */}
            <div className="pointer-events-auto flex items-center justify-between" style={{ marginBottom: '180px' }}>
              <div
                className="flex items-center rounded-full bg-white/85 backdrop-blur-md"
                style={{ gap: '28px', padding: '22px 44px', border: '4px solid rgba(8,2,69,0.16)' }}
              >
                <div
                  className="relative rounded-full bg-[#080245]/5"
                  style={{ width: '92px', height: '92px', border: '4px solid rgba(113,108,255,0.5)' }}
                >
                  <div
                    ref={tiltDotRef}
                    className="absolute rounded-full bg-[#716CFF] will-change-transform"
                    style={{
                      width: '32px',
                      height: '32px',
                      left: '50%',
                      top: '50%',
                      transform: 'translate3d(0px, 0px, 0) translate(-50%, -50%)',
                    }}
                  />
                </div>
                <span className="font-bold uppercase tracking-wider text-[#080245]" style={{ fontSize: '34px' }}>
                  Курсор / Гироскоп / WASD
                </span>
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 5 / GENERATED STUDIO CHARACTER: Transparent Cutout + Shadow + Сейвы Logo + Scannable QR over Live Parallax Holobox */}
        {(screen === 'result' || showGeneratedModal) && (
          <div className="pointer-events-auto relative h-full w-full bg-transparent">
            {/* Full-body cutout standing cleanly in the live white 3D parallax Holobox chamber (+20% larger scale) */}
            <img
              src={generatedCutoutSrc}
              alt="Сгенерированный AI-образ"
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 object-contain"
              style={{
                top: '-60px',
                height: '3984px',
                width: 'auto',
                maxWidth: 'none',
                filter: 'drop-shadow(0 38px 65px rgba(8, 2, 69, 0.14))',
              }}
            />

            {/* Top Result Badge + Quick Actions (left/center aligned so top-right "Назад на сайт" stays completely clear) */}
            <div
              className="absolute left-0 right-0 flex items-center justify-between"
              style={{ top: '130px', padding: '0 100px' }}
            >
              <div
                className="flex items-center rounded-full bg-white/85 backdrop-blur-xl shadow-lg"
                style={{ padding: '22px 48px', gap: '24px', border: '3px solid rgba(8,2,69,0.14)' }}
              >
                <span className="font-black uppercase text-[#716CFF]" style={{ fontSize: '46px' }}>
                  {screen === 'result' ? (isWin ? 'ПОБЕДА!' : 'ФИНИШ!') : 'ОБРАЗ ГОТОВ'}
                </span>
                <span className="font-bold uppercase text-[#080245]/75" style={{ fontSize: '36px' }}>
                  · {savesCollected}/{LEVELS.length} СЕЙВОВ
                </span>
              </div>

              <div className="flex items-center" style={{ gap: '24px' }}>
                <button
                  type="button"
                  onClick={handleRestartExperience}
                  className="btn-press cursor-pointer rounded-full bg-white/88 font-black uppercase text-[#080245] shadow-md backdrop-blur-xl hover:bg-[#C5DFFC]"
                  style={{ padding: '24px 48px', fontSize: '34px', border: '4px solid rgba(8,2,69,0.28)' }}
                >
                  ПРОЙТИ ЕЩЁ РАЗ
                </button>
                {screen === 'labyrinth' && (
                  <button
                    type="button"
                    onClick={() => setShowGeneratedModal(false)}
                    className="btn-press cursor-pointer rounded-full bg-[#080245] font-black uppercase text-white shadow-md hover:bg-[#716CFF]"
                    style={{ padding: '24px 48px', fontSize: '34px' }}
                  >
                    В ИГРУ
                  </button>
                )}
              </div>
            </div>

            {/* Bottom-Left СЕЙВЫ Brand Logo matching reference studio card */}
            <img
              src={`${YS_BASE}/images/upper.svg`}
              alt="СЕЙВЫ"
              className="pointer-events-none absolute object-contain"
              style={{ left: '100px', bottom: '120px', width: '610px', height: 'auto' }}
            />

            {/* Bottom-Right QR Code Card for Instant Poster Download + Direct Download CTA */}
            <div
              className="absolute flex items-center rounded-[48px] bg-white/90 backdrop-blur-2xl shadow-[0_36px_96px_rgba(8,2,69,0.18)]"
              style={{
                right: '96px',
                bottom: '100px',
                padding: '32px',
                gap: '32px',
                border: '4px solid rgba(8,2,69,0.14)',
              }}
            >
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt="QR-код для скачивания фото"
                  className="rounded-2xl bg-white"
                  style={{ width: '270px', height: '270px' }}
                />
              )}
              <div className="flex flex-col items-start" style={{ gap: '20px', maxWidth: '340px' }}>
                <div className="font-black uppercase leading-tight text-[#080245]" style={{ fontSize: '42px' }}>
                  СКАЧАЙ ФОТО
                </div>
                <div className="font-semibold leading-snug text-[#080245]/70" style={{ fontSize: '28px' }}>
                  Наведи камеру на QR-код или нажми кнопку ниже
                </div>
                <a
                  href={generatedPosterSrc}
                  download={`my-team-character-${teamKey}.png`}
                  className="btn-press cursor-pointer rounded-full bg-[#DDFF68] font-black uppercase text-[#080245] shadow-md hover:bg-[#716CFF] hover:text-white"
                  style={{ padding: '22px 44px', fontSize: '34px', border: '4px solid #080245' }}
                >
                  СКАЧАТЬ PNG
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
