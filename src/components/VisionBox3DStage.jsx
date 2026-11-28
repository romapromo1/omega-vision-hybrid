import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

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
        <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl border border-white/15 bg-[#0D0D12] p-6 text-center">
          <img
            src={this.props.fallbackImage || './media/visionbox-black-monolith.jpg'}
            alt="VisionBox 86 4K"
            className="h-56 w-auto rounded-lg object-contain opacity-90"
          />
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

function useSafeTexture(url) {
  const [texture, setTexture] = useState(null);
  useEffect(() => {
    if (!url) return undefined;
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (loaded) => {
        if (!active) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.minFilter = THREE.LinearFilter;
        loaded.magFilter = THREE.LinearFilter;
        loaded.generateMipmaps = false;
        loaded.needsUpdate = true;
        setTexture((prev) => {
          if (prev) prev.dispose();
          return loaded;
        });
      },
      undefined,
      () => {
        if (active) setTexture(null);
      }
    );
    return () => {
      active = false;
    };
  }, [url]);
  return texture;
}

const FINISH_PRESETS = {
  obsidian: {
    label: 'Обсидиан Мат',
    housing: { color: '#141519', metalness: 0.42, roughness: 0.26 },
    chamber: { color: '#0A0B10', metalness: 0.14, roughness: 0.5 },
    seal: { color: '#060708', metalness: 0.1, roughness: 0.4 },
    nickel: { color: '#BF56FF', metalness: 0.85, roughness: 0.22 },
  },
  titanium: {
    label: 'Титан',
    housing: { color: '#8B9098', metalness: 0.82, roughness: 0.24 },
    chamber: { color: '#1A1D22', metalness: 0.25, roughness: 0.45 },
    seal: { color: '#111215', metalness: 0.1, roughness: 0.38 },
    nickel: { color: '#D0D7E0', metalness: 0.92, roughness: 0.18 },
  },
  chrome: {
    label: 'Хром',
    housing: { color: '#D8DDE4', metalness: 0.95, roughness: 0.08 },
    chamber: { color: '#F5F7FA', metalness: 0.1, roughness: 0.35 },
    seal: { color: '#121316', metalness: 0.15, roughness: 0.35 },
    nickel: { color: '#FFFFFF', metalness: 0.98, roughness: 0.1 },
  },
  porcelain: {
    label: 'Белый сатин',
    housing: { color: '#EAE7E0', metalness: 0.12, roughness: 0.3 },
    chamber: { color: '#F4F6FA', metalness: 0.04, roughness: 0.42 },
    seal: { color: '#141619', metalness: 0.05, roughness: 0.42 },
    nickel: { color: '#8C959E', metalness: 0.88, roughness: 0.24 },
  },
};

function VisionBoxModel({ finish = 'obsidian', screenPhoto = './media/projects/visionbox-showroom-hero.jpg' }) {
  const [sourceScene, setSourceScene] = useState(() => cachedGltf);
  const photoTex = useSafeTexture(screenPhoto);
  const screenMatRef = useRef(null);
  const groupRef = useRef(null);
  const holoRef = useRef(null);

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

  useEffect(() => {
    if (screenMatRef.current) screenMatRef.current.needsUpdate = true;
  }, [photoTex]);

  const preset = FINISH_PRESETS[finish] || FINISH_PRESETS.obsidian;

  const clonedRoot = useMemo(() => {
    if (!sourceScene) return null;
    const root = sourceScene.clone(true);

    const housingMat = new THREE.MeshStandardMaterial(preset.housing);
    const chamberMat = new THREE.MeshStandardMaterial(preset.chamber);
    const sealMat = new THREE.MeshStandardMaterial(preset.seal);
    const nickelMat = new THREE.MeshStandardMaterial(preset.nickel);
    const recessMat = new THREE.MeshStandardMaterial({ color: '#050608', metalness: 0.1, roughness: 0.6 });
    const lensMat = new THREE.MeshStandardMaterial({
      color: '#110824',
      metalness: 0.75,
      roughness: 0.1,
      emissive: '#BF56FF',
      emissiveIntensity: 0.35,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#F4F9FF',
      transparent: true,
      opacity: 0.14,
      roughness: 0.04,
      metalness: 0.08,
      reflectivity: 0.9,
      depthWrite: false,
    });

    root.traverse((child) => {
      if (child.isMesh) {
        const name = child.material?.name || '';
        if (name.includes('Warm porcelain')) child.material = housingMat;
        else if (name.includes('Cool satin light chamber')) child.material = chamberMat;
        else if (name.includes('Graphite elastomer')) child.material = sealMat;
        else if (name.includes('Brushed nickel')) child.material = nickelMat;
        else if (name.includes('Coated optical glass')) child.material = lensMat;
        else if (name.includes('Anti-reflective front glazing')) {
          child.material = glassMat;
          child.renderOrder = 10;
        } else {
          child.material = recessMat;
        }
      }
    });
    return root;
  }, [sourceScene, preset]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.08);
    if (holoRef.current) {
      holoRef.current.rotation.y += dt * 0.7;
      holoRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 1.1) * 0.2;
    }
  });

  return (
    <group ref={groupRef} position={[0, -1.08, 0]} scale={1.12}>
      {clonedRoot ? (
        <primitive object={clonedRoot} />
      ) : (
        <mesh position={[0, 1.1, 0]}>
          <boxGeometry args={[1.28, 2.2, 0.56]} />
          <meshStandardMaterial color={preset.housing.color} metalness={0.5} roughness={0.28} />
        </mesh>
      )}

      {/* Active 86" 9:16 Screen Plane */}
      <mesh position={[0, 1.13, 0.06]}>
        <planeGeometry args={[1.07, 1.9]} />
        <meshBasicMaterial
          ref={screenMatRef}
          key={photoTex ? 'tex' : 'blank'}
          map={photoTex || null}
          color={photoTex ? '#ffffff' : '#181424'}
          toneMapped={false}
        />
      </mesh>

      {/* Volumetric Holographic Torus Inside Chamber */}
      <mesh ref={holoRef} position={[0, 1.13, 0.19]}>
        <torusKnotGeometry args={[0.21, 0.055, 96, 16]} />
        <meshStandardMaterial
          color="#BF56FF"
          emissive="#E300C6"
          emissiveIntensity={0.45}
          metalness={0.8}
          roughness={0.18}
          wireframe
        />
      </mesh>
    </group>
  );
}

