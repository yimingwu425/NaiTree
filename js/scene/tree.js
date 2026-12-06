/* global THREE */
import { clamp, lerp } from '../utils.js';
import {
  TREE_BASE_Y,
  TREE_HEIGHT,
  TREE_BASE_RADIUS,
  STAR_HOME_Y,
  SNOW_GLOBE_CENTER_Y,
  SNOW_GLOBE_RADIUS,
  HAUTE_PALETTES,
  getSpiralPoint
} from '../config.js';

export function createTreeArchitecture({ scene, worldPivot, treeGroup, mirrorGroup, state, textures }) {
  const { warmGlowTex } = textures;
  const initPal = HAUTE_PALETTES[0];

  // =========================================================================
  // 1. Minimal Antique Obsidian & Brass Pedestal (NO exposed cheap brown trunk!)
  // =========================================================================
  const pedestalGroup = new THREE.Group();
  treeGroup.add(pedestalGroup);

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x0b0f1c,
    metalness: 0.65,
    roughness: 0.28
  });
  const brassTrimMat = new THREE.MeshStandardMaterial({
    color: 0xeec975,
    emissive: 0x8f6118,
    emissiveIntensity: 0.16,
    metalness: 0.86,
    roughness: 0.22
  });

  const baseDiscOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.74, 0.08, 48), plinthMat);
  baseDiscOuter.position.y = 0.04;
  pedestalGroup.add(baseDiscOuter);

  const baseDiscInner = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.22, 0.11, 48), plinthMat);
  baseDiscInner.position.y = 0.11;
  pedestalGroup.add(baseDiscInner);

  const trimRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.59, 0.015, 10, 56), brassTrimMat);
  trimRing1.rotation.x = Math.PI * 0.5;
  trimRing1.position.y = 0.082;
  pedestalGroup.add(trimRing1);

  // 7-Tier Sculpted Scalloped Pine-Bough Inner Silhouette (organic conifer volume, zero exposed brown trunk or sharp triangle!)
  const shadowCanopyUniforms = {
    uSeasonBlend: { value: 0.0 }
  };
  const shadowCanopyMat = new THREE.ShaderMaterial({
    uniforms: shadowCanopyUniforms,
    vertexShader: `
      varying float vH;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vH = clamp((position.y + 0.5), 0.0, 1.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uSeasonBlend;
      varying float vH;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vViewDir);
        // Illuminated softly from above by the top Bethlehem Star
        float topLit = clamp(n.y * 0.65 + 0.35, 0.0, 1.0);
        float rim = pow(1.0 - clamp(abs(dot(n, v)), 0.0, 1.0), 2.2);
        vec3 winterDark = mix(vec3(0.018, 0.046, 0.068), vec3(0.048, 0.145, 0.132), topLit * 0.68);
        vec3 summerDark = mix(vec3(0.046, 0.022, 0.078), vec3(0.24, 0.095, 0.185), topLit * 0.72);
        vec3 col = mix(winterDark, summerDark, uSeasonBlend);
        vec3 rimGlow = mix(vec3(0.45, 0.68, 0.62), vec3(0.92, 0.56, 0.72), uSeasonBlend);
        col += rimGlow * rim * 0.24 + vec3(0.95, 0.80, 0.46) * topLit * rim * 0.18;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const SHADOW_TIERS = 7;
  for (let t = 0; t < SHADOW_TIERS; t++) {
    const h0 = t / SHADOW_TIERS;
    const h1 = (t + 1.38) / SHADOW_TIERS;
    const yBot = TREE_BASE_Y + 0.10 + h0 * (TREE_HEIGHT * 0.84);
    const yTop = TREE_BASE_Y + 0.12 + Math.min(1.0, h1) * (TREE_HEIGHT * 0.94);
    const tierH = Math.max(0.75, yTop - yBot);
    const rBot = TREE_BASE_RADIUS * Math.pow(1.0 - h0, 0.86) * 0.78;
    const rTop = t === SHADOW_TIERS - 1 ? 0.03 : TREE_BASE_RADIUS * Math.pow(1.0 - Math.min(0.95, h1), 0.86) * 0.42;
    const tierGeo = new THREE.CylinderGeometry(rTop, rBot, tierH, 32, 4, false);
    const pos = tierGeo.attributes.position;
    const lobes = Math.max(6, 12 - t);
    for (let vi = 0; vi < pos.count; vi++) {
      const vx = pos.getX(vi);
      const vy = pos.getY(vi);
      const vz = pos.getZ(vi);
      const rad = Math.hypot(vx, vz);
      if (rad > 0.04) {
        const ang = Math.atan2(vz, vx);
        const bottomFactor = clamp(0.5 - vy / tierH, 0, 1);
        const scallop = 1.0 + 0.15 * Math.cos(ang * lobes + t * 1.18) * (0.35 + 0.65 * bottomFactor);
        pos.setX(vi, vx * scallop);
        pos.setZ(vi, vz * scallop);
        pos.setY(vi, vy - bottomFactor * 0.16 * Math.cos(ang * lobes + t * 1.18));
      }
    }
    tierGeo.computeVertexNormals();
    const tierMesh = new THREE.Mesh(tierGeo, shadowCanopyMat);
    tierMesh.position.y = (yBot + yTop) * 0.5;
    pedestalGroup.add(tierMesh);
  }

  // =========================================================================
  // 2. Time-Warp Astrolabe Rings (Hidden at rest, emerge only during Time Warp!)
  // =========================================================================
  const chronosGroup = new THREE.Group();
  chronosGroup.position.set(0, SNOW_GLOBE_CENTER_Y, 0);
  chronosGroup.visible = false;
  worldPivot.add(chronosGroup);

  const chronosRingMats = [];
  const chronosRings = [];
  const ringConfigs = [
    { r: 4.35, tube: 0.012, tiltX: 0.42, tiltZ: 0.24, speedY: 0.24, ticks: 12 },
    { r: 3.78, tube: 0.010, tiltX: -0.56, tiltZ: 0.36, speedY: -0.34, ticks: 16 }
  ];
  const tickGeo = new THREE.OctahedronGeometry(0.042, 0);
  ringConfigs.forEach((cfg, idx) => {
    const holder = new THREE.Group();
    holder.rotation.x = cfg.tiltX;
    holder.rotation.z = cfg.tiltZ;
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(idx === 1 ? initPal.auroraB : initPal.auroraA),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    chronosRingMats.push(ringMat);
    const torus = new THREE.Mesh(new THREE.TorusGeometry(cfg.r, cfg.tube, 8, 96), ringMat);
    torus.rotation.x = Math.PI * 0.5;
    holder.add(torus);
    for (let k = 0; k < cfg.ticks; k++) {
      const a = (k / cfg.ticks) * Math.PI * 2;
      const tick = new THREE.Mesh(tickGeo, ringMat);
      tick.position.set(Math.cos(a) * cfg.r, 0, Math.sin(a) * cfg.r);
      tick.scale.setScalar(k % 3 === 0 ? 1.25 : 0.68);
      holder.add(tick);
    }
    chronosGroup.add(holder);
    chronosRings.push({ holder, cfg });
  });

  // =========================================================================
  // 3. Sculpted Pine / Sakura Foliage (9,600 Particles — 64% Reduction + Top-Star Shading!)
  // =========================================================================
  const FOLIAGE_COUNT = 9600;
  const foliageUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
    uHeart: { value: 0 },
    uScatter: { value: 0 },
    uNebula: { value: 0 },
    uVortex: { value: 0 },
    uHelix: { value: 0 },
    uShimmer: { value: 0.72 },
    uAudioPulse: { value: 0 },
    uEnergyWaveY: { value: -2.0 },
    uSeasonBlend: { value: 0.0 },
    uStarY: { value: STAR_HOME_Y },
    uPal0: { value: new THREE.Color(initPal.foliage[0]) },
    uPal1: { value: new THREE.Color(initPal.foliage[1]) },
    uPal2: { value: new THREE.Color(initPal.foliage[2]) },
    uPal3: { value: new THREE.Color(initPal.foliage[3]) },
    uPal4: { value: new THREE.Color(initPal.foliage[4]) },
    uPal5: { value: new THREE.Color(initPal.foliage[5]) }
  };

  function buildFoliageSystem() {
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

    const TIERS = 11;
    for (let i = 0; i < FOLIAGE_COUNT; i++) {
      const i3 = i * 3;
      const rawH = Math.pow(Math.random(), 0.80);
      const tierFloat = rawH * TIERS;
      const tierIdx = Math.floor(tierFloat);
      const tierFrac = tierFloat - tierIdx;

      const h = clamp((tierIdx + Math.pow(tierFrac, 0.72)) / TIERS, 0.005, 0.995);
      const coneR = TREE_BASE_RADIUS * Math.pow(1.0 - h, 0.86);

      const numLobes = Math.max(5, Math.round(12 - h * 6));
      const ang = Math.random() * Math.PI * 2;
      const tierPhase = tierIdx * 1.15;
      const lobeWave = 0.82 + 0.22 * Math.cos(ang * numLobes + tierPhase);
      const tierSkirt = 1.07 - 0.28 * tierFrac;

      const radialRatio = Math.pow(Math.random(), 0.42);
      const isSparkle = i % 26 === 0;
      const rDist = coneR * lobeWave * tierSkirt * (isSparkle ? (1.01 + Math.random() * 0.12) : radialRatio);

      const droop = -Math.pow(radialRatio, 1.85) * 0.20 * (1.0 - h * 0.55);
      const yPos = Math.max(0.14, TREE_BASE_Y + h * TREE_HEIGHT + droop);

      treePos[i3]     = Math.cos(ang) * rDist;
      treePos[i3 + 1] = yPos;
      treePos[i3 + 2] = Math.sin(ang) * rDist;

      const ht = Math.random() * Math.PI * 2;
      const hr = 0.72 + Math.random() * 0.32;
      heartPos[i3]     = 16 * Math.pow(Math.sin(ht), 3) * 0.19 * hr;
      heartPos[i3 + 1] = 3.9 + (13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht)) * 0.19 * hr;
      heartPos[i3 + 2] = (Math.random() - 0.5) * 1.25;

      const sa = Math.random() * Math.PI * 2;
      const sr = 0.8 + Math.sqrt(Math.random()) * 7.2;
      scatterPos[i3]     = Math.cos(sa) * sr;
      scatterPos[i3 + 1] = 0.06 + Math.random() * 0.20;
      scatterPos[i3 + 2] = Math.sin(sa) * sr;

      const na = i * 2.39996;
      const ny = 1 - 2 * ((i + 0.5) / FOLIAGE_COUNT);
      const nrh = Math.sqrt(Math.max(0.02, 1 - ny * ny));
      const nr = 3.0 + Math.random() * 4.4;
      nebulaPos[i3]     = Math.cos(na) * nrh * nr;
      nebulaPos[i3 + 1] = 3.8 + ny * nr * 0.62;
      nebulaPos[i3 + 2] = Math.sin(na) * nrh * nr;

      const va = Math.random() * Math.PI * 2;
      const vr = (i % 2 === 0 ? 3.3 : 4.7) + (Math.random() - 0.5) * 0.55;
      const vz = Math.sin(va) * vr;
      vortexPos[i3]     = Math.cos(va) * vr;
      vortexPos[i3 + 1] = 3.75 + vz * 0.34 + (Math.random() - 0.5) * 0.20;
      vortexPos[i3 + 2] = vz * 0.94;

      const hh = i / FOLIAGE_COUNT;
      const helixTurns = 3.4;
      const hAngle = hh * helixTurns * Math.PI * 2;
      const hRadius = 2.1 + Math.sin(hh * Math.PI) * 0.62;
      if (i % 7 === 0) {
        const rungIdx = Math.floor(hh * 24) / 24;
        const rAng = rungIdx * helixTurns * Math.PI * 2;
        const span = (Math.random() * 2 - 1) * (2.1 + Math.sin(rungIdx * Math.PI) * 0.62);
        helixPos[i3]     = Math.cos(rAng) * span;
        helixPos[i3 + 1] = 0.55 + rungIdx * 6.8 + (Math.random() - 0.5) * 0.06;
        helixPos[i3 + 2] = Math.sin(rAng) * span;
      } else {
        const strand = (i % 2 === 0) ? 0 : Math.PI;
        const jitterR = (Math.random() - 0.5) * 0.38;
        helixPos[i3]     = Math.cos(hAngle + strand) * (hRadius + jitterR);
        helixPos[i3 + 1] = 0.55 + hh * 6.8 + (Math.random() - 0.5) * 0.16;
        helixPos[i3 + 2] = Math.sin(hAngle + strand) * (hRadius + jitterR);
      }

      // Favor deep shadowed foliage (roles 0..2) so bright points are rare & intentional
      const roll = Math.random();
      let role = 1.0;
      if (isSparkle) {
        role = roll < 0.55 ? 3.0 : 5.0;
      } else if (radialRatio < 0.50) {
        role = 0.0;
      } else if (radialRatio < 0.84) {
        role = roll < 0.64 ? 1.0 : (roll < 0.92 ? 0.0 : 2.0);
      } else {
        role = roll < 0.56 ? 2.0 : (roll < 0.86 ? 1.0 : (roll < 0.96 ? 3.0 : 4.0));
      }

      roles[i] = role;
      tints[i] = (Math.random() - 0.5) * 0.18;
      sizes[i] = isSparkle ? (13.0 + Math.random() * 11.0) : (14.5 + Math.random() * 12.0);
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
        uniform float uSeasonBlend;
        uniform float uStarY;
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
            float beat = 1.0 + (sin(uTime * 6.8) * 0.038 + uAudioPulse * 0.04) * uHeart;
            p.xy = (p.xy - vec2(0.0, 3.9)) * beat + vec2(0.0, 3.9);
          }
          if (uHelix > 0.05) {
            float twist = uTime * 0.52 * uHelix;
            float c = cos(twist);
            float s = sin(twist);
            p.xz = mat2(c, -s, s, c) * p.xz;
          }

          float waveBand = exp(-pow((p.y - uEnergyWaveY) * 1.45, 2.0));
          p.xz *= (1.0 + waveBand * 0.07 + uAudioPulse * 0.02);
          p.x += sin(uTime * 1.05 + aSeed) * 0.020;
          p.y += cos(uTime * 1.20 + aSeed * 1.3) * 0.016;
          p.z += cos(uTime * 0.95 + aSeed * 0.8) * 0.020;

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;

          // Single-Light Top-Star Illumination: warm golden glow near top star, deep cool indigo in shadow!
          float distToStar = length(p - vec3(0.0, uStarY, 0.0));
          float starFalloff = exp(-distToStar * 0.24);
          float hNorm = clamp((p.y - 0.18) / 7.15, 0.0, 1.0);

          vec3 baseC = getPaletteColor(aRole);
          // Summer Mirror Season transforms pine boughs into twilight cherry-blossom sakura canopy!
          vec3 sakuraShadow = vec3(0.14, 0.06, 0.19);
          vec3 sakuraPetal = mix(vec3(0.88, 0.48, 0.66), vec3(1.0, 0.84, 0.90), smoothstep(0.5, 2.5, aRole));
          vec3 summerC = mix(sakuraShadow, sakuraPetal, clamp(aRole * 0.36 + starFalloff * 0.48, 0.0, 1.0));
          baseC = mix(baseC, summerC, uSeasonBlend);

          baseC += vec3(aTint * 0.12, aTint * 0.08, -aTint * 0.10);

          // Deep blue-hour shadow on lower/inner boughs; warm starlight kiss on upper crown
          vec3 coolShadow = mix(vec3(0.28, 0.38, 0.66), vec3(0.42, 0.30, 0.56), uSeasonBlend);
          float litAmt = clamp(starFalloff * 1.15 + hNorm * 0.26 + waveBand * 0.65, 0.0, 1.0);
          if (aRole < 2.5) {
            baseC = mix(baseC * coolShadow, baseC * vec3(1.12, 1.04, 0.88) + uPal3 * (starFalloff * 0.28), litAmt);
          } else {
            // Fairy glints soften cleanly so they don't wash out the darks
            baseC = mix(baseC * 0.72, uPal5, clamp(waveBand * 0.55 + starFalloff * 0.35, 0.0, 0.8));
          }

          float twSpeed = aRole > 2.5 ? 3.2 : 1.8;
          float tw = 0.60 + 0.40 * sin(uTime * twSpeed + aSeed * 3.7);
          vTwinkle = tw * (aRole > 2.5 ? 0.64 : 0.72) * (0.76 + 0.24 * uShimmer + waveBand * 0.30);
          vCol = max(baseC, vec3(0.0));
          vStarMask = (aRole > 4.5 || waveBand > 0.55) ? 1.0 : 0.0;
          vSeed = aSeed;

          float pulseSize = 0.86 + 0.24 * tw + waveBand * 0.24;
          gl_PointSize = aSize * uPixelRatio * (1.0 / max(1.2, -mv.z)) * pulseSize;
        }
      `,
      fragmentShader: `
        varying vec3 vCol;
        varying float vTwinkle;
        varying float vStarMask;
        varying float vSeed;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv) * 2.0;
          if (d > 1.0) discard;

          float ang = vSeed * 2.39996;
          float ca = cos(ang);
          float sa = sin(ang);
          vec2 rotUv = vec2(uv.x * ca - uv.y * sa, uv.x * sa + uv.y * ca);
          float dabEll = length(rotUv * vec2(1.70, 2.35));
          float dabEdge = 1.0 - smoothstep(0.60, 1.02, dabEll);

          float core = exp(-d * d * 4.5);
          float crossX = exp(-abs(uv.y) * 24.0) * exp(-abs(uv.x) * 4.8);
          float crossY = exp(-abs(uv.x) * 24.0) * exp(-abs(uv.y) * 4.8);
          float starShape = (crossX + crossY) * 0.65 * vStarMask;

          float shape = mix(dabEdge * 0.85 + core * 0.22, core + starShape, vStarMask);
          vec3 col = vCol * (0.96 + core * 0.24 + starShape * 0.55);
          float alpha = clamp(shape * vTwinkle, 0.0, 0.90);
          if (alpha < 0.015) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `
    });
    return new THREE.Points(geo, mat);
  }

  treeGroup.add(buildFoliageSystem());

  // =========================================================================
  // 4. 52 Focused Jewel Ornaments (Trimmed from 156)
  // =========================================================================
  const JEWEL_COUNT = 52;
  const coutureJewels = [];
  const jewelSphereGeo = new THREE.SphereGeometry(0.082, 14, 14);
  const jewelDiamondGeo = new THREE.OctahedronGeometry(0.088, 0);
  jewelDiamondGeo.scale(0.82, 1.32, 0.82);

  const jewelMaterials = initPal.jewels.map((hex, idx) => new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    emissive: new THREE.Color(hex),
    emissiveIntensity: idx === 1 ? 0.22 : 0.10,
    metalness: 0.72,
    roughness: 0.22
  }));

  for (let i = 0; i < JEWEL_COUNT; i++) {
    const hNorm = clamp(0.06 + ((i * 0.6180339887) % 0.86), 0.06, 0.91);
    const theta = i * 2.3999632 + 0.62;
    const coneR = TREE_BASE_RADIUS * Math.pow(1.0 - hNorm, 0.86);
    const r = coneR * (0.88 + (i % 3) * 0.05);
    const y = TREE_BASE_Y + hNorm * TREE_HEIGHT + 0.08;
    const treeSlot = new THREE.Vector3(Math.sin(theta) * r, y, Math.cos(theta) * r);

    const ht = (i / JEWEL_COUNT) * Math.PI * 2;
    const heartSlot = new THREE.Vector3(
      16 * Math.pow(Math.sin(ht), 3) * 0.185,
      3.95 + (13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht)) * 0.185,
      Math.cos(i * 1.7) * 0.45
    );
    const sa = i * 2.39996 + 1.1;
    const sr = 1.1 + ((i * 17) % 23) / 22 * 5.2;
    const scatterSlot = new THREE.Vector3(Math.cos(sa) * sr, 0.16, Math.sin(sa) * sr);
    const yn = 1 - 2 * ((i + 0.5) / JEWEL_COUNT);
    const rh = Math.sqrt(Math.max(0.04, 1 - yn * yn));
    const nr = 3.0 + (i % 4) * 0.62;
    const nebulaSlot = new THREE.Vector3(Math.cos(sa) * rh * nr, 3.85 + yn * nr * 0.6, Math.sin(sa) * rh * nr);
    const va = (i / JEWEL_COUNT) * Math.PI * 2;
    const vr = i % 2 === 0 ? 3.55 : 4.85;
    const vortexSlot = new THREE.Vector3(Math.cos(va) * vr, 3.85 + Math.sin(va) * vr * 0.34, Math.sin(va) * vr * 0.94);
    const hhJ = i / JEWEL_COUNT;
    const hAngJ = hhJ * 3.4 * Math.PI * 2 + (i % 2 === 0 ? 0 : Math.PI);
    const hRadJ = 2.15 + Math.sin(hhJ * Math.PI) * 0.62;
    const helixSlot = new THREE.Vector3(Math.cos(hAngJ) * hRadJ, 0.65 + hhJ * 6.7, Math.sin(hAngJ) * hRadJ);

    const holder = new THREE.Group();
    holder.position.copy(treeSlot);
    const isDiamond = i % 3 === 0;
    const matIdx = i % jewelMaterials.length;
    holder.add(new THREE.Mesh(isDiamond ? jewelDiamondGeo : jewelSphereGeo, jewelMaterials[matIdx]));
    holder.scale.setScalar(lerp(1.15, 0.68, hNorm));
    treeGroup.add(holder);
    coutureJewels.push({
      holder, isDiamond, treeSlot, heartSlot, scatterSlot, nebulaSlot, vortexSlot, helixSlot,
      curPos: treeSlot.clone(),
      phase: Math.random() * Math.PI * 2
    });
  }

  // =========================================================================
  // 5. Delicate Single Golden Silk Ribbon + 110 Sparse Warm Fairy Pearls
  // =========================================================================
  const ribbonUniformsList = [];
  function createGarlandRibbon(phaseOffset, colorHex, radiusMul = 1.02, tubeRad = 0.016) {
    const pts = [];
    for (let i = 0; i <= 160; i++) {
      const h = (i / 160) * 0.94;
      const pt = getSpiralPoint(h, phaseOffset);
      pt.x *= radiusMul;
      pt.z *= radiusMul;
      pts.push(pt);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 160, tubeRad, 6, false);
    const uniforms = {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uAccent: { value: new THREE.Color(0xfff6dc) },
      uOpacity: { value: 0.34 }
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
        varying vec2 vUv;
        void main() {
          float flow = pow(sin(vUv.x * 18.0 - uTime * 2.6) * 0.5 + 0.5, 3.0);
          float core = sin(vUv.y * 3.14159265);
          vec3 col = mix(uColor * 0.72, uAccent, flow * 0.55);
          float alpha = uOpacity * (0.35 + flow * 0.65) * (0.45 + 0.55 * core);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.82));
        }
      `
    });
    return new THREE.Mesh(geo, mat);
  }
  const ribbonA = createGarlandRibbon(0, initPal.ribbons[0], 1.02, 0.016);
  const ribbonB = createGarlandRibbon(Math.PI, initPal.ribbons[1], 1.01, 0.013);
  treeGroup.add(ribbonA, ribbonB);

  const FAIRY_PEARL_COUNT = 110;
  const fairyPearlGeo = new THREE.BufferGeometry();
  const fairyPearlPos = new Float32Array(FAIRY_PEARL_COUNT * 3);
  for (let i = 0; i < FAIRY_PEARL_COUNT; i++) {
    const strand = i % 2;
    const h = (i / FAIRY_PEARL_COUNT) * 0.93;
    const pt = getSpiralPoint(h, strand * Math.PI);
    fairyPearlPos[i * 3]     = pt.x * 1.025;
    fairyPearlPos[i * 3 + 1] = pt.y;
    fairyPearlPos[i * 3 + 2] = pt.z * 1.025;
  }
  fairyPearlGeo.setAttribute('position', new THREE.BufferAttribute(fairyPearlPos, 3));
  const fairyPearlMat = new THREE.PointsMaterial({
    size: 0.15,
    map: warmGlowTex,
    color: new THREE.Color('#ffe6a0'),
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  treeGroup.add(new THREE.Points(fairyPearlGeo, fairyPearlMat));

  // Subtle single downward Starlight Shaft from the primary Star light source
  const godRayUniforms = {
    uTime: { value: 0 },
    uColorA: { value: new THREE.Color('#ffe49c') },
    uOpacity: { value: 0.048 }
  };
  const godRayMesh = new THREE.Mesh(
    new THREE.ConeGeometry(3.8, 7.8, 36, 1, true),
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
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float fres = pow(abs(dot(vNormal, vViewDir)), 1.6);
          float shafts = pow(sin(vUv.x * 25.1327 + uTime * 0.32) * 0.5 + 0.5, 2.5);
          float vFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.12, 1.0 - vUv.y);
          gl_FragColor = vec4(uColorA, fres * (0.45 + 0.55 * shafts) * vFade * uOpacity);
        }
      `
    })
  );
  godRayMesh.position.set(0, TREE_BASE_Y + TREE_HEIGHT * 0.54, 0);
  treeGroup.add(godRayMesh);

  // =========================================================================
  // 6. Primary Hero Light Source: The Bethlehem Star Finial
  // =========================================================================
  const starGroup = new THREE.Group();
  starGroup.position.set(0, STAR_HOME_Y, 0);
  treeGroup.add(starGroup);

  const starCoreMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initPal.starCore),
    emissive: new THREE.Color(initPal.starEmissive),
    emissiveIntensity: 1.45,
    roughness: 0.10,
    metalness: 0.55
  });

  const starOcta = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), starCoreMat);
  starOcta.scale.set(0.90, 1.45, 0.50);
  starGroup.add(starOcta);

  const starCrossH = new THREE.Mesh(new THREE.OctahedronGeometry(0.30, 0), starCoreMat);
  starCrossH.scale.set(1.40, 0.70, 0.45);
  starGroup.add(starCrossH);

  const starCrossDiag = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), starCoreMat);
  starCrossDiag.rotation.z = Math.PI * 0.25;
  starCrossDiag.scale.set(0.92, 0.92, 0.40);
  starGroup.add(starCrossDiag);

  const starRingOuter = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.011, 10, 48), brassTrimMat);
  starGroup.add(starRingOuter);

  const starRingInner = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.009, 10, 44), brassTrimMat);
  starRingInner.rotation.x = Math.PI * 0.32;
  starGroup.add(starRingInner);

  const starHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: warmGlowTex,
    color: new THREE.Color(initPal.starEmissive),
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  starHalo.scale.set(2.85, 2.85, 1);
  starGroup.add(starHalo);

  const starFlareStreak = new THREE.Sprite(new THREE.SpriteMaterial({
    map: warmGlowTex,
    color: 0xfff8e6,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  starFlareStreak.scale.set(4.8, 0.16, 1);
  starGroup.add(starFlareStreak);

  // Vertical & crossed optical diffraction spikes (cinema anamorphic 6-point starburst!)
  const starFlareVert = new THREE.Sprite(new THREE.SpriteMaterial({
    map: warmGlowTex,
    color: 0xffe9b0,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  starFlareVert.scale.set(0.15, 3.6, 1);
  starGroup.add(starFlareVert);

  const starFlareDiag = new THREE.Sprite(new THREE.SpriteMaterial({
    map: warmGlowTex,
    color: 0xfff2cc,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    rotation: Math.PI * 0.25
  }));
  starFlareDiag.scale.set(2.8, 0.12, 1);
  starGroup.add(starFlareDiag);

  const starHitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  starGroup.add(starHitMesh);

  // =========================================================================
  // 7. TRUE Blown Crystal Snow Globe (Dedicated Glass Overlay Scene with
  //    Real Screen-Space Refraction + Chromatic Rim Dispersion + Horology Glint!)
  // =========================================================================
  const glassScene = new THREE.Scene();
  const snowGlobeUniforms = {
    tScene: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uTime: { value: 0 },
    uAlpha: { value: 1.0 },
    uInsideFade: { value: 1.0 }, // Fades to 0 when camera enters the globe!
    uShakeEnergy: { value: 0.0 },
    uRimA: { value: new THREE.Color(initPal.auroraA) },
    uRimB: { value: new THREE.Color('#8ec8ff') }
  };

  const snowGlobeMesh = new THREE.Mesh(
    new THREE.SphereGeometry(SNOW_GLOBE_RADIUS, 56, 40),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: true,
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
        uniform sampler2D tScene;
        uniform vec2 uResolution;
        uniform float uTime;
        uniform float uAlpha;
        uniform float uInsideFade;
        uniform float uShakeEnergy;
        uniform vec3 uRimA;
        uniform vec3 uRimB;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;

        void main() {
          float effAlpha = uAlpha * uInsideFade;
          if (effAlpha < 0.008) discard;

          vec3 N = normalize(vNormal);
          vec3 V = normalize(vViewDir);
          float ndv = clamp(dot(N, V), 0.0, 1.0);

          // Physical crystal Fresnel edge & optical refraction curvature
          float fresnel = pow(1.0 - ndv, 2.85);
          float thinRim = pow(1.0 - ndv, 5.4);

          // Screen-space refraction with subtle optical chromatic dispersion along the thick glass wall
          vec2 screenUv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
          float refractAmt = (0.008 + fresnel * 0.046) * effAlpha;
          vec2 refractOffset = -N.xy * refractAmt;
          vec2 caDisp = N.xy * (0.0042 * fresnel * effAlpha);

          vec2 uvR = clamp(screenUv + refractOffset + caDisp, 0.002, 0.998);
          vec2 uvG = clamp(screenUv + refractOffset, 0.002, 0.998);
          vec2 uvB = clamp(screenUv + refractOffset - caDisp, 0.002, 0.998);

          vec3 refracted = vec3(
            texture2D(tScene, uvR).r,
            texture2D(tScene, uvG).g,
            texture2D(tScene, uvB).b
          );

          // Dual curved studio window specular reflections + drifting glass caustic gleam
          vec3 lightDirA = normalize(vec3(0.42, 0.84, 0.56));
          vec3 lightDirB = normalize(vec3(-0.64, 0.38, 0.44));
          float specA = pow(max(0.0, dot(reflect(-lightDirA, N), V)), 88.0);
          float specB = pow(max(0.0, dot(reflect(-lightDirB, N), V)), 34.0) * 0.28;

          // Museum horology etched celestial degree ring whispering along the grazing equator
          float latBand = exp(-pow(vLocalPos.y * 2.8, 2.0));
          float lonAng = atan(vLocalPos.z, vLocalPos.x);
          float fineTicks = smoothstep(0.92, 0.99, abs(cos(lonAng * 24.0 + uTime * 0.08)));
          float etchedRing = latBand * (0.22 + 0.78 * fineTicks) * fresnel * 0.34;

          float irid = sin(vLocalPos.y * 1.15 + vLocalPos.x * 0.95 + uTime * 0.5) * 0.5 + 0.5;
          vec3 rimTint = mix(uRimB, uRimA, irid * 0.55);

          // Crystalline frost shimmer when shaking the snow globe
          float shakeGlint = uShakeEnergy * fresnel * (0.24 + 0.18 * sin(vLocalPos.y * 9.0 + uTime * 12.0));

          // Composite refracted background + ultra-clear glass interior + crisp Fresnel crystal rim
          vec3 glassCol = refracted * mix(vec3(1.0), vec3(0.95, 0.98, 1.04), fresnel * 0.35)
            + rimTint * (fresnel * 0.30 + thinRim * 0.58)
            + vec3(1.0, 0.96, 0.84) * etchedRing
            + vec3(1.0, 0.98, 0.92) * (specA * 0.96 + specB * 0.75 + shakeGlint);

          // Ultra-clear glass center (only refracted), crisp crystal Fresnel edge
          float glassCoverage = clamp((0.04 + fresnel * 0.74 + thinRim * 0.24 + etchedRing * 0.4 + specA * 0.68) * effAlpha, 0.0, 0.90);
          gl_FragColor = vec4(glassCol, glassCoverage);
        }
      `
    })
  );
  snowGlobeMesh.position.set(0, SNOW_GLOBE_CENTER_Y, 0);
  glassScene.add(snowGlobeMesh);

  const tmpTarget = new THREE.Vector3();
  const tmpBaseSlot = new THREE.Vector3();

  function triggerEnergyWave() {
    state.energyWaveY = -0.6;
    state.energyWaveActive = true;
  }

  function applySeasonVisuals(effectiveSeason) {
    foliageUniforms.uSeasonBlend.value = effectiveSeason;
    shadowCanopyUniforms.uSeasonBlend.value = effectiveSeason;
  }

  function update(dt, elapsed, paletteTargets, cRate, chordStarCol = null) {
    const tw = state.timeWarpBlend;
    const res = state.resonance;

    foliageUniforms.uTime.value = elapsed;
    foliageUniforms.uAudioPulse.value = state.audioPulse;
    applySeasonVisuals(state.seasonBlend);

    godRayUniforms.uTime.value = elapsed;
    snowGlobeUniforms.uTime.value = elapsed;
    snowGlobeUniforms.uShakeEnergy.value = clamp(state.globeShakeEnergy || 0, 0, 1.2);
    // Smoothly fade out the outer glass wall as the camera dives INSIDE the snow globe!
    snowGlobeUniforms.uInsideFade.value = clamp(1.0 - (state.insideGlobeFactor || 0) * 1.18, 0, 1);

    for (let rIdx = 0; rIdx < ribbonUniformsList.length; rIdx++) {
      ribbonUniformsList[rIdx].uTime.value = elapsed;
    }

    if (state.energyWaveActive) {
      state.energyWaveY += dt * 4.8;
      foliageUniforms.uEnergyWaveY.value = state.energyWaveY;
      if (state.energyWaveY > TREE_HEIGHT + 3.2) {
        state.energyWaveActive = false;
        foliageUniforms.uEnergyWaveY.value = -8.0;
      }
    }

    godRayUniforms.uColorA.value.lerp(chordStarCol || paletteTargets.starEmissive, cRate);
    snowGlobeUniforms.uRimA.value.lerp(chordStarCol || paletteTargets.auroraA, cRate);
    snowGlobeUniforms.uRimB.value.lerp(paletteTargets.auroraB, cRate);

    foliageUniforms.uPal0.value.lerp(paletteTargets.foliage[0], cRate);
    foliageUniforms.uPal1.value.lerp(paletteTargets.foliage[1], cRate);
    foliageUniforms.uPal2.value.lerp(paletteTargets.foliage[2], cRate);
    foliageUniforms.uPal3.value.lerp(paletteTargets.foliage[3], cRate);
    foliageUniforms.uPal4.value.lerp(paletteTargets.foliage[4], cRate);
    foliageUniforms.uPal5.value.lerp(paletteTargets.foliage[5], cRate);

    ribbonUniformsList[0].uColor.value.lerp(paletteTargets.ribbons[0], cRate);
    ribbonUniformsList[1].uColor.value.lerp(paletteTargets.ribbons[1], cRate);
    fairyPearlMat.color.lerp(chordStarCol || paletteTargets.ribbons[0], cRate);

    for (let jm = 0; jm < jewelMaterials.length; jm++) {
      jewelMaterials[jm].color.lerp(paletteTargets.jewels[jm], cRate);
      jewelMaterials[jm].emissive.lerp(paletteTargets.jewels[jm], cRate);
    }

    const starTargetCol = chordStarCol || paletteTargets.starEmissive;
    starCoreMat.color.lerp(paletteTargets.starCore, cRate);
    starCoreMat.emissive.lerp(starTargetCol, cRate);
    starCoreMat.emissiveIntensity = 1.42 + res * 0.45 + state.audioPulse * 0.35;
    starHalo.material.color.lerp(starTargetCol, cRate);

    // Chronos rings appear ONLY during Time Warp / Mirror Crossing
    chronosGroup.visible = tw > 0.03;
    if (chronosGroup.visible) {
      const spinDir = lerp(1.0, -2.5, tw);
      for (let idx = 0; idx < chronosRings.length; idx++) {
        const { holder, cfg } = chronosRings[idx];
        holder.rotation.y += dt * cfg.speedY * (1.2 + res * 2.0) * spinDir;
        chronosRingMats[idx].color.lerp(idx === 1 ? paletteTargets.auroraB : starTargetCol, cRate);
        chronosRingMats[idx].opacity = clamp(tw * 0.45, 0, 0.55);
      }
    }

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
    ribbonUniformsList[0].uOpacity.value = (0.34 + state.audioPulse * 0.10) * (1 - nonTree);
    ribbonUniformsList[1].uOpacity.value = (0.24 + state.audioPulse * 0.08) * (1 - nonTree);
    godRayUniforms.uOpacity.value = (0.045 + state.audioPulse * 0.032 + res * 0.035) * (1 - nonTree);
    godRayMesh.visible = nonTree < 0.85;
    fairyPearlMat.opacity = (0.64 + 0.22 * Math.sin(elapsed * 2.8)) * (1 - nonTree);
    pedestalGroup.visible = nonTree < 0.65;

    const helixSpin = elapsed * 0.52;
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
      jw.holder.position.set(jw.curPos.x, jw.curPos.y + Math.sin(elapsed * 2.0 + jw.phase) * 0.016, jw.curPos.z);
      if (jw.isDiamond) jw.holder.rotation.y = elapsed * 0.9 + jw.phase;
    }

    // Sync dedicated glassScene transform to worldPivot so snow globe tracks intro scale & world yaw
    state.globeAlpha = lerp(state.globeAlpha, state.snowGlobeEnabled ? 1.0 : 0.0, dt * 4.2);
    snowGlobeUniforms.uAlpha.value = state.globeAlpha;
    glassScene.visible = worldPivot.visible && state.globeAlpha > 0.01 && snowGlobeUniforms.uInsideFade.value > 0.01;
    snowGlobeMesh.position.set(
      worldPivot.position.x,
      worldPivot.position.y + SNOW_GLOBE_CENTER_Y * worldPivot.scale.y,
      worldPivot.position.z
    );
    snowGlobeMesh.scale.copy(worldPivot.scale);

    const starDir = lerp(1.0, -2.2, tw);
    starGroup.rotation.y += dt * 0.72 * starDir;
    starRingOuter.rotation.x = Math.sin(elapsed * 0.9) * 0.52;
    starRingOuter.rotation.y = elapsed * 1.25 * starDir;
    starRingInner.rotation.z = -elapsed * 1.55 * starDir;
    const starBoost = 2.8 + Math.sin(elapsed * 3.0) * 0.18 + state.audioPulse * 0.52 + res * 0.48;
    starHalo.scale.setScalar(starBoost);
    const flarePulse = 1.0 + state.audioPulse * 0.38 + tw * 0.45 + res * 0.25;
    starFlareStreak.scale.set(4.8 * flarePulse, 0.16 + state.audioPulse * 0.05, 1);
    starFlareStreak.material.opacity = 0.50 + 0.16 * Math.sin(elapsed * 2.7) + state.audioPulse * 0.26;
    starFlareVert.scale.set(0.15 + state.audioPulse * 0.04, 3.6 * flarePulse, 1);
    starFlareVert.material.opacity = 0.38 + 0.14 * Math.cos(elapsed * 2.3) + state.audioPulse * 0.24;
    starFlareDiag.scale.set(2.8 * flarePulse, 0.12 + state.audioPulse * 0.04, 1);
    starFlareDiag.material.opacity = 0.24 + 0.12 * Math.sin(elapsed * 3.1) + res * 0.22;
  }

  function setPixelRatio(dpr) {
    foliageUniforms.uPixelRatio.value = Math.min(dpr, 1.75);
  }

  return {
    foliageUniforms,
    starGroup,
    starHitMesh,
    snowGlobeMesh,
    glassScene,
    snowGlobeUniforms,
    triggerEnergyWave,
    applySeasonVisuals,
    update,
    setPixelRatio
  };
}
