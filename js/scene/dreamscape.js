/* global THREE */
import { clamp, lerp } from '../utils.js';

/**
 * Dreamscape Atmospheric Layer (Fusing open-source Three.js / GLSL concepts:
 *  - 3D Volumetric Flowing Silk Aurora Curtains
 *  - GPU 3D Divergence-Free Curl-Noise Bioluminescent Firefly Spirit Stream
 *  - Floating Candle-Lit Sky Wish Lanterns + Obsidian Mirror Lake Reflections)
 *
 * Strictly Apple-Metal / Safari WebGL compliant (zero reversed smoothstep).
 */
export function createDreamscape({ scene, state, textures }) {
  const dreamscapeGroup = new THREE.Group();
  scene.add(dreamscapeGroup);

  // =========================================================================
  // 1. 3D Volumetric Flowing Silk Aurora Curtains
  // =========================================================================
  const auroraGroup = new THREE.Group();
  dreamscapeGroup.add(auroraGroup);

  const auroraUniforms = {
    uTime: { value: 0 },
    uColA: { value: new THREE.Color('#ffdf7d') },
    uColB: { value: new THREE.Color('#2ce09b') },
    uColC: { value: new THREE.Color('#f46d85') },
    uPulse: { value: 0 },
    uVisibility: { value: 1.0 },
    uLightMode: { value: 0.0 },
    uWarp: { value: 0.0 }
  };

  function createAuroraRibbonGeometry({
    radius,
    arcSpan,
    arcCenter,
    baseY,
    height,
    segU = 96,
    segV = 24,
    phase = 0
  }) {
    const geo = new THREE.BufferGeometry();
    const verts = (segU + 1) * (segV + 1);
    const positions = new Float32Array(verts * 3);
    const uvs = new Float32Array(verts * 2);
    const indices = [];

    let p = 0;
    let t = 0;
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU;
        const ang = arcCenter + (u - 0.5) * arcSpan;
        const drape = Math.sin(u * Math.PI * 3.0 + phase) * 1.65 + Math.cos(u * Math.PI * 5.0 - phase) * 0.65;
        const r = radius + drape + v * 1.15;
        const x = Math.sin(ang) * r;
        const z = -Math.cos(ang) * r;
        const arch = Math.sin(u * Math.PI) * 1.4;
        const y = baseY + arch + v * height;

        positions[p++] = x;
        positions[p++] = y;
        positions[p++] = z;
        uvs[t++] = u;
        uvs[t++] = v;
      }
    }

    const row = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * row + iu;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }

  function makeAuroraMaterial(layerSeed, opacityScale) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: auroraUniforms.uTime,
        uColA: auroraUniforms.uColA,
        uColB: auroraUniforms.uColB,
        uColC: auroraUniforms.uColC,
        uPulse: auroraUniforms.uPulse,
        uVisibility: auroraUniforms.uVisibility,
        uLightMode: auroraUniforms.uLightMode,
        uWarp: auroraUniforms.uWarp,
        uLayerSeed: { value: layerSeed },
        uOpacityScale: { value: opacityScale }
      },
      vertexShader: `
        uniform float uTime;
        uniform float uLayerSeed;
        uniform float uWarp;
        varying vec2 vUv;
        varying float vWave;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float dir = mix(1.0, -1.65, uWarp);
          float t = uTime * dir;
          float sway = sin(uv.x * 8.5 + t * 0.42 + uLayerSeed) * 1.05
                     + cos(uv.x * 15.0 - t * 0.30 + uLayerSeed * 1.7) * 0.42;
          float lift = sin(uv.x * 5.0 - t * 0.28 + uLayerSeed) * 0.55;
          pos.x += sway * (0.35 + uv.y * 0.65);
          pos.z += cos(uv.x * 7.2 + t * 0.34 + uLayerSeed) * 0.85 * (0.4 + uv.y * 0.6);
          pos.y += lift * uv.y;
          vWave = sway;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColA;
        uniform vec3 uColB;
        uniform vec3 uColC;
        uniform float uPulse;
        uniform float uVisibility;
        uniform float uLightMode;
        uniform float uWarp;
        uniform float uLayerSeed;
        uniform float uOpacityScale;
        varying vec2 vUv;
        varying float vWave;

        float hash12(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
            mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        float fbm(vec2 p) {
          float s = 0.0;
          float a = 0.52;
          for (int i = 0; i < 4; i++) {
            s += a * vnoise(p);
            p = p * 2.03 + vec2(11.3, 5.7);
            a *= 0.5;
          }
          return s;
        }

        void main() {
          float dir = mix(1.0, -1.6, uWarp);
          float t = uTime * dir;

          // Edge envelopes (strictly ascending smoothstep bounds for Apple Metal)
          float edgeX = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x));
          float edgeBottom = smoothstep(0.0, 0.24, vUv.y);
          float edgeTop = 1.0 - smoothstep(0.32, 1.0, vUv.y);
          float verticalRibbon = edgeBottom * pow(max(0.0, edgeTop), 1.35);

          // Flowing vertical aurora silk rays
          float xWarp = vUv.x * 7.2 + sin(vUv.y * 2.4 - t * 0.26 + uLayerSeed) * 0.45;
          float curtainA = fbm(vec2(xWarp + t * 0.08, vUv.y * 1.15 - t * 0.04 + uLayerSeed));
          float curtainB = fbm(vec2(xWarp * 2.1 - t * 0.11, vUv.y * 2.0 + uLayerSeed * 2.3));
          float fineRays = pow(clamp(curtainA * 0.65 + curtainB * 0.52, 0.0, 1.0), 1.65);

          // Luminous bottom skirt + ethereal upper fade
          float skirt = exp(-pow((vUv.y - 0.18) / 0.15, 2.0)) * 0.85;
          float intensity = (fineRays * 1.15 + skirt * curtainA) * edgeX * verticalRibbon;

          vec3 col = mix(uColB, uColA, smoothstep(0.06, 0.42, vUv.y));
          col = mix(col, uColC, smoothstep(0.38, 0.88, vUv.y) * 0.78 + smoothstep(-0.8, 0.8, vWave) * 0.22);
          col += vec3(0.95, 0.98, 1.0) * (skirt * fineRays * 0.28);

          float musicGlow = 1.0 + uPulse * 0.42;
          float lightFade = mix(1.0, 0.18, uLightMode);
          float alpha = clamp(intensity * uOpacityScale * musicGlow * lightFade * uVisibility, 0.0, 0.62);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col * (1.05 + uPulse * 0.22), alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
  }

  const auroraSpecs = [
    { radius: 18.8, arcSpan: Math.PI * 1.12, arcCenter: 0.0, baseY: 5.4, height: 8.8, phase: 0.4, seed: 1.1, op: 0.44 },
    { radius: 22.4, arcSpan: Math.PI * 1.24, arcCenter: 0.28, baseY: 6.4, height: 9.6, phase: 2.3, seed: 3.7, op: 0.34 },
    { radius: 16.5, arcSpan: Math.PI * 0.88, arcCenter: -0.34, baseY: 4.8, height: 7.4, phase: 4.6, seed: 6.2, op: 0.28 }
  ];

  auroraSpecs.forEach((sp) => {
    const geo = createAuroraRibbonGeometry(sp);
    const mat = makeAuroraMaterial(sp.seed, sp.op);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    auroraGroup.add(mesh);
  });

  // =========================================================================
  // 2. GPU 3D Divergence-Free Curl-Noise Bioluminescent Firefly Spirit Stream
  // =========================================================================
  const FIREFLY_COUNT = 420;
  const ffBasePos = new Float32Array(FIREFLY_COUNT * 3);
  const ffSeeds = new Float32Array(FIREFLY_COUNT * 4); // phase, size, orbitSpeed, tintMix

  for (let i = 0; i < FIREFLY_COUNT; i++) {
    const u = Math.random();
    const ang = Math.random() * Math.PI * 2;
    // Two dreamy zones: delicate helical halo around the tree + skimming over the mirror lake
    const lakeZone = i < 140;
    const r = lakeZone
      ? (2.4 + Math.pow(Math.random(), 0.7) * 9.8)
      : (1.8 + Math.pow(u, 0.65) * 6.8);
    const y = lakeZone
      ? (0.28 + Math.random() * 2.2)
      : (1.0 + Math.random() * 8.4);

    ffBasePos[i * 3] = Math.cos(ang) * r;
    ffBasePos[i * 3 + 1] = y;
    ffBasePos[i * 3 + 2] = Math.sin(ang) * r;

    ffSeeds[i * 4] = Math.random() * Math.PI * 2;        // blink phase
    ffSeeds[i * 4 + 1] = 0.65 + Math.random() * 1.15;    // size multiplier
    ffSeeds[i * 4 + 2] = (Math.random() < 0.5 ? 1 : -1) * (0.04 + Math.random() * 0.08); // angular drift
    ffSeeds[i * 4 + 3] = Math.random();                  // color mix between warm gold & palette aurora
  }

  const fireflyGeo = new THREE.BufferGeometry();
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(ffBasePos, 3));
  fireflyGeo.setAttribute('aSeed', new THREE.BufferAttribute(ffSeeds, 4));

  const fireflyUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    uColA: { value: new THREE.Color('#ffdf7d') },
    uColB: { value: new THREE.Color('#2ce09b') },
    uPulse: { value: 0 },
    uVisibility: { value: 1.0 },
    uLightMode: { value: 0.0 },
    uWarp: { value: 0.0 }
  };

  const fireflyMat = new THREE.ShaderMaterial({
    uniforms: fireflyUniforms,
    vertexShader: `
      attribute vec4 aSeed;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uPulse;
      uniform float uWarp;
      varying float vGlow;
      varying float vTint;

      // Fast 3D Simplex Noise -> Analytic-style Divergence-Free 3D Curl Noise
      vec4 permute(vec4 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
      vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

      float snoise(vec3 v) {
        const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
        const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
        vec3 i  = floor(v + dot(v, C.yyy));
        vec3 x0 = v - i + dot(i, C.xxx);
        vec3 g = step(x0.yzx, x0.xyz);
        vec3 l = 1.0 - g;
        vec3 i1 = min(g.xyz, l.zxy);
        vec3 i2 = max(g.xyz, l.zxy);
        vec3 x1 = x0 - i1 + C.xxx;
        vec3 x2 = x0 - i2 + C.yyy;
        vec3 x3 = x0 - D.yyy;
        i = mod(i, 289.0);
        vec4 p = permute(permute(permute(
                  i.z + vec4(0.0, i1.z, i2.z, 1.0))
                + i.y + vec4(0.0, i1.y, i2.y, 1.0))
                + i.x + vec4(0.0, i1.x, i2.x, 1.0));
        float n_ = 1.0 / 7.0;
        vec3 ns = n_ * D.wyz - D.xzx;
        vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
        vec4 x_ = floor(j * ns.z);
        vec4 y_ = floor(j - 7.0 * x_);
        vec4 x = x_ * ns.x + ns.yyyy;
        vec4 y = y_ * ns.x + ns.yyyy;
        vec4 h = 1.0 - abs(x) - abs(y);
        vec4 b0 = vec4(x.xy, y.xy);
        vec4 b1 = vec4(x.zw, y.zw);
        vec4 s0 = floor(b0) * 2.0 + 1.0;
        vec4 s1 = floor(b1) * 2.0 + 1.0;
        vec4 sh = -step(h, vec4(0.0));
        vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
        vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
        vec3 p0 = vec3(a0.xy, h.x);
        vec3 p1 = vec3(a0.zw, h.y);
        vec3 p2 = vec3(a1.xy, h.z);
        vec3 p3 = vec3(a1.zw, h.w);
        vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
        p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
        vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
        m = m * m;
        return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
      }

      vec3 curlFlow(vec3 p) {
        float e = 0.14;
        float n1 = snoise(p + vec3(0.0, e, 0.0)) - snoise(p - vec3(0.0, e, 0.0));
        float n2 = snoise(p + vec3(0.0, 0.0, e)) - snoise(p - vec3(0.0, 0.0, e));
        float n3 = snoise(p + vec3(e, 0.0, 0.0)) - snoise(p - vec3(e, 0.0, 0.0));
        float a = snoise(p + vec3(31.4, 17.2, 5.1));
        float b = snoise(p + vec3(12.7, 43.8, 22.3));
        return vec3(n1 - n2, n2 - n3, n3 - n1) * 0.55 + vec3(a * 0.25, b * 0.18, -a * 0.22);
      }

      void main() {
        float dir = mix(1.0, -1.65, uWarp);
        float t = uTime * dir;

        // Gentle orbital rotation around Y
        float ang = t * aSeed.z;
        float ca = cos(ang);
        float sa = sin(ang);
        vec3 base = vec3(
          position.x * ca - position.z * sa,
          position.y,
          position.x * sa + position.z * ca
        );

        // 3D Curl-Noise organic spirit current
        vec3 flow = curlFlow(base * 0.22 + vec3(0.0, t * 0.09, t * 0.05));
        vec3 pos = base + flow * (1.15 + uPulse * 0.35);
        pos.y = max(0.18, pos.y + sin(t * 0.55 + aSeed.x) * 0.26 + uPulse * 0.14);

        // Bioluminescent breathing pulse
        float breathe = 0.5 + 0.5 * sin(uTime * (1.35 + aSeed.y * 0.65) + aSeed.x);
        vGlow = pow(breathe, 1.8) * (0.65 + uPulse * 0.55);
        vTint = aSeed.w;

        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPos;
        float size = (28.0 + aSeed.y * 34.0) * (0.72 + vGlow * 0.48) * uPixelRatio / max(1.0, -mvPos.z);
        gl_PointSize = clamp(size, 2.0, 44.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColA;
      uniform vec3 uColB;
      uniform float uVisibility;
      uniform float uLightMode;
      varying float vGlow;
      varying float vTint;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        if (d > 1.0) discard;

        // Soft bioluminescent bokeh halo + luminous pinpoint core
        float core = exp(-d * d * 11.5);
        float halo = pow(max(0.0, 1.0 - d), 2.4) * 0.58;
        float shape = core + halo;

        vec3 warmGold = vec3(1.0, 0.92, 0.62);
        vec3 palCol = mix(uColA, uColB, smoothstep(0.25, 0.85, vTint));
        vec3 col = mix(warmGold, palCol, 0.48);
        col = mix(col, vec3(1.0, 0.99, 0.95), core * 0.72);

        float alpha = clamp(shape * (0.28 + vGlow * 0.78) * mix(1.0, 0.38, uLightMode) * uVisibility, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const fireflies = new THREE.Points(fireflyGeo, fireflyMat);
  fireflies.frustumCulled = false;
  fireflies.renderOrder = 6;
  dreamscapeGroup.add(fireflies);

  // =========================================================================
  // 3. Floating Candle-Lit Sky Wish Lanterns + Mirror Lake Reflections
  // =========================================================================
  const LANTERN_COUNT = 18;
  const lanternGroup = new THREE.Group();
  dreamscapeGroup.add(lanternGroup);

  // Tapered warm glowing paper-lantern cylinder geometry
  const lanternBodyGeo = new THREE.CylinderGeometry(0.19, 0.12, 0.34, 14, 1, false);
  const lanternMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uVisibility: { value: 1.0 },
      uLightMode: { value: 0.0 }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalDir = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPulse;
      uniform float uVisibility;
      uniform float uLightMode;
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;

      void main() {
        // Warm candle flame brightest near bottom-center, glowing amber silk toward top rim
        float flame = exp(-pow((vUv.y - 0.24) / 0.28, 2.0));
        float rim = pow(clamp(1.0 - abs(dot(normalize(vNormalDir), normalize(vViewDir))), 0.0, 1.0), 1.6);
        vec3 deepAmber = vec3(0.95, 0.42, 0.14);
        vec3 warmHoney = vec3(1.0, 0.78, 0.36);
        vec3 candleCore = vec3(1.0, 0.96, 0.80);

        vec3 col = mix(deepAmber, warmHoney, clamp(vUv.y * 0.6 + flame * 0.7, 0.0, 1.0));
        col = mix(col, candleCore, flame * 0.72);
        col += warmHoney * rim * 0.28;
        col *= 1.0 + uPulse * 0.24;

        float alpha = clamp((0.78 + flame * 0.22) * mix(1.0, 0.55, uLightMode) * uVisibility, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const lanterns = [];
  for (let i = 0; i < LANTERN_COUNT; i++) {
    // Spread gracefully along the distant horizon semicircle behind and flanking MochiTree
    const spread = ((i + 0.5) / LANTERN_COUNT - 0.5) * Math.PI * 1.45;
    const radius = 12.2 + (i % 5) * 2.25 + Math.random() * 1.6;
    const x = Math.sin(spread) * radius;
    const z = -Math.cos(spread) * radius;
    const y = 1.4 + Math.random() * 11.8;

    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    const sc = 0.78 + Math.random() * 0.58;
    holder.scale.setScalar(sc);

    const body = new THREE.Mesh(lanternBodyGeo, lanternMat);
    holder.add(body);

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: textures.warmGlowTex,
      color: 0xffc66e,
      transparent: true,
      opacity: 0.46,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    halo.scale.set(1.55, 1.55, 1);
    halo.position.y = -0.02;
    holder.add(halo);
    lanternGroup.add(holder);

    // Soft elongated lake reflection directly beneath each low-to-mid lantern
    const refl = new THREE.Sprite(new THREE.SpriteMaterial({
      map: textures.warmGlowTex,
      color: 0xffb85c,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    refl.scale.set(0.95 * sc, 2.2 * sc, 1);
    refl.position.set(x, -0.08, z);
    lanternGroup.add(refl);

    lanterns.push({
      holder,
      halo,
      refl,
      baseX: x,
      baseZ: z,
      y,
      riseSpeed: 0.14 + Math.random() * 0.14,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.22 + Math.random() * 0.30,
      scale: sc
    });
  }

  function setPixelRatio(dpr) {
    fireflyUniforms.uPixelRatio.value = dpr;
  }

  function update(dt, elapsed, paletteTargets, cRate, spaceDarkness = 0) {
    const vis = clamp(1.0 - spaceDarkness * 1.35, 0.0, 1.0);
    dreamscapeGroup.visible = vis > 0.005;
    if (!dreamscapeGroup.visible) return;

    const lm = state.lightModeBlend;
    const pulse = clamp(state.audioPulse * 0.65 + state.resonance * 0.45 + state.auroraBoost * 0.35, 0, 1.6);

    // Sync silk aurora curtains with continuous music-reactive palette
    auroraUniforms.uTime.value = elapsed;
    auroraUniforms.uColA.value.lerp(paletteTargets.auroraA, cRate);
    auroraUniforms.uColB.value.lerp(paletteTargets.auroraB, cRate);
    auroraUniforms.uColC.value.lerp(paletteTargets.auroraC, cRate);
    auroraUniforms.uPulse.value = lerp(auroraUniforms.uPulse.value, pulse, Math.min(1, dt * 4.5));
    auroraUniforms.uVisibility.value = vis;
    auroraUniforms.uLightMode.value = lm;
    auroraUniforms.uWarp.value = state.timeWarpBlend;

    // Sync GPU 3D curl-noise fireflies
    fireflyUniforms.uTime.value = elapsed;
    fireflyUniforms.uColA.value.lerp(paletteTargets.auroraA, cRate);
    fireflyUniforms.uColB.value.lerp(paletteTargets.auroraB, cRate);
    fireflyUniforms.uPulse.value = auroraUniforms.uPulse.value;
    fireflyUniforms.uVisibility.value = vis;
    fireflyUniforms.uLightMode.value = lm;
    fireflyUniforms.uWarp.value = state.timeWarpBlend;

    // Update floating wish lanterns + mirror lake reflections
    lanternMat.uniforms.uTime.value = elapsed;
    lanternMat.uniforms.uPulse.value = auroraUniforms.uPulse.value;
    lanternMat.uniforms.uVisibility.value = vis;
    lanternMat.uniforms.uLightMode.value = lm;

    const dir = lerp(1.0, -1.5, state.timeWarpBlend);
    for (let i = 0; i < lanterns.length; i++) {
      const l = lanterns[i];
      l.y += (l.riseSpeed * (1.0 + state.resonance * 0.55)) * dir * dt;
      if (l.y > 14.2) l.y = 0.85;
      if (l.y < 0.85) l.y = 14.2;

      const sx = l.baseX + Math.sin(elapsed * 0.38 + l.swayPhase) * l.swayAmp;
      const sz = l.baseZ + Math.cos(elapsed * 0.31 + l.swayPhase) * l.swayAmp * 0.7;
      l.holder.position.set(sx, l.y, sz);
      l.holder.rotation.z = Math.sin(elapsed * 0.85 + l.swayPhase) * 0.08;
      l.holder.rotation.y = elapsed * 0.14 + l.swayPhase;

      // Soft horizon fade in at bottom & sky fade out at top
      const fadeBot = clamp((l.y - 0.85) / 1.4, 0, 1);
      const fadeTop = clamp((14.2 - l.y) / 2.6, 0, 1);
      const lifeEnv = fadeBot * fadeTop;
      const flicker = 0.88 + 0.12 * Math.sin(elapsed * 5.2 + l.swayPhase * 3.0);

      l.holder.scale.setScalar(l.scale * (0.72 + lifeEnv * 0.28));
      l.halo.material.opacity = 0.44 * lifeEnv * flicker * (1.0 + state.audioPulse * 0.32) * (1.0 - lm * 0.65) * vis;

      // Mirror-lake shimmer reflection stronger when lantern is nearer the water
      const nearLake = clamp(1.0 - (l.y - 1.0) / 8.5, 0, 1);
      l.refl.position.set(sx, -Math.min(1.6, l.y * 0.24), sz);
      l.refl.material.opacity = 0.24 * nearLake * lifeEnv * flicker * (1.0 - lm * 0.82) * vis;
    }
  }

  return {
    dreamscapeGroup,
    setPixelRatio,
    update
  };
}
