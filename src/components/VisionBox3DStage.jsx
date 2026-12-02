import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { VISION_MECHANICS, getMechanicById } from '../data/visionMechanics';
import ImmersiveMechanicModal from './ImmersiveMechanicModal';
import { createQuaternionGyroDecoder } from '../utils/holoboxChamber';

export class WebGLErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
          <div className="h-44 w-28 rounded-xl border-4 border-white/80 bg-white flex items-center justify-center">
            <div className="h-14 w-14 rounded-full bg-gradient-to-tr from-[#2400FF] via-[#BF56FF] to-[#E300C6]" />
          </div>
          <span className="mt-4 font-mono text-xs uppercase tracking-[0.16em] text-[#828282]">
            VISIONBOX 86″ 4K · 2,20 × 1,31 × 0,60 М
          </span>
        </div>
      );
    }
    return this.props.children;
  }
}

let cachedGltf = null;
let cachedGltfPromise = null;

function loadVisionBoxGLB() {
  if (cachedGltf) return Promise.resolve(cachedGltf);
  if (cachedGltfPromise) return cachedGltfPromise;
  const loader = new GLTFLoader();
  cachedGltfPromise = new Promise((resolve, reject) => {
    loader.load(
      './assets/visionbox.glb',
      (gltf) => {
        cachedGltf = gltf.scene;
        resolve(cachedGltf);
      },
      undefined,
      reject
    );
  });
  return cachedGltfPromise;
}

const FINISH_PRESETS = {
  obsidian: {
    label: 'Серый сатин',
    housing: {
      color: '#6E7584',
      metalness: 0.16,
      roughness: 0.28,
      clearcoat: 0.6,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.75,
    },
    grilleColor: '#252933',
    seal: { color: '#14161D', metalness: 0.08, roughness: 0.62, envMapIntensity: 0.25 },
    nickel: { color: '#D6DCE6', metalness: 0.92, roughness: 0.18, envMapIntensity: 2.1 },
  },
  titanium: {
    label: 'Титан',
    housing: {
      color: '#8D94A0',
      metalness: 0.85,
      roughness: 0.25,
      clearcoat: 0.38,
      clearcoatRoughness: 0.22,
      envMapIntensity: 2.0,
    },
    grilleColor: '#565C68',
    seal: { color: '#14161A', metalness: 0.1, roughness: 0.62, envMapIntensity: 0.25 },
    nickel: { color: '#E2E8F0', metalness: 0.92, roughness: 0.16, envMapIntensity: 2.2 },
  },
  chrome: {
    label: 'Хром',
    housing: {
      color: '#DFE5EE',
      metalness: 0.96,
      roughness: 0.11,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
      envMapIntensity: 2.1,
    },
    grilleColor: '#7C8492',
    seal: { color: '#141518', metalness: 0.12, roughness: 0.55, envMapIntensity: 0.3 },
    nickel: { color: '#FFFFFF', metalness: 0.98, roughness: 0.1, envMapIntensity: 2.3 },
  },
  porcelain: {
    label: 'Белый сатин',
    housing: {
      color: '#EAE7DF',
      metalness: 0.14,
      roughness: 0.28,
      clearcoat: 0.6,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.65,
    },
    grilleColor: '#8D929C',
    seal: { color: '#181A1F', metalness: 0.06, roughness: 0.62, envMapIntensity: 0.25 },
    nickel: { color: '#9BA3AE', metalness: 0.88, roughness: 0.22, envMapIntensity: 2.0 },
  },
};

const CURSOR_RIM_PALETTE = [
  new THREE.Color('#4F05FF'),
  new THREE.Color('#7E22CE'),
  new THREE.Color('#BF56FF'),
  new THREE.Color('#3B82F6'),
];

function applyCursorGrazingRimShader(material, sharedUniforms) {
  material.customProgramCacheKey = () => 'visionbox-cursor-rim-v2';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCursorPos = sharedUniforms.uCursorPos;
    shader.uniforms.uCursorGlow = sharedUniforms.uCursorGlow;
    shader.uniforms.uCursorColor = sharedUniforms.uCursorColor;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vCursorWorldPos;
        varying vec3 vCursorWorldNormal;`
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        vCursorWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vCursorWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uCursorPos;
        uniform float uCursorGlow;
        uniform vec3 uCursorColor;
        varying vec3 vCursorWorldPos;
        varying vec3 vCursorWorldNormal;`
      )
      .replace(
        '#include <dithering_fragment>',
        `vec3 vbViewDir = normalize(cameraPosition - vCursorWorldPos);
        vec3 vbWorldN = normalize(vCursorWorldNormal);
        float vbFrontFacing = clamp(dot(vbWorldN, vbViewDir), 0.0, 1.0);
        // Grazing side/half-turn reflection: 0 on faces pointing straight at viewer, natural metallic blue-violet reflection on semi-profile
        float vbGrazing = pow(1.0 - vbFrontFacing, 2.75) * smoothstep(0.86, 0.28, vbFrontFacing);
        vec3 vbToCursor = normalize(uCursorPos - vCursorWorldPos);
        float vbCursorAlign = smoothstep(-0.12, 0.78, dot(vbWorldN, vbToCursor));
        float vbCursorRim = vbGrazing * vbCursorAlign * uCursorGlow;
        gl_FragColor.rgb += uCursorColor * vbCursorRim * 0.62;
        #include <dithering_fragment>`
      );
  };
}

let cachedSaveDecorFbx = null;
let cachedSaveDecorPromise = null;

function loadPreviewSaveFBX() {
  if (cachedSaveDecorFbx) return Promise.resolve(cachedSaveDecorFbx);
  if (cachedSaveDecorPromise) return cachedSaveDecorPromise;
  cachedSaveDecorPromise = new FBXLoader()
    .loadAsync('./showcase/yandex-saves/3d/save2.fbx')
    .then((fbx) => {
      cachedSaveDecorFbx = fbx;
      return fbx;
    });
  return cachedSaveDecorPromise;
}

function loadSvgImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// Authentic Yandex Saves preview directly inside the small 3D VisionBox model:
// Real floating save2.fbx 3D models inside the curved CAD chamber + transparent real campaign SVGs + clickable «НАЧАТЬ» pill
function YandexSavesInBoxPreview({ onStartClick }) {
  const leftAnchorRef = useRef(null);
  const rightAnchorRef = useRef(null);
  const btnMeshRef = useRef(null);
  const [btnHovered, setBtnHovered] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);
  const [saveModels, setSaveModels] = useState(null);
  const [overlayTex, setOverlayTex] = useState(null);

  useEffect(() => {
    let alive = true;
    if (typeof document !== 'undefined' && document.fonts?.load) {
      Promise.all([
        document.fonts.load('900 54px "YS Text Cond"'),
        document.fonts.load('900 180px "YS Text Cond"'),
      ])
        .then(() => {
          if (alive) setFontsReady(true);
        })
        .catch(() => {});
    }
    return () => {
      alive = false;
    };
  }, []);

  // Load real 3D save2.fbx assets & clone left + right emblems matching full-screen proportions
  useEffect(() => {
    let alive = true;
    loadPreviewSaveFBX()
      .then((tpl) => {
        if (!alive) return;
        const box = new THREE.Box3().setFromObject(tpl);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);

        const buildSave = (targetSize) => {
          const wrap = new THREE.Group();
          const model = tpl.clone(true);
          const sc = targetSize / maxDim;
          model.scale.setScalar(sc);
          model.position.copy(center).multiplyScalar(-sc);
          model.traverse((ch) => {
            if (ch.isMesh) {
              ch.castShadow = true;
              ch.receiveShadow = false;
              ch.material = new THREE.MeshStandardMaterial({
                color: 0x716cff,
                emissive: 0x2f2d66,
                roughness: 0.36,
                metalness: 0.14,
              });
            }
          });
          wrap.add(model);
          return wrap;
        };

        setSaveModels({
          left: buildSave(0.36),
          right: buildSave(0.28),
        });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Render transparent campaign slogan SVG layer (123321.svg) + "СЫГРАЕМ?" header in YS Text Cond
  useEffect(() => {
    let alive = true;
    let createdTex = null;
    loadSvgImage('./showcase/yandex-saves/123321.svg')
      .then((sloganImg) => {
        if (!alive || typeof document === 'undefined') return;
        const w = 1024;
        const h = 1820;
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, w, h);

        // Top headline "СЫГРАЕМ?" in exact YS Text Cond Black matching former top header scale
        ctx.fillStyle = '#0A0245';
        ctx.font = '900 176px "YS Text Cond", "Onest", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('СЫГРАЕМ?', w * 0.5, 245, w * 0.84);

        const drawCentered = (img, maxW, maxH, yCenter) => {
          const iw = img.naturalWidth || maxW;
          const ih = img.naturalHeight || maxH;
          const s = Math.min(maxW / iw, maxH / ih);
          const dw = iw * s;
          const dh = ih * s;
          ctx.drawImage(img, (w - dw) * 0.5, yCenter - dh * 0.5, dw, dh);
        };

        drawCentered(sloganImg, w * 0.88, 220, 740);

        createdTex = new THREE.CanvasTexture(c);
        createdTex.colorSpace = THREE.SRGBColorSpace;
        createdTex.generateMipmaps = true;
        createdTex.minFilter = THREE.LinearMipmapLinearFilter;
        createdTex.magFilter = THREE.LinearFilter;
        createdTex.anisotropy = 8;
        createdTex.needsUpdate = true;
        setOverlayTex(createdTex);
      })
      .catch(() => {});

    return () => {
      alive = false;
      createdTex?.dispose();
    };
  }, [fontsReady]);

  const btnTex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const w = 480;
    const h = 152;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = btnHovered ? '#DDFF68' : '#C5DFFC';
    ctx.strokeStyle = btnHovered ? '#DDFF68' : '#080245';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(10, 10, w - 20, h - 20, 66);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = btnHovered ? '#716CFF' : '#080245';
    ctx.font = '900 54px "YS Text Cond", "Onest", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('НАЧАТЬ', w / 2, h / 2 + 3);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }, [btnHovered, fontsReady]);

  useEffect(() => () => btnTex?.dispose(), [btnTex]);
  useEffect(() => {
    return () => {
      document.body.style.cursor = '';
    };
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime * 1.25;
    if (leftAnchorRef.current) {
      leftAnchorRef.current.position.set(
        -0.27 + Math.sin(t * 0.73) * 0.016,
        0.72 + Math.sin(t) * 0.032,
        0.04 + Math.cos(t * 0.6) * 0.018
      );
      leftAnchorRef.current.rotation.set(
        Math.sin(t * 0.67) * 0.05,
        Math.cos(t * 0.53) * 0.07,
        Math.sin(t * 0.79) * 0.04
      );
    }
    if (rightAnchorRef.current) {
      const w = t + 0.85;
      rightAnchorRef.current.position.set(
        0.29 + Math.sin(w * 0.73) * 0.016,
        0.61 + Math.sin(w) * 0.032,
        -0.02 + Math.cos(w * 0.6) * 0.018
      );
      rightAnchorRef.current.rotation.set(
        Math.sin(w * 0.67) * 0.05,
        Math.cos(w * 0.53) * 0.07,
        Math.sin(w * 0.79) * 0.04
      );
    }
    if (btnMeshRef.current) {
      const targetScale = btnHovered ? 1.08 : 1.0 + Math.sin(state.clock.elapsedTime * 3.0) * 0.022;
      btnMeshRef.current.scale.setScalar(
        THREE.MathUtils.lerp(btnMeshRef.current.scale.x, targetScale, 0.18)
      );
    }
  });

  return (
    <group>
      {/* Real Floating 3D save2.fbx Models Inside the Curved VisionBox Chamber Casting Real Shadows */}
      {saveModels && (
        <>
          <group ref={leftAnchorRef} position={[-0.27, 0.72, 0.04]}>
            <primitive object={saveModels.left} />
          </group>
          <group ref={rightAnchorRef} position={[0.29, 0.61, -0.02]}>
            <primitive object={saveModels.right} />
          </group>
        </>
      )}

      {/* Transparent Vector Campaign SVG Layer at Front Display Glass Plane */}
      {overlayTex && (
        <mesh position={[0, 1.072, 0.242]} renderOrder={4}>
          <planeGeometry args={[1.05, 1.84]} />
          <meshBasicMaterial map={overlayTex} transparent depthWrite={false} />
        </mesh>
      )}

      {/* Interactive Clickable «НАЧАТЬ» Pill Button Directly on the 3D VisionBox */}
      {btnTex && (
        <mesh
          ref={btnMeshRef}
          position={[0, 1.01, 0.254]}
          renderOrder={5}
          onPointerOver={(e) => {
            e.stopPropagation();
            setBtnHovered(true);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            setBtnHovered(false);
            document.body.style.cursor = '';
          }}
          onClick={(e) => {
            e.stopPropagation();
            document.body.style.cursor = '';
            if (
              typeof DeviceOrientationEvent !== 'undefined' &&
              typeof DeviceOrientationEvent.requestPermission === 'function'
            ) {
              DeviceOrientationEvent.requestPermission().catch(() => {});
            }
            onStartClick?.();
          }}
        >
          <planeGeometry args={[0.48, 0.152]} />
          <meshBasicMaterial map={btnTex} transparent depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

// Max bounding radius strictly <= 0.205m centered at Z = +0.07 so it stays >= 10cm ahead of Z = -0.239 back wall
function InnerFloatingObject({ mode = 'sculpture', onStartInteractive }) {
  const rootRef = useRef(null);
  const ring1Ref = useRef(null);
  const ring2Ref = useRef(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.08);
    const t = state.clock.elapsedTime;
    if (rootRef.current) {
      rootRef.current.rotation.y += dt * 0.65;
      rootRef.current.rotation.x = Math.sin(t * 0.9) * 0.16;
      rootRef.current.position.y = 1.08 + Math.sin(t * 1.5) * 0.03;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += dt * 0.85;
      ring1Ref.current.rotation.x = Math.cos(t * 0.8) * 0.5;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y -= dt * 1.0;
      ring2Ref.current.rotation.z = Math.sin(t * 0.7) * 0.55;
    }
  });

  if (mode === 'yandex-saves') {
    return <YandexSavesInBoxPreview onStartClick={onStartInteractive} />;
  }

  return (
    <group ref={rootRef} position={[0, 1.08, 0.07]}>
      {mode === 'sculpture' && (
        <>
          <mesh castShadow>
            <torusKnotGeometry args={[0.135, 0.042, 96, 20]} />
            <meshPhysicalMaterial
              color="#4F05FF"
              emissive="#190088"
              emissiveIntensity={0.14}
              metalness={0.84}
              roughness={0.16}
              clearcoat={1}
              clearcoatRoughness={0.1}
              envMapIntensity={2.0}
            />
          </mesh>
          <mesh ref={ring1Ref} rotation={[Math.PI / 3, 0, 0]} castShadow>
            <torusGeometry args={[0.205, 0.009, 14, 64]} />
            <meshStandardMaterial
              color="#E300C6"
              emissive="#9E24C8"
              emissiveIntensity={0.28}
              metalness={0.86}
              roughness={0.18}
            />
          </mesh>
        </>
      )}

      {mode === 'crystal' && (
        <>
          <mesh scale={[0.82, 1.24, 0.82]} castShadow>
            <octahedronGeometry args={[0.17, 0]} />
            <meshPhysicalMaterial
              color="#6E22FF"
              emissive="#1B008A"
              emissiveIntensity={0.14}
              metalness={0.8}
              roughness={0.12}
              clearcoat={1}
              clearcoatRoughness={0.08}
              envMapIntensity={2.0}
            />
          </mesh>
          <mesh scale={[0.96, 1.38, 0.96]}>
            <octahedronGeometry args={[0.175, 0]} />
            <meshStandardMaterial color="#E300C6" wireframe metalness={0.7} roughness={0.24} />
          </mesh>
          <mesh ref={ring1Ref} rotation={[Math.PI / 2.4, 0.3, 0]} castShadow>
            <torusGeometry args={[0.21, 0.008, 14, 64]} />
            <meshStandardMaterial
              color="#2400FF"
              emissive="#5E14E8"
              emissiveIntensity={0.32}
              metalness={0.86}
              roughness={0.18}
            />
          </mesh>
        </>
      )}

      {mode === 'gyro' && (
        <>
          <mesh castShadow>
            <icosahedronGeometry args={[0.095, 1]} />
            <meshPhysicalMaterial
              color="#E300C6"
              emissive="#5B058A"
              emissiveIntensity={0.2}
              metalness={0.88}
              roughness={0.14}
              clearcoat={1}
              envMapIntensity={2.0}
            />
          </mesh>
          <mesh ref={ring1Ref} castShadow>
            <torusGeometry args={[0.155, 0.011, 14, 64]} />
            <meshStandardMaterial color="#4F05FF" metalness={0.9} roughness={0.16} />
          </mesh>
          <mesh ref={ring2Ref} rotation={[Math.PI / 2, Math.PI / 4, 0]} castShadow>
            <torusGeometry args={[0.205, 0.01, 14, 64]} />
            <meshStandardMaterial
              color="#BF56FF"
              emissive="#4B10B8"
              emissiveIntensity={0.22}
              metalness={0.86}
              roughness={0.2}
            />
          </mesh>
        </>
      )}

      {mode === 'holo-portal' && (
        <>
          <mesh castShadow>
            <sphereGeometry args={[0.085, 24, 24]} />
            <meshPhysicalMaterial
              color="#00E5FF"
              emissive="#2400FF"
              emissiveIntensity={0.45}
              metalness={0.78}
              roughness={0.1}
              clearcoat={1}
            />
          </mesh>
          <mesh ref={ring1Ref} castShadow>
            <torusGeometry args={[0.145, 0.016, 16, 64]} />
            <meshStandardMaterial color="#2400FF" emissive="#4F05FF" emissiveIntensity={0.5} metalness={0.88} roughness={0.14} />
          </mesh>
          <mesh ref={ring2Ref} rotation={[Math.PI / 3, 0, Math.PI / 5]} castShadow>
            <torusGeometry args={[0.195, 0.012, 16, 64]} />
            <meshStandardMaterial color="#E300C6" emissive="#E300C6" emissiveIntensity={0.42} metalness={0.88} roughness={0.16} />
          </mesh>
        </>
      )}

      {mode === 'ai-sphere' && (
        <>
          <mesh castShadow>
            <icosahedronGeometry args={[0.135, 1]} />
            <meshPhysicalMaterial
              color="#BF56FF"
              emissive="#3A0678"
              emissiveIntensity={0.28}
              metalness={0.9}
              roughness={0.12}
              clearcoat={1}
            />
          </mesh>
          <mesh>
            <icosahedronGeometry args={[0.175, 1]} />
            <meshStandardMaterial color="#DDFF68" emissive="#88BA14" emissiveIntensity={0.4} wireframe />
          </mesh>
          <mesh ref={ring1Ref} rotation={[Math.PI / 2.2, 0.4, 0]} castShadow>
            <torusGeometry args={[0.205, 0.008, 12, 64]} />
            <meshStandardMaterial color="#716CFF" emissive="#716CFF" emissiveIntensity={0.35} metalness={0.86} roughness={0.18} />
          </mesh>
        </>
      )}
    </group>
  );
}

function createSpeakerGrilleTexture() {
  if (typeof document === 'undefined') return null;
  const w = 512;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, w, h);
  const cols = 16;
  const rows = 5;
  const cellW = w / cols;
  const cellH = h / rows;
  const pad = Math.min(cellW, cellH) * 0.14;

  ctx.fillStyle = 'rgba(10, 12, 18, 0.92)';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x0 = c * cellW + pad;
      const y0 = r * cellH + pad;
      const x1 = (c + 1) * cellW - pad;
      const y1 = (r + 1) * cellH - pad;
      // Match original CAD square divided diagonally into 2 crisp anti-aliased triangles
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1 - pad * 0.6, y0);
      ctx.lineTo(x0, y1 - pad * 0.6);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1, y0 + pad * 0.6);
      ctx.lineTo(x0 + pad * 0.6, y1);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function VisionBoxModel({
  finish = 'obsidian',
  objectMode = 'sculpture',
  pointerStateRef,
  tiltOnly = false,
  modelScaleRef = null,
  zoomProgressRef = null,
  onStartInteractive = null,
}) {
  const [sourceScene, setSourceScene] = useState(() => cachedGltf);
  const tiltGroupRef = useRef(null);
  const speakerTex = useMemo(() => createSpeakerGrilleTexture(), []);

  useEffect(() => () => speakerTex?.dispose(), [speakerTex]);

  const cursorUniforms = useMemo(
    () => ({
      uCursorPos: { value: new THREE.Vector3(-1.4, 0.2, -0.85) },
      uCursorGlow: { value: 0.0 },
      uCursorColor: { value: new THREE.Color('#7C3AED') },
    }),
    []
  );
  const cursorTargetVec = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    let mounted = true;
    if (!sourceScene) {
      loadVisionBoxGLB()
        .then((scene) => {
          if (mounted) setSourceScene(scene);
        })
        .catch(() => {});
    }
    return () => {
      mounted = false;
    };
  }, [sourceScene]);

  const preset = FINISH_PRESETS[finish] || FINISH_PRESETS.obsidian;
  const materialsRef = useRef(null);

  const clonedRoot = useMemo(() => {
    if (!sourceScene) return null;
    const root = sourceScene.clone(true);
    const initialPreset = FINISH_PRESETS.obsidian;

    const housingMat = new THREE.MeshPhysicalMaterial(initialPreset.housing);
    applyCursorGrazingRimShader(housingMat, cursorUniforms);

    const whiteChamberMat = new THREE.MeshStandardMaterial({
      color: '#CACCCF',
      emissive: '#000000',
      emissiveIntensity: 0,
      metalness: 0.0,
      roughness: 0.92,
      envMapIntensity: 0.0,
      side: THREE.DoubleSide,
    });
    const recessShadowMat = new THREE.MeshStandardMaterial({
      color: '#111318',
      metalness: 0.15,
      roughness: 0.72,
      envMapIntensity: 0.25,
    });
    const sealMat = new THREE.MeshStandardMaterial(initialPreset.seal);
    const nickelMat = new THREE.MeshStandardMaterial(initialPreset.nickel);
    const lensMat = new THREE.MeshStandardMaterial({
      color: '#110824',
      metalness: 0.78,
      roughness: 0.12,
      emissive: '#BF56FF',
      emissiveIntensity: 0.3,
    });

    materialsRef.current = {
      housingMat,
      whiteChamberMat,
      recessShadowMat,
      sealMat,
      nickelMat,
      lensMat,
    };

    root.traverse((child) => {
      if (child.isMesh) {
        const matName = child.material?.name || '';
        const objName = child.name || '';
        // Hide front glazing AND high-frequency sub-pixel 3D perforated grille meshes (replaced by mipmapped decals so mobile has zero shimmer)
        if (
          matName.includes('Anti-reflective front glazing') ||
          objName.includes('Optical_cover_glass') ||
          objName.includes('Optical cover glass') ||
          objName.toLowerCase().includes('perforated')
        ) {
          child.visible = false;
          return;
        }

        // Only inner white cyclorama receives shadows (eliminates shadow-map stair-step teeth along frame bevels)
        child.castShadow = false;
        child.receiveShadow = matName.includes('Cool satin light chamber');

        if (matName.includes('Warm porcelain')) {
          child.material = housingMat;
        } else if (matName.includes('Cool satin light chamber')) {
          child.material = whiteChamberMat;
        } else if (matName.includes('Graphite elastomer')) {
          child.material = sealMat;
        } else if (matName.includes('Brushed nickel')) {
          child.material = nickelMat;
        } else if (matName.includes('Coated optical glass')) {
          child.material = lensMat;
        } else if (matName.includes('Recess shadow')) {
          child.material = recessShadowMat;
        }
      }
    });
    return root;
  }, [sourceScene, cursorUniforms]);

  // Dispose cloned materials cleanly on unmount (zero GPU leak)
  useEffect(() => {
    return () => {
      const mats = materialsRef.current;
      if (mats) {
        Object.values(mats).forEach((m) => m?.dispose());
        materialsRef.current = null;
      }
    };
  }, [clonedRoot]);

  // Update finish properties in-place without re-cloning the 3.4MB GLB or recompiling shaders
  useEffect(() => {
    const mats = materialsRef.current;
    if (!mats) return;
    const { housingMat, sealMat, nickelMat } = mats;
    housingMat.color.set(preset.housing.color);
    housingMat.metalness = preset.housing.metalness;
    housingMat.roughness = preset.housing.roughness;
    housingMat.clearcoat = preset.housing.clearcoat;
    housingMat.clearcoatRoughness = preset.housing.clearcoatRoughness;
    housingMat.envMapIntensity = preset.housing.envMapIntensity;

    sealMat.color.set(preset.seal.color);
    sealMat.metalness = preset.seal.metalness;
    sealMat.roughness = preset.seal.roughness;
    sealMat.envMapIntensity = preset.seal.envMapIntensity;

    nickelMat.color.set(preset.nickel.color);
    nickelMat.metalness = preset.nickel.metalness;
    nickelMat.roughness = preset.nickel.roughness;
    nickelMat.envMapIntensity = preset.nickel.envMapIntensity;
  }, [preset, clonedRoot]);

  // Update inner chamber tint only when objectMode changes (not 60x/sec in useFrame)
  useEffect(() => {
    const whiteChamberMat = materialsRef.current?.whiteChamberMat;
    if (!whiteChamberMat) return;
    if (objectMode === 'yandex-saves') {
      whiteChamberMat.color.setHex(0xd4e6fd);
      whiteChamberMat.emissive.setHex(0x2a4580);
      whiteChamberMat.emissiveIntensity = 0.08;
    } else {
      whiteChamberMat.color.setHex(0xcacccf);
      whiteChamberMat.emissive.setHex(0x000000);
      whiteChamberMat.emissiveIntensity = 0;
    }
  }, [objectMode, clonedRoot]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const ps = pointerStateRef.current;
    const activeNx = ps.hasGyro ? ps.gyroNx : ps.nx;
    const activeNy = ps.hasGyro ? ps.gyroNy : ps.ny;

    // Smooth cursor/gyro world target placed slightly behind & left/right of VisionBox (Z = -0.82)
    const targetX = THREE.MathUtils.clamp(activeNx * 2.1, -2.0, 2.0);
    const targetY = THREE.MathUtils.clamp(activeNy * 1.15, -0.9, 1.25);
    cursorTargetVec.set(targetX, targetY, -0.82);
    cursorUniforms.uCursorPos.value.lerp(cursorTargetVec, 1 - Math.exp(-10.0 * dt));

    // Fluid-like decay when cursor stops moving
    ps.energy = Math.max(0, ps.energy - dt * 0.65);
    cursorUniforms.uCursorGlow.value = THREE.MathUtils.lerp(
      cursorUniforms.uCursorGlow.value,
      ps.energy,
      1 - Math.exp(-10.0 * dt)
    );

    // Smoothly cycle neon fluid color along palette
    const colorClock = state.clock.elapsedTime * 0.65;
    const cIdx = Math.floor(colorClock) % CURSOR_RIM_PALETTE.length;
    const cNext = (cIdx + 1) % CURSOR_RIM_PALETTE.length;
    const blend = colorClock - Math.floor(colorClock);
    cursorUniforms.uCursorColor.value
      .copy(CURSOR_RIM_PALETTE[cIdx])
      .lerp(CURSOR_RIM_PALETTE[cNext], blend);

    const zoomT = zoomProgressRef?.current ?? 0;

    // Frame-rate-independent exponential damping for crisp, lag-free Hero gyro/pointer parallax
    if (tiltOnly && tiltGroupRef.current) {
      const targetRotY = zoomT > 0 ? 0 : THREE.MathUtils.clamp(activeNx * 0.28, -0.34, 0.34);
      const targetRotX = zoomT > 0 ? 0 : THREE.MathUtils.clamp(-activeNy * 0.08, -0.1, 0.1);
      const dampAlpha = 1 - Math.exp(-(zoomT > 0 ? 14.0 : 10.5) * dt);
      tiltGroupRef.current.rotation.y += (targetRotY - tiltGroupRef.current.rotation.y) * dampAlpha;
      tiltGroupRef.current.rotation.x += (targetRotX - tiltGroupRef.current.rotation.x) * dampAlpha;
    }

    if (tiltGroupRef.current) {
      const baseS = modelScaleRef?.current ? (modelScaleRef.current.value ?? 1) : 1;
      // Smoothly scale up and drive VisionBox forward toward viewer as interactive zoom kicks in
      tiltGroupRef.current.scale.setScalar(baseS * (1 + 1.55 * zoomT));
      tiltGroupRef.current.position.z = (tiltOnly ? 3.2 : 1.45) * zoomT;
    }
  });

  return (
    <group ref={tiltGroupRef}>
      <group position={[0, -1.1, 0]} scale={1}>
        {clonedRoot ? (
          <primitive object={clonedRoot} />
        ) : (
          <group>
            <mesh position={[0, 1.1, 0]} receiveShadow>
              <boxGeometry args={[1.28, 2.2, 0.56]} />
              <meshPhysicalMaterial {...preset.housing} />
            </mesh>
            <mesh position={[0, 1.1, 0.06]} receiveShadow>
              <boxGeometry args={[1.08, 1.88, 0.48]} />
              <meshStandardMaterial color="#A8B0BE" roughness={0.88} />
            </mesh>
          </group>
        )}

        {/* Clean Mipmapped Triangular Speaker & Rear Vent Grilles (zero sub-pixel aliasing on phones) */}
        {speakerTex && (
          <group>
            {/* Front left & right stereo speaker grilles matching exact GLB coordinates */}
            <mesh position={[-0.28, 2.134, 0.3008]}>
              <planeGeometry args={[0.245, 0.082]} />
              <meshStandardMaterial
                map={speakerTex}
                transparent
                roughness={0.88}
                metalness={0.04}
                polygonOffset
                polygonOffsetFactor={-1}
              />
            </mesh>
            <mesh position={[0.28, 2.134, 0.3008]}>
              <planeGeometry args={[0.245, 0.082]} />
              <meshStandardMaterial
                map={speakerTex}
                transparent
                roughness={0.88}
                metalness={0.04}
                polygonOffset
                polygonOffsetFactor={-1}
              />
            </mesh>
            {/* Rear top & bottom vent grilles */}
            <mesh position={[0, 2.085, -0.2968]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.88, 0.09]} />
              <meshStandardMaterial
                map={speakerTex}
                transparent
                roughness={0.85}
                metalness={0.05}
                polygonOffset
                polygonOffsetFactor={-1}
              />
            </mesh>
            <mesh position={[-0.32, 0.112, -0.3025]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.3, 0.068]} />
              <meshStandardMaterial
                map={speakerTex}
                transparent
                roughness={0.85}
                metalness={0.05}
                polygonOffset
                polygonOffsetFactor={-1}
              />
            </mesh>
            <mesh position={[0.32, 0.112, -0.3025]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.3, 0.068]} />
              <meshStandardMaterial
                map={speakerTex}
                transparent
                roughness={0.85}
                metalness={0.05}
                polygonOffset
                polygonOffsetFactor={-1}
              />
            </mesh>
          </group>
        )}

        {/* Volumetric 3D Object Centered Safely Inside Pearl Cyclorama */}
        <InnerFloatingObject mode={objectMode} onStartInteractive={onStartInteractive} />
      </group>
    </group>
  );
}

