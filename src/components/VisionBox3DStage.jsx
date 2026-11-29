import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei';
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
    label: 'Обсидиан Мат',
    housing: {
      color: '#1E212B',
      metalness: 0.56,
      roughness: 0.3,
      clearcoat: 0.48,
      clearcoatRoughness: 0.24,
      envMapIntensity: 2.0,
    },
    grilleColor: '#171921',
    seal: { color: '#0C0D12', metalness: 0.1, roughness: 0.55, envMapIntensity: 0.5 },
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
    seal: { color: '#14161A', metalness: 0.12, roughness: 0.5, envMapIntensity: 0.5 },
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
    seal: { color: '#141518', metalness: 0.15, roughness: 0.45, envMapIntensity: 0.6 },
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
    seal: { color: '#181A1F', metalness: 0.08, roughness: 0.52, envMapIntensity: 0.5 },
    nickel: { color: '#9BA3AE', metalness: 0.88, roughness: 0.22, envMapIntensity: 2.0 },
  },
};

const OBJECT_PRESETS = [
  { id: 'sculpture', label: 'Скульптура 3D' },
  { id: 'crystal', label: 'Кристалл' },
  { id: 'gyro', label: 'Гироскоп' },
];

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

// Max bounding radius strictly <= 0.205m centered at Z = +0.07 so it stays >= 10cm ahead of Z = -0.239 back wall
function InnerFloatingObject({ mode = 'sculpture' }) {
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
    </group>
  );
}