const SCREEN_SAMPLES = [
  { label: 'Шоурум 3D', url: './media/projects/visionbox-showroom-hero.jpg' },
  { label: 'BMW Конфигуратор', url: './media/visionbox-auto-configurator.jpg' },
  { label: 'AI-Аватар «Лия»', url: './media/event-ai-ambassador.jpg' },
  { label: 'Падел-индор', url: './media/padel-seligerskaya-megafon.jpg' },
];

export default function VisionBox3DStage() {
  const [finish, setFinish] = useState('obsidian');
  const [screenIdx, setScreenIdx] = useState(0);

  return (
    <div className="glass-panel relative flex flex-col overflow-hidden rounded-[1.5rem] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#BF56FF]">
            ИНТЕРАКТИВНЫЙ 3D-СТЕНД · GLB
          </span>
          <div className="text-sm font-semibold text-white">VisionBox 86″ 4K (вращайте мышью)</div>
        </div>
        <span className="rounded-full border border-white/15 bg-black/50 px-3 py-1 font-mono text-[10px] text-[#828282]">
          2,20 × 1,31 × 0,60 м
        </span>
      </div>

      <div className="relative h-[420px] sm:h-[480px] w-full">
        <WebGLErrorBoundary fallbackImage={SCREEN_SAMPLES[screenIdx].url}>
          <Canvas
            dpr={[1, 2]}
            camera={{ position: [0.35, 0.25, 3.3], fov: 38 }}
            gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
          >
            <ambientLight intensity={0.7} />
            <directionalLight position={[4, 6, 4]} intensity={2.2} color="#ffffff" />
            <pointLight position={[-3, 2, 3]} intensity={2.4} color="#E300C6" />
            <pointLight position={[3, -1, 2]} intensity={2.2} color="#2400FF" />
            <Environment resolution={256}>
              <group rotation={[-Math.PI / 4, -0.3, 0]}>
                <Lightformer form="rect" intensity={2.4} position={[0, 5, -6]} scale={[10, 4, 1]} color="#FFFFFF" />
                <Lightformer form="rect" intensity={1.8} position={[-6, 2, 3]} rotation={[0, Math.PI / 2, 0]} scale={[8, 4, 1]} color="#E300C6" />
                <Lightformer form="rect" intensity={1.8} position={[6, 1, 2]} rotation={[0, -Math.PI / 2, 0]} scale={[8, 4, 1]} color="#2400FF" />
              </group>
            </Environment>
            <Suspense fallback={null}>
              <VisionBoxModel finish={finish} screenPhoto={SCREEN_SAMPLES[screenIdx].url} />
            </Suspense>
            <OrbitControls
              enablePan={false}
              enableZoom={false}
              minPolarAngle={Math.PI / 3}
              maxPolarAngle={Math.PI / 1.8}
              autoRotate
              autoRotateSpeed={0.9}
            />
          </Canvas>
        </WebGLErrorBoundary>
      </div>

      {/* Controls: Finish & Screen Content */}
      <div className="mt-2 flex flex-col gap-3 border-t border-white/10 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#828282] mr-1">
            Корпус:
          </span>
          {Object.entries(FINISH_PRESETS).map(([key, item]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFinish(key)}
              className={`btn-press rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                finish === key
                  ? 'border border-[#BF56FF] bg-[#BF56FF]/20 text-white'
                  : 'border border-white/15 bg-white/5 text-[#828282] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#828282] mr-1">
            Контент:
          </span>
          {SCREEN_SAMPLES.map((s, idx) => (
            <button
              key={s.label}
              type="button"
              onClick={() => setScreenIdx(idx)}
              className={`btn-press rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                screenIdx === idx
                  ? 'border border-white bg-white text-black'
                  : 'border border-white/15 bg-white/5 text-[#828282] hover:text-white'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