/* Rich City / Expo Event HDR Environment (mipmapped 512px PMREM cubemap with urban horizon + violet & pink event highlights) */
const EVENT_SKYLINE_BARS = [
  { pos: [6.5, 1.4, 7.2], rot: [0, -0.7, 0], scale: [1.6, 5.2, 1], color: '#e8efff', intensity: 2.8 },
  { pos: [9.0, 2.6, 3.2], rot: [0, -1.2, 0], scale: [1.2, 7.4, 1], color: '#ffd9f4', intensity: 2.6 },
  { pos: [-7.0, 1.8, 6.8], rot: [0, 0.75, 0], scale: [1.8, 6.0, 1], color: '#d7e6ff', intensity: 2.5 },
  { pos: [-9.2, 2.2, 1.5], rot: [0, 1.4, 0], scale: [1.3, 6.8, 1], color: '#e2ccff', intensity: 2.3 },
  { pos: [3.2, 3.1, 8.8], rot: [0, -0.3, 0], scale: [2.2, 4.6, 1], color: '#ffffff', intensity: 3.1 },
  { pos: [-3.4, 2.8, 8.6], rot: [0, 0.35, 0], scale: [2.0, 4.2, 1], color: '#fff3e2', intensity: 2.2 },
  { pos: [7.8, 0.4, -5.8], rot: [0, -2.2, 0], scale: [1.5, 4.8, 1], color: '#ff4fd8', intensity: 3.4 },
  { pos: [-7.6, 0.6, -5.6], rot: [0, 2.2, 0], scale: [1.6, 5.2, 1], color: '#a84dff', intensity: 3.6 },
];