function VisionBoxModel({ finish = 'obsidian', objectMode = 'sculpture', pointerStateRef }) {
  const [sourceScene, setSourceScene] = useState(() => cachedGltf);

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

  const clonedRoot = useMemo(() => {
    if (!sourceScene) return null;
    const root = sourceScene.clone(true);

    const housingMat = new THREE.MeshPhysicalMaterial(preset.housing);
    applyCursorGrazingRimShader(housingMat, cursorUniforms);

    // Matte anti-aliasing finish for fine perforated speaker/vent grilles so rotation never causes moire shimmer
    const grilleMat = new THREE.MeshStandardMaterial({
      color: preset.grilleColor,
      metalness: 0.12,
      roughness: 0.78,
      envMapIntensity: 0.25,
    });

    const whiteChamberMat = new THREE.MeshStandardMaterial({
      color: '#A8B0BE',
      emissive: '#000000',
      emissiveIntensity: 0,
      metalness: 0.0,
      roughness: 0.88,
      envMapIntensity: 0.08,
      side: THREE.DoubleSide,
    });
    const recessShadowMat = new THREE.MeshStandardMaterial({
      color: '#111318',
      metalness: 0.15,
      roughness: 0.72,
      envMapIntensity: 0.25,
    });
    const sealMat = new THREE.MeshStandardMaterial(preset.seal);
    const nickelMat = new THREE.MeshStandardMaterial(preset.nickel);
    const lensMat = new THREE.MeshStandardMaterial({
      color: '#110824',
      metalness: 0.78,
      roughness: 0.12,
      emissive: '#BF56FF',
      emissiveIntensity: 0.3,
    });

    root.traverse((child) => {
      if (child.isMesh) {
        const matName = child.material?.name || '';
        const objName = child.name || '';
        if (
          matName.includes('Anti-reflective front glazing') ||
          objName.includes('Optical cover glass')
        ) {
          child.visible = false;
          return;
        }

        child.castShadow = false;
        child.receiveShadow = true;

        // Assign matte grille material to micro-perforated grilles to eliminate moire shimmer while rotating
        if (objName.includes('perforated grille')) {
          child.material = grilleMat;
        } else if (matName.includes('Warm porcelain')) {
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
  }, [sourceScene, preset, cursorUniforms]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const ps = pointerStateRef.current;

    // Smooth cursor world target placed slightly behind & left/right of VisionBox (Z = -0.85)
    const targetX = THREE.MathUtils.clamp(ps.nx * 2.1, -2.0, 2.0);
    const targetY = THREE.MathUtils.clamp(ps.ny * 1.15, -0.9, 1.25);
    cursorTargetVec.set(targetX, targetY, -0.82);
    cursorUniforms.uCursorPos.value.lerp(cursorTargetVec, Math.min(1, dt * 8.0));

    // Fluid-like decay when cursor stops moving
    ps.energy = Math.max(0, ps.energy - dt * 0.65);
    cursorUniforms.uCursorGlow.value = THREE.MathUtils.lerp(
      cursorUniforms.uCursorGlow.value,
      ps.energy,
      Math.min(1, dt * 10.0)
    );

    // Smoothly cycle neon fluid color along palette
    const colorClock = state.clock.elapsedTime * 0.65;
    const cIdx = Math.floor(colorClock) % CURSOR_RIM_PALETTE.length;
    const cNext = (cIdx + 1) % CURSOR_RIM_PALETTE.length;
    const blend = colorClock - Math.floor(colorClock);
    cursorUniforms.uCursorColor.value
      .copy(CURSOR_RIM_PALETTE[cIdx])
      .lerp(CURSOR_RIM_PALETTE[cNext], blend);
  });

  return (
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

      {/* Volumetric 3D Object Centered Safely Inside Pearl Cyclorama */}
      <InnerFloatingObject mode={objectMode} />
    </group>
  );
}

/* Smooth Procedural 360° HalfFloat Equirectangular HDR Studio Map (wide band curves prevent high-frequency edge shimmer) */
function createStudioHDRTexture() {
  const width = 256;
  const height = 128;
  const data = new Uint16Array(width * height * 4);
  const toHalf = THREE.DataUtils.toHalfFloat;

  for (let y = 0; y < height; y++) {
    const v = y / (height - 1);
    const phi = (v - 0.5) * Math.PI;
    const cosPhi = Math.cos(phi);
    const sinPhi = Math.sin(phi);

    for (let x = 0; x < width; x++) {
      const u = x / width;
      const theta = (u - 0.5) * Math.PI * 2;

      let r = 0.04;
      let g = 0.044;
      let b = 0.062;

      if (sinPhi < 0) {
        const floorFactor = Math.pow(-sinPhi, 0.75);
        r += 0.09 * floorFactor;
        g += 0.11 * floorFactor;
        b += 0.16 * floorFactor;
      }

      // Wide smooth horizon wave (soft gallery ribbon without narrow aliasing spikes)
      const horizonWave = 0.06 + 0.14 * Math.sin(theta * 2.0 + 0.6);
      const distHorizon = Math.abs(phi - horizonWave);
      const bandHorizon = Math.exp(-(distHorizon * distHorizon) / 0.022);
      const louverMod = 0.4 + 0.6 * Math.pow(Math.max(Math.sin(theta * 3.0 + phi * 1.5), 0), 1.6);
      r += bandHorizon * louverMod * 2.2;
      g += bandHorizon * louverMod * 2.4;
      b += bandHorizon * louverMod * 3.0;

      // Soft sweeping gallery skylight curve
      const diagPhase = Math.sin(theta * 2.0 + phi * 3.0);
      if (sinPhi > 0.05 && diagPhase > 0.45) {
        const rib = Math.pow((diagPhase - 0.45) / 0.55, 2.0) * Math.pow(cosPhi, 0.5);
        r += rib * 3.4;
        g += rib * 3.6;
        b += rib * 4.2;
      }

      // Broadened soft studio specular arcs (smooth highlights during motion — zero moire sparkle)
      const blade1 = Math.exp(-Math.pow(theta - 1.15, 2) / 0.048) * cosPhi;
      const blade2 = Math.exp(-Math.pow(theta + 1.25, 2) / 0.052) * cosPhi;
      const bladeRear = Math.exp(-Math.pow(Math.abs(theta) - 2.55, 2) / 0.058) * cosPhi;
      r += blade1 * 4.6 + blade2 * 3.2 + bladeRear * 3.0;
      g += blade1 * 4.8 + blade2 * 3.4 + bladeRear * 3.2;
      b += blade1 * 5.2 + blade2 * 4.2 + bladeRear * 4.3;

      const violetRim =
        Math.exp(-Math.pow(theta + 2.05, 2) / 0.18) * Math.exp(-Math.pow(phi + 0.12, 2) / 0.1);
      const cobaltRim =
        Math.exp(-Math.pow(theta - 2.15, 2) / 0.2) * Math.exp(-Math.pow(phi - 0.18, 2) / 0.1);
      r += violetRim * 2.2 + cobaltRim * 0.45;
      g += violetRim * 0.35 + cobaltRim * 0.95;
      b += violetRim * 2.7 + cobaltRim * 3.2;

      const idx = (y * width + x) * 4;
      data[idx] = toHalf(Math.min(r, 12.0));
      data[idx + 1] = toHalf(Math.min(g, 12.0));
      data[idx + 2] = toHalf(Math.min(b, 12.0));
      data[idx + 3] = toHalf(1.0);
    }
  }

  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function ArchitecturalHDRStudio() {
  const hdrTex = useMemo(() => createStudioHDRTexture(), []);
  useEffect(() => () => hdrTex.dispose(), [hdrTex]);
  return <Environment map={hdrTex} />;
}

export default function VisionBox3DStage() {
  const [finish, setFinish] = useState('obsidian');
  const [objectMode, setObjectMode] = useState('sculpture');
  const stageRef = useRef(null);
  const pointerStateRef = useRef({ nx: -0.75, ny: 0.15, energy: 0.0 });

  const isMobile =
    typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  // Track mouse & mobile touch across window to feed grazing cursor reflections when pointer lights up fluid nearby
  useEffect(() => {
    const updateFromClient = (clientX, clientY) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const nx = (clientX - cx) / Math.max(rect.width * 0.5, 1);
      const ny = -(clientY - cy) / Math.max(rect.height * 0.5, 1);
      // Respond whenever pointer is in or near the VisionBox half of the screen
      if (Math.abs(nx) < 1.8 && Math.abs(ny) < 1.5) {
        pointerStateRef.current.nx = THREE.MathUtils.clamp(nx, -1.2, 1.2);
        pointerStateRef.current.ny = THREE.MathUtils.clamp(ny, -1.0, 1.0);
        pointerStateRef.current.energy = 1.0;
      }
    };

    const onMouseMove = (e) => updateFromClient(e.clientX, e.clientY);
    const onTouchMove = (e) => {
      const t = e.touches?.[0];
      if (t) updateFromClient(t.clientX, t.clientY);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchstart', onTouchMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchstart', onTouchMove);
    };
  }, []);

  return (
    <div ref={stageRef} className="relative flex flex-col">
      {/* Frameless Open-Space 3D Viewport (full monolith in view, rotate enabled, zoom disabled) */}
      <div className="relative h-[520px] sm:h-[600px] lg:h-[640px] w-full">
        <WebGLErrorBoundary>
          <Canvas
            shadows="percentage"
            dpr={isMobile ? [1, 1.5] : [1, 2]}
            camera={{ position: [0.68, 0.18, 4.15], fov: 36 }}
            gl={{
              alpha: true,
              antialias: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 0.94,
            }}
          >
            <ambientLight intensity={0.18} color="#DCE2EE" />
            <hemisphereLight args={['#E0E6F2', '#444B5A', 0.24]} />

            {/* Studio Key Light (1024 shadow map for fast 60fps on iPhone 12) */}
            <directionalLight
              position={[1.45, 2.15, 4.4]}
              intensity={1.72}
              color="#FFFDFB"
              castShadow
              shadow-mapSize={[1024, 1024]}
              shadow-camera-near={0.5}
              shadow-camera-far={12}
              shadow-camera-left={-1.0}
              shadow-camera-right={1.0}
              shadow-camera-top={1.5}
              shadow-camera-bottom={-1.5}
              shadow-bias={-0.0004}
              shadow-normalBias={0.012}
              shadow-radius={2}
            />

            {/* Side/Rear Sculptural Rim Lights (Z <= 0.1) */}
            <directionalLight position={[-4.8, 1.8, 0.1]} intensity={1.15} color="#E6EEFF" />
            <directionalLight position={[-3.2, 3.0, -4.6]} intensity={1.45} color="#FFFFFF" />
            <directionalLight position={[3.6, 1.5, -4.4]} intensity={1.25} color="#EBD6FF" />

            <ArchitecturalHDRStudio />

            <Suspense fallback={null}>
              <VisionBoxModel
                finish={finish}
                objectMode={objectMode}
                pointerStateRef={pointerStateRef}
              />
            </Suspense>

            {/* Baked once (frames=1) for zero per-frame GPU cost on mobile */}
            <ContactShadows
              frames={1}
              resolution={256}
              position={[0, -1.11, 0]}
              opacity={0.45}
              scale={5.2}
              blur={2.4}
              far={2.2}
              color="#000000"
            />

            <OrbitControls
              target={[0, 0, 0]}
              enablePan={false}
              enableZoom={false}
              enableRotate={true}
              enableDamping={true}
              dampingFactor={0.055}
              minPolarAngle={Math.PI / 3.4}
              maxPolarAngle={Math.PI / 1.75}
              autoRotate
              autoRotateSpeed={0.85}
            />
          </Canvas>
        </WebGLErrorBoundary>
      </div>

      {/* Minimal Floating Controls Below Frameless Viewport */}
      <div className="mt-3 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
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

        <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#828282] mr-1">
            3D-объект:
          </span>
          {OBJECT_PRESETS.map((obj) => (
            <button
              key={obj.id}
              type="button"
              onClick={() => setObjectMode(obj.id)}
              className={`btn-press rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                objectMode === obj.id
                  ? 'border border-white bg-white text-black'
                  : 'border border-white/15 bg-white/5 text-[#828282] hover:text-white'
              }`}
            >
              {obj.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
