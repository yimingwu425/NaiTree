/* global THREE */
import { clamp, lerp } from '../utils.js';
import {
  TREE_BASE_Y,
  TREE_HEIGHT,
  TREE_BASE_RADIUS,
  STAR_HOME_Y,
  HAUTE_PALETTES,
  getSpiralPoint
} from '../config.js';

export function createTreeArchitecture({ scene, worldPivot, treeGroup, mirrorGroup, state, textures }) {
  const { warmGlowTex, roseGlowTex } = textures;
  const initPal = HAUTE_PALETTES[0];

  // Pedestal & Core Trunk
  const pedestalGroup = new THREE.Group();
  treeGroup.add(pedestalGroup);

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x121521,
    metalness: 0.72,
    roughness: 0.24
  });
  const brassTrimMat = new THREE.MeshStandardMaterial({
    color: 0xffdf7d,
    emissive: 0xd99b26,
    emissiveIntensity: 0.28,
    metalness: 0.88,
    roughness: 0.18
  });

  const baseDiscOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.78, 0.08, 64), plinthMat);
  baseDiscOuter.position.y = 0.04;
  pedestalGroup.add(baseDiscOuter);

  const baseDiscInner = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.26, 0.11, 64), plinthMat);
  baseDiscInner.position.y = 0.11;
  pedestalGroup.add(baseDiscInner);

  const trimRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.016, 12, 72), brassTrimMat);
  trimRing1.rotation.x = Math.PI * 0.5;
  trimRing1.position.y = 0.082;
  pedestalGroup.add(trimRing1);

  const trimRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.13, 0.018, 12, 64), brassTrimMat);
  trimRing2.rotation.x = Math.PI * 0.5;
  trimRing2.position.y = 0.168;
  pedestalGroup.add(trimRing2);

  const trunkMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.22, TREE_HEIGHT * 0.86, 16),
    new THREE.MeshStandardMaterial({
      color: 0x1e1510,
      emissive: 0x241409,
      emissiveIntensity: 0.12,
      roughness: 0.84,
      metalness: 0.14
    })
  );
  trunkMesh.position.y = TREE_BASE_Y + TREE_HEIGHT * 0.43;
  pedestalGroup.add(trunkMesh);

  // =========================================================================
  // NEW: 3D Chronos Astrolabe Rings (时空星轮 — wakes up with Time Machine!)
  // =========================================================================
  const chronosGroup = new THREE.Group();
  chronosGroup.position.set(0, 3.85, 0);
  worldPivot.add(chronosGroup);

  const chronosRingMats = [];
  const chronosRings = [];
  const ringConfigs = [
    { r: 4.55, tube: 0.014, tiltX: 0.42, tiltZ: 0.24, speedY: 0.22, ticks: 12 },
    { r: 3.92, tube: 0.011, tiltX: -0.58, tiltZ: 0.38, speedY: -0.34, ticks: 24 },
    { r: 5.18, tube: 0.009, tiltX: 0.18, tiltZ: -0.46, speedY: 0.15, ticks: 12 }
  ];

  const tickGeo = new THREE.OctahedronGeometry(0.048, 0);
  ringConfigs.forEach((cfg, idx) => {
    const holder = new THREE.Group();
    holder.rotation.x = cfg.tiltX;
    holder.rotation.z = cfg.tiltZ;

    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(idx === 1 ? initPal.auroraB : initPal.auroraA),
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    chronosRingMats.push(ringMat);

    const torus = new THREE.Mesh(new THREE.TorusGeometry(cfg.r, cfg.tube, 10, 128), ringMat);
    torus.rotation.x = Math.PI * 0.5;
    holder.add(torus);

    // Celestial hour-mark diamonds around the ring
    for (let k = 0; k < cfg.ticks; k++) {
      const a = (k / cfg.ticks) * Math.PI * 2;
      const tick = new THREE.Mesh(tickGeo, ringMat);
      tick.position.set(Math.cos(a) * cfg.r, 0, Math.sin(a) * cfg.r);
      tick.scale.setScalar(k % 3 === 0 ? 1.35 : 0.72);
      holder.add(tick);
    }

    // Glowing orbital time-bead riding along the ring
    const orb = new THREE.Sprite(new THREE.SpriteMaterial({
      map: warmGlowTex,
      color: new THREE.Color(idx === 1 ? initPal.auroraB : initPal.auroraA),
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    orb.scale.set(0.65, 0.65, 1);
    orb.position.set(cfg.r, 0, 0);
    holder.add(orb);

    chronosGroup.add(holder);
    chronosRings.push({ holder, orb, cfg });
  });

  // Sculpted Tiered Velvet Pine-Bough Canopy Core (Daylight Porcelain Gallery volume)
  const pineCoreUniforms = {
    uColDeep: { value: new THREE.Color(initPal.foliage[0]) },
    uColMid: { value: new THREE.Color(initPal.foliage[1]) },
    uColTip: { value: new THREE.Color(initPal.foliage[2]) },
    uOpacity: { value: state.lightModeBlend * 0.88 }
  };
  const pineCoreMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: pineCoreUniforms,
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying float vH;
      void main() {
        vH = uv.y;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColDeep;
      uniform vec3 uColMid;
      uniform vec3 uColTip;
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying float vH;
      void main() {
        if (uOpacity < 0.02) discard;
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vViewDir);
        vec3 lDir = normalize(vec3(0.45, 0.78, 0.55));
        float diff = clamp(dot(n, lDir) * 0.55 + 0.45, 0.0, 1.0);
        float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.1);
        vec3 base = mix(uColDeep, uColMid, smoothstep(0.05, 0.78, diff));
        base = mix(base, uColTip, fres * 0.42 + smoothstep(0.55, 1.0, vH) * 0.14);
        base = pow(max(base, vec3(0.01)), vec3(1.08));
        gl_FragColor = vec4(base, uOpacity);
      }
    `
  });

  const pineCoreGroup = new THREE.Group();
  const CORE_TIERS = 7;
  for (let t = 0; t < CORE_TIERS; t++) {
    const h0 = t / CORE_TIERS;
    const h1 = (t + 1.32) / CORE_TIERS;
    const yBot = TREE_BASE_Y + 0.14 + h0 * (TREE_HEIGHT * 0.86);
    const yTop = TREE_BASE_Y + 0.14 + Math.min(1.0, h1) * (TREE_HEIGHT * 0.96);
    const tierH = Math.max(0.75, yTop - yBot);
    const rBot = TREE_BASE_RADIUS * Math.pow(1.0 - h0, 0.86) * 0.76;
    const rTop = t === CORE_TIERS - 1 ? 0.02 : TREE_BASE_RADIUS * Math.pow(1.0 - Math.min(0.95, h1), 0.86) * 0.44;
    const coneGeo = new THREE.CylinderGeometry(rTop, rBot, tierH, 36, 4, false);
    const pos = coneGeo.attributes.position;
    const lobes = Math.max(6, 12 - t);
    for (let vi = 0; vi < pos.count; vi++) {
      const vx = pos.getX(vi);
      const vy = pos.getY(vi);
      const vz = pos.getZ(vi);
      const rad = Math.hypot(vx, vz);
      if (rad > 0.05) {
        const ang = Math.atan2(vz, vx);
        const bottomFactor = clamp(0.5 - vy / tierH, 0, 1);
        const scallop = 1.0 + 0.11 * Math.cos(ang * lobes + t * 1.15) * (0.35 + 0.65 * bottomFactor);
        pos.setX(vi, vx * scallop);
        pos.setZ(vi, vz * scallop);
        pos.setY(vi, vy - bottomFactor * 0.12 * Math.cos(ang * lobes + t * 1.15));
      }
    }
    coneGeo.computeVertexNormals();
    const tierMesh = new THREE.Mesh(coneGeo, pineCoreMat);
    tierMesh.position.y = (yBot + yTop) * 0.5;
    pineCoreGroup.add(tierMesh);
  }
  treeGroup.add(pineCoreGroup);

  const coreGlowSprites = [];
  for (let k = 0; k < 7; k++) {
    const hk = 0.08 + (k / 6) * 0.78;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: k % 2 === 0 ? warmGlowTex : roseGlowTex,
      color: new THREE.Color(initPal.foliage[k % 2 === 0 ? 3 : 4]),
      transparent: true,
      opacity: 0.13 * (1.0 - hk * 0.42),
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    const radScale = lerp(3.4, 1.15, hk);
    sp.position.set(0, TREE_BASE_Y + hk * TREE_HEIGHT, 0);
    sp.scale.set(radScale, radScale * 0.85, 1);
    treeGroup.add(sp);
    coreGlowSprites.push(sp);
  }

  // 26,500 Volumetric Sculpted Pine Boughs & Prismatic Starburst Bokeh
  const FOLIAGE_COUNT = 26500;
  const foliageUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    uHeart: { value: 0 },
    uScatter: { value: 0 },
    uNebula: { value: 0 },
    uVortex: { value: 0 },
    uHelix: { value: 0 },
    uShimmer: { value: 0.86 },
    uAudioPulse: { value: 0 },
    uEnergyWaveY: { value: -2.0 },
    uLightMode: { value: state.lightModeBlend },
    uPal0: { value: new THREE.Color(initPal.foliage[0]) },
    uPal1: { value: new THREE.Color(initPal.foliage[1]) },
    uPal2: { value: new THREE.Color(initPal.foliage[2]) },
    uPal3: { value: new THREE.Color(initPal.foliage[3]) },
    uPal4: { value: new THREE.Color(initPal.foliage[4]) },
    uPal5: { value: new THREE.Color(initPal.foliage[5]) }
  };

  function buildFoliageSystem(isReflection = false) {
    const geo = new THREE.BufferGeometry();
    const treePos = new Float32Array(FOLIAGE_COUNT * 3);
    const heartPos = new Float32Array(FOLIAGE_COUNT * 3);
    const scatterPos = new Float32Array(FOLIAGE_COUNT * 3);
    const nebulaPos = new Float32Array(FOLIAGE_COUNT * 3);
    const vortexPos = new Float32Array(FOLIAGE_COUNT * 3);
    const helixPos = new Float32Array(FOLIAGE_COUNT * 3);
    const roles = new Float32Array(FOLIAGE_COUNT);
    const tints = new Float32Array(FOLIAGE_COUNT);
    const sizes = new Float32Array(FOLIAGE_COUNT);
    const seeds = new Float32Array(FOLIAGE_COUNT);

    const TIERS = 12;
    for (let i = 0; i < FOLIAGE_COUNT; i++) {
      const i3 = i * 3;
      const rawH = Math.pow(Math.random(), 0.80);
      const tierFloat = rawH * TIERS;
      const tierIdx = Math.floor(tierFloat);
      const tierFrac = tierFloat - tierIdx;

      const h = clamp((tierIdx + Math.pow(tierFrac, 0.72)) / TIERS, 0.005, 0.995);
      const coneR = TREE_BASE_RADIUS * Math.pow(1.0 - h, 0.86);

      const numLobes = Math.max(5, Math.round(13 - h * 7));
      const ang = Math.random() * Math.PI * 2;
      const tierPhase = tierIdx * 1.15;
      const lobeWave = 0.80 + 0.24 * Math.cos(ang * numLobes + tierPhase);
      const tierSkirt = 1.08 - 0.30 * tierFrac;

      const radialRatio = Math.pow(Math.random(), 0.44);
      const isAuraDust = i % 19 === 0;
      const rDist = coneR * lobeWave * tierSkirt * (isAuraDust ? (1.02 + Math.random() * 0.16) : radialRatio);

      const droop = -Math.pow(radialRatio, 1.85) * 0.22 * (1.0 - h * 0.55) + Math.pow(radialRatio, 4.0) * 0.06;
      const yPos = Math.max(0.14, TREE_BASE_Y + h * TREE_HEIGHT + droop);

      treePos[i3]     = Math.cos(ang) * rDist;
      treePos[i3 + 1] = yPos;
      treePos[i3 + 2] = Math.sin(ang) * rDist;

      const ht = Math.random() * Math.PI * 2;
      const hr = 0.72 + Math.random() * 0.34;
      heartPos[i3]     = 16 * Math.pow(Math.sin(ht), 3) * 0.19 * hr;
      heartPos[i3 + 1] = 3.9 + (13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht)) * 0.19 * hr;
      heartPos[i3 + 2] = (Math.random() - 0.5) * 1.35;

      const sa = Math.random() * Math.PI * 2;
      const sr = 0.8 + Math.sqrt(Math.random()) * 7.8;
      scatterPos[i3]     = Math.cos(sa) * sr;
      scatterPos[i3 + 1] = 0.06 + Math.random() * 0.22;
      scatterPos[i3 + 2] = Math.sin(sa) * sr;

      const na = i * 2.39996;
      const ny = 1 - 2 * ((i + 0.5) / FOLIAGE_COUNT);
      const nrh = Math.sqrt(Math.max(0.02, 1 - ny * ny));
      const nr = 3.2 + Math.random() * 5.2;
      nebulaPos[i3]     = Math.cos(na) * nrh * nr;
      nebulaPos[i3 + 1] = 3.8 + ny * nr * 0.65;
      nebulaPos[i3 + 2] = Math.sin(na) * nrh * nr;

      const va = Math.random() * Math.PI * 2;
      const vr = (i % 2 === 0 ? 3.4 : 5.1) + (Math.random() - 0.5) * 0.65;
      const vz = Math.sin(va) * vr;
      vortexPos[i3]     = Math.cos(va) * vr;
      vortexPos[i3 + 1] = 3.75 + vz * 0.34 + (Math.random() - 0.5) * 0.22;
      vortexPos[i3 + 2] = vz * 0.94;

      const hh = i / FOLIAGE_COUNT;
      const helixTurns = 3.4;
      const hAngle = hh * helixTurns * Math.PI * 2;
      const hRadius = 2.15 + Math.sin(hh * Math.PI) * 0.65;
      if (i % 7 === 0) {
        const rungIdx = Math.floor(hh * 26) / 26;
        const rAng = rungIdx * helixTurns * Math.PI * 2;
        const span = (Math.random() * 2 - 1) * (2.15 + Math.sin(rungIdx * Math.PI) * 0.65);
        helixPos[i3]     = Math.cos(rAng) * span;
        helixPos[i3 + 1] = 0.55 + rungIdx * 6.85 + (Math.random() - 0.5) * 0.06;
        helixPos[i3 + 2] = Math.sin(rAng) * span;
      } else {
        const strand = (i % 2 === 0) ? 0 : Math.PI;
        const jitterR = (Math.random() - 0.5) * 0.42;
        helixPos[i3]     = Math.cos(hAngle + strand) * (hRadius + jitterR);
        helixPos[i3 + 1] = 0.55 + hh * 6.85 + (Math.random() - 0.5) * 0.16;
        helixPos[i3 + 2] = Math.sin(hAngle + strand) * (hRadius + jitterR);
      }

      const roll = Math.random();
      let role = 1.0;
      if (isAuraDust) {
        role = roll < 0.45 ? 5.0 : (roll < 0.78 ? 3.0 : 4.0);
      } else if (radialRatio < 0.44) {
        role = roll < 0.72 ? 0.0 : 3.0;
      } else if (radialRatio < 0.82) {
        if (roll < 0.54) role = 1.0;
        else if (roll < 0.76) role = 0.0;
        else if (roll < 0.90) role = 3.0;
        else role = 4.0;
      } else {
        if (roll < 0.44) role = 2.0;
        else if (roll < 0.68) role = 1.0;
        else if (roll < 0.84) role = 5.0;
        else if (roll < 0.93) role = 3.0;
        else role = 4.0;
      }

      roles[i] = role;
      tints[i] = (Math.random() - 0.5) * 0.22;
      sizes[i] = isAuraDust
        ? (18 + Math.random() * 17)
        : (role >= 3.0 ? (11.5 + Math.random() * 12.5) : (7.0 + Math.random() * 6.8));
      seeds[i] = Math.random() * 100;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(treePos, 3));
    geo.setAttribute('aHeart', new THREE.BufferAttribute(heartPos, 3));
    geo.setAttribute('aScatter', new THREE.BufferAttribute(scatterPos, 3));
    geo.setAttribute('aNebula', new THREE.BufferAttribute(nebulaPos, 3));
    geo.setAttribute('aVortex', new THREE.BufferAttribute(vortexPos, 3));
    geo.setAttribute('aHelix', new THREE.BufferAttribute(helixPos, 3));
    geo.setAttribute('aRole', new THREE.BufferAttribute(roles, 1));
    geo.setAttribute('aTint', new THREE.BufferAttribute(tints, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: foliageUniforms,
      vertexShader: `
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uHeart;
        uniform float uScatter;
        uniform float uNebula;
        uniform float uVortex;
        uniform float uHelix;
        uniform float uShimmer;
        uniform float uAudioPulse;
        uniform float uEnergyWaveY;
        uniform float uLightMode;
        uniform vec3 uPal0;
        uniform vec3 uPal1;
        uniform vec3 uPal2;
        uniform vec3 uPal3;
        uniform vec3 uPal4;
        uniform vec3 uPal5;
        attribute vec3 aHeart;
        attribute vec3 aScatter;
        attribute vec3 aNebula;
        attribute vec3 aVortex;
        attribute vec3 aHelix;
        attribute float aRole;
        attribute float aTint;
        attribute float aSize;
        attribute float aSeed;
        varying vec3 vCol;
        varying float vTwinkle;
        varying float vStarMask;
        varying float vSeed;

        vec3 getPaletteColor(float r) {
          if (r < 0.5) return uPal0;
          if (r < 1.5) return uPal1;
          if (r < 2.5) return uPal2;
          if (r < 3.5) return uPal3;
          if (r < 4.5) return uPal4;
          return uPal5;
        }

        void main() {
          vec3 p = position;
          p = mix(p, aHeart, uHeart);
          p = mix(p, aScatter, uScatter);
          p = mix(p, aNebula, uNebula);
          p = mix(p, aVortex, uVortex);
          p = mix(p, aHelix, uHelix);
          if (uHeart > 0.05) {
            float beat = 1.0 + (sin(uTime * 7.1) * 0.045 + uAudioPulse * 0.05) * uHeart;
            p.xy = (p.xy - vec2(0.0, 3.9)) * beat + vec2(0.0, 3.9);
          }
          if (uHelix > 0.05) {
            float twist = uTime * 0.55 * uHelix;
            float c = cos(twist);
            float s = sin(twist);
            p.xz = mat2(c, -s, s, c) * p.xz;
          }

          float waveBand = exp(-pow((p.y - uEnergyWaveY) * 1.45, 2.0));
          p.xz *= (1.0 + waveBand * 0.08 + uAudioPulse * 0.025);

          float spiralWave = sin(p.y * 2.2 - uTime * 2.1 + atan(p.x, p.z) * 2.0) * 0.5 + 0.5;
          p.x += sin(uTime * 1.15 + aSeed) * 0.024;
          p.y += cos(uTime * 1.35 + aSeed * 1.3) * 0.020;
          p.z += cos(uTime * 1.05 + aSeed * 0.8) * 0.024;

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;

          vec3 baseC = getPaletteColor(aRole);
          baseC += vec3(aTint * 0.16, aTint * 0.10, -aTint * 0.12);
          baseC = mix(baseC, uPal5, clamp(spiralWave * 0.16 * uShimmer + waveBand * 0.58 + uAudioPulse * 0.14, 0.0, 0.85));

          float twSpeed = aRole > 2.5 ? 3.8 : 2.2;
          float tw = 0.56 + 0.44 * sin(uTime * twSpeed + aSeed * 3.7);
          vTwinkle = tw * ${isReflection ? '0.22' : '0.72'} * (0.72 + 0.28 * uShimmer + waveBand * 0.32 + uAudioPulse * 0.14);
          vCol = max(baseC, vec3(0.0));
          vStarMask = (aRole > 4.5 || waveBand > 0.50 || (aRole > 2.5 && mod(aSeed, 4.0) < 1.0)) ? 1.0 : 0.0;
          vSeed = aSeed;

          float pulseSize = 0.84 + 0.28 * tw + spiralWave * 0.10 * uShimmer + waveBand * 0.26 + uAudioPulse * 0.10;
          gl_PointSize = aSize * uPixelRatio * (1.0 / max(1.2, -mv.z)) * pulseSize;
        }
      `,
      fragmentShader: `
        uniform float uLightMode;
        varying vec3 vCol;
        varying float vTwinkle;
        varying float vStarMask;
        varying float vSeed;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv) * 2.0;
          if (d > 1.0) discard;

          // Seed-rotated organic hand-painted gouache brush-dab silhouette for foliage tufts
          float ang = vSeed * 2.39996;
          float ca = cos(ang);
          float sa = sin(ang);
          vec2 rotUv = vec2(uv.x * ca - uv.y * sa, uv.x * sa + uv.y * ca);
          float dabEll = length(rotUv * vec2(1.75, 2.45));
          float dabEdge = 1.0 - smoothstep(0.62, 1.02, dabEll + 0.08 * sin(atan(rotUv.y, rotUv.x) * 3.0 + vSeed));
          // Subtle watercolor wet-edge pigment ring on foliage dabs
          float pigmentPool = smoothstep(0.42, 0.78, dabEll) * (1.0 - smoothstep(0.78, 1.0, dabEll)) * 0.24;

          float core = exp(-d * d * 4.2);
          float crossX = exp(-abs(uv.y) * 26.0) * exp(-abs(uv.x) * 4.5);
          float crossY = exp(-abs(uv.x) * 26.0) * exp(-abs(uv.y) * 4.5);
          float starShape = (crossX + crossY) * 0.70 * vStarMask;

          float dabShape = mix(dabEdge * 0.84 + pigmentPool + core * 0.32, core + starShape, vStarMask);
          vec3 dabTint = vCol * (1.02 + core * 0.34 - pigmentPool * 0.22 + starShape * 0.64);
          float alpha = clamp(dabShape * vTwinkle, 0.0, 0.94);
          if (alpha < 0.01) discard;

          gl_FragColor = vec4(dabTint, alpha);
        }
      `
    });
    return new THREE.Points(geo, mat);
  }

  treeGroup.add(buildFoliageSystem(false));
  mirrorGroup.add(buildFoliageSystem(true));

  // 156 Couture Jewel Ornaments
  const JEWEL_COUNT = 156;
  const coutureJewels = [];
  const jewelSphereGeo = new THREE.SphereGeometry(0.088, 20, 20);
  const jewelDiamondGeo = new THREE.OctahedronGeometry(0.095, 0);
  jewelDiamondGeo.scale(0.82, 1.32, 0.82);
  const jewelCapGeo = new THREE.CylinderGeometry(0.022, 0.028, 0.024, 10);

  const jewelMaterials = initPal.jewels.map((hex, idx) => new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex),
    emissive: new THREE.Color(hex),
    emissiveIntensity: idx === 1 || idx === 5 ? 0.34 : 0.22,
    metalness: idx % 2 === 1 ? 0.72 : 0.18,
    roughness: idx % 2 === 1 ? 0.16 : 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06
  }));

  for (let i = 0; i < JEWEL_COUNT; i++) {
    const hNorm = clamp(0.05 + ((i * 0.6180339887) % 0.88), 0.05, 0.92);
    const theta = i * 2.3999632 + 0.62;
    const coneR = TREE_BASE_RADIUS * Math.pow(1.0 - hNorm, 0.86);
    const r = coneR * (0.86 + (i % 3) * 0.06);
    const y = TREE_BASE_Y + hNorm * TREE_HEIGHT + 0.08;
    const treeSlot = new THREE.Vector3(Math.sin(theta) * r, y, Math.cos(theta) * r);

    const ht = (i / JEWEL_COUNT) * Math.PI * 2;
    const heartSlot = new THREE.Vector3(
      16 * Math.pow(Math.sin(ht), 3) * 0.185,
      3.95 + (13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht)) * 0.185,
      Math.cos(i * 1.7) * 0.45
    );

    const sa = i * 2.39996 + 1.1;
    const sr = 1.1 + ((i * 17) % 23) / 22 * 5.6;
    const scatterSlot = new THREE.Vector3(Math.cos(sa) * sr, 0.16, Math.sin(sa) * sr);

    const yn = 1 - 2 * ((i + 0.5) / JEWEL_COUNT);
    const rh = Math.sqrt(Math.max(0.04, 1 - yn * yn));
    const nr = 3.1 + (i % 4) * 0.65;
    const nebulaSlot = new THREE.Vector3(Math.cos(sa) * rh * nr, 3.85 + yn * nr * 0.6, Math.sin(sa) * rh * nr);

    const va = (i / JEWEL_COUNT) * Math.PI * 2;
    const vr = i % 2 === 0 ? 3.65 : 5.15;
    const vortexSlot = new THREE.Vector3(Math.cos(va) * vr, 3.85 + Math.sin(va) * vr * 0.34, Math.sin(va) * vr * 0.94);

    const hhJ = i / JEWEL_COUNT;
    const hAngJ = hhJ * 3.4 * Math.PI * 2 + (i % 2 === 0 ? 0 : Math.PI);
    const hRadJ = 2.15 + Math.sin(hhJ * Math.PI) * 0.65;
    const helixSlot = new THREE.Vector3(Math.cos(hAngJ) * hRadJ, 0.65 + hhJ * 6.7, Math.sin(hAngJ) * hRadJ);

    const holder = new THREE.Group();
    holder.position.copy(treeSlot);
    const isDiamond = i % 4 === 0;
    const matIdx = i % jewelMaterials.length;
    holder.add(new THREE.Mesh(isDiamond ? jewelDiamondGeo : jewelSphereGeo, jewelMaterials[matIdx]));
    holder.scale.setScalar(lerp(1.22, 0.68, hNorm) * (0.88 + (i % 3) * 0.12));

    const capMesh = new THREE.Mesh(jewelCapGeo, brassTrimMat);
    capMesh.position.y = isDiamond ? 0.115 : 0.088;
    holder.add(capMesh);

    treeGroup.add(holder);
    coutureJewels.push({
      holder, isDiamond, treeSlot, heartSlot, scatterSlot, nebulaSlot, vortexSlot, helixSlot,
      curPos: treeSlot.clone(),
      phase: Math.random() * Math.PI * 2
    });
  }

  // Triple Flowing Silk Ribbons + 320 Fairy Pearls
  const ribbonUniformsList = [];
  function createGarlandRibbon(phaseOffset, colorHex, radiusMul = 1.02, tubeRad = 0.022) {
    const pts = [];
    for (let i = 0; i <= 240; i++) {
      const h = (i / 240) * 0.95;
      const pt = getSpiralPoint(h, phaseOffset);
      pt.x *= radiusMul;
      pt.z *= radiusMul;
      pts.push(pt);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 240, tubeRad, 8, false);
    const uniforms = {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uAccent: { value: new THREE.Color(0xffffff) },
      uOpacity: { value: 0.56 },
      uLightMode: { value: state.lightModeBlend }
    };
    ribbonUniformsList.push(uniforms);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform vec3 uAccent;
        uniform float uOpacity;
        uniform float uLightMode;
        varying vec2 vUv;
        void main() {
          float flow1 = pow(sin(vUv.x * 22.0 - uTime * 3.4) * 0.5 + 0.5, 3.0);
          float flow2 = pow(sin(vUv.x * 9.0 + uTime * 1.8) * 0.5 + 0.5, 2.0);
          float coreProfile = sin(vUv.y * 3.14159265);
          vec3 darkCol = mix(uColor, uAccent, flow1 * 0.65 + flow2 * 0.2) * 1.18;
          vec3 lightCol = mix(pow(max(uColor, vec3(0.02)), vec3(1.25)) * 0.85, uAccent, flow1 * 0.35 + flow2 * 0.12);
          float alpha = uOpacity * mix(0.42 + flow1 * 0.58, 0.72 + flow1 * 0.28, uLightMode) * (0.55 + 0.45 * coreProfile);
          gl_FragColor = vec4(mix(darkCol, lightCol, uLightMode), clamp(alpha, 0.0, 0.94));
        }
      `
    });
    return new THREE.Mesh(geo, mat);
  }
  const ribbonA = createGarlandRibbon(0, initPal.ribbons[0], 1.025, 0.022);
  const ribbonB = createGarlandRibbon((Math.PI * 2) / 3, initPal.ribbons[1], 1.015, 0.018);
  const ribbonC = createGarlandRibbon((Math.PI * 4) / 3, initPal.ribbons[2], 1.005, 0.016);
  treeGroup.add(ribbonA, ribbonB, ribbonC);
  mirrorGroup.add(ribbonA.clone());

  // Volumetric God-Ray Light Shafts
  const godRayUniforms = {
    uTime: { value: 0 },
    uColorA: { value: new THREE.Color(initPal.auroraA) },
    uColorB: { value: new THREE.Color(initPal.auroraB) },
    uOpacity: { value: 0.22 }
  };
  const godRayMesh = new THREE.Mesh(
    new THREE.ConeGeometry(4.2, 8.2, 48, 1, true),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: godRayUniforms,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float fres = pow(abs(dot(vNormal, vViewDir)), 1.35);
          float shafts = sin(vUv.x * 37.699 + uTime * 0.42) * 0.5 + 0.5;
          float shafts2 = sin(vUv.x * 18.849 - uTime * 0.28) * 0.5 + 0.5;
          float ray = pow(shafts * 0.65 + shafts2 * 0.35, 2.2);
          float vFade = smoothstep(0.0, 0.36, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
          vec3 col = mix(uColorA, uColorB, 1.0 - vUv.y);
          gl_FragColor = vec4(col, fres * ray * vFade * uOpacity);
        }
      `
    })
  );
  godRayMesh.position.set(0, TREE_BASE_Y + TREE_HEIGHT * 0.52, 0);
  treeGroup.add(godRayMesh);

  // 320 Fairy Pearls
  const FAIRY_PEARL_COUNT = 320;
  const fairyPearlGeo = new THREE.BufferGeometry();
  const fairyPearlPos = new Float32Array(FAIRY_PEARL_COUNT * 3);
  for (let i = 0; i < FAIRY_PEARL_COUNT; i++) {
    const strand = i % 3;
    const h = (i / FAIRY_PEARL_COUNT) * 0.94;
    const pt = getSpiralPoint(h, (strand * Math.PI * 2) / 3);
    fairyPearlPos[i * 3]     = pt.x * 1.03;
    fairyPearlPos[i * 3 + 1] = pt.y;
    fairyPearlPos[i * 3 + 2] = pt.z * 1.03;
  }
  fairyPearlGeo.setAttribute('position', new THREE.BufferAttribute(fairyPearlPos, 3));
  const fairyPearlMat = new THREE.PointsMaterial({
    size: 0.19,
    map: warmGlowTex,
    color: new THREE.Color(initPal.ribbons[0]),
    transparent: true,
    opacity: 0.88,
    blending: THREE.NormalBlending,
    depthWrite: false
  });
  treeGroup.add(new THREE.Points(fairyPearlGeo, fairyPearlMat));

  // Kinetic Astrolabe Bethlehem Star Finial
  const starGroup = new THREE.Group();
  starGroup.position.set(0, STAR_HOME_Y, 0);
  treeGroup.add(starGroup);

  const starCoreMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initPal.starCore),
    emissive: new THREE.Color(initPal.starEmissive),
    emissiveIntensity: 0.95,
    roughness: 0.12,
    metalness: 0.58
  });

  const starOcta = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), starCoreMat);
  starOcta.scale.set(0.92, 1.42, 0.52);
  starGroup.add(starOcta);

  const starCrossH = new THREE.Mesh(new THREE.OctahedronGeometry(0.30, 0), starCoreMat);
  starCrossH.scale.set(1.38, 0.72, 0.46);
  starGroup.add(starCrossH);

  const starCrossDiag = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), starCoreMat);
  starCrossDiag.rotation.z = Math.PI * 0.25;
  starCrossDiag.scale.set(0.95, 0.95, 0.42);
  starGroup.add(starCrossDiag);

  const starRingOuter = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.011, 12, 64), brassTrimMat);
  starGroup.add(starRingOuter);

  const starRingInner = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.009, 12, 56), brassTrimMat);
  starRingInner.rotation.x = Math.PI * 0.32;
  starGroup.add(starRingInner);

  const starHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: warmGlowTex,
    color: new THREE.Color(initPal.starEmissive),
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  starHalo.scale.set(2.55, 2.55, 1);
  starGroup.add(starHalo);

  const starFlareStreak = new THREE.Sprite(new THREE.SpriteMaterial({
    map: warmGlowTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  starFlareStreak.scale.set(3.8, 0.32, 1);
  starGroup.add(starFlareStreak);

  const starHitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  starGroup.add(starHitMesh);

  const mirrorStarHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: warmGlowTex,
    color: new THREE.Color(initPal.starEmissive),
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  mirrorStarHalo.position.set(0, STAR_HOME_Y, 0);
  mirrorStarHalo.scale.set(2.4, 2.4, 1);
  mirrorGroup.add(mirrorStarHalo);

  // Blown Venetian Crystal Snow Globe
  const snowGlobeUniforms = {
    uTime: { value: 0 },
    uAlpha: { value: 1.0 },
    uRimA: { value: new THREE.Color(initPal.auroraA) },
    uRimB: { value: new THREE.Color(initPal.auroraB) },
    uLightMode: { value: state.lightModeBlend }
  };
  const snowGlobeMesh = new THREE.Mesh(
    new THREE.SphereGeometry(5.52, 56, 40),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      blending: THREE.NormalBlending,
      uniforms: snowGlobeUniforms,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uAlpha;
        uniform vec3 uRimA;
        uniform vec3 uRimB;
        uniform float uLightMode;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;
        void main() {
          float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
          float fresnel = pow(1.0 - ndv, 3.45);
          float spec = pow(max(0.0, dot(reflect(-normalize(vec3(0.42, 0.86, 0.56)), normalize(vNormal)), normalize(vViewDir))), 52.0);
          float irid = sin(vLocalPos.y * 1.35 + vLocalPos.x * 1.05 + uTime * 0.65) * 0.5 + 0.5;
          vec3 rimCol = mix(uRimA, uRimB, irid);
          vec3 glassCol = mix(vec3(0.95, 0.97, 1.0), rimCol, 0.52) * fresnel + vec3(1.0, 0.98, 0.92) * spec * 0.88;
          float alpha = (fresnel * 0.72 + spec * 0.55 + 0.014) * uAlpha;
          gl_FragColor = vec4(glassCol, clamp(alpha, 0.0, 0.78));
        }
      `
    })
  );
  snowGlobeMesh.position.set(0, 3.85, 0);
  snowGlobeMesh.visible = true;
  worldPivot.add(snowGlobeMesh);

  const tmpDarkPlinthCol = new THREE.Color(0x121521);
  const tmpLightPlinthCol = new THREE.Color(0xe6edf7);
  const tmpTarget = new THREE.Vector3();
  const tmpBaseSlot = new THREE.Vector3();

  function triggerEnergyWave() {
    state.energyWaveY = -0.6;
    state.energyWaveActive = true;
  }

  function update(dt, elapsed, paletteTargets, cRate) {
    const lm = state.lightModeBlend;
    const tw = state.timeWarpBlend;
    const res = state.resonance;

    foliageUniforms.uTime.value = elapsed;
    foliageUniforms.uLightMode.value = lm;
    foliageUniforms.uAudioPulse.value = state.audioPulse;
    godRayUniforms.uTime.value = elapsed;
    snowGlobeUniforms.uTime.value = elapsed;
    snowGlobeUniforms.uLightMode.value = lm;

    for (let rIdx = 0; rIdx < ribbonUniformsList.length; rIdx++) {
      ribbonUniformsList[rIdx].uTime.value = elapsed;
      ribbonUniformsList[rIdx].uLightMode.value = lm;
    }

    plinthMat.color.copy(tmpDarkPlinthCol).lerp(tmpLightPlinthCol, lm);
    plinthMat.metalness = lerp(0.72, 0.16, lm);
    plinthMat.roughness = lerp(0.24, 0.36, lm);

    if (state.energyWaveActive) {
      state.energyWaveY += dt * 4.8;
      foliageUniforms.uEnergyWaveY.value = state.energyWaveY;
      if (state.energyWaveY > TREE_HEIGHT + 3.2) {
        state.energyWaveActive = false;
        foliageUniforms.uEnergyWaveY.value = -8.0;
      }
    }

    godRayUniforms.uColorA.value.lerp(paletteTargets.auroraA, cRate);
    godRayUniforms.uColorB.value.lerp(paletteTargets.auroraB, cRate);
    snowGlobeUniforms.uRimA.value.lerp(paletteTargets.auroraA, cRate);
    snowGlobeUniforms.uRimB.value.lerp(paletteTargets.auroraB, cRate);

    foliageUniforms.uPal0.value.lerp(paletteTargets.foliage[0], cRate);
    foliageUniforms.uPal1.value.lerp(paletteTargets.foliage[1], cRate);
    foliageUniforms.uPal2.value.lerp(paletteTargets.foliage[2], cRate);
    foliageUniforms.uPal3.value.lerp(paletteTargets.foliage[3], cRate);
    foliageUniforms.uPal4.value.lerp(paletteTargets.foliage[4], cRate);
    foliageUniforms.uPal5.value.lerp(paletteTargets.foliage[5], cRate);

    pineCoreUniforms.uColDeep.value.lerp(paletteTargets.foliage[0], cRate);
    pineCoreUniforms.uColMid.value.lerp(paletteTargets.foliage[1], cRate);
    pineCoreUniforms.uColTip.value.lerp(paletteTargets.foliage[2], cRate);

    ribbonUniformsList[0].uColor.value.lerp(paletteTargets.ribbons[0], cRate);
    ribbonUniformsList[1].uColor.value.lerp(paletteTargets.ribbons[1], cRate);
    ribbonUniformsList[2].uColor.value.lerp(paletteTargets.ribbons[2], cRate);
    fairyPearlMat.color.lerp(paletteTargets.ribbons[0], cRate);

    for (let jm = 0; jm < jewelMaterials.length; jm++) {
      jewelMaterials[jm].color.lerp(paletteTargets.jewels[jm], cRate);
      jewelMaterials[jm].emissive.lerp(paletteTargets.jewels[jm], cRate);
    }

    starCoreMat.color.lerp(paletteTargets.starCore, cRate);
    starCoreMat.emissive.lerp(paletteTargets.starEmissive, cRate);
    starCoreMat.emissiveIntensity = lerp(0.95, 0.55, lm) + res * 0.45;
    starCoreMat.metalness = lerp(0.58, 0.78, lm);
    starHalo.material.color.lerp(paletteTargets.starEmissive, cRate);
    mirrorStarHalo.material.color.lerp(paletteTargets.starEmissive, cRate);

    for (let cg = 0; cg < coreGlowSprites.length; cg++) {
      const hk = 0.08 + (cg / 6) * 0.78;
      coreGlowSprites[cg].material.color.lerp(paletteTargets.foliage[cg % 2 === 0 ? 3 : 4], cRate);
      coreGlowSprites[cg].material.opacity = (0.13 + res * 0.08) * (1.0 - hk * 0.42) * (1.0 - lm * 0.85);
    }

    // Animate 3D Chronos Astrolabe Rings — awaken with Resonance & Time Warp!
    const chronosEnergy = clamp(0.16 + res * 0.72 + tw * 0.65 + state.audioPulse * 0.25, 0, 1.35);
    const spinDir = lerp(1.0, -2.6, tw);
    for (let idx = 0; idx < chronosRings.length; idx++) {
      const { holder, orb, cfg } = chronosRings[idx];
      holder.rotation.y += dt * cfg.speedY * (1.0 + res * 2.2) * spinDir;
      holder.rotation.x = cfg.tiltX + Math.sin(elapsed * 0.35 + idx) * (0.12 + tw * 0.28);
      const orbAng = elapsed * (0.9 + idx * 0.35) * spinDir;
      orb.position.set(Math.cos(orbAng) * cfg.r, 0, Math.sin(orbAng) * cfg.r);
      orb.scale.setScalar(0.52 + chronosEnergy * 0.55);

      const mat = chronosRingMats[idx];
      mat.color.lerp(idx === 1 ? paletteTargets.auroraB : paletteTargets.auroraA, cRate);
      mat.opacity = clamp((0.10 + chronosEnergy * 0.42) * (1.0 - lm * 0.55), 0.04, 0.78);
      orb.material.color.copy(mat.color);
      orb.material.opacity = clamp((0.28 + chronosEnergy * 0.55) * (1.0 - lm * 0.45), 0.12, 0.95);
    }
    chronosGroup.scale.setScalar(1.0 + tw * 0.14 + state.audioPulse * 0.025);

    const mRate = Math.min(1, dt * 4.2);
    state.heartBlend   = lerp(state.heartBlend,   state.spatialMode === 'heart'   ? 1 : 0, mRate);
    state.scatterBlend = lerp(state.scatterBlend, state.spatialMode === 'scatter' ? 1 : 0, mRate);
    state.nebulaBlend  = lerp(state.nebulaBlend,  state.spatialMode === 'nebula'  ? 1 : 0, mRate);
    state.vortexBlend  = lerp(state.vortexBlend,  state.spatialMode === 'vortex'  ? 1 : 0, mRate);
    state.helixBlend   = lerp(state.helixBlend,   state.spatialMode === 'helix'   ? 1 : 0, mRate);

    foliageUniforms.uHeart.value   = state.heartBlend;
    foliageUniforms.uScatter.value = state.scatterBlend;
    foliageUniforms.uNebula.value  = state.nebulaBlend;
    foliageUniforms.uVortex.value  = state.vortexBlend;
    foliageUniforms.uHelix.value   = state.helixBlend;

    const nonTree = clamp(state.heartBlend + state.scatterBlend + state.nebulaBlend + state.vortexBlend + state.helixBlend, 0, 1);
    ribbonUniformsList[0].uOpacity.value = (0.48 + state.audioPulse * 0.14) * (1 - nonTree);
    ribbonUniformsList[1].uOpacity.value = (0.38 + state.audioPulse * 0.12) * (1 - nonTree);
    ribbonUniformsList[2].uOpacity.value = (0.32 + state.audioPulse * 0.10) * (1 - nonTree);
    godRayUniforms.uOpacity.value = (0.068 + state.audioPulse * 0.05 + state.auroraBoost * 0.05 + res * 0.06) * (1 - nonTree) * (1.0 - lm * 0.88);
    godRayMesh.visible = nonTree < 0.88 && lm < 0.92;
    fairyPearlMat.opacity = (0.72 + 0.22 * Math.sin(elapsed * 3.2)) * (1 - nonTree) * (1.0 - lm * 0.22);
    pedestalGroup.visible = nonTree < 0.65;
    const coreAlpha = lm * (1 - nonTree) * 0.90;
    pineCoreUniforms.uOpacity.value = coreAlpha;
    pineCoreMat.depthWrite = coreAlpha > 0.85;
    pineCoreGroup.visible = coreAlpha > 0.02;
    for (let cg = 0; cg < coreGlowSprites.length; cg++) {
      coreGlowSprites[cg].visible = nonTree < 0.7 && lm < 0.90;
    }

    const helixSpin = elapsed * 0.55;
    const hCos = Math.cos(helixSpin);
    const hSin = Math.sin(helixSpin);
    for (let j = 0; j < coutureJewels.length; j++) {
      const jw = coutureJewels[j];
      tmpTarget.copy(jw.treeSlot);
      if (state.heartBlend > 0.005) tmpTarget.lerp(jw.heartSlot, state.heartBlend);
      if (state.scatterBlend > 0.005) tmpTarget.lerp(jw.scatterSlot, state.scatterBlend);
      if (state.nebulaBlend > 0.005) tmpTarget.lerp(jw.nebulaSlot, state.nebulaBlend);
      if (state.vortexBlend > 0.005) tmpTarget.lerp(jw.vortexSlot, state.vortexBlend);
      if (state.helixBlend > 0.005) {
        tmpBaseSlot.set(
          jw.helixSlot.x * hCos - jw.helixSlot.z * hSin,
          jw.helixSlot.y,
          jw.helixSlot.x * hSin + jw.helixSlot.z * hCos
        );
        tmpTarget.lerp(tmpBaseSlot, state.helixBlend);
      }
      jw.curPos.lerp(tmpTarget, Math.min(1, dt * 6.2));
      jw.holder.position.set(jw.curPos.x, jw.curPos.y + Math.sin(elapsed * 2.0 + jw.phase) * 0.018, jw.curPos.z);
      if (jw.isDiamond) jw.holder.rotation.y = elapsed * 0.9 + jw.phase;
    }

    state.globeAlpha = lerp(state.globeAlpha, state.snowGlobeEnabled ? 1.0 : 0.0, dt * 4.2);
    snowGlobeUniforms.uAlpha.value = state.globeAlpha;
    if (state.globeAlpha < 0.005 && !state.snowGlobeEnabled) snowGlobeMesh.visible = false;

    const starDir = lerp(1.0, -2.2, tw);
    starGroup.rotation.y += dt * 0.78 * starDir;
    starRingOuter.rotation.x = Math.sin(elapsed * 0.9) * 0.55;
    starRingOuter.rotation.y = elapsed * 1.35 * starDir;
    starRingInner.rotation.z = -elapsed * 1.65 * starDir;
    const starBoost = 2.55 + Math.sin(elapsed * 3.4) * 0.20 + state.audioPulse * 0.55 + res * 0.48;
    starHalo.scale.setScalar(starBoost);
    starHalo.material.opacity = 0.92 * (1.0 - lm * 0.66);
    mirrorStarHalo.scale.setScalar(starBoost * 0.92);
    mirrorStarHalo.material.opacity = 0.36 * (1.0 - lm * 0.75);
    starFlareStreak.scale.set(3.8 + state.audioPulse * 1.6 + tw * 2.4, 0.32 + state.audioPulse * 0.12, 1);
    starFlareStreak.material.opacity = (0.44 + 0.18 * Math.sin(elapsed * 2.7) + state.audioPulse * 0.26) * (1.0 - lm * 0.78);
  }

  function setPixelRatio(dpr) {
    foliageUniforms.uPixelRatio.value = dpr;
  }

  return {
    foliageUniforms,
    starGroup,
    starHitMesh,
    snowGlobeMesh,
    triggerEnergyWave,
    update,
    setPixelRatio
  };
}