function ArchitecturalHDRStudio({ resolution = 512 }) {
  return (
    <Environment resolution={resolution} frames={1}>
      <color attach="background" args={['#14182a']} />
      {/* Event Hall Skylight Canopy */}
      <Lightformer
        form="rect"
        intensity={2.6}
        color="#eef4ff"
        scale={[14, 7, 1]}
        position={[0, 7.5, 3]}
        target={[0, 0, 0]}
      />
      {/* Bright Expo Floor Bounce (keeps lower bevels & undersides luminous) */}
      <Lightformer
        form="rect"
        intensity={1.5}
        color="#cdd8f0"
        scale={[14, 14, 1]}
        position={[0, -6.5, 1.5]}
        target={[0, 0, 0]}
      />
      {/* Urban / Exhibition Architectural Facade Light Strips */}
      {EVENT_SKYLINE_BARS.map((bar, idx) => (
        <Lightformer
          key={idx}
          form="rect"
          intensity={bar.intensity}
          color={bar.color}
          scale={bar.scale}
          position={bar.pos}
          rotation={bar.rot}
        />
      ))}
      {/* Signature Neon Magenta & Violet Event Rim Ribbons */}
      <Lightformer
        form="rect"
        intensity={4.2}
        color="#ff2ec4"
        scale={[10, 2.4, 1]}
        position={[8.5, 1.6, -2.5]}
        target={[0, 0, 0]}
      />
      <Lightformer
        form="rect"
        intensity={4.4}
        color="#9d4dff"
        scale={[10, 2.6, 1]}
        position={[-8.5, 1.8, -2.2]}
        target={[0, 0, 0]}
      />
      <Lightformer
        form="ring"
        intensity={2.4}
        color="#ff66d9"
        scale={[5, 5, 1]}
        position={[0, 2.8, -9]}
        target={[0, 0, 0]}
      />
    </Environment>
  );
}

