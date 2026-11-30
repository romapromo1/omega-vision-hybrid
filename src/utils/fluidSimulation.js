/*
 * Interactive WebGL Navier-Stokes Fluid Simulation
 * Adapted from Pavel Dobryakov (MIT License) with clean React lifecycle,
 * window-level pointer tracking (works seamlessly beneath UI layers), and
 * Omega Vision neon-magenta / electric-blue palette cycling.
 */

export function initFluidSimulation(host, options = {}) {
  if (!host) return () => {};

  const isMobileViewport =
    typeof window !== 'undefined' &&
    (window.innerWidth < 768 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent));

  const config = {
    SIM_RESOLUTION: isMobileViewport ? 64 : 128,
    DYE_RESOLUTION: isMobileViewport ? 256 : 512,
    DENSITY_DISSIPATION: 1.35,
    VELOCITY_DISSIPATION: 0.22,
    PRESSURE: 0.08,
    PRESSURE_ITERATIONS: isMobileViewport ? 10 : 24,
    CURL: 6,
    SPLAT_RADIUS: isMobileViewport ? 0.18 : 0.14,
    SPLAT_FORCE: 1600,
    SHADING: true,
    COLORFUL: true,
    COLOR_UPDATE_SPEED: 10,
    PAUSED: false,
    BACK_COLOR: { r: 0, g: 0, b: 0 },
    TRANSPARENT: false,
    BLOOM: true,
    BLOOM_ITERATIONS: isMobileViewport ? 3 : 5,
    BLOOM_RESOLUTION: isMobileViewport ? 48 : 64,
    BLOOM_INTENSITY: 0.55,
    BLOOM_THRESHOLD: 0.65,
    BLOOM_SOFT_KNEE: 0.6,
    SUNRAYS: !isMobileViewport,
    SUNRAYS_RESOLUTION: 64,
    SUNRAYS_WEIGHT: 0.08,
  };

  function PointerPrototype() {
    this.id = -1;
    this.texcoordX = 0;
    this.texcoordY = 0;
    this.prevTexcoordX = 0;
    this.prevTexcoordY = 0;
    this.deltaX = 0;
    this.deltaY = 0;
    this.down = true;
    this.moved = false;
    this.color = [0.22, 0.04, 0.35];
  }

  // Saturated localized trail matching (#4f05ff, #f84cff, #ff8ff0, #8fbeff) without flooding dark background
  const TRAIL_PALETTE = [
    { hex: '#4f05ff', gain: 0.23 },
    { hex: '#f51cff', gain: 0.19 },
    { hex: '#ff38e6', gain: 0.17 },
    { hex: '#2e88ff', gain: 0.20 },
  ];
  let paletteIndex = 0;

  function hexToFluidColor(hex, gain) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    return { r: r * gain, g: g * gain, b: b * gain };
  }

  function generateColor() {
    const idx = paletteIndex % TRAIL_PALETTE.length;
    const entry = TRAIL_PALETTE[idx];
    paletteIndex = (paletteIndex + 1) % TRAIL_PALETTE.length;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('ov-fluid-color', { detail: { index: idx, hex: entry.hex } })
      );
    }
    return hexToFluidColor(entry.hex, entry.gain);
  }

  if (options.force2D) {
    return start2DFallback(host, TRAIL_PALETTE, generateColor);
  }

  function createFreshCanvas() {
    host.innerHTML = '';
    const c = document.createElement('canvas');
    c.className = 'block w-full h-full';
    host.appendChild(c);
    return c;
  }

  let globalColor = generateColor();
  const pointers = [new PointerPrototype()];
  const splatStack = [2];

  const params = { alpha: true, depth: false, stencil: false, antialias: false, preserveDrawingBuffer: false };

  function supportRenderTextureFormat(ctx, internalFormat, format, type) {
    const texture = ctx.createTexture();
    ctx.bindTexture(ctx.TEXTURE_2D, texture);
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MIN_FILTER, ctx.NEAREST);
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MAG_FILTER, ctx.NEAREST);
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_S, ctx.CLAMP_TO_EDGE);
    ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_T, ctx.CLAMP_TO_EDGE);
    ctx.texImage2D(ctx.TEXTURE_2D, 0, internalFormat, 4, 4, 0, format, type, null);
    const fbo = ctx.createFramebuffer();
    ctx.bindFramebuffer(ctx.FRAMEBUFFER, fbo);
    ctx.framebufferTexture2D(ctx.FRAMEBUFFER, ctx.COLOR_ATTACHMENT0, ctx.TEXTURE_2D, texture, 0);
    const status = ctx.checkFramebufferStatus(ctx.FRAMEBUFFER);
    ctx.deleteFramebuffer(fbo);
    ctx.deleteTexture(texture);
    return status === ctx.FRAMEBUFFER_COMPLETE;
  }

  function getSupportedFormat(ctx, internalFormat, format, type) {
    if (!supportRenderTextureFormat(ctx, internalFormat, format, type)) {
      if (internalFormat === ctx.R16F) return getSupportedFormat(ctx, ctx.RG16F, ctx.RG, type);
      if (internalFormat === ctx.RG16F) return getSupportedFormat(ctx, ctx.RGBA16F, ctx.RGBA, type);
      return null;
    }
    return { internalFormat, format };
  }

  function initWebGLContext() {
    // 1. Try WebGL2 first
    let c = createFreshCanvas();
    let ctx = c.getContext('webgl2', params);
    if (ctx) {
      ctx.getExtension('EXT_color_buffer_float');
      ctx.getExtension('EXT_color_buffer_half_float');
      const linear =
        ctx.getExtension('OES_texture_float_linear') ||
        ctx.getExtension('OES_texture_half_float_linear');
      const fRGBA = getSupportedFormat(ctx, ctx.RGBA16F, ctx.RGBA, ctx.HALF_FLOAT);
      const fRG = getSupportedFormat(ctx, ctx.RG16F, ctx.RG, ctx.HALF_FLOAT);
      const fR = getSupportedFormat(ctx, ctx.R16F, ctx.RED, ctx.HALF_FLOAT);
      if (fRGBA && fRG && fR) {
        return {
          canvas: c,
          gl: ctx,
          ext: {
            formatRGBA: fRGBA,
            formatRG: fRG,
            formatR: fR,
            halfFloatTexType: ctx.HALF_FLOAT,
            supportLinearFiltering: !!linear,
          },
        };
      }
    }

    // 2. Fallback to WebGL1 with OES_texture_half_float (works on older mobile GPUs)
    c = createFreshCanvas();
    ctx = c.getContext('webgl', params) || c.getContext('experimental-webgl', params);
    if (ctx) {
      const hf = ctx.getExtension('OES_texture_half_float');
      const linear = ctx.getExtension('OES_texture_half_float_linear');
      if (hf) {
        const fRGBA = getSupportedFormat(ctx, ctx.RGBA, ctx.RGBA, hf.HALF_FLOAT_OES);
        if (fRGBA) {
          return {
            canvas: c,
            gl: ctx,
            ext: {
              formatRGBA: fRGBA,
              formatRG: fRGBA,
              formatR: fRGBA,
              halfFloatTexType: hf.HALF_FLOAT_OES,
              supportLinearFiltering: !!linear,
            },
          };
        }
      }
    }

    return null;
  }

  const webglSetup = initWebGLContext();
  if (!webglSetup) {
    return start2DFallback(host, TRAIL_PALETTE, generateColor);
  }

  try {
    return startWebGLFluid(webglSetup, host, config, pointers, splatStack, TRAIL_PALETTE, generateColor, globalColor);
  } catch {
    return start2DFallback(host, TRAIL_PALETTE, generateColor);
  }
}

