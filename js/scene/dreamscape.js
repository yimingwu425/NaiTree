/* global THREE */
import { clamp, lerp } from '../utils.js';

/**
 * MochiTree Dreamscape Atmospheric Layer (Refined Blue-Hour Edition):
 *  1. Restrained Distant Midnight-Silk Aurora Wash (Preserves Dark Negative Space)
 *  2. Sculpted Rounded 3D Washi Sky Lanterns (LatheGeometry Dome + Inner Candle Flame)
 *  3. Season-Reactive Bioluminescent Summer Fireflies (Bloom in Mirror Reflection & Inverted Summer!)
 *  4. Hand-Painted Crescent Moon + Subtle Low Distant Horizon Mist (Zero Overexposed Cloud Band)
 */
export function createDreamscape({ scene, state, textures }) {
  const dreamscapeGroup = new THREE.Group();
  scene.add(dreamscapeGroup);

  // =========================================================================
  // 1. Restrained Distant Silk Aurora Curtains (2 Delicate Far Ribbons)
  // =========================================================================
  const auroraGroup = new THREE.Group();
  dreamscapeGroup.add(auroraGroup);

  const auroraUniforms = {
    uTime: { value: 0 },
    uColA: { value: new THREE.Color('#ffe08a') },
    uColB: { value: new THREE.Color('#48c8b0') },
    uColC: { value: new THREE.Color('#7b8cde') },
    uPulse: { value: 0 },
    uVisibility: { value: 1.0 },
    uWarp: { value: 0.0 },
    uSeasonBlend: { value: 0.0 }
  };

  function createAuroraRibbonGeometry({ radius, arcSpan, arcCenter, baseY, height, segU = 72, segV = 16, phase = 0 }) {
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
        const drape = Math.sin(u * Math.PI * 3.0 + phase) * 1.9 + Math.cos(u * Math.PI * 5.0 - phase) * 0.7;
        const r = radius + drape + v * 1.4;
        positions[p++] = Math.sin(ang) * r;
        positions[p++] = baseY + Math.sin(u * Math.PI) * 1.2 + v * height;
        positions[p++] = -Math.cos(ang) * r;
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
        uWarp: auroraUniforms.uWarp,
        uSeasonBlend: auroraUniforms.uSeasonBlend,
        uLayerSeed: { value: layerSeed },
        uOpacityScale: { value: opacityScale }
      },
      vertexShader: `
        uniform float uTime;
        uniform float uLayerSeed;
        uniform float uWarp;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float t = uTime * mix(1.0, -1.6, uWarp);
          float sway = sin(uv.x * 8.0 + t * 0.40 + uLayerSeed) * 1.1;
          pos.x += sway * (0.35 + uv.y * 0.65);
          pos.z += cos(uv.x * 6.5 + t * 0.32 + uLayerSeed) * 0.85 * (0.4 + uv.y * 0.6);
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
        uniform float uWarp;
        uniform float uSeasonBlend;
        uniform float uLayerSeed;
        uniform float uOpacityScale;
        varying vec2 vUv;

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

        void main() {
          float t = uTime * mix(1.0, -1.6, uWarp);
          float edgeX = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x));
          float edgeY = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.32, 1.0, vUv.y));
          float xWarp = vUv.x * 7.5 + sin(vUv.y * 2.4 - t * 0.24 + uLayerSeed) * 0.45;
          float n1 = vnoise(vec2(xWarp + t * 0.08, vUv.y * 1.1 + uLayerSeed));
          float n2 = vnoise(vec2(xWarp * 2.1 - t * 0.11, vUv.y * 1.8 + uLayerSeed * 2.0));
          float rays = pow(clamp(n1 * 0.58 + n2 * 0.52, 0.0, 1.0), 1.6);
          float skirt = exp(-pow((vUv.y - 0.16) / 0.14, 2.0)) * 0.85;
          float intensity = (rays + skirt * n1) * edgeX * edgeY;

          vec3 winterCol = mix(uColB, uColA, smoothstep(0.06, 0.46, vUv.y));
          winterCol = mix(winterCol, uColC, smoothstep(0.36, 0.88, vUv.y) * 0.72);
          vec3 summerCol = mix(vec3(0.96, 0.56, 0.74), vec3(1.0, 0.82, 0.58), vUv.y);
          vec3 col = mix(winterCol, summerCol, uSeasonBlend * 0.75);

          float alpha = clamp(intensity * uOpacityScale * (1.0 + uPulse * 0.30) * uVisibility, 0.0, 0.36);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
  }

  const auroraSpecs = [
    { radius: 17.5, arcSpan: Math.PI * 1.05, arcCenter: -0.15, baseY: 3.4, height: 8.0, phase: 0.4, seed: 1.2, op: 0.24 },
    { radius: 21.5, arcSpan: Math.PI * 1.15, arcCenter: 0.30,  baseY: 4.5, height: 8.6, phase: 2.8, seed: 4.1, op: 0.17 }
  ];
  auroraSpecs.forEach((sp) => {
    const mesh = new THREE.Mesh(createAuroraRibbonGeometry(sp), makeAuroraMaterial(sp.seed, sp.op));
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    auroraGroup.add(mesh);
  });

  // =========================================================================
  // 2. Season-Reactive Bioluminescent Fireflies
  //    (Whisper-subtle in Winter Night -> Lush Glowing Swarm in Summer Mirror!)
  // =========================================================================
  const FIREFLY_COUNT = 110;
  const ffBasePos = new Float32Array(FIREFLY_COUNT * 3);
  const ffSeeds = new Float32Array(FIREFLY_COUNT * 4);
  for (let i = 0; i < FIREFLY_COUNT; i++) {
    const ang = Math.random() * Math.PI * 2;
    const nearLake = i < 55;
    const r = nearLake ? (1.8 + Math.random() * 6.8) : (1.6 + Math.random() * 5.2);
    const y = nearLake ? (0.30 + Math.random() * 2.2) : (1.2 + Math.random() * 6.4);
    ffBasePos[i * 3] = Math.cos(ang) * r;
    ffBasePos[i * 3 + 1] = y;
    ffBasePos[i * 3 + 2] = Math.sin(ang) * r;
    ffSeeds[i * 4] = Math.random() * Math.PI * 2;
    ffSeeds[i * 4 + 1] = 0.65 + Math.random() * 1.1;
    ffSeeds[i * 4 + 2] = (Math.random() < 0.5 ? 1 : -1) * (0.04 + Math.random() * 0.08);
    ffSeeds[i * 4 + 3] = Math.random();
  }

  const fireflyGeo = new THREE.BufferGeometry();
  fireflyGeo.setAttribute('position', new THREE.BufferAttribute(ffBasePos, 3));
  fireflyGeo.setAttribute('aSeed', new THREE.BufferAttribute(ffSeeds, 4));

  const fireflyUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
    uColA: { value: new THREE.Color('#ffe08a') },
    uColB: { value: new THREE.Color('#6ee7b7') },
    uPulse: { value: 0 },
    uVisibility: { value: 1.0 },
    uWarp: { value: 0.0 },
    uSeasonBlend: { value: 0.0 }
  };

  const fireflyMat = new THREE.ShaderMaterial({
    uniforms: fireflyUniforms,
    vertexShader: `
      attribute vec4 aSeed;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uPulse;
      uniform float uWarp;
      uniform float uSeasonBlend;
      varying float vGlow;
      varying float vTint;

      void main() {
        float t = uTime * mix(1.0, -1.6, uWarp);
        float ang = t * aSeed.z;
        float ca = cos(ang);
        float sa = sin(ang);
        vec3 base = vec3(
          position.x * ca - position.z * sa,
          position.y,
          position.x * sa + position.z * ca
        );
        // Lightweight organic harmonic drift (avoids heavy 3D simplex noise in vertex shader)
        vec3 drift = vec3(
          sin(t * 0.55 + base.y * 0.7 + aSeed.x) * 0.72,
          cos(t * 0.48 + base.x * 0.6 + aSeed.x * 1.3) * 0.42,
          sin(t * 0.52 + base.z * 0.7 - aSeed.x) * 0.72
        );
        vec3 pos = base + drift * (0.75 + uSeasonBlend * 0.55);
        pos.y = max(0.24, pos.y);

        float breathe = 0.5 + 0.5 * sin(uTime * (1.2 + aSeed.y * 0.7) + aSeed.x);
        // In winter only ~30% of fireflies whisper faintly; in summer mirror 100% glow richly!
        float winterMask = smoothstep(0.68, 0.95, aSeed.w);
        float seasonPresence = mix(winterMask * 0.45, 1.0, uSeasonBlend);
        vGlow = pow(breathe, 1.8) * seasonPresence * (0.75 + uPulse * 0.35);
        vTint = aSeed.w;

        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPos;
        float size = (58.0 + aSeed.y * 72.0) * (0.70 + vGlow * 0.45) * uPixelRatio / max(1.2, -mvPos.z);
        gl_PointSize = clamp(size, 3.5, 36.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColA;
      uniform vec3 uColB;
      uniform float uVisibility;
      uniform float uSeasonBlend;
      varying float vGlow;
      varying float vTint;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        if (d > 1.0) discard;
        float core = exp(-d * d * 11.0);
        float halo = exp(-d * d * 3.0) * 0.42;
        vec3 winterCol = mix(vec3(1.0, 0.88, 0.56), uColA, 0.35);
        vec3 summerCol = mix(vec3(1.0, 0.90, 0.52), vec3(0.56, 0.98, 0.72), smoothstep(0.3, 0.9, vTint));
        vec3 col = mix(winterCol, summerCol, uSeasonBlend);
        col = mix(col, vec3(1.0, 0.99, 0.94), core * 0.75);
        float alpha = clamp((core + halo) * vGlow * uVisibility, 0.0, 0.95);
        if (alpha < 0.006) discard;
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
  // 3. Sculpted Rounded 3D Washi Sky Lanterns (True Curved Dome, NOT Paper Cups!)
  // =========================================================================
  const LANTERN_COUNT = 12;
  const lanternGroup = new THREE.Group();
  dreamscapeGroup.add(lanternGroup);

  // Build an authentic curved Tangled/Ghibli rounded paper-lantern profile via LatheGeometry
  const lanternProfile = [
    new THREE.Vector2(0.145, -0.27), // Narrow wooden collar opening
    new THREE.Vector2(0.195, -0.22),
    new THREE.Vector2(0.268, -0.10),
    new THREE.Vector2(0.305,  0.04), // Soft bulging lantern belly
    new THREE.Vector2(0.285,  0.17),
    new THREE.Vector2(0.215,  0.26), // Rounded upper shoulder
    new THREE.Vector2(0.110,  0.305),
    new THREE.Vector2(0.001,  0.318) // Closed domed crown
  ];
  const lanternBodyGeo = new THREE.LatheGeometry(lanternProfile, 18);
  const lanternCollarGeo = new THREE.TorusGeometry(0.145, 0.014, 8, 18);
  lanternCollarGeo.rotateX(Math.PI * 0.5);
  const lanternCollarMat = new THREE.MeshBasicMaterial({ color: 0x2c1608 });

  const lanternMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uVisibility: { value: 1.0 }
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
      varying vec2 vUv;
      varying vec3 vNormalDir;
      varying vec3 vViewDir;

      void main() {
        // Warm internal candlelight brightest at the lower belly, softening to deep amber at the crown
        float flame = exp(-pow((vUv.y - 0.24) / 0.26, 2.0));
        float crownDark = smoothstep(0.62, 1.0, vUv.y);
        float ndv = abs(dot(normalize(vNormalDir), normalize(vViewDir)));
        float rim = pow(clamp(1.0 - ndv, 0.0, 1.0), 1.8);

        // Subtle curved vertical bamboo ribs
        float ribWave = abs(sin(vUv.x * 25.1327));
        float bambooRib = 1.0 - smoothstep(0.0, 0.11, ribWave);

        vec3 deepAmber = vec3(0.68, 0.24, 0.06);
        vec3 warmHoney = vec3(1.0, 0.66, 0.24);
        vec3 candleCore = vec3(1.0, 0.96, 0.78);

        vec3 col = mix(warmHoney, deepAmber, crownDark * 0.75);
        col = mix(col, candleCore, flame * 0.84);
        col += vec3(1.0, 0.76, 0.34) * rim * 0.22;
        col = mix(col, vec3(0.24, 0.10, 0.04), bambooRib * 0.30);
        col *= 1.08 + uPulse * 0.20;

        float alpha = clamp((0.90 + flame * 0.10) * uVisibility, 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide
  });

  const lanterns = [];
  for (let i = 0; i < LANTERN_COUNT; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const lane = Math.floor(i / 2) / (LANTERN_COUNT / 2);
    const spread = side * (0.34 + lane * 1.12) * Math.PI * 0.56;
    const radius = 8.4 + (i % 4) * 2.1 + Math.random() * 1.8;
    const x = Math.sin(spread) * radius;
    const z = -Math.cos(spread) * radius + 0.8;
    const y = 1.4 + ((i * 0.37) % 1.0) * 8.4;

    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    const sc = 0.66 + (i % 3) * 0.14;
    holder.scale.setScalar(sc);

    holder.add(new THREE.Mesh(lanternBodyGeo, lanternMat));
    const collar = new THREE.Mesh(lanternCollarGeo, lanternCollarMat);
    collar.position.y = -0.268;
    holder.add(collar);

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: textures.warmGlowTex,
      color: 0xffb85c,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    halo.scale.set(1.85, 1.85, 1);
    halo.position.y = -0.05;
    holder.add(halo);
    lanternGroup.add(holder);

    lanterns.push({
      holder,
      halo,
      baseX: x,
      baseZ: z,
      y,
      riseSpeed: 0.14 + Math.random() * 0.12,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 0.26 + Math.random() * 0.28,
      scale: sc
    });
  }

  // =========================================================================
  // 4. Painterly Crescent Moon & Whisper-Thin Distant Horizon Mist
  //    (Completely replaces the glaring white mid-sky cloud band!)
  // =========================================================================
  const ghibliSkyGroup = new THREE.Group();
  dreamscapeGroup.add(ghibliSkyGroup);

  const moonUniforms = {
    uTime: { value: 0 },
    uVisibility: { value: 1.0 },
    uTint: { value: new THREE.Color('#fff0c4') }
  };

  const moonDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 3.6),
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
          float mainDisc = 1.0 - smoothstep(0.30, 0.355, r);
          float shadowDisc = 1.0 - smoothstep(0.27, 0.335, length(p - vec2(0.14, 0.08)));
          float crescent = clamp(mainDisc - shadowDisc * 0.92, 0.0, 1.0);
          float earthshine = mainDisc * 0.08;
          float halo = exp(-r * r * 5.2) * 0.32 + pow(max(0.0, 1.0 - r), 2.8) * 0.14;
          vec3 col = mix(uTint, vec3(1.0, 0.98, 0.92), crescent * 0.7) * (crescent * 1.18 + earthshine)
                   + mix(vec3(0.58, 0.74, 0.96), uTint, 0.45) * halo;
          float alpha = clamp((crescent + earthshine + halo) * uVisibility, 0.0, 0.96);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  moonDisc.position.set(-9.2, 9.6, -24.0);
  moonDisc.renderOrder = 1;
  ghibliSkyGroup.add(moonDisc);

  // Subtle low distant twilight horizon mist (dark blue-hour atmosphere, never white!)
  const mistUniforms = {
    uTime: { value: 0 },
    uTint: { value: new THREE.Color('#13284c') },
    uVisibility: { value: 1.0 },
    uSeasonBlend: { value: 0.0 }
  };

  const horizonMistGeo = new THREE.CylinderGeometry(28.0, 28.0, 3.2, 48, 1, true);
  const horizonMistMat = new THREE.ShaderMaterial({
    uniforms: mistUniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uTint;
      uniform float uVisibility;
      uniform float uSeasonBlend;
      varying vec2 vUv;
      void main() {
        float wisp = 0.65 + 0.35 * sin(vUv.x * 18.8495 - uTime * 0.06) * cos(vUv.x * 6.283 + uTime * 0.04);
        float vertical = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.42, 1.0, vUv.y));
        vec3 col = mix(uTint, vec3(0.24, 0.16, 0.30), uSeasonBlend * 0.65);
        float alpha = vertical * wisp * 0.19 * uVisibility;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide
  });

  const horizonMistMesh = new THREE.Mesh(horizonMistGeo, horizonMistMat);
  horizonMistMesh.position.y = 1.1;
  horizonMistMesh.renderOrder = 1;
  ghibliSkyGroup.add(horizonMistMesh);

  function setPixelRatio(dpr) {
    fireflyUniforms.uPixelRatio.value = Math.min(dpr, 1.75);
  }

  function applySeasonVisuals(effectiveSeason) {
    auroraUniforms.uSeasonBlend.value = effectiveSeason;
    fireflyUniforms.uSeasonBlend.value = effectiveSeason;
    mistUniforms.uSeasonBlend.value = effectiveSeason;
  }

  function update(dt, elapsed, paletteTargets, cRate, spaceDarkness = 0) {
    const vis = clamp(1.0 - spaceDarkness * 1.35, 0.0, 1.0);
    dreamscapeGroup.visible = vis > 0.005;
    if (!dreamscapeGroup.visible) return;

    const pulse = clamp(state.audioPulse * 0.58 + state.resonance * 0.42 + state.auroraBoost * 0.32, 0, 1.4);
    const dir = lerp(1.0, -1.65, state.timeWarpBlend);

    auroraUniforms.uTime.value = elapsed;
    auroraUniforms.uColA.value.lerp(paletteTargets.auroraA, cRate);
    auroraUniforms.uColB.value.lerp(paletteTargets.auroraB, cRate);
    auroraUniforms.uColC.value.lerp(paletteTargets.auroraC, cRate);
    auroraUniforms.uPulse.value = lerp(auroraUniforms.uPulse.value, pulse, Math.min(1, dt * 4.5));
    auroraUniforms.uVisibility.value = vis;
    auroraUniforms.uWarp.value = state.timeWarpBlend;

    fireflyUniforms.uTime.value = elapsed;
    fireflyUniforms.uColA.value.copy(auroraUniforms.uColA.value);
    fireflyUniforms.uColB.value.copy(auroraUniforms.uColB.value);
    fireflyUniforms.uPulse.value = auroraUniforms.uPulse.value;
    fireflyUniforms.uVisibility.value = vis;
    fireflyUniforms.uWarp.value = state.timeWarpBlend;

    applySeasonVisuals(state.seasonBlend);

    lanternMat.uniforms.uTime.value = elapsed;
    lanternMat.uniforms.uPulse.value = auroraUniforms.uPulse.value;
    lanternMat.uniforms.uVisibility.value = vis;

    for (let i = 0; i < lanterns.length; i++) {
      const l = lanterns[i];
      l.y += (l.riseSpeed * (1.0 + state.resonance * 0.55)) * dir * dt;
      if (l.y > 10.6) l.y = 0.85;
      if (l.y < 0.85) l.y = 10.6;

      const sx = l.baseX + Math.sin(elapsed * 0.40 + l.swayPhase) * l.swayAmp;
      const sz = l.baseZ + Math.cos(elapsed * 0.34 + l.swayPhase) * l.swayAmp * 0.72;
      l.holder.position.set(sx, l.y, sz);
      l.holder.rotation.z = Math.sin(elapsed * 0.85 + l.swayPhase) * 0.08;
      l.holder.rotation.y = elapsed * 0.14 + l.swayPhase;

      const fadeBot = clamp((l.y - 0.85) / 1.1, 0, 1);
      const fadeTop = clamp((10.6 - l.y) / 2.2, 0, 1);
      const lifeEnv = fadeBot * fadeTop;
      const flicker = 0.90 + 0.10 * Math.sin(elapsed * 5.2 + l.swayPhase * 3.0);

      l.holder.scale.setScalar(l.scale * (0.78 + lifeEnv * 0.22));
      l.halo.material.opacity = 0.44 * lifeEnv * flicker * (1.0 + state.audioPulse * 0.28) * vis;
    }

    moonUniforms.uTime.value = elapsed;
    moonUniforms.uVisibility.value = vis;

    mistUniforms.uTime.value = elapsed;
    mistUniforms.uTint.value.lerp(paletteTargets.skyMid, cRate);
    mistUniforms.uVisibility.value = vis;
  }

  return {
    dreamscapeGroup,
    lanternBodyGeo,
    lanternCollarGeo,
    lanternCollarMat,
    setPixelRatio,
    applySeasonVisuals,
    update
  };
}