const VisionBox3DStage = React.memo(function VisionBox3DStage({
  compact = false,
  tiltOnly = false,
  controlsRef = null,
  modelScaleRef = null,
  active = true,
}) {
  const [finish, setFinish] = useState('obsidian');
  const [mechanicId, setMechanicId] = useState('sculpture');
  const [lastObjectMode, setLastObjectMode] = useState('sculpture');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  // 'idle' | 'preview' (running inside small 3D VisionBox) | 'zooming' (driving forward & enlarging) | 'open' (full 9:16 interactive)
  const [immersiveStage, setImmersiveStage] = useState('idle');
  const [inView, setInView] = useState(true);
  const [docVisible, setDocVisible] = useState(
    () => (typeof document === 'undefined' ? true : !document.hidden)
  );
  // Allow brief initial warmup during preloader so GLB + PMREM + ContactShadows bake once before idling at Hero step 0
  const [warmedUp, setWarmedUp] = useState(false);
  const stageRef = useRef(null);
  const viewportBoxRef = useRef(null);
  const dropdownRef = useRef(null);
  const pointerStateRef = useRef({
    nx: tiltOnly ? 0.0 : -0.75,
    ny: tiltOnly ? 0.0 : 0.15,
    gyroNx: 0.0,
    gyroNy: 0.0,
    hasGyro: false,
    energy: 0.0,
  });
  const zoomProgressRef = useRef(0);
  const dwellTimerRef = useRef(null);
  const zoomRafRef = useRef(null);

  const activeMechanic = getMechanicById(mechanicId);

  const cancelLaunchAnimation = useCallback(() => {
    if (dwellTimerRef.current) {
      clearTimeout(dwellTimerRef.current);
      dwellTimerRef.current = null;
    }
    if (zoomRafRef.current) {
      cancelAnimationFrame(zoomRafRef.current);
      zoomRafRef.current = null;
    }
    zoomProgressRef.current = 0;
    if (viewportBoxRef.current) {
      viewportBoxRef.current.style.transform = '';
    }
    if (typeof document !== 'undefined') {
      delete document.body.dataset.immersiveZooming;
    }
  }, []);

  const startZoomTransition = useCallback(() => {
    cancelLaunchAnimation();
    setImmersiveStage('zooming');
    if (typeof document !== 'undefined') {
      document.body.dataset.immersiveZooming = 'true';
    }
    const startAt = performance.now();
    const duration = 760;

    const tickZoom = (now) => {
      const raw = Math.min(1, (now - startAt) / duration);
      // Cubic in-out approach
      const eased = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      zoomProgressRef.current = eased;
      if (viewportBoxRef.current) {
        viewportBoxRef.current.style.transform = `scale(${(1 + 0.92 * eased).toFixed(4)})`;
      }
      if (raw >= 1) {
        zoomRafRef.current = null;
        setImmersiveStage('open');
        return;
      }
      zoomRafRef.current = requestAnimationFrame(tickZoom);
    };
    zoomRafRef.current = requestAnimationFrame(tickZoom);
  }, [cancelLaunchAnimation]);

  const selectMechanic = useCallback(
    (nextId) => {
      const found = getMechanicById(nextId);
      cancelLaunchAnimation();
      setMechanicId(found.id);
      setDropdownOpen(false);

      if (!found.fullscreen) {
        setLastObjectMode(found.id);
        setImmersiveStage('idle');
        return;
      }

      // Interactive fullscreen mechanic launches live right inside small 3D VisionBox model
      // and waits until the user explicitly presses «НАЧАТЬ» on the 3D VisionBox itself!
      setImmersiveStage('preview');
    },
    [cancelLaunchAnimation]
  );

  const stepMechanic = useCallback(
    (delta) => {
      const idx = VISION_MECHANICS.findIndex((m) => m.id === mechanicId);
      const safeIdx = idx >= 0 ? idx : 0;
      const nextIdx = (safeIdx + delta + VISION_MECHANICS.length) % VISION_MECHANICS.length;
      selectMechanic(VISION_MECHANICS[nextIdx].id);
    },
    [mechanicId, selectMechanic]
  );

  useEffect(() => cancelLaunchAnimation, [cancelLaunchAnimation]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const isMobile =
    typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  // Preload GLB once on mount and mark warmup complete shortly after GLB resolves so Hero step 0 can idle at 0% GPU
  useEffect(() => {
    let alive = true;
    let timer = 0;
    loadVisionBoxGLB()
      .catch(() => {})
      .finally(() => {
        if (!alive) return;
        timer = window.setTimeout(() => {
          if (alive) setWarmedUp(true);
        }, 450);
      });
    return () => {
      alive = false;
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  // Pause WebGL rendering completely when scrolled off-screen or tab is hidden (prevents mobile thermal throttling)
  useEffect(() => {
    const el = stageRef.current;
    let observer = null;
    if (el && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) setInView(entry.isIntersecting);
        },
        { rootMargin: '120px 0px' }
      );
      observer.observe(el);
    }
    const onVis = () => setDocVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  // Track desktop mouse & gimbal-free quaternion mobile gyroscope without synthetic-mouse conflicts
  useEffect(() => {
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
    let lastTouchAt = 0;
    let iosGyroGranted = false;
    let lastHeroStep = Number(document.body?.dataset?.heroStep || '0');

    const onPointerMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (isTouchPrimary || (lastGyroAt && Date.now() - lastGyroAt < 4000)) return;
      if (Date.now() - lastTouchAt < 900) return;

      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const nx = (e.clientX - cx) / Math.max(rect.width * 0.5, 1);
      const ny = -(e.clientY - cy) / Math.max(rect.height * 0.5, 1);
      // Respond whenever pointer is in or near the VisionBox half of the screen
      if (Math.abs(nx) < 1.8 && Math.abs(ny) < 1.5) {
        lastMouseAt = Date.now();
        pointerStateRef.current.hasGyro = false;
        pointerStateRef.current.nx = THREE.MathUtils.clamp(nx, -1.2, 1.2);
        pointerStateRef.current.ny = THREE.MathUtils.clamp(ny, -1.0, 1.0);
        pointerStateRef.current.energy = 1.0;
      }
    };

    const onDeviceOrientation = (e) => {
      const res = decoder.update(e);
      if (!res) return;
      // Ignore stationary laptop/browser background orientation noise when driving with mouse
      if (!pointerStateRef.current.hasGyro && !isTouchPrimary) {
        const recentMouse = lastMouseAt && Date.now() - lastMouseAt < 2000;
        if (recentMouse || Math.hypot(res.rawX, res.rawY) < 3.5) return;
      }
      lastGyroAt = Date.now();
      pointerStateRef.current.hasGyro = true;
      // Full mobile Hero gyro inversion on both horizontal (X) and vertical (Y) axes
      pointerStateRef.current.gyroNx = THREE.MathUtils.clamp(res.degX / 20, -1.2, 1.2);
      pointerStateRef.current.gyroNy = THREE.MathUtils.clamp(res.degY / 22, -1.0, 1.0);
      pointerStateRef.current.energy = Math.max(pointerStateRef.current.energy, 0.7);
    };

    const maybeRequestIosGyro = (fromGesture = false, isTouch = false) => {
      if (isTouch) lastTouchAt = Date.now();
      if (iosGyroGranted) return;
      if (
        fromGesture &&
        typeof DeviceOrientationEvent !== 'undefined' &&
        typeof DeviceOrientationEvent.requestPermission === 'function'
      ) {
        DeviceOrientationEvent.requestPermission()
          .then((res) => {
            if (res === 'granted') {
              iosGyroGranted = true;
              decoder.recalibrate();
            }
          })
          .catch(() => {});
      }
    };

    const onTouchStart = () => maybeRequestIosGyro(false, true);
    const onTouchEnd = () => maybeRequestIosGyro(true, true);
    const onClick = () => maybeRequestIosGyro(true, false);
    const onHeroStep = (e) => {
      const nextStep = e.detail?.step;
      if (nextStep === 1 && lastHeroStep !== 1) {
        decoder.recalibrate();
        pointerStateRef.current.gyroNx = 0;
        pointerStateRef.current.gyroNy = 0;
      }
      if (typeof nextStep === 'number') {
        lastHeroStep = nextStep;
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('click', onClick, { passive: true });
    window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });
    window.addEventListener('ov-hero-step', onHeroStep);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('click', onClick);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      window.removeEventListener('ov-hero-step', onHeroStep);
    };
  }, []);

  const isZoomingOrOpen = immersiveStage === 'zooming' || immersiveStage === 'open';
  const showInteractiveModal = activeMechanic.fullscreen && immersiveStage === 'open';
  const shouldRenderCanvas =
    docVisible && inView && immersiveStage !== 'open' && (active || !warmedUp);

  return (
    <div ref={stageRef} className="relative flex flex-col">
      {/* Frameless Open-Space 3D Viewport + Side Mechanic Arrows */}
      <div
        ref={viewportBoxRef}
        style={
          compact
            ? { height: 'min(62.4svh, 125vw)', minHeight: '384px' }
            : { height: 'clamp(500px, min(68svh, 115vw), 1040px)' }
        }
        className={`relative w-full will-change-transform transition-opacity duration-300 ${
          immersiveStage === 'open' ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <WebGLErrorBoundary>
          <Canvas
            frameloop={shouldRenderCanvas ? 'always' : 'never'}
            shadows="soft"
            dpr={isMobile ? [1, 1.75] : [1.25, 2]}
            camera={{
              position: tiltOnly ? [0.0, 0.08, 8.4] : [0.68, 0.18, 4.15],
              fov: tiltOnly ? 21.8 : 36,
            }}
            gl={{
              alpha: true,
              antialias: true,
              powerPreference: isMobile ? 'default' : 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 0.96,
            }}
          >
            <ambientLight intensity={0.16} color="#FFFFFF" />
            <hemisphereLight args={['#FFFFFF', '#ECEEF2', 0.46]} />

            {/* Upward neutral floor bounce fill so the top ceiling inside VisionBox stays bright and airy */}
            <directionalLight position={[0.2, -3.4, 3.6]} intensity={0.8} color="#FFFFFF" />

            {/* Studio Key Light (dominant neutral shadowed directional source for natural white/grey wall separation) */}
            <directionalLight
              position={[1.85, 2.35, 3.8]}
              intensity={2.6}
              color="#FFFFFF"
              castShadow
              shadow-mapSize={isMobile ? [512, 512] : [2048, 2048]}
              shadow-camera-near={0.5}
              shadow-camera-far={12}
              shadow-camera-left={-1.05}
              shadow-camera-right={1.05}
              shadow-camera-top={1.35}
              shadow-camera-bottom={-1.35}
              shadow-bias={-0.0006}
              shadow-normalBias={0.02}
              shadow-radius={2.5}
            />

            {/* Pure neutral white side/rear sculptural fill & rim lights (zero pink/blue cast on inner white chamber walls) */}
            <directionalLight position={[-4.8, 1.8, -0.4]} intensity={0.42} color="#FFFFFF" />
            <directionalLight position={[-3.2, 3.0, -4.6]} intensity={0.68} color="#FFFFFF" />
            <directionalLight position={[3.6, 1.5, -4.4]} intensity={0.46} color="#FFFFFF" />

            <ArchitecturalHDRStudio resolution={isMobile ? 256 : 512} />

            <Suspense fallback={null}>
              <VisionBoxModel
                finish={finish}
                objectMode={activeMechanic.id}
                pointerStateRef={pointerStateRef}
                tiltOnly={tiltOnly}
                modelScaleRef={modelScaleRef}
                zoomProgressRef={zoomProgressRef}
                onStartInteractive={startZoomTransition}
              />
            </Suspense>

            {/* Baked once (frames=1) for zero per-frame GPU cost on mobile */}
            <ContactShadows
              frames={1}
              resolution={256}
              position={[0, tiltOnly ? -1.33 : -1.11, 0]}
              opacity={0.68}
              scale={tiltOnly ? 6.0 : 5.2}
              blur={2.0}
              far={2.4}
              color="#000000"
            />

            {!tiltOnly && (
              <OrbitControls
                target={[0, 0, 0]}
                enablePan={false}
                enableZoom={false}
                enableRotate={true}
                enableDamping={true}
                dampingFactor={0.055}
                minPolarAngle={Math.PI / 3.4}
                maxPolarAngle={Math.PI / 1.75}
                autoRotate={immersiveStage === 'idle'}
                autoRotateSpeed={0.85}
              />
            )}
          </Canvas>
        </WebGLErrorBoundary>

        {/* Left & Right Mechanics Switcher Arrows Flanking VisionBox (wrapper owns -translate-y-1/2 so click never jumps!) */}
        <div
          className={`absolute top-1/2 -translate-y-1/2 z-30 transition-opacity duration-300 ${
            compact ? 'left-1 sm:left-[calc(50%-min(42vw,275px))]' : 'left-2 sm:left-4'
          } ${isZoomingOrOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
        >
          <button
            type="button"
            onClick={() => stepMechanic(-1)}
            aria-label="Предыдущая интерактивная механика"
            className="btn-press flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white/90 backdrop-blur-xl transition-colors hover:border-[#BF56FF] hover:bg-[#BF56FF]/25 hover:text-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        </div>

        <div
          className={`absolute top-1/2 -translate-y-1/2 z-30 transition-opacity duration-300 ${
            compact ? 'right-1 sm:right-[calc(50%-min(42vw,275px))]' : 'right-2 sm:right-4'
          } ${isZoomingOrOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
        >
          <button
            type="button"
            onClick={() => stepMechanic(1)}
            aria-label="Следующая интерактивная механика"
            className="btn-press flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white/90 backdrop-blur-xl transition-colors hover:border-[#BF56FF] hover:bg-[#BF56FF]/25 hover:text-white"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Minimal Floating Controls Below Frameless Viewport: Row 1 = Интерактивная механика, Row 2 = Корпус */}
      <div
        ref={controlsRef}
        className={`flex flex-col transition-opacity duration-300 ${
          compact
            ? 'absolute left-0 right-0 gap-2 items-center z-40'
            : 'mt-3 gap-2.5'
        } ${isZoomingOrOpen ? '!opacity-0 !pointer-events-none' : ''}`}
      >
        {/* Top Row: Интерактивная механика (strict single-line on smartphones) */}
        <div
          ref={dropdownRef}
          className={`relative flex items-center ${
            compact ? 'justify-center' : 'justify-center lg:justify-start'
          } max-w-[96vw]`}
        >
          <button
            type="button"
            onClick={() => setDropdownOpen((v) => !v)}
            className="btn-press group flex max-w-full items-center gap-1.5 sm:gap-2 whitespace-nowrap rounded-full border border-white/20 bg-white/[0.06] px-2.5 sm:px-3.5 py-1.5 backdrop-blur-xl transition-all hover:border-[#BF56FF] hover:bg-[#BF56FF]/15"
            aria-expanded={dropdownOpen}
            aria-haspopup="listbox"
          >
            <span className="font-mono text-[8.5px] sm:text-[10px] uppercase tracking-[0.06em] sm:tracking-[0.14em] text-[#828282] group-hover:text-white transition-colors">
              Интерактивная механика:
            </span>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-white px-2 sm:px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-black">
              {activeMechanic.shortTitle}
            </span>
            <ChevronDown
              className={`h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-white/80 transition-transform duration-200 ${
                dropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {/* Scrollable Mechanics Dropdown Menu */}
          {dropdownOpen && (
            <div
              role="listbox"
              onWheel={(e) => e.stopPropagation()}
              onTouchMove={(e) => e.stopPropagation()}
              className="glass-dropdown absolute bottom-full mb-2 z-[600] w-[min(90vw,22rem)] max-h-56 overflow-y-auto rounded-2xl p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
            >
              {VISION_MECHANICS.map((item) => {
                const isActive = item.id === mechanicId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => selectMechanic(item.id, { immediate: true })}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors ${
                      isActive
                        ? 'bg-[#BF56FF]/25 border border-[#BF56FF]/45 text-white'
                        : 'text-[#F9F9F9]/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{item.title}</div>
                      <div className="text-[10px] text-[#828282] truncate">{item.subtitle}</div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider ${
                        item.fullscreen
                          ? 'bg-[#DDFF68] text-[#080245] font-bold'
                          : 'bg-white/10 text-[#828282]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Row: Корпус (compact single-line layout on smartphones) */}
        <div
          className={`flex flex-nowrap items-center whitespace-nowrap max-w-[96vw] overflow-x-auto ${
            compact ? 'justify-center' : 'justify-center lg:justify-start'
          } gap-1 sm:gap-2`}
        >
          <span className="shrink-0 font-mono text-[8.5px] sm:text-[10px] uppercase tracking-[0.06em] sm:tracking-[0.14em] text-[#828282] mr-0.5 sm:mr-1">
            Корпус:
          </span>
          {Object.entries(FINISH_PRESETS).map(([key, item]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFinish(key)}
              className={`btn-press shrink-0 whitespace-nowrap rounded-full px-2 sm:px-3 py-1 text-[10px] sm:text-[11px] font-medium transition-colors ${
                finish === key
                  ? 'border border-[#BF56FF] bg-[#BF56FF]/20 text-white'
                  : 'border border-white/15 bg-white/5 text-[#828282] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Fullscreen Portal for Interactive VisionBox Chamber Mechanics (renders after clicking «НАЧАТЬ» on the 3D VisionBox + zoom approach) */}
      {showInteractiveModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <ImmersiveMechanicModal
            mechanicId={mechanicId}
            autoStartAfterZoom={false}
            onSelectMechanic={(id) => selectMechanic(id)}
            onPrev={() => stepMechanic(-1)}
            onNext={() => stepMechanic(1)}
            onClose={() => selectMechanic('yandex-saves')}
          />,
          document.body
        )}
    </div>
  );
});

export default VisionBox3DStage;