function startWebGLFluid(webglSetup, host, config, pointers, splatStack, TRAIL_PALETTE, generateColor, initialColor) {
  let globalColor = initialColor;
  const { canvas, gl, ext } = webglSetup;
  gl.clearColor(0.0, 0.0, 0.0, 1.0);
  if (!ext.supportLinearFiltering) {
    config.DYE_RESOLUTION = 256;
    config.SHADING = false;
  }

  function hashCode(s) {
    if (!s.length) return 0;
    let hash = 0;
    for (let i = 0; i < s.length; i++) {
      hash = (hash << 5) - hash + s.charCodeAt(i);
      hash |= 0;
    }
    return hash;
  }

  function compileShader(type, source, keywords) {
    if (keywords && keywords.length) {
      source = keywords.map((k) => `#define ${k}\n`).join('') + source;
    }
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) || 'Shader compile error');
    }
    return shader;
  }

  function createProgram(vertexShader, fragmentShader) {
    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) || 'Program link error');
    }
    return program;
  }

  function getUniforms(program) {
    const uniforms = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const name = gl.getActiveUniform(program, i).name;
      uniforms[name] = gl.getUniformLocation(program, name);
    }
    return uniforms;
  }

  class Program {
    constructor(vs, fs) {
      this.program = createProgram(vs, fs);
      this.uniforms = getUniforms(this.program);
    }
    bind() {
      gl.useProgram(this.program);
    }
  }

  class Material {
    constructor(vs, fsSource) {
      this.vertexShader = vs;
      this.fragmentShaderSource = fsSource;
      this.programs = {};
      this.activeProgram = null;
      this.uniforms = {};
    }
    setKeywords(keywords) {
      let hash = 0;
      for (let i = 0; i < keywords.length; i++) hash += hashCode(keywords[i]);
      let program = this.programs[hash];
      if (!program) {
        const fs = compileShader(gl.FRAGMENT_SHADER, this.fragmentShaderSource, keywords);
        program = createProgram(this.vertexShader, fs);
        this.programs[hash] = program;
      }
      if (program === this.activeProgram) return;
      this.uniforms = getUniforms(program);
      this.activeProgram = program;
    }
    bind() {
      gl.useProgram(this.activeProgram);
    }
  }

  const baseVertexShader = compileShader(gl.VERTEX_SHADER, `
    precision highp float;
    attribute vec2 aPosition;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform vec2 texelSize;
    void main () {
      vUv = aPosition * 0.5 + 0.5;
      vL = vUv - vec2(texelSize.x, 0.0);
      vR = vUv + vec2(texelSize.x, 0.0);
      vT = vUv + vec2(0.0, texelSize.y);
      vB = vUv - vec2(0.0, texelSize.y);
      gl_Position = vec4(aPosition, 0.0, 1.0);
    }
  `);

  const blurVertexShader = compileShader(gl.VERTEX_SHADER, `
    precision highp float;
    attribute vec2 aPosition;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    uniform vec2 texelSize;
    void main () {
      vUv = aPosition * 0.5 + 0.5;
      float offset = 1.33333333;
      vL = vUv - texelSize * offset;
      vR = vUv + texelSize * offset;
      gl_Position = vec4(aPosition, 0.0, 1.0);
    }
  `);

  const blurShader = compileShader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    precision mediump sampler2D;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    uniform sampler2D uTexture;
    void main () {
      vec4 sum = texture2D(uTexture, vUv) * 0.29411764;
      sum += texture2D(uTexture, vL) * 0.35294117;
      sum += texture2D(uTexture, vR) * 0.35294117;
      gl_FragColor = sum;
    }
  `);

  const copyShader = compileShader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    uniform sampler2D uTexture;
    void main () { gl_FragColor = texture2D(uTexture, vUv); }
  `);

  const clearShader = compileShader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    uniform sampler2D uTexture;
    uniform float value;
    void main () { gl_FragColor = value * texture2D(uTexture, vUv); }
  `);

  const colorShader = compileShader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    uniform vec4 color;
    void main () { gl_FragColor = color; }
  `);

  const displayShaderSource = `
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uTexture;
    uniform sampler2D uBloom;
    uniform sampler2D uSunrays;
    uniform vec2 texelSize;
    vec3 linearToGamma (vec3 color) {
      color = max(color, vec3(0));
      return max(1.055 * pow(color, vec3(0.416666667)) - 0.055, vec3(0));
    }
    void main () {
      vec3 c = texture2D(uTexture, vUv).rgb;
    #ifdef SHADING
      vec3 lc = texture2D(uTexture, vL).rgb;
      vec3 rc = texture2D(uTexture, vR).rgb;
      vec3 tc = texture2D(uTexture, vT).rgb;
      vec3 bc = texture2D(uTexture, vB).rgb;
      float dx = length(rc) - length(lc);
      float dy = length(tc) - length(bc);
      vec3 n = normalize(vec3(dx, dy, length(texelSize)));
      vec3 l = vec3(0.0, 0.0, 1.0);
      float diffuse = clamp(dot(n, l) + 0.7, 0.7, 1.0);
      c *= diffuse;
    #endif
    #ifdef BLOOM
      vec3 bloom = texture2D(uBloom, vUv).rgb;
    #endif
    #ifdef SUNRAYS
      float sunrays = texture2D(uSunrays, vUv).r;
      c *= sunrays;
    #ifdef BLOOM
      bloom *= sunrays;
    #endif
    #endif
    #ifdef BLOOM
      bloom = linearToGamma(bloom);
      c += bloom;
    #endif
      float a = max(c.r, max(c.g, c.b));
      gl_FragColor = vec4(c, a);
    }
  `;

  const bloomPrefilterShader = compileShader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    precision mediump sampler2D;
    varying vec2 vUv;
    uniform sampler2D uTexture;
    uniform vec3 curve;
    uniform float threshold;
    void main () {
      vec3 c = texture2D(uTexture, vUv).rgb;
      float br = max(c.r, max(c.g, c.b));
      float rq = clamp(br - curve.x, 0.0, curve.y);
      rq = curve.z * rq * rq;
      c *= max(rq, br - threshold) / max(br, 0.0001);
      gl_FragColor = vec4(c, 0.0);
    }
  `);

  const bloomBlurShader = compileShader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    precision mediump sampler2D;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uTexture;
    void main () {
      vec4 sum = vec4(0.0);
      sum += texture2D(uTexture, vL);
      sum += texture2D(uTexture, vR);
      sum += texture2D(uTexture, vT);
      sum += texture2D(uTexture, vB);
      gl_FragColor = sum * 0.25;
    }
  `);

  const bloomFinalShader = compileShader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    precision mediump sampler2D;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uTexture;
    uniform float intensity;
    void main () {
      vec4 sum = vec4(0.0);
      sum += texture2D(uTexture, vL);
      sum += texture2D(uTexture, vR);
      sum += texture2D(uTexture, vT);
      sum += texture2D(uTexture, vB);
      gl_FragColor = sum * 0.25 * intensity;
    }
  `);

  const sunraysMaskShader = compileShader(gl.FRAGMENT_SHADER, `
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uTexture;
    void main () {
      vec4 c = texture2D(uTexture, vUv);
      float br = max(c.r, max(c.g, c.b));
      c.a = 1.0 - min(max(br * 20.0, 0.0), 0.8);
      gl_FragColor = c;
    }
  `);

  const sunraysShader = compileShader(gl.FRAGMENT_SHADER, `
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uTexture;
    uniform float weight;
    #define ITERATIONS 12
    void main () {
      float Density = 0.3;
      float Decay = 0.95;
      float Exposure = 0.7;
      vec2 coord = vUv;
      vec2 dir = (vUv - 0.5) * (1.0 / float(ITERATIONS) * Density);
      float illuminationDecay = 1.0;
      float color = texture2D(uTexture, vUv).a;
      for (int i = 0; i < ITERATIONS; i++) {
        coord -= dir;
        float col = texture2D(uTexture, coord).a;
        color += col * illuminationDecay * weight;
        illuminationDecay *= Decay;
      }
      gl_FragColor = vec4(color * Exposure, 0.0, 0.0, 1.0);
    }
  `);

  const splatShader = compileShader(gl.FRAGMENT_SHADER, `
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uTarget;
    uniform float aspectRatio;
    uniform vec3 color;
    uniform vec2 point;
    uniform float radius;
    void main () {
      vec2 p = vUv - point.xy;
      p.x *= aspectRatio;
      vec3 splat = exp(-dot(p, p) / radius) * color;
      vec3 base = texture2D(uTarget, vUv).xyz;
      gl_FragColor = vec4(base + splat, 1.0);
    }
  `);

  const advectionShader = compileShader(
    gl.FRAGMENT_SHADER,
    `
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uVelocity;
    uniform sampler2D uSource;
    uniform vec2 texelSize;
    uniform vec2 dyeTexelSize;
    uniform float dt;
    uniform float dissipation;
    vec4 bilerp (sampler2D sam, vec2 uv, vec2 tsize) {
      vec2 st = uv / tsize - 0.5;
      vec2 iuv = floor(st);
      vec2 fuv = fract(st);
      vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
      vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
      vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
      vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);
      return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
    }
    void main () {
    #ifdef MANUAL_FILTERING
      vec2 coord = vUv - dt * bilerp(uVelocity, vUv, texelSize).xy * texelSize;
      vec4 result = bilerp(uSource, coord, dyeTexelSize);
    #else
      vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
      vec4 result = texture2D(uSource, coord);
    #endif
      float decay = 1.0 + dissipation * dt;
      gl_FragColor = result / decay;
    }
    `,
    ext.supportLinearFiltering ? null : ['MANUAL_FILTERING']
  );

  const divergenceShader = compileShader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uVelocity;
    void main () {
      float L = texture2D(uVelocity, vL).x;
      float R = texture2D(uVelocity, vR).x;
      float T = texture2D(uVelocity, vT).y;
      float B = texture2D(uVelocity, vB).y;
      vec2 C = texture2D(uVelocity, vUv).xy;
      if (vL.x < 0.0) L = -C.x;
      if (vR.x > 1.0) R = -C.x;
      if (vT.y > 1.0) T = -C.y;
      if (vB.y < 0.0) B = -C.y;
      float div = 0.5 * (R - L + T - B);
      gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
    }
  `);

  const curlShader = compileShader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uVelocity;
    void main () {
      float L = texture2D(uVelocity, vL).y;
      float R = texture2D(uVelocity, vR).y;
      float T = texture2D(uVelocity, vT).x;
      float B = texture2D(uVelocity, vB).x;
      gl_FragColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
    }
  `);

  const vorticityShader = compileShader(gl.FRAGMENT_SHADER, `
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uVelocity;
    uniform sampler2D uCurl;
    uniform float curl;
    uniform float dt;
    void main () {
      float L = texture2D(uCurl, vL).x;
      float R = texture2D(uCurl, vR).x;
      float T = texture2D(uCurl, vT).x;
      float B = texture2D(uCurl, vB).x;
      float C = texture2D(uCurl, vUv).x;
      vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
      force /= length(force) + 0.0001;
      force *= curl * C;
      force.y *= -1.0;
      vec2 vel = texture2D(uVelocity, vUv).xy;
      gl_FragColor = vec4(vel + force * dt, 0.0, 1.0);
    }
  `);

  const pressureShader = compileShader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uPressure;
    uniform sampler2D uDivergence;
    void main () {
      float L = texture2D(uPressure, vL).x;
      float R = texture2D(uPressure, vR).x;
      float T = texture2D(uPressure, vT).x;
      float B = texture2D(uPressure, vB).x;
      float divergence = texture2D(uDivergence, vUv).x;
      float pressure = (L + R + B + T - divergence) * 0.25;
      gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
    }
  `);

  const gradientSubtractShader = compileShader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uPressure;
    uniform sampler2D uVelocity;
    void main () {
      float L = texture2D(uPressure, vL).x;
      float R = texture2D(uPressure, vR).x;
      float T = texture2D(uPressure, vT).x;
      float B = texture2D(uPressure, vB).x;
      vec2 velocity = texture2D(uVelocity, vUv).xy;
      velocity.xy -= vec2(R - L, T - B);
      gl_FragColor = vec4(velocity, 0.0, 1.0);
    }
  `);

  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);
  const ebo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(0);

  function blit(destination) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, destination);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  }

  const blurProgram = new Program(blurVertexShader, blurShader);
  const copyProgram = new Program(baseVertexShader, copyShader);
  const clearProgram = new Program(baseVertexShader, clearShader);
  const colorProgram = new Program(baseVertexShader, colorShader);
  const bloomPrefilterProgram = new Program(baseVertexShader, bloomPrefilterShader);
  const bloomBlurProgram = new Program(baseVertexShader, bloomBlurShader);
  const bloomFinalProgram = new Program(baseVertexShader, bloomFinalShader);
  const sunraysMaskProgram = new Program(baseVertexShader, sunraysMaskShader);
  const sunraysProgram = new Program(baseVertexShader, sunraysShader);
  const splatProgram = new Program(baseVertexShader, splatShader);
  const advectionProgram = new Program(baseVertexShader, advectionShader);
  const divergenceProgram = new Program(baseVertexShader, divergenceShader);
  const curlProgram = new Program(baseVertexShader, curlShader);
  const vorticityProgram = new Program(baseVertexShader, vorticityShader);
  const pressureProgram = new Program(baseVertexShader, pressureShader);
  const gradientSubtractProgram = new Program(baseVertexShader, gradientSubtractShader);
  const displayMaterial = new Material(baseVertexShader, displayShaderSource);

  const displayKeywords = [];
  if (config.SHADING) displayKeywords.push('SHADING');
  if (config.BLOOM) displayKeywords.push('BLOOM');
  if (config.SUNRAYS) displayKeywords.push('SUNRAYS');
  displayMaterial.setKeywords(displayKeywords);

  function getResolution(resolution) {
    let aspectRatio = gl.drawingBufferWidth / Math.max(gl.drawingBufferHeight, 1);
    if (aspectRatio < 1) aspectRatio = 1.0 / aspectRatio;
    const min = Math.round(resolution);
    const max = Math.round(resolution * aspectRatio);
    return gl.drawingBufferWidth > gl.drawingBufferHeight
      ? { width: max, height: min }
      : { width: min, height: max };
  }

  function createFBO(w, h, internalFormat, format, type, param) {
    gl.activeTexture(gl.TEXTURE0);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, param);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, param);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, format, type, null);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return {
      texture,
      fbo,
      width: w,
      height: h,
      texelSizeX: 1.0 / w,
      texelSizeY: 1.0 / h,
      attach(id) {
        gl.activeTexture(gl.TEXTURE0 + id);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        return id;
      },
    };
  }

  function createDoubleFBO(w, h, internalFormat, format, type, param) {
    let fbo1 = createFBO(w, h, internalFormat, format, type, param);
    let fbo2 = createFBO(w, h, internalFormat, format, type, param);
    return {
      width: w,
      height: h,
      texelSizeX: fbo1.texelSizeX,
      texelSizeY: fbo1.texelSizeY,
      get read() { return fbo1; },
      set read(v) { fbo1 = v; },
      get write() { return fbo2; },
      set write(v) { fbo2 = v; },
      swap() {
        const tmp = fbo1;
        fbo1 = fbo2;
        fbo2 = tmp;
      },
    };
  }

  function deleteFBO(target) {
    if (!target) return;
    if (target.fbo) gl.deleteFramebuffer(target.fbo);
    if (target.texture) gl.deleteTexture(target.texture);
  }

  function deleteDoubleFBO(target) {
    if (!target) return;
    deleteFBO(target.read);
    deleteFBO(target.write);
  }

  function resizeFBO(target, w, h, internalFormat, format, type, param) {
    const newFBO = createFBO(w, h, internalFormat, format, type, param);
    copyProgram.bind();
    gl.uniform1i(copyProgram.uniforms.uTexture, target.attach(0));
    blit(newFBO.fbo);
    deleteFBO(target);
    return newFBO;
  }

  function resizeDoubleFBO(target, w, h, internalFormat, format, type, param) {
    if (target.width === w && target.height === h) return target;
    target.read = resizeFBO(target.read, w, h, internalFormat, format, type, param);
    deleteFBO(target.write);
    target.write = createFBO(w, h, internalFormat, format, type, param);
    target.width = w;
    target.height = h;
    target.texelSizeX = 1.0 / w;
    target.texelSizeY = 1.0 / h;
    return target;
  }

  let dye, velocity, divergence, curl, pressure, bloom, sunrays, sunraysTemp;
  const bloomFramebuffers = [];

  function initFramebuffers() {
    const simRes = getResolution(config.SIM_RESOLUTION);
    const dyeRes = getResolution(config.DYE_RESOLUTION);
    const texType = ext.halfFloatTexType;
    const rgba = ext.formatRGBA;
    const rg = ext.formatRG;
    const r = ext.formatR;
    const filtering = ext.supportLinearFiltering ? gl.LINEAR : gl.NEAREST;

    dye = dye
      ? resizeDoubleFBO(dye, dyeRes.width, dyeRes.height, rgba.internalFormat, rgba.format, texType, filtering)
      : createDoubleFBO(dyeRes.width, dyeRes.height, rgba.internalFormat, rgba.format, texType, filtering);

    velocity = velocity
      ? resizeDoubleFBO(velocity, simRes.width, simRes.height, rg.internalFormat, rg.format, texType, filtering)
      : createDoubleFBO(simRes.width, simRes.height, rg.internalFormat, rg.format, texType, filtering);

    deleteFBO(divergence);
    deleteFBO(curl);
    deleteDoubleFBO(pressure);
    divergence = createFBO(simRes.width, simRes.height, r.internalFormat, r.format, texType, gl.NEAREST);
    curl = createFBO(simRes.width, simRes.height, r.internalFormat, r.format, texType, gl.NEAREST);
    pressure = createDoubleFBO(simRes.width, simRes.height, r.internalFormat, r.format, texType, gl.NEAREST);

    deleteFBO(bloom);
    for (let i = 0; i < bloomFramebuffers.length; i++) deleteFBO(bloomFramebuffers[i]);
    bloomFramebuffers.length = 0;
    if (config.BLOOM) {
      const bRes = getResolution(config.BLOOM_RESOLUTION);
      bloom = createFBO(bRes.width, bRes.height, rgba.internalFormat, rgba.format, texType, filtering);
      for (let i = 0; i < config.BLOOM_ITERATIONS; i++) {
        const w = bRes.width >> (i + 1);
        const h = bRes.height >> (i + 1);
        if (w < 2 || h < 2) break;
        bloomFramebuffers.push(createFBO(w, h, rgba.internalFormat, rgba.format, texType, filtering));
      }
    } else {
      bloom = null;
    }

    deleteFBO(sunrays);
    deleteFBO(sunraysTemp);
    if (config.SUNRAYS) {
      const sRes = getResolution(config.SUNRAYS_RESOLUTION);
      sunrays = createFBO(sRes.width, sRes.height, r.internalFormat, r.format, texType, filtering);
      sunraysTemp = createFBO(sRes.width, sRes.height, r.internalFormat, r.format, texType, filtering);
    } else {
      sunrays = null;
      sunraysTemp = null;
    }
  }

  function scaleByPixelRatio(input) {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    return Math.floor(input * pixelRatio);
  }

  let lastCssW = 0;
  let lastCssH = 0;
  let needsResize = false;

  function resizeCanvas(force = false) {
    const cssW = window.innerWidth || 1;
    const cssH = window.innerHeight || 1;
    // Ignore minor mobile URL-bar height shifts (<110px) when width didn't change so scroll never reallocates FBOs
    if (!force && lastCssW > 0 && Math.abs(cssW - lastCssW) < 2 && Math.abs(cssH - lastCssH) < 110) {
      return false;
    }
    lastCssW = cssW;
    lastCssH = cssH;
    const width = Math.max(scaleByPixelRatio(cssW), 1);
    const height = Math.max(scaleByPixelRatio(cssH), 1);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      return true;
    }
    return false;
  }

  resizeCanvas(true);
  initFramebuffers();

  function splat(x, y, dx, dy, color) {
    const aspectRatio = canvas.width / Math.max(canvas.height, 1);
    const baseR = config.SPLAT_RADIUS / 100.0;
    const radius = aspectRatio >= 1 ? baseR * aspectRatio : baseR / Math.max(aspectRatio, 0.55);

    gl.viewport(0, 0, velocity.width, velocity.height);
    splatProgram.bind();
    gl.uniform1i(splatProgram.uniforms.uTarget, velocity.read.attach(0));
    gl.uniform1f(splatProgram.uniforms.aspectRatio, aspectRatio);
    gl.uniform2f(splatProgram.uniforms.point, x, y);
    gl.uniform3f(splatProgram.uniforms.color, dx, dy, 0.0);
    gl.uniform1f(splatProgram.uniforms.radius, radius);
    blit(velocity.write.fbo);
    velocity.swap();

    gl.viewport(0, 0, dye.width, dye.height);
    gl.uniform1i(splatProgram.uniforms.uTarget, dye.read.attach(0));
    gl.uniform3f(splatProgram.uniforms.color, color.r, color.g, color.b);
    blit(dye.write.fbo);
    dye.swap();
  }

  function multipleSplats(amount) {
    for (let i = 0; i < amount; i++) {
      const color = generateColor();
      color.r *= 8.0;
      color.g *= 8.0;
      color.b *= 8.0;
      splat(Math.random(), Math.random(), 900 * (Math.random() - 0.5), 900 * (Math.random() - 0.5), color);
    }
  }

  function blur(target, temp, iterations) {
    blurProgram.bind();
    for (let i = 0; i < iterations; i++) {
      gl.uniform2f(blurProgram.uniforms.texelSize, target.texelSizeX, 0.0);
      gl.uniform1i(blurProgram.uniforms.uTexture, target.attach(0));
      blit(temp.fbo);
      gl.uniform2f(blurProgram.uniforms.texelSize, 0.0, target.texelSizeY);
      gl.uniform1i(blurProgram.uniforms.uTexture, temp.attach(0));
      blit(target.fbo);
    }
  }

  function applyBloom(source, destination) {
    if (bloomFramebuffers.length < 2) return;
    let last = destination;
    gl.disable(gl.BLEND);
    bloomPrefilterProgram.bind();
    const knee = config.BLOOM_THRESHOLD * config.BLOOM_SOFT_KNEE + 0.0001;
    gl.uniform3f(bloomPrefilterProgram.uniforms.curve, config.BLOOM_THRESHOLD - knee, knee * 2, 0.25 / knee);
    gl.uniform1f(bloomPrefilterProgram.uniforms.threshold, config.BLOOM_THRESHOLD);
    gl.uniform1i(bloomPrefilterProgram.uniforms.uTexture, source.attach(0));
    gl.viewport(0, 0, last.width, last.height);
    blit(last.fbo);

    bloomBlurProgram.bind();
    for (let i = 0; i < bloomFramebuffers.length; i++) {
      const dest = bloomFramebuffers[i];
      gl.uniform2f(bloomBlurProgram.uniforms.texelSize, last.texelSizeX, last.texelSizeY);
      gl.uniform1i(bloomBlurProgram.uniforms.uTexture, last.attach(0));
      gl.viewport(0, 0, dest.width, dest.height);
      blit(dest.fbo);
      last = dest;
    }

    gl.blendFunc(gl.ONE, gl.ONE);
    gl.enable(gl.BLEND);
    for (let i = bloomFramebuffers.length - 2; i >= 0; i--) {
      const baseTex = bloomFramebuffers[i];
      gl.uniform2f(bloomBlurProgram.uniforms.texelSize, last.texelSizeX, last.texelSizeY);
      gl.uniform1i(bloomBlurProgram.uniforms.uTexture, last.attach(0));
      gl.viewport(0, 0, baseTex.width, baseTex.height);
      blit(baseTex.fbo);
      last = baseTex;
    }

    gl.disable(gl.BLEND);
    bloomFinalProgram.bind();
    gl.uniform2f(bloomFinalProgram.uniforms.texelSize, last.texelSizeX, last.texelSizeY);
    gl.uniform1i(bloomFinalProgram.uniforms.uTexture, last.attach(0));
    gl.uniform1f(bloomFinalProgram.uniforms.intensity, config.BLOOM_INTENSITY);
    gl.viewport(0, 0, destination.width, destination.height);
    blit(destination.fbo);
  }

  function applySunrays(source, mask, destination) {
    gl.disable(gl.BLEND);
    sunraysMaskProgram.bind();
    gl.uniform1i(sunraysMaskProgram.uniforms.uTexture, source.attach(0));
    gl.viewport(0, 0, mask.width, mask.height);
    blit(mask.fbo);

    sunraysProgram.bind();
    gl.uniform1f(sunraysProgram.uniforms.weight, config.SUNRAYS_WEIGHT);
    gl.uniform1i(sunraysProgram.uniforms.uTexture, mask.attach(0));
    gl.viewport(0, 0, destination.width, destination.height);
    blit(destination.fbo);
  }

  function step(dt) {
    gl.disable(gl.BLEND);
    gl.viewport(0, 0, velocity.width, velocity.height);

    curlProgram.bind();
    gl.uniform2f(curlProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl.uniform1i(curlProgram.uniforms.uVelocity, velocity.read.attach(0));
    blit(curl.fbo);

    vorticityProgram.bind();
    gl.uniform2f(vorticityProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl.uniform1i(vorticityProgram.uniforms.uVelocity, velocity.read.attach(0));
    gl.uniform1i(vorticityProgram.uniforms.uCurl, curl.attach(1));
    gl.uniform1f(vorticityProgram.uniforms.curl, config.CURL);
    gl.uniform1f(vorticityProgram.uniforms.dt, dt);
    blit(velocity.write.fbo);
    velocity.swap();

    divergenceProgram.bind();
    gl.uniform2f(divergenceProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl.uniform1i(divergenceProgram.uniforms.uVelocity, velocity.read.attach(0));
    blit(divergence.fbo);

    clearProgram.bind();
    gl.uniform1i(clearProgram.uniforms.uTexture, pressure.read.attach(0));
    gl.uniform1f(clearProgram.uniforms.value, config.PRESSURE);
    blit(pressure.write.fbo);
    pressure.swap();

    pressureProgram.bind();
    gl.uniform2f(pressureProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl.uniform1i(pressureProgram.uniforms.uDivergence, divergence.attach(0));
    for (let i = 0; i < config.PRESSURE_ITERATIONS; i++) {
      gl.uniform1i(pressureProgram.uniforms.uPressure, pressure.read.attach(1));
      blit(pressure.write.fbo);
      pressure.swap();
    }

    gradientSubtractProgram.bind();
    gl.uniform2f(gradientSubtractProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    gl.uniform1i(gradientSubtractProgram.uniforms.uPressure, pressure.read.attach(0));
    gl.uniform1i(gradientSubtractProgram.uniforms.uVelocity, velocity.read.attach(1));
    blit(velocity.write.fbo);
    velocity.swap();

    advectionProgram.bind();
    gl.uniform2f(advectionProgram.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    if (!ext.supportLinearFiltering) {
      gl.uniform2f(advectionProgram.uniforms.dyeTexelSize, velocity.texelSizeX, velocity.texelSizeY);
    }
    const velocityId = velocity.read.attach(0);
    gl.uniform1i(advectionProgram.uniforms.uVelocity, velocityId);
    gl.uniform1i(advectionProgram.uniforms.uSource, velocityId);
    gl.uniform1f(advectionProgram.uniforms.dt, dt);
    gl.uniform1f(advectionProgram.uniforms.dissipation, config.VELOCITY_DISSIPATION);
    blit(velocity.write.fbo);
    velocity.swap();

    gl.viewport(0, 0, dye.width, dye.height);
    if (!ext.supportLinearFiltering) {
      gl.uniform2f(advectionProgram.uniforms.dyeTexelSize, dye.texelSizeX, dye.texelSizeY);
    }
    gl.uniform1i(advectionProgram.uniforms.uVelocity, velocity.read.attach(0));
    gl.uniform1i(advectionProgram.uniforms.uSource, dye.read.attach(1));
    gl.uniform1f(advectionProgram.uniforms.dissipation, config.DENSITY_DISSIPATION);
    blit(dye.write.fbo);
    dye.swap();
  }

  function render() {
    if (config.BLOOM) applyBloom(dye.read, bloom);
    if (config.SUNRAYS) {
      applySunrays(dye.read, dye.write, sunrays);
      blur(sunrays, sunraysTemp, 1);
    }

    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.BLEND);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);

    colorProgram.bind();
    gl.uniform4f(colorProgram.uniforms.color, 0, 0, 0, 1);
    blit(null);

    displayMaterial.bind();
    if (config.SHADING) {
      gl.uniform2f(displayMaterial.uniforms.texelSize, 1.0 / gl.drawingBufferWidth, 1.0 / gl.drawingBufferHeight);
    }
    gl.uniform1i(displayMaterial.uniforms.uTexture, dye.read.attach(0));
    if (config.BLOOM) gl.uniform1i(displayMaterial.uniforms.uBloom, bloom.attach(1));
    if (config.SUNRAYS) gl.uniform1i(displayMaterial.uniforms.uSunrays, sunrays.attach(3));
    blit(null);
  }

  function correctDeltaX(delta) {
    const aspectRatio = canvas.width / canvas.height;
    return aspectRatio < 1 ? delta * aspectRatio : delta;
  }

  function correctDeltaY(delta) {
    const aspectRatio = canvas.width / canvas.height;
    return aspectRatio > 1 ? delta / aspectRatio : delta;
  }

  function triggerTapBurst(tx, ty, color) {
    // Emit a soft 4-vector radial swirl right at the tap/click location
    const angles = [0, 1.57, 3.14, 4.71];
    const baseAngle = Math.random() * Math.PI * 2;
    for (let i = 0; i < angles.length; i++) {
      const a = baseAngle + angles[i];
      const force = 360;
      splat(tx, ty, Math.cos(a) * force, Math.sin(a) * force, color);
    }
  }

  let lastTouchTime = 0;
  let lastActivityAt = performance.now();
  let isSleeping = false;
  let rafId = 0;
  let lastUpdateTime = performance.now();
  let stopped = false;
  let resizeTimer = 0;
  const pendingTapBursts = [];

  const IDLE_SLEEP_MS = 3800;

  const isImmersiveBlocking = () =>
    typeof document !== 'undefined' &&
    (document.hidden ||
      document.body?.dataset?.immersiveOpen === 'true' ||
      document.body?.dataset?.immersiveZooming === 'true');

  const clearToBlack = () => {
    gl.disable(gl.BLEND);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  };

  const wakeLoop = () => {
    if (stopped) return;
    lastActivityAt = performance.now();
    if (isImmersiveBlocking()) return;
    if (isSleeping || !rafId) {
      isSleeping = false;
      lastUpdateTime = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  };

  const GLASS_SELECTOR = '.glass-panel, .glass-modal, [data-no-fluid]';
  const isOverGlassCard = (target) => {
    return Boolean(target && typeof target.closest === 'function' && target.closest(GLASS_SELECTOR));
  };

  const onMouseMove = (e) => {
    if (Date.now() - lastTouchTime < 400) return;
    if (isImmersiveBlocking()) return;
    const pointer = pointers[0];
    const posX = scaleByPixelRatio(e.clientX);
    const posY = scaleByPixelRatio(e.clientY);
    const nextX = posX / Math.max(canvas.width, 1);
    const nextY = 1.0 - posY / Math.max(canvas.height, 1);
    if (isOverGlassCard(e.target)) {
      pointer.texcoordX = nextX;
      pointer.texcoordY = nextY;
      pointer.prevTexcoordX = nextX;
      pointer.prevTexcoordY = nextY;
      pointer.deltaX = 0;
      pointer.deltaY = 0;
      pointer.moved = false;
      return;
    }
    pointer.prevTexcoordX = pointer.texcoordX;
    pointer.prevTexcoordY = pointer.texcoordY;
    pointer.texcoordX = nextX;
    pointer.texcoordY = nextY;
    pointer.deltaX = correctDeltaX(pointer.texcoordX - pointer.prevTexcoordX);
    pointer.deltaY = correctDeltaY(pointer.texcoordY - pointer.prevTexcoordY);
    pointer.moved = Math.abs(pointer.deltaX) > 0 || Math.abs(pointer.deltaY) > 0;
    pointer.color = globalColor;
    if (pointer.moved) wakeLoop();
  };

  const onMouseDown = (e) => {
    if (Date.now() - lastTouchTime < 400) return;
    if (isImmersiveBlocking()) return;
    const pointer = pointers[0];
    pointer.texcoordX = scaleByPixelRatio(e.clientX) / Math.max(canvas.width, 1);
    pointer.texcoordY = 1.0 - scaleByPixelRatio(e.clientY) / Math.max(canvas.height, 1);
    pointer.prevTexcoordX = pointer.texcoordX;
    pointer.prevTexcoordY = pointer.texcoordY;
    pointer.color = globalColor;
  };

  const onTouchStart = (e) => {
    lastTouchTime = Date.now();
    if (isImmersiveBlocking()) return;
    const touches = e.touches || e.changedTouches;
    if (!touches || !touches.length) return;
    while (touches.length > pointers.length) {
      pointers.push(new PointerPrototype());
    }
    const overGlass = isOverGlassCard(e.target);
    for (let i = 0; i < touches.length; i++) {
      const t = touches[i];
      const pointer = pointers[i];
      pointer.id = t.identifier;
      pointer.down = true;
      pointer.moved = false;
      pointer.texcoordX = scaleByPixelRatio(t.clientX) / Math.max(canvas.width, 1);
      pointer.texcoordY = 1.0 - scaleByPixelRatio(t.clientY) / Math.max(canvas.height, 1);
      pointer.prevTexcoordX = pointer.texcoordX;
      pointer.prevTexcoordY = pointer.texcoordY;
      pointer.color = globalColor;
      if (!overGlass && pendingTapBursts.length < 3) {
        pendingTapBursts.push({ x: pointer.texcoordX, y: pointer.texcoordY, color: globalColor });
      }
    }
    if (!overGlass) wakeLoop();
  };

  const onTouchMove = (e) => {
    lastTouchTime = Date.now();
    if (isImmersiveBlocking()) return;
    const touches = e.touches || e.targetTouches;
    if (!touches || !touches.length) return;
    while (touches.length > pointers.length) {
      pointers.push(new PointerPrototype());
    }
    const overGlass = isOverGlassCard(e.target);
    let anyMoved = false;
    for (let i = 0; i < touches.length; i++) {
      const t = touches[i];
      const pointer = pointers[i];
      const posX = scaleByPixelRatio(t.clientX);
      const posY = scaleByPixelRatio(t.clientY);
      const nextX = posX / Math.max(canvas.width, 1);
      const nextY = 1.0 - posY / Math.max(canvas.height, 1);
      if (overGlass) {
        pointer.texcoordX = nextX;
        pointer.texcoordY = nextY;
        pointer.prevTexcoordX = nextX;
        pointer.prevTexcoordY = nextY;
        pointer.deltaX = 0;
        pointer.deltaY = 0;
        pointer.moved = false;
        continue;
      }
      pointer.prevTexcoordX = pointer.texcoordX;
      pointer.prevTexcoordY = pointer.texcoordY;
      pointer.texcoordX = nextX;
      pointer.texcoordY = nextY;
      pointer.deltaX = correctDeltaX(pointer.texcoordX - pointer.prevTexcoordX);
      pointer.deltaY = correctDeltaY(pointer.texcoordY - pointer.prevTexcoordY);
      pointer.moved = Math.abs(pointer.deltaX) > 0 || Math.abs(pointer.deltaY) > 0;
      pointer.color = globalColor;
      if (pointer.moved) anyMoved = true;
    }
    if (anyMoved) wakeLoop();
  };

  const onResize = () => {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      needsResize = true;
      if (!isSleeping && !isImmersiveBlocking()) wakeLoop();
    }, 160);
  };

  const onVisibilityChange = () => {
    if (!document.hidden && !isImmersiveBlocking()) {
      needsResize = true;
    }
  };

  window.addEventListener('mousemove', onMouseMove, { passive: true });
  window.addEventListener('mousedown', onMouseDown, { passive: true });
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);

  const colorInterval = setInterval(() => {
    if (stopped || isSleeping || isImmersiveBlocking()) return;
    globalColor = generateColor();
  }, 550);

  function loop() {
    if (stopped) return;
    rafId = 0;

    if (isImmersiveBlocking()) {
      isSleeping = true;
      return;
    }

    const now = performance.now();
    const dt = Math.min((now - lastUpdateTime) / 1000, 0.016666);
    lastUpdateTime = now;

    if (needsResize) {
      needsResize = false;
      if (resizeCanvas(false)) initFramebuffers();
    }

    if (splatStack.length > 0) {
      multipleSplats(splatStack.pop());
      lastActivityAt = now;
    }

    while (pendingTapBursts.length > 0) {
      const b = pendingTapBursts.shift();
      triggerTapBurst(b.x, b.y, b.color);
      lastActivityAt = now;
    }

    for (let i = 0; i < pointers.length; i++) {
      const p = pointers[i];
      if (p.moved) {
        p.moved = false;
        splat(p.texcoordX, p.texcoordY, p.deltaX * config.SPLAT_FORCE, p.deltaY * config.SPLAT_FORCE, p.color);
        lastActivityAt = now;
      }
    }

    // Auto-sleep when dye has completely dissipated (0% GPU usage while tilting phone for 3D VisionBox parallax!)
    if (now - lastActivityAt > IDLE_SLEEP_MS) {
      clearToBlack();
      isSleeping = true;
      return;
    }

    if (!config.PAUSED) step(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  rafId = requestAnimationFrame(loop);

  return () => {
    stopped = true;
    if (rafId) cancelAnimationFrame(rafId);
    if (resizeTimer) clearTimeout(resizeTimer);
    clearInterval(colorInterval);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('touchstart', onTouchStart);
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    deleteDoubleFBO(dye);
    deleteDoubleFBO(velocity);
    deleteFBO(divergence);
    deleteFBO(curl);
    deleteDoubleFBO(pressure);
    deleteFBO(bloom);
    for (let i = 0; i < bloomFramebuffers.length; i++) deleteFBO(bloomFramebuffers[i]);
    deleteFBO(sunrays);
    deleteFBO(sunraysTemp);
  };
}

function start2DFallback(host, palette, generateColor) {
  host.innerHTML = '';
  const canvas = document.createElement('canvas');
  canvas.className = 'block w-full h-full';
  host.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const orbs = [];
  let idx = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(Math.floor((canvas.clientWidth || window.innerWidth) * dpr), 1);
    canvas.height = Math.max(Math.floor((canvas.clientHeight || window.innerHeight) * dpr), 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const isBlocking = () =>
    typeof document !== 'undefined' &&
    (document.hidden ||
      document.body?.dataset?.immersiveOpen === 'true' ||
      document.body?.dataset?.immersiveZooming === 'true');

  let raf = 0;
  let stopped = false;

  const wake = () => {
    if (stopped || raf || isBlocking()) return;
    raf = requestAnimationFrame(draw);
  };

  const spawn = (x, y, r = 90) => {
    if (isBlocking()) return;
    const entry = palette[idx % palette.length];
    orbs.push({ x, y, r, color: entry.hex, alpha: 0.72, vx: (Math.random() - 0.5) * 1.2, vy: (Math.random() - 0.5) * 1.2 });
    if (orbs.length > 36) orbs.shift();
    wake();
  };

  const onMove = (e) => {
    if (e.target?.closest?.('.glass-panel, .glass-modal, [data-no-fluid]')) return;
    spawn(e.clientX, e.clientY, 85);
  };
  const onTouch = (e) => {
    const t = e.touches?.[0] || e.changedTouches?.[0];
    if (!t) return;
    if (e.target?.closest?.('.glass-panel, .glass-modal, [data-no-fluid]')) return;
    spawn(t.clientX, t.clientY, 105);
  };

  const colorTimer = setInterval(() => {
    if (stopped || !raf || isBlocking()) return;
    idx = (idx + 1) % palette.length;
    generateColor();
  }, 550);

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('mousemove', onMove, { passive: true });
  window.addEventListener('mousedown', onMove, { passive: true });
  window.addEventListener('touchstart', onTouch, { passive: true });
  window.addEventListener('touchmove', onTouch, { passive: true });

  function draw() {
    raf = 0;
    if (stopped || isBlocking()) return;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = orbs.length === 0 ? '#000000' : 'rgba(0, 0, 0, 0.16)';
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

    ctx.globalCompositeOperation = 'lighter';
    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i];
      o.x += o.vx;
      o.y += o.vy;
      o.r += 0.8;
      o.alpha *= 0.93;
      if (o.alpha < 0.02) {
        orbs.splice(i, 1);
        continue;
      }
      const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
      g.addColorStop(0, o.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = o.alpha * 0.55;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (orbs.length > 0) {
      raf = requestAnimationFrame(draw);
    }
  }
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

  return () => {
    stopped = true;
    if (raf) cancelAnimationFrame(raf);
    clearInterval(colorTimer);
    window.removeEventListener('resize', resize);
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mousedown', onMove);
    window.removeEventListener('touchstart', onTouch);
    window.removeEventListener('touchmove', onTouch);
  };
}
