/* global THREE */
import { clamp, lerp } from '../utils.js';

/**
 * MochiTree Dreamscape Atmospheric Layer (Fusing GitHub Three.js / GLSL shader art):
 *  1. Vivid 3D Volumetric Flowing Silk Aurora Curtains + Mirror Lake Aurora Reflections
 *  2. Midground Candle-Lit Floating Sky Wish Lanterns (Tangled / Studio Ghibli style) + Water Reflections
 *  3. GPU 3D Divergence-Free Curl-Noise Bioluminescent Firefly Orbs
 *  4. Tilted Holographic Celestial Starlight Orbital Rings + Mirror-Lake Harmonic Resonance Caustics
 *
 * Strictly Apple-Metal / Safari WebGL compliant (zero reversed smoothstep).
 */
export function createDreamscape({ scene, state, textures }) {
  const dreamscapeGroup = new THREE.Group();
  scene.add(dreamscapeGroup);

  // =========================================================================
  // 1. Vivid 3D Volumetric Flowing Silk Aurora Curtains (+ Lake Reflection)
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
    segU = 110,
    segV = 26,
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
        const drape = Math.sin(u * Math.PI * 3.0 + phase) * 1.85 + Math.cos(u * Math.PI * 5.0 - phase) * 0.72;
        const r = radius + drape + v * 1.25;
        const x = Math.sin(ang) * r;
        const z = -Math.cos(ang) * r;
        const arch = Math.sin(u * Math.PI) * 1.35;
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
          float dir = mix(1.0, -1.7, uWarp);
          float t = uTime * dir;
          float sway = sin(uv.x * 9.0 + t * 0.48 + uLayerSeed) * 1.15
                     + cos(uv.x * 16.0 - t * 0.34 + uLayerSeed * 1.7) * 0.48;
          float lift = sin(uv.x * 5.2 - t * 0.30 + uLayerSeed) * 0.62;
          pos.x += sway * (0.35 + uv.y * 0.65);
          pos.z += cos(uv.x * 7.5 + t * 0.38 + uLayerSeed) * 0.95 * (0.4 + uv.y * 0.6);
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
            p = p * 2.02 + vec2(11.3, 5.7);
            a *= 0.5;
          }
          return s;
        }

        void main() {
          float dir = mix(1.0, -1.65, uWarp);
          float t = uTime * dir;

          float edgeX = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
          float edgeBottom = smoothstep(0.0, 0.18, vUv.y);
          float edgeTop = 1.0 - smoothstep(0.30, 1.0, vUv.y);
          float verticalRibbon = edgeBottom * pow(max(0.0, edgeTop), 1.15);

          // Crisp shimmering vertical aurora silk folds with hand-painted gouache dry-brush texture
          float xWarp = vUv.x * 8.5 + sin(vUv.y * 2.6 - t * 0.30 + uLayerSeed) * 0.52;
          float curtainA = fbm(vec2(xWarp + t * 0.10, vUv.y * 0.95 - t * 0.05 + uLayerSeed));
          float curtainB = fbm(vec2(xWarp * 2.3 - t * 0.13, vUv.y * 1.65 + uLayerSeed * 2.1));
          float dryBrushGrain = vnoise(vec2(vUv.x * 64.0, vUv.y * 6.5 - t * 0.12 + uLayerSeed));
          float fineRays = pow(clamp(curtainA * 0.62 + curtainB * 0.58, 0.0, 1.0), 1.24) * (0.76 + 0.44 * dryBrushGrain);

          // Vivid glowing watercolor-wash silk ribbon base edge (iconic Studio Ghibli sky aurora!)
          float skirt = exp(-pow((vUv.y - 0.15) / 0.13, 2.0)) * 1.25;
          float intensity = (fineRays * 1.38 + skirt * (0.45 + curtainA * 0.9)) * edgeX * verticalRibbon;

          // Subtle stepped painterly pigment banding inside the aurora wash
          float washBand = smoothstep(0.18, 0.82, curtainA);
          vec3 col = mix(uColB, uColA, smoothstep(0.05, 0.40, vUv.y + (dryBrushGrain - 0.5) * 0.08));
          col = mix(col, uColC, smoothstep(0.32, 0.86, vUv.y) * 0.82 + smoothstep(-0.9, 0.9, vWave) * 0.25);
          col = mix(col, col * vec3(1.08, 1.04, 0.94), washBand * 0.25);
          col += vec3(0.98, 0.97, 0.90) * (skirt * fineRays * 0.36);

          float musicGlow = 1.0 + uPulse * 0.45;
          float lightFade = mix(1.0, 0.22, uLightMode);
          float alpha = clamp(intensity * uOpacityScale * musicGlow * lightFade * uVisibility, 0.0, 0.74);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col * (1.24 + uPulse * 0.26), alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
  }

  // Sweeping mid-sky aurora ribbons framed directly behind MochiTree
  const auroraSpecs = [
    { radius: 12.2, arcSpan: Math.PI * 1.15, arcCenter: 0.0,   baseY: 2.1, height: 8.2, phase: 0.3, seed: 1.1, op: 0.62 },
    { radius: 15.2, arcSpan: Math.PI * 1.28, arcCenter: 0.25,  baseY: 3.1, height: 9.0, phase: 2.4, seed: 3.7, op: 0.50 },
    { radius: 10.6, arcSpan: Math.PI * 0.95, arcCenter: -0.32, baseY: 1.5, height: 6.8, phase: 4.5, seed: 6.2, op: 0.44 }
  ];

  auroraSpecs.forEach((sp) => {
    const geo = createAuroraRibbonGeometry(sp);
    const mat = makeAuroraMaterial(sp.seed, sp.op);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    auroraGroup.add(mesh);
  });

  // Soft mirrored aurora shimmer under the obsidian lake
  const auroraMirror = new THREE.Mesh(
    createAuroraRibbonGeometry({ radius: 12.2, arcSpan: Math.PI * 1.12, arcCenter: 0.0, baseY: 1.8, height: 6.4, phase: 0.3 }),
    makeAuroraMaterial(1.1, 0.24)
  );
  auroraMirror.scale.y = -0.58;
  auroraMirror.frustumCulled = false;
  auroraMirror.renderOrder = 2;
  auroraGroup.add(auroraMirror);

  // =========================================================================
  // 2. Tilted Holographic Celestial Starlight Orbital Rings + Gliding Pearls
  // =========================================================================
  const ringsGroup = new THREE.Group();
  ringsGroup.position.set(0, 3.65, 0);
  dreamscapeGroup.add(ringsGroup);

  const ringUniforms = {
    uTime: { value: 0 },
    uColA: { value: new THREE.Color('#ffdf7d') },
    uColB: { value: new THREE.Color('#2ce09b') },
    uColC: { value: new THREE.Color('#f46d85') },
    uPulse: { value: 0 },
    uVisibility: { value: 1.0 },
    uLightMode: { value: 0.0 },
    uWarp: { value: 0.0 }
  };

  function makeOrbitalRing(radius, tubeWidth, tiltX, tiltZ, speed, seed) {
    const holder = new THREE.Group();
    holder.rotation.set(tiltX, 0, tiltZ);

    const geo = new THREE.RingGeometry(radius - tubeWidth * 0.5, radius + tubeWidth * 0.5, 128, 1);
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: ringUniforms.uTime,
        uColA: ringUniforms.uColA,
        uColB: ringUniforms.uColB,
        uColC: ringUniforms.uColC,
        uPulse: ringUniforms.uPulse,
        uVisibility: ringUniforms.uVisibility,
        uLightMode: ringUniforms.uLightMode,
        uWarp: ringUniforms.uWarp,
        uSeed: { value: seed }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vPos;
        void main() {
          vUv = uv;
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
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
        uniform float uSeed;
        varying vec2 vUv;
        varying vec3 vPos;

        void main() {
          float dir = mix(1.0, -1.8, uWarp);
          float t = uTime * dir;
          float ang = atan(vPos.z, vPos.x);

          // Radial filament softness across ribbon width
          float radial = 1.0 - abs(vUv.y * 2.0 - 1.0);
          float coreLine = pow(max(0.0, radial), 4.0);
          float softHalo = pow(max(0.0, radial), 1.4) * 0.45;

          // Flowing luminous comet arcs + delicate starlight ticks around the ring
          float flow1 = pow(0.5 + 0.5 * sin(ang * 2.0 - t * 0.95 + uSeed), 2.2);
          float flow2 = pow(0.5 + 0.5 * sin(ang * 5.0 + t * 1.45 - uSeed), 3.0);
          float fineTicks = 0.65 + 0.35 * sin(ang * 48.0 - t * 0.6);

          float energy = (coreLine * (0.45 + flow1 * 0.95 + flow2 * 0.55) + softHalo * (0.35 + flow1 * 0.65)) * fineTicks;

          vec3 col = mix(uColA, uColB, 0.5 + 0.5 * sin(ang + t * 0.5 + uSeed));
          col = mix(col, uColC, flow2 * 0.48);
          col = mix(col, vec3(1.0, 0.99, 0.95), coreLine * flow1 * 0.65);

          float alpha = clamp(energy * (0.62 + uPulse * 0.45) * mix(1.0, 0.42, uLightMode) * uVisibility, 0.0, 0.92);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col * (1.25 + uPulse * 0.3), alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });

    const ringMesh = new THREE.Mesh(geo, mat);
    ringMesh.frustumCulled = false;
    ringMesh.renderOrder = 7;
    holder.add(ringMesh);

    // 3 luminous pearl nodes gliding along this celestial ring
    const pearls = [];
    for (let k = 0; k < 3; k++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: textures.warmGlowTex,
        color: k % 2 === 0 ? 0xfff4c2 : 0xa5f3fc,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      sp.scale.set(0.62, 0.62, 1);
      holder.add(sp);
      pearls.push({ sp, offset: (k / 3) * Math.PI * 2 });
    }

    ringsGroup.add(holder);
    return { holder, radius, speed, pearls };
  }

  const orbitalRings = [
    makeOrbitalRing(4.55, 0.22, 0.28,  0.22,  0.18, 0.0),
    makeOrbitalRing(5.45, 0.18, -0.34, -0.25, -0.14, 2.2)
  ];

  // Mirror-Lake Concentric Starlight Resonance Caustic Ring right on the water surface!
  const lakeRingGeo = new THREE.RingGeometry(2.6, 8.6, 96, 1);
  lakeRingGeo.rotateX(-Math.PI / 2);
  const lakeRingMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: ringUniforms.uTime,
      uColA: ringUniforms.uColA,
      uColB: ringUniforms.uColB,
      uPulse: ringUniforms.uPulse,
      uVisibility: ringUniforms.uVisibility,
      uLightMode: ringUniforms.uLightMode,
      uWarp: ringUniforms.uWarp
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColA;
      uniform vec3 uColB;
      uniform float uPulse;
      uniform float uVisibility;
      uniform float uLightMode;
      uniform float uWarp;
      varying vec3 vPos;

      void main() {
        float r = length(vPos.xz);
        float ang = atan(vPos.z, vPos.x);
        float dir = mix(1.0, -1.6, uWarp);
        float t = uTime * dir;

        // Soft inner & outer edge fade (strictly ascending smoothstep)
        float env = smoothstep(2.6, 3.6, r) * (1.0 - smoothstep(6.2, 8.6, r));

        // Concentric harmonic starlight ripples expanding across the obsidian water
        float waveA = pow(0.5 + 0.5 * sin(r * 3.8 - t * 2.2 + sin(ang * 3.0) * 0.4), 5.0);
        float waveB = pow(0.5 + 0.5 * sin(r * 6.5 - t * 3.1 - ang * 2.0), 6.0);
        float caustic = (waveA * 0.72 + waveB * 0.45) * env;

        vec3 col = mix(uColB, uColA, 0.5 + 0.5 * sin(r * 0.9 - t * 0.6));
        col += vec3(1.0, 0.98, 0.92) * waveB * 0.32;

        float alpha = clamp(caustic * (0.28 + uPulse * 0.42) * mix(1.0, 0.25, uLightMode) * uVisibility, 0.0, 0.65);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col * 1.15, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const lakeCausticRing = new THREE.Mesh(lakeRingGeo, lakeRingMat);
  lakeCausticRing.position.y = 0.035;
  lakeCausticRing.renderOrder = 3;
  dreamscapeGroup.add(lakeCausticRing);

  // =========================================================================
  // 3. GPU 3D Divergence-Free Curl-Noise Bioluminescent Firefly Orbs
  // =========================================================================
  const FIREFLY_COUNT = 260;
  const ffBasePos = new Float32Array(FIREFLY_COUNT * 3);
  const ffSeeds = new Float32Array(FIREFLY_COUNT * 4);

  for (let i = 0; i < FIREFLY_COUNT; i++) {
    const u = Math.random();
    const ang = Math.random() * Math.PI * 2;
    const lakeZone = i < 95;
    const r = lakeZone
      ? (2.2 + Math.pow(Math.random(), 0.72) * 7.2)
      : (1.9 + Math.pow(u, 0.68) * 6.4);
    const y = lakeZone
      ? (0.32 + Math.random() * 2.0)
      : (0.9 + Math.random() * 7.4);

    ffBasePos[i * 3] = Math.cos(ang) * r;
    ffBasePos[i * 3 + 1] = y;
    ffBasePos[i * 3 + 2] = Math.sin(ang) * r;

    ffSeeds[i * 4] = Math.random() * Math.PI * 2;
    ffSeeds[i * 4 + 1] = 0.75 + Math.random() * 1.35;
    ffSeeds[i * 4 + 2] = (Math.random() < 0.5 ? 1 : -1) * (0.05 + Math.random() * 0.09);
    ffSeeds[i * 4 + 3] = Math.random();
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
        return vec3(n1 - n2, n2 - n3, n3 - n1) * 0.62 + vec3(a * 0.28, b * 0.22, -a * 0.25);
      }

      void main() {
        float dir = mix(1.0, -1.65, uWarp);
        float t = uTime * dir;

        float ang = t * aSeed.z;
        float ca = cos(ang);
        float sa = sin(ang);
        vec3 base = vec3(
          position.x * ca - position.z * sa,
          position.y,
          position.x * sa + position.z * ca
        );

        vec3 flow = curlFlow(base * 0.22 + vec3(0.0, t * 0.10, t * 0.06));
        vec3 pos = base + flow * (1.25 + uPulse * 0.38);
        pos.y = max(0.22, pos.y + sin(t * 0.62 + aSeed.x) * 0.30 + uPulse * 0.16);

        float breathe = 0.5 + 0.5 * sin(uTime * (1.45 + aSeed.y * 0.65) + aSeed.x);
        vGlow = pow(breathe, 1.45) * (0.78 + uPulse * 0.55);
        vTint = aSeed.w;

        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPos;
        // Lush, clearly readable bokeh firefly orbs
        float size = (95.0 + aSeed.y * 125.0) * (0.74 + vGlow * 0.45) * uPixelRatio / max(1.0, -mvPos.z);
        gl_PointSize = clamp(size, 5.0, 56.0);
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

        float core = exp(-d * d * 12.0);
        float midHalo = exp(-d * d * 3.2) * 0.52;
        float softBokeh = pow(max(0.0, 1.0 - d), 1.8) * 0.32;
        float shape = core + midHalo + softBokeh;

        vec3 warmGold = vec3(1.0, 0.91, 0.56);
        vec3 palCol = mix(uColA, uColB, smoothstep(0.22, 0.85, vTint));
        vec3 col = mix(warmGold, palCol, 0.45);
        col = mix(col, vec3(1.0, 0.99, 0.96), core * 0.80);

        float alpha = clamp(shape * (0.36 + vGlow * 0.78) * mix(1.0, 0.40, uLightMode) * uVisibility, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const fireflies = new THREE.Points(fireflyGeo, fireflyMat);
  fireflies.frustumCulled = false;
  fireflies.renderOrder = 8;
  dreamscapeGroup.add(fireflies);

  // =========================================================================
  // 4. Midground Candle-Lit Floating Sky Wish Lanterns + Vivid Lake Reflections
  // =========================================================================
  const LANTERN_COUNT = 26;
  const lanternGroup = new THREE.Group();
  dreamscapeGroup.add(lanternGroup);

  const lanternBodyGeo = new THREE.CylinderGeometry(0.32, 0.20, 0.54, 16, 1, false);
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
        // Hand-painted washi-paper sky lantern with warm ink bamboo ribs & glowing candle core
        float flame = exp(-pow((vUv.y - 0.26) / 0.28, 2.0));
        float rim = pow(clamp(1.0 - abs(dot(normalize(vNormalDir), normalize(vViewDir))), 0.0, 1.0), 1.5);
        float ribWave = abs(sin(vUv.x * 18.8495));
        float bambooInk = 1.0 - smoothstep(0.0, 0.14, ribWave);
        float topBotTrim = (1.0 - smoothstep(0.0, 0.08, vUv.y)) + smoothstep(0.92, 1.0, vUv.y);
        float washiFiber = 0.90 + 0.14 * sin(vUv.y * 46.0 + sin(vUv.x * 24.0) * 1.8) * cos(vUv.x * 34.0);

        vec3 warmAmber = vec3(0.98, 0.46, 0.14);
        vec3 honeySilk = vec3(1.0, 0.80, 0.38);
        vec3 candleCore = vec3(1.0, 0.97, 0.84);

        vec3 col = mix(warmAmber, honeySilk, clamp(vUv.y * 0.55 + flame * 0.78, 0.0, 1.0)) * washiFiber;
        col = mix(col, candleCore, flame * 0.78);
        col += honeySilk * rim * 0.30;
        // Delicate hand-inked dark umber bamboo frame lines
        col = mix(col, vec3(0.32, 0.16, 0.07), clamp(bambooInk * 0.42 + topBotTrim * 0.55, 0.0, 0.72));
        col *= 1.12 + uPulse * 0.28;

        float alpha = clamp((0.88 + flame * 0.12) * mix(1.0, 0.65, uLightMode) * uVisibility, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const lanterns = [];
  for (let i = 0; i < LANTERN_COUNT; i++) {
    // Frame left, right, and backdrop cleanly at midground distances (never blocking the center tree!)
    const side = i % 2 === 0 ? -1 : 1;
    const lane = Math.floor(i / 2) / (LANTERN_COUNT / 2); // 0..1
    const spread = side * (0.28 + lane * 1.18) * Math.PI * 0.55;
    const radius = 5.8 + (i % 5) * 1.75 + Math.random() * 1.4;
    const x = Math.sin(spread) * radius;
    const z = -Math.cos(spread) * radius + 1.2;
    const y = 0.9 + ((i * 0.41) % 1.0) * 9.2;

    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    const sc = 0.74 + (i % 4) * 0.16;
    holder.scale.setScalar(sc);

    const body = new THREE.Mesh(lanternBodyGeo, lanternMat);
    holder.add(body);

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: textures.warmGlowTex,
      color: 0xffc66e,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    halo.scale.set(2.35, 2.35, 1);
    halo.position.y = -0.02;
    holder.add(halo);
    lanternGroup.add(holder);

    // Vivid elongated mirror-lake candle shimmer reflection directly beneath each lantern
    const refl = new THREE.Sprite(new THREE.SpriteMaterial({
      map: textures.warmGlowTex,
      color: 0xffb85c,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    refl.scale.set(1.35 * sc, 2.9 * sc, 1);
    refl.position.set(x, -0.10, z);
    lanternGroup.add(refl);

    lanterns.push({
      holder,
      halo,
      refl,
      baseX: x,
      baseZ: z,
      y,
      riseSpeed: 0.17 + Math.random() * 0.14,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.28 + Math.random() * 0.30,
      scale: sc
    });
  }

  // =========================================================================
  // 5. Studio Ghibli Painterly Crescent Moon & Kazuo Oga Impasto Night-Clouds
  // =========================================================================
  const ghibliSkyGroup = new THREE.Group();
  dreamscapeGroup.add(ghibliSkyGroup);

  const moonUniforms = {
    uTime: { value: 0 },
    uVisibility: { value: 1.0 },
    uTint: { value: new THREE.Color('#fff1c4') }
  };

  const moonDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 4.2),
    new THREE.ShaderMaterial({
      uniforms: moonUniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uVisibility;
        uniform vec3 uTint;
        varying vec2 vUv;

        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;

          // Subtle hand-painted watercolor brush edge wobble & pigment wash on crescent moon
          float ang = atan(p.y, p.x);
          float brushEdge = 0.012 * sin(ang * 7.0 + 1.2) + 0.008 * cos(ang * 13.0);
          float mainDisc = 1.0 - smoothstep(0.31 + brushEdge, 0.365 + brushEdge, r);
          float shadowDisc = 1.0 - smoothstep(0.28, 0.345, length(p - vec2(0.14, 0.08)));
          float crescent = clamp(mainDisc - shadowDisc * 0.90, 0.0, 1.0);
          float earthshine = mainDisc * 0.11;

          // Delicate hand-painted watercolor crater mottling inside the moon
          float washMottle = 0.90 + 0.14 * sin(p.x * 16.0 + sin(p.y * 12.0)) * cos(p.y * 14.0 - p.x * 6.0);

          // Soft golden-pearl watercolor bleed moon halo
          float haloInner = exp(-r * r * 4.8) * 0.44 * (0.94 + 0.06 * sin(ang * 5.0));
          float haloOuter = pow(max(0.0, 1.0 - r), 2.3) * 0.24;

          vec3 moonCol = mix(uTint, vec3(1.0, 0.98, 0.91), crescent * 0.65) * washMottle;
          vec3 haloCol = mix(vec3(0.76, 0.85, 1.0), uTint, 0.62);

          vec3 col = moonCol * (crescent * 1.32 + earthshine) + haloCol * (haloInner + haloOuter);
          float alpha = clamp((crescent + earthshine + haloInner + haloOuter) * uVisibility, 0.0, 1.0);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  moonDisc.position.set(-7.6, 8.6, -21.0);
  moonDisc.renderOrder = 1;
  ghibliSkyGroup.add(moonDisc);

  // Soft moon-path reflection shimmering on the mirror lake beneath the crescent moon
  const moonWaterRefl = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.warmGlowTex,
    color: 0xffeec0,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  moonWaterRefl.position.set(-6.4, -0.15, -15.0);
  moonWaterRefl.scale.set(3.2, 6.4, 1);
  ghibliSkyGroup.add(moonWaterRefl);

  // Kazuo Oga 3-Tier Hand-Painted Impasto Twilight Cumulus Clouds along the horizon
  const cloudBandUniforms = {
    uTime: { value: 0 },
    uColA: { value: new THREE.Color('#ffe599') },
    uColB: { value: new THREE.Color('#5de2c4') },
    uVisibility: { value: 1.0 }
  };

  const cloudBandGeo = new THREE.CylinderGeometry(24.5, 24.5, 9.5, 72, 1, true, Math.PI * 0.62, Math.PI * 0.76);
  const cloudBandMat = new THREE.ShaderMaterial({
    uniforms: cloudBandUniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColA;
      uniform vec3 uColB;
      uniform float uVisibility;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbmC(vec2 p) {
        float v = 0.0;
        float a = 0.54;
        for (int i = 0; i < 4; i++) {
          v += a * noise2(p);
          p = p * 2.04 + vec2(7.1, 3.3);
          a *= 0.48;
        }
        return v;
      }

      void main() {
        float edgeX = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
        float edgeY = smoothstep(0.0, 0.24, vUv.y) * (1.0 - smoothstep(0.62, 1.0, vUv.y));

        vec2 p = vec2(vUv.x * 6.2 - uTime * 0.014, vUv.y * 3.1);
        float brushDab = noise2(p * vec2(5.5, 3.8));
        float puffs = fbmC(p) + (brushDab - 0.5) * 0.09;

        // Crisp sculpted Miyazaki cel-cloud silhouette (not blurry digital fog!)
        float puffMask = smoothstep(0.45, 0.58, puffs);

        // 3-tier Kazuo Oga impasto gouache cloud shelves: deep indigo belly -> periwinkle mid -> creamy moonlit crest
        float upperPuff = fbmC(p + vec2(0.06, -0.22));
        float midShelf = smoothstep(0.46, 0.62, upperPuff) * puffMask;
        float crestRim = smoothstep(0.56, 0.72, upperPuff + vUv.y * 0.16) * puffMask;

        vec3 bellyIndigo = vec3(0.08, 0.12, 0.26);
        vec3 midPeriwinkle = mix(vec3(0.24, 0.34, 0.56), uColB * 0.62, 0.26);
        vec3 moonlitCream = mix(vec3(0.95, 0.91, 0.80), uColA, 0.38);

        vec3 col = mix(bellyIndigo, midPeriwinkle, midShelf);
        col = mix(col, moonlitCream, crestRim * 0.88);
        // Subtle gouache dry-brush pigment texture inside the clouds
        col *= 0.93 + 0.14 * brushDab;

        float alpha = clamp(puffMask * edgeX * edgeY * 0.48 * uVisibility, 0.0, 0.56);
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide
  });

  const cloudBandMesh = new THREE.Mesh(cloudBandGeo, cloudBandMat);
  cloudBandMesh.position.y = 4.6;
  cloudBandMesh.renderOrder = 1;
  ghibliSkyGroup.add(cloudBandMesh);

  function setPixelRatio(dpr) {
    fireflyUniforms.uPixelRatio.value = dpr;
  }

  function update(dt, elapsed, paletteTargets, cRate, spaceDarkness = 0) {
    const vis = clamp(1.0 - spaceDarkness * 1.35, 0.0, 1.0);
    dreamscapeGroup.visible = vis > 0.005;
    if (!dreamscapeGroup.visible) return;

    const lm = state.lightModeBlend;
    const pulse = clamp(state.audioPulse * 0.72 + state.resonance * 0.52 + state.auroraBoost * 0.38, 0, 1.75);
    const dir = lerp(1.0, -1.65, state.timeWarpBlend);

    // 1. Sync vivid 3D silk aurora curtains
    auroraUniforms.uTime.value = elapsed;
    auroraUniforms.uColA.value.lerp(paletteTargets.auroraA, cRate);
    auroraUniforms.uColB.value.lerp(paletteTargets.auroraB, cRate);
    auroraUniforms.uColC.value.lerp(paletteTargets.auroraC, cRate);
    auroraUniforms.uPulse.value = lerp(auroraUniforms.uPulse.value, pulse, Math.min(1, dt * 4.5));
    auroraUniforms.uVisibility.value = vis;
    auroraUniforms.uLightMode.value = lm;
    auroraUniforms.uWarp.value = state.timeWarpBlend;

    // 2. Sync tilted holographic celestial orbital rings & mirror lake caustics
    ringUniforms.uTime.value = elapsed;
    ringUniforms.uColA.value.copy(auroraUniforms.uColA.value);
    ringUniforms.uColB.value.copy(auroraUniforms.uColB.value);
    ringUniforms.uColC.value.copy(auroraUniforms.uColC.value);
    ringUniforms.uPulse.value = auroraUniforms.uPulse.value;
    ringUniforms.uVisibility.value = vis;
    ringUniforms.uLightMode.value = lm;
    ringUniforms.uWarp.value = state.timeWarpBlend;

    for (let i = 0; i < orbitalRings.length; i++) {
      const r = orbitalRings[i];
      r.holder.rotation.y += r.speed * dir * dt;
      for (let k = 0; k < r.pearls.length; k++) {
        const p = r.pearls[k];
        const a = p.offset + elapsed * (0.48 + i * 0.16) * dir;
        p.sp.position.set(Math.cos(a) * r.radius, 0, Math.sin(a) * r.radius);
        const s = (0.50 + 0.20 * Math.sin(elapsed * 3.4 + k * 2.0)) * (1.0 + state.audioPulse * 0.25);
        p.sp.scale.set(s, s, 1);
        p.sp.material.opacity = (0.78 + state.audioPulse * 0.22) * (1.0 - lm * 0.55) * vis;
      }
    }

    // 3. Sync GPU 3D curl-noise bioluminescent firefly orbs
    fireflyUniforms.uTime.value = elapsed;
    fireflyUniforms.uColA.value.copy(auroraUniforms.uColA.value);
    fireflyUniforms.uColB.value.copy(auroraUniforms.uColB.value);
    fireflyUniforms.uPulse.value = auroraUniforms.uPulse.value;
    fireflyUniforms.uVisibility.value = vis;
    fireflyUniforms.uLightMode.value = lm;
    fireflyUniforms.uWarp.value = state.timeWarpBlend;

    // 4. Update midground floating sky wish lanterns + water reflections
    lanternMat.uniforms.uTime.value = elapsed;
    lanternMat.uniforms.uPulse.value = auroraUniforms.uPulse.value;
    lanternMat.uniforms.uVisibility.value = vis;
    lanternMat.uniforms.uLightMode.value = lm;

    for (let i = 0; i < lanterns.length; i++) {
      const l = lanterns[i];
      l.y += (l.riseSpeed * (1.0 + state.resonance * 0.65)) * dir * dt;
      if (l.y > 10.6) l.y = 0.75;
      if (l.y < 0.75) l.y = 10.6;

      const sx = l.baseX + Math.sin(elapsed * 0.42 + l.swayPhase) * l.swayAmp;
      const sz = l.baseZ + Math.cos(elapsed * 0.35 + l.swayPhase) * l.swayAmp * 0.72;
      l.holder.position.set(sx, l.y, sz);
      l.holder.rotation.z = Math.sin(elapsed * 0.9 + l.swayPhase) * 0.09;
      l.holder.rotation.y = elapsed * 0.16 + l.swayPhase;

      const fadeBot = clamp((l.y - 0.75) / 1.1, 0, 1);
      const fadeTop = clamp((10.6 - l.y) / 2.0, 0, 1);
      const lifeEnv = fadeBot * fadeTop;
      const flicker = 0.88 + 0.12 * Math.sin(elapsed * 5.4 + l.swayPhase * 3.0);

      l.holder.scale.setScalar(l.scale * (0.76 + lifeEnv * 0.24));
      l.halo.material.opacity = 0.64 * lifeEnv * flicker * (1.0 + state.audioPulse * 0.35) * (1.0 - lm * 0.62) * vis;

      const nearLake = clamp(1.0 - (l.y - 0.8) / 7.5, 0, 1);
      l.refl.position.set(sx, -Math.min(1.4, l.y * 0.22), sz);
      l.refl.material.opacity = 0.38 * nearLake * lifeEnv * flicker * (1.0 - lm * 0.78) * vis;
    }

    // 5. Update Studio Ghibli crescent moon & drifting moonlit clouds
    moonUniforms.uTime.value = elapsed;
    moonUniforms.uVisibility.value = vis;
    moonWaterRefl.material.opacity = (0.24 + 0.05 * Math.sin(elapsed * 1.6)) * vis;

    cloudBandUniforms.uTime.value = elapsed;
    cloudBandUniforms.uColA.value.copy(auroraUniforms.uColA.value);
    cloudBandUniforms.uColB.value.copy(auroraUniforms.uColB.value);
    cloudBandUniforms.uVisibility.value = vis;
  }

  return {
    dreamscapeGroup,
    setPixelRatio,
    update
  };
}
