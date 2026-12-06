/* global THREE */
import { clamp, lerp, smoothstep } from '../utils.js';
import {
  TREE_BASE_Y,
  TREE_HEIGHT,
  TREE_BASE_RADIUS,
  STAR_HOME_Y,
  SNOW_GLOBE_CENTER_Y,
  SNOW_GLOBE_RADIUS,
  GLOBE_COLLAR_Y,
  HAUTE_PALETTES,
  MOCHI_TIERS,
  getSpiralPoint
} from '../config.js?v=13';

export function createTreeArchitecture({ scene, worldPivot, treeGroup, mirrorGroup, state, textures }) {
  const { warmGlowTex } = textures;
  const initPal = HAUTE_PALETTES[0];

  // =========================================================================
  // 0. Per-Mochi Progressive Illumination Texture (128x1 RGBA DataTexture)
  //    Each Nailong permanently lights up a cluster of warm lamps inside the tree!
  // =========================================================================
  const LIT_TEX_SIZE = 128;
  const mochiLitTarget = new Float32Array(LIT_TEX_SIZE);
  const mochiLitCur = new Float32Array(LIT_TEX_SIZE);
  const mochiLitBytes = new Uint8Array(LIT_TEX_SIZE * 4);
  const mochiLitTex = new THREE.DataTexture(mochiLitBytes, LIT_TEX_SIZE, 1, THREE.RGBAFormat);
  mochiLitTex.minFilter = THREE.NearestFilter;
  mochiLitTex.magFilter = THREE.NearestFilter;
  mochiLitTex.needsUpdate = true;

  // Precompute the 64 initial mochi coordinates so inner lamps & foliage bind to their nearest Nailong
  const mochiRefCoords = [];
  MOCHI_TIERS.forEach((tier, tierIdx) => {
    const phase = (tierIdx % 2) * (Math.PI / tier.count);
    for (let k = 0; k < tier.count; k++) {
      const theta = (k / tier.count) * Math.PI * 2 + phase;
      const y = TREE_BASE_Y + tier.hNorm * TREE_HEIGHT + 0.32;
      const r = TREE_BASE_RADIUS * Math.pow(1.0 - tier.hNorm, 0.88) * 0.98 + 0.16;
      mochiRefCoords.push({ x: Math.sin(theta) * r, y, z: Math.cos(theta) * r });
    }
  });

  function findNearestMochiIdx(x, y, z) {
    let bestIdx = 0;
    let bestD2 = Infinity;
    for (let i = 0; i < mochiRefCoords.length; i++) {
      const m = mochiRefCoords[i];
      const dx = x - m.x;
      const dy = (y - m.y) * 1.15;
      const dz = z - m.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function setMochiLitLevel(index, level01 = 1.0) {
    if (index < 0 || index >= LIT_TEX_SIZE) return;
    mochiLitTarget[index] = Math.max(mochiLitTarget[index], clamp(level01, 0, 1));
  }

  function setAllLampsLit(level01 = 1.0) {
    const v = clamp(level01, 0, 1);
    for (let i = 0; i < LIT_TEX_SIZE; i++) {
      mochiLitTarget[i] = v;
    }
  }

  function resetAllLamps() {
    for (let i = 0; i < LIT_TEX_SIZE; i++) {
      mochiLitTarget[i] = 0;
      mochiLitCur[i] = 0;
    }
    mochiLitBytes.fill(0);
    mochiLitTex.needsUpdate = true;
  }

  // =========================================================================
  // 1. Permanent Antique Walnut & Brushed Brass Snow-Globe Base (Sits firmly on y=0!)
  //    Open bottom + FrontSide snow mound so planar lake reflection looks up unobstructed!
  // =========================================================================
  const globeBaseGroup = new THREE.Group();
  worldPivot.add(globeBaseGroup);

  const collarR = Math.sqrt(Math.max(1.0, SNOW_GLOBE_RADIUS * SNOW_GLOBE_RADIUS - Math.pow(SNOW_GLOBE_CENTER_Y - GLOBE_COLLAR_Y, 2)));

  const walnutBaseMat = new THREE.MeshStandardMaterial({
    color: 0x12101a,
    roughness: 0.42,
    metalness: 0.24
  });
  const brassTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe6c16c,
    emissive: 0x6b4710,
    emissiveIntensity: 0.18,
    metalness: 0.88,
    roughness: 0.24
  });

  // Sculpted stepped antique music-box pedestal cradling the glass dome right onto the mirror lake
  const baseProfile = [
    new THREE.Vector2(collarR + 0.56, 0.00),
    new THREE.Vector2(collarR + 0.50, 0.10),
    new THREE.Vector2(collarR + 0.26, 0.17),
    new THREE.Vector2(collarR + 0.30, 0.30),
    new THREE.Vector2(collarR + 0.08, 0.42),
    new THREE.Vector2(collarR + 0.02, GLOBE_COLLAR_Y + 0.02),
    new THREE.Vector2(collarR - 0.08, GLOBE_COLLAR_Y - 0.06)
  ];
  const snowGlobeBaseMesh = new THREE.Mesh(new THREE.LatheGeometry(baseProfile, 64), walnutBaseMat);
  globeBaseGroup.add(snowGlobeBaseMesh);

  const brassCollarTop = new THREE.Mesh(new THREE.TorusGeometry(collarR + 0.02, 0.036, 12, 72), brassTrimMat);
  brassCollarTop.rotation.x = Math.PI * 0.5;
  brassCollarTop.position.y = GLOBE_COLLAR_Y + 0.01;
  globeBaseGroup.add(brassCollarTop);

  const brassCollarBot = new THREE.Mesh(new THREE.TorusGeometry(collarR + 0.48, 0.032, 10, 72), brassTrimMat);
  brassCollarBot.rotation.x = Math.PI * 0.5;
  brassCollarBot.position.y = 0.085;
  globeBaseGroup.add(brassCollarBot);

  // Subtle snow-covered interior floor mound (FrontSide only -> never blocks underwater lake reflection!)
  const snowFloorUniforms = {
    uSeasonBlend: { value: 0.0 },
    uLitProgress: { value: 0.0 }
  };
  const snowFloorGeo = new THREE.CircleGeometry(collarR - 0.06, 48);
  snowFloorGeo.rotateX(-Math.PI * 0.5);
  {
    const fPos = snowFloorGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const fx = fPos.getX(i);
      const fz = fPos.getZ(i);
      const rNorm = clamp(Math.hypot(fx, fz) / (collarR - 0.06), 0, 1);
      const mound = Math.cos(rNorm * Math.PI * 0.5) * 0.24 + Math.sin(fx * 1.4) * Math.cos(fz * 1.4) * 0.03 * (1 - rNorm);
      fPos.setY(i, 0.16 + mound);
    }
    snowFloorGeo.computeVertexNormals();
  }
  const snowFloorMesh = new THREE.Mesh(
    snowFloorGeo,
    new THREE.ShaderMaterial({
      side: THREE.FrontSide,
      uniforms: snowFloorUniforms,
      vertexShader: `
        varying vec3 vPos;
        varying vec3 vNormal;
        void main() {
          vPos = position;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uSeasonBlend;
        uniform float uLitProgress;
        varying vec3 vPos;
        varying vec3 vNormal;
        void main() {
          float r = length(vPos.xz) / 3.65;
          float centerWarm = exp(-r * r * 2.2) * (0.28 + uLitProgress * 0.55);
          vec3 winterSnow = mix(vec3(0.11, 0.18, 0.34), vec3(0.32, 0.44, 0.64), smoothstep(1.0, 0.0, r));
          winterSnow += vec3(0.95, 0.78, 0.44) * centerWarm * 0.42;
          vec3 summerMoss = mix(vec3(0.06, 0.12, 0.18), vec3(0.26, 0.14, 0.22), smoothstep(1.0, 0.0, r));
          summerMoss += vec3(1.0, 0.76, 0.86) * centerWarm * 0.35;
          gl_FragColor = vec4(mix(winterSnow, summerMoss, uSeasonBlend), 1.0);
        }
      `
    })
  );
  globeBaseGroup.add(snowFloorMesh);

  // =========================================================================
  // 2. Sculpted 10-Tier Layered Pine Boughs (Frost Rim + Snow-Dusted Tops + Warm Inner Glow!)
  //    Replaces the smooth plastic dark-green cone with organic serrated conifer tiers
  // =========================================================================
  const pedestalGroup = new THREE.Group();
  treeGroup.add(pedestalGroup);

  const boughUniforms = {
    uSeasonBlend: { value: 0.0 },
    uLitProgress: { value: 0.0 },
    uStarY: { value: STAR_HOME_Y }
  };
  const boughMat = new THREE.ShaderMaterial({
    uniforms: boughUniforms,
    vertexShader: `
      varying vec3 vWorldLocal;
      varying vec3 vNormalW;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vWorldLocal = position;
        vNormalW = normalize(normal);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uSeasonBlend;
      uniform float uLitProgress;
      uniform float uStarY;
      varying vec3 vWorldLocal;
      varying vec3 vNormalW;
      varying vec3 vNormalV;
      varying vec3 vViewDir;

      void main() {
        vec3 nV = normalize(vNormalV);
        vec3 nW = normalize(vNormalW);
        vec3 v = normalize(vViewDir);

        // Soft top starlight falloff
        float topLit = clamp(nW.y * 0.65 + 0.35, 0.0, 1.0);
        // Restrict snow ONLY to steep upward-facing bough ledges (never wash the whole cone grey!)
        float snowMask = smoothstep(0.62, 0.88, nW.y);
        float fresnelFrost = pow(1.0 - clamp(abs(dot(nV, v)), 0.0, 1.0), 2.65);

        // Deep velvety midnight spruce green -> subtle snow ledges on top of overhanging boughs
        vec3 winterCore = mix(vec3(0.012, 0.040, 0.044), vec3(0.028, 0.112, 0.088), topLit * 0.78);
        vec3 winterSnowCol = vec3(0.62, 0.74, 0.88);
        vec3 winterCol = mix(winterCore, winterSnowCol, snowMask * 0.46);

        // Delicate frosted silver-white Fresnel edge lighting on outer branch tips
        winterCol += vec3(0.68, 0.82, 0.96) * fresnelFrost * 0.26;

        // Warm amber-gold internal lantern glow bleeding through the bough gaps!
        float innerWarmth = (0.20 + uLitProgress * 0.90) * (1.0 - snowMask * 0.55);
        winterCol += vec3(1.0, 0.66, 0.20) * innerWarmth * (0.20 + fresnelFrost * 0.26);

        // Summer Mirror Season: unmistakable twilight cherry-blossom sakura canopy!
        vec3 summerCore = mix(vec3(0.16, 0.06, 0.18), vec3(0.76, 0.36, 0.54), topLit * 0.84);
        vec3 summerPetal = vec3(1.0, 0.82, 0.90);
        vec3 summerCol = mix(summerCore, summerPetal, smoothstep(0.38, 0.82, nW.y) * 0.68);
        summerCol += vec3(1.0, 0.76, 0.88) * fresnelFrost * 0.38;

        vec3 col = mix(winterCol, summerCol, uSeasonBlend);
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  // Build 10 sharply serrated, recessed spruce bough tiers so 15k feathery pine needles & 360 warm lamps form the silhouette!
  const BOUGH_TIERS = 10;
  for (let t = 0; t < BOUGH_TIERS; t++) {
    const h0 = t / BOUGH_TIERS;
    const h1 = (t + 1.15) / BOUGH_TIERS;
    const yBot = TREE_BASE_Y + 0.20 + h0 * (TREE_HEIGHT * 0.84);
    const yTop = TREE_BASE_Y + 0.24 + Math.min(1.0, h1) * (TREE_HEIGHT * 0.93);
    const tierH = Math.max(0.56, yTop - yBot);
    const rBot = TREE_BASE_RADIUS * Math.pow(1.0 - h0, 0.86) * 0.67;
    const rTop = t === BOUGH_TIERS - 1 ? 0.04 : TREE_BASE_RADIUS * Math.pow(1.0 - Math.min(0.95, h1), 0.86) * 0.24;

    const tierGeo = new THREE.CylinderGeometry(rTop, rBot, tierH, 44, 5, false);
    const pos = tierGeo.attributes.position;
    const primaryLobes = Math.max(6, 13 - t);
    for (let vi = 0; vi < pos.count; vi++) {
      const vx = pos.getX(vi);
      const vy = pos.getY(vi);
      const vz = pos.getZ(vi);
      const rad = Math.hypot(vx, vz);
      if (rad > 0.04) {
        const ang = Math.atan2(vz, vx);
        const bottomFactor = clamp(0.5 - vy / tierH, 0, 1);
        // Jagged pine frond clusters + secondary needle notch serration
        const boughWave = Math.cos(ang * primaryLobes + t * 1.42);
        const frondNotch = Math.cos(ang * (primaryLobes * 2.0) - t * 0.85) * 0.38;
        const flare = 1.0 + (0.24 * boughWave + 0.10 * frondNotch) * (0.28 + 0.72 * bottomFactor);
        // Natural pine-bough downward droop at tips, slight upward curve on upper snowy shelf
        const droop = -bottomFactor * (0.18 + 0.16 * Math.max(0, boughWave));
        pos.setX(vi, vx * flare);
        pos.setZ(vi, vz * flare);
        pos.setY(vi, vy + droop);
      }
    }
    tierGeo.computeVertexNormals();
    const tierMesh = new THREE.Mesh(tierGeo, boughMat);
    tierMesh.position.y = (yBot + yTop) * 0.5;
    pedestalGroup.add(tierMesh);
  }

  // =========================================================================
  // 3. Time-Warp Astrolabe Rings (Hidden at rest, emerge only during Time Warp!)
  // =========================================================================
  const chronosGroup = new THREE.Group();
  chronosGroup.position.set(0, SNOW_GLOBE_CENTER_Y, 0);
  chronosGroup.visible = false;
  worldPivot.add(chronosGroup);

  const chronosRingMats = [];
  const chronosRings = [];
  const ringConfigs = [
    { r: 4.25, tube: 0.011, tiltX: 0.42, tiltZ: 0.24, speedY: 0.24, ticks: 12 },
    { r: 3.68, tube: 0.009, tiltX: -0.56, tiltZ: 0.36, speedY: -0.34, ticks: 16 }
  ];
  const tickGeo = new THREE.OctahedronGeometry(0.040, 0);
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
  // 4. Layered Crisp Pine-Needle Foliage (15,200 Pine-Needle Sprigs + Snow Tips + Inner Warm Bleed!)
  // =========================================================================
  const FOLIAGE_COUNT = 15200;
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
    uLitProgress: { value: 0.0 },
    tMochiLit: { value: mochiLitTex },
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
    const snowCap = new Float32Array(FOLIAGE_COUNT);
    const ownerIdx = new Float32Array(FOLIAGE_COUNT);

    const TIERS = 12;
    for (let i = 0; i < FOLIAGE_COUNT; i++) {
      const i3 = i * 3;
      const rawH = Math.pow(Math.random(), 0.78);
      const tierFloat = rawH * TIERS;
      const tierIdx = Math.floor(tierFloat);
      const tierFrac = tierFloat - tierIdx;

      // Distinct bough layers with negative-space gaps between tiers!
      const h = clamp((tierIdx + Math.pow(tierFrac, 0.82) * 0.86) / TIERS, 0.01, 0.995);
      const coneR = TREE_BASE_RADIUS * Math.pow(1.0 - h, 0.86);

      const numLobes = Math.max(5, Math.round(13 - h * 7));
      const ang = Math.random() * Math.PI * 2;
      const tierPhase = tierIdx * 1.42;
      const boughLobe = Math.cos(ang * numLobes + tierPhase);
      const frondWave = 0.76 + 0.30 * boughLobe + 0.08 * Math.cos(ang * numLobes * 2.0 - tierIdx);
      const tierSkirt = 1.12 - 0.36 * tierFrac;

      // Bias needles toward outer branch silhouette for lush feathery pine-needle texture!
      const radialRatio = 0.46 + Math.pow(Math.random(), 0.42) * 0.60;
      const isFrostTip = radialRatio > 0.92 && (tierFrac < 0.34 || Math.random() < 0.24);
      const isSparkle = i % 36 === 0;
      const rDist = coneR * frondWave * tierSkirt * (isSparkle ? (1.03 + Math.random() * 0.08) : radialRatio);

      const droop = -Math.pow(radialRatio, 1.75) * 0.24 * (1.0 - h * 0.48);
      const yPos = Math.max(0.34, TREE_BASE_Y + 0.16 + h * TREE_HEIGHT + droop);

      treePos[i3]     = Math.cos(ang) * rDist;
      treePos[i3 + 1] = yPos;
      treePos[i3 + 2] = Math.sin(ang) * rDist;

      // Delicate snow dusted ONLY on top lip of each overhanging tier & frosted tips
      snowCap[i] = (tierFrac > 0.70 && radialRatio > 0.65) ? clamp((tierFrac - 0.68) * 2.8 * radialRatio, 0, 1) : (isFrostTip ? 0.50 : 0.0);
      ownerIdx[i] = findNearestMochiIdx(treePos[i3], treePos[i3 + 1], treePos[i3 + 2]);

      const ht = Math.random() * Math.PI * 2;
      const hr = 0.72 + Math.random() * 0.32;
      heartPos[i3]     = 16 * Math.pow(Math.sin(ht), 3) * 0.19 * hr;
      heartPos[i3 + 1] = 3.9 + (13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht)) * 0.19 * hr;
      heartPos[i3 + 2] = (Math.random() - 0.5) * 1.25;

      const sa = Math.random() * Math.PI * 2;
      const sr = 0.8 + Math.sqrt(Math.random()) * 7.2;
      scatterPos[i3]     = Math.cos(sa) * sr;
      scatterPos[i3 + 1] = 0.10 + Math.random() * 0.22;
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

      const roll = Math.random();
      let role = 1.0;
      if (isSparkle) {
        role = roll < 0.65 ? 3.0 : 5.0;
      } else if (radialRatio < 0.62) {
        role = 0.0;
      } else if (radialRatio < 0.88) {
        role = roll < 0.58 ? 1.0 : (roll < 0.85 ? 0.0 : 2.0);
      } else {
        role = roll < 0.62 ? 2.0 : (roll < 0.90 ? 1.0 : 3.0);
      }

      roles[i] = role;
      tints[i] = (Math.random() - 0.5) * 0.16;
      // Calibrated for dist ~18.6 so every pine-needle sprig tuft renders crisply at 7-13px!
      sizes[i] = isSparkle ? (44.0 + Math.random() * 28.0) : (68.0 + Math.random() * 58.0);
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
    geo.setAttribute('aSnowCap', new THREE.BufferAttribute(snowCap, 1));
    geo.setAttribute('aOwnerIdx', new THREE.BufferAttribute(ownerIdx, 1));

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
        uniform float uLitProgress;
        uniform sampler2D tMochiLit;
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
        attribute float aSnowCap;
        attribute float aOwnerIdx;
        varying vec3 vCol;
        varying float vTwinkle;
        varying float vStarMask;
        varying float vSeed;
        varying float vSeason;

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
          p.x += sin(uTime * 1.05 + aSeed) * 0.018;
          p.y += cos(uTime * 1.20 + aSeed * 1.3) * 0.014;
          p.z += cos(uTime * 0.95 + aSeed * 0.8) * 0.018;

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;

          // Local lit warmth from the nearest played Nailong + global song lighting
          float localLit = texture2D(tMochiLit, vec2((aOwnerIdx + 0.5) / 128.0, 0.5)).r;
          float treeGlow = clamp(localLit * 0.72 + uLitProgress * 0.45, 0.0, 1.0);

          // Single-Light Top-Star Illumination + warm internal lantern scatter
          float distToStar = length(p - vec3(0.0, uStarY, 0.0));
          float starFalloff = exp(-distToStar * 0.25);
          float hNorm = clamp((p.y - 0.18) / 7.15, 0.0, 1.0);

          vec3 baseC = getPaletteColor(aRole);
          baseC += vec3(aTint * 0.10, aTint * 0.07, -aTint * 0.08);

          // Deep midnight indigo-pine shadow -> starlit crown -> frosted snow tips -> warm internal lamp glow
          vec3 coolShadow = vec3(0.24, 0.34, 0.58);
          float litAmt = clamp(starFalloff * 1.15 + hNorm * 0.24 + waveBand * 0.65 + treeGlow * 0.35, 0.0, 1.0);
          vec3 winterC;
          if (aRole < 2.5) {
            winterC = mix(baseC * coolShadow, baseC * vec3(1.08, 1.05, 0.92), litAmt);
            // Snow settled on upper boughs & frost rim on outer tips
            vec3 frostCol = mix(vec3(0.68, 0.80, 0.95), vec3(1.0, 0.94, 0.78), starFalloff * 0.65 + treeGlow * 0.35);
            winterC = mix(winterC, frostCol, aSnowCap * 0.68);
            // Warm golden inner glow bleeding through the needles as lamps light up!
            winterC += vec3(1.0, 0.74, 0.32) * (treeGlow * 0.36 + starFalloff * 0.18);
          } else {
            winterC = mix(baseC * 0.45, uPal5, clamp(waveBand * 0.55 + starFalloff * 0.42 + treeGlow * 0.62, 0.0, 0.95));
          }

          // Summer Mirror Season: bright luminous cherry-blossom sakura canopy (reads unmistakably in lake reflection!)
          vec3 sakuraDeep = vec3(0.32, 0.12, 0.24);
          vec3 sakuraMid = vec3(0.96, 0.56, 0.72);
          vec3 sakuraBright = vec3(1.0, 0.88, 0.94);
          vec3 summerC = mix(sakuraDeep, sakuraMid, clamp(0.35 + aRole * 0.34 + starFalloff * 0.30, 0.0, 1.0));
          summerC = mix(summerC, sakuraBright, clamp(aSnowCap * 0.75 + starFalloff * 0.35 + treeGlow * 0.25, 0.0, 1.0));

          vec3 finalC = mix(winterC, summerC, uSeasonBlend);

          float twSpeed = aRole > 2.5 ? 3.2 : 1.6;
          float tw = 0.66 + 0.34 * sin(uTime * twSpeed + aSeed * 3.7);
          vTwinkle = tw * (aRole > 2.5 ? (0.45 + treeGlow * 0.45) : 0.82) * (0.82 + 0.18 * uShimmer + waveBand * 0.24);
          vCol = max(finalC, vec3(0.0));
          vStarMask = (aRole > 4.5 || waveBand > 0.55) ? 1.0 : 0.0;
          vSeed = aSeed;
          vSeason = uSeasonBlend;

          float pulseSize = 0.90 + 0.20 * tw + waveBand * 0.22;
          gl_PointSize = aSize * uPixelRatio * (1.0 / max(1.2, -mv.z)) * pulseSize;
        }
      `,
      fragmentShader: `
        varying vec3 vCol;
        varying float vTwinkle;
        varying float vStarMask;
        varying float vSeed;
        varying float vSeason;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv) * 2.0;
          if (d > 1.0) discard;

          // Crisp spruce pine-needle sprig (3 crossed needle fronds!) vs soft sakura blossom petal in summer
          float ang = vSeed * 2.39996;
          float ca = cos(ang);
          float sa = sin(ang);
          vec2 r1 = vec2(uv.x * ca - uv.y * sa, uv.x * sa + uv.y * ca);
          // 60-degree rotated needle pair
          vec2 r2 = vec2(r1.x * 0.5 - r1.y * 0.866, r1.x * 0.866 + r1.y * 0.5);
          vec2 r3 = vec2(r1.x * 0.5 + r1.y * 0.866, -r1.x * 0.866 + r1.y * 0.5);

          float needle1 = (1.0 - smoothstep(0.06, 0.18, abs(r1.y))) * (1.0 - smoothstep(0.32, 0.50, abs(r1.x)));
          float needle2 = (1.0 - smoothstep(0.06, 0.18, abs(r2.y))) * (1.0 - smoothstep(0.28, 0.46, abs(r2.x)));
          float needle3 = (1.0 - smoothstep(0.06, 0.18, abs(r3.y))) * (1.0 - smoothstep(0.28, 0.46, abs(r3.x)));
          float pineTuft = clamp(max(needle1, max(needle2, needle3)) * 0.95 + exp(-d * d * 5.2) * 0.35, 0.0, 1.0);

          // Soft rounded cherry-blossom petal shape in summer reflection
          float petalEll = length(r1 * vec2(1.55, 2.05));
          float sakuraShape = 1.0 - smoothstep(0.55, 1.0, petalEll);

          float core = exp(-d * d * 4.8);
          float crossX = exp(-abs(uv.y) * 24.0) * exp(-abs(uv.x) * 4.8);
          float crossY = exp(-abs(uv.x) * 24.0) * exp(-abs(uv.y) * 4.8);
          float starShape = (crossX + crossY) * 0.65 * vStarMask;

          float leafShape = mix(pineTuft, sakuraShape, vSeason);
          float shape = mix(leafShape, core + starShape, vStarMask);
          vec3 col = vCol * (0.96 + core * 0.24 + starShape * 0.55);
          float alpha = clamp(shape * vTwinkle, 0.0, 0.94);
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `
    });
    return new THREE.Points(geo, mat);
  }

  treeGroup.add(buildFoliageSystem());

  // =========================================================================
  // 4b. 360 Buried Internal Warm Amber Micro-Lamps Inside the Tree Branches!
  //     Starts sleeping/dim at opening; each plucked Nailong permanently lights
  //     its cluster of inner branch lamps so the whole tree glows from WITHIN!
  // =========================================================================
  const INNER_LAMP_COUNT = 360;
  const innerLampUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
    uLitProgress: { value: 0.0 },
    uAudioPulse: { value: 0.0 },
    uSeasonBlend: { value: 0.0 },
    uNonTree: { value: 0.0 },
    tMochiLit: { value: mochiLitTex }
  };

  {
    const lampGeo = new THREE.BufferGeometry();
    const lampPos = new Float32Array(INNER_LAMP_COUNT * 3);
    const lampOwner = new Float32Array(INNER_LAMP_COUNT);
    const lampSeed = new Float32Array(INNER_LAMP_COUNT * 2);

    for (let i = 0; i < INNER_LAMP_COUNT; i++) {
      const h = clamp(0.05 + Math.pow(Math.random(), 0.84) * 0.89, 0.05, 0.94);
      const coneR = TREE_BASE_RADIUS * Math.pow(1.0 - h, 0.86);
      const ang = i * 2.3999632 + Math.random() * 0.65;
      // Nestled right inside the pine-needle boughs (0.68..1.00 of coneR) so warm light peeks through the foliage gaps!
      const rFrac = 0.68 + Math.random() * 0.32;
      const x = Math.cos(ang) * coneR * rFrac;
      const y = TREE_BASE_Y + 0.24 + h * TREE_HEIGHT;
      const z = Math.sin(ang) * coneR * rFrac;

      lampPos[i * 3]     = x;
      lampPos[i * 3 + 1] = y;
      lampPos[i * 3 + 2] = z;

      lampOwner[i] = findNearestMochiIdx(x, y, z);
      lampSeed[i * 2]     = Math.random() * Math.PI * 2;
      lampSeed[i * 2 + 1] = 0.72 + Math.random() * 0.68;
    }

    lampGeo.setAttribute('position', new THREE.BufferAttribute(lampPos, 3));
    lampGeo.setAttribute('aOwnerIdx', new THREE.BufferAttribute(lampOwner, 1));
    lampGeo.setAttribute('aSeed', new THREE.BufferAttribute(lampSeed, 2));

    const lampMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: innerLampUniforms,
      vertexShader: `
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uLitProgress;
        uniform float uAudioPulse;
        uniform float uNonTree;
        uniform sampler2D tMochiLit;
        attribute float aOwnerIdx;
        attribute vec2 aSeed;
        varying float vLit;
        varying float vWarmth;
        void main() {
          float ownerLit = texture2D(tMochiLit, vec2((aOwnerIdx + 0.5) / 128.0, 0.5)).r;
          // At start: delicate warm embers (0.24) peeking through the dark pine needles;
          // once owner Nailong is played: blooms into a rich warm golden tree lantern (1.18)!
          float lampPower = clamp(0.24 + ownerLit * 0.92 + uLitProgress * 0.42, 0.0, 1.22) * (1.0 - uNonTree);
          float breathe = 0.80 + 0.20 * sin(uTime * (2.2 + aSeed.y * 1.4) + aSeed.x);
          vLit = lampPower * breathe * (1.0 + uAudioPulse * 0.24);
          vWarmth = aSeed.y;

          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float baseSz = mix(46.0, 122.0, clamp(ownerLit + uLitProgress * 0.45, 0.0, 1.0));
          gl_PointSize = clamp(baseSz * aSeed.y * uPixelRatio / max(1.4, -mv.z), 3.2, 54.0);
        }
      `,
      fragmentShader: `
        uniform float uSeasonBlend;
        varying float vLit;
        varying float vWarmth;
        void main() {
          if (vLit < 0.01) discard;
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv) * 2.0;
          if (d > 1.0) discard;
          float core = exp(-d * d * 12.0);
          float halo = exp(-d * d * 2.4) * 0.62;
          vec3 winterLamp = mix(vec3(1.0, 0.68, 0.22), vec3(1.0, 0.90, 0.56), smoothstep(0.7, 1.35, vWarmth));
          vec3 summerFirefly = mix(vec3(1.0, 0.88, 0.48), vec3(0.98, 0.68, 0.82), 0.35);
          vec3 col = mix(winterLamp, summerFirefly, uSeasonBlend);
          col = mix(col, vec3(1.0, 0.98, 0.90), core * 0.82);
          float alpha = clamp((core * 1.15 + halo) * vLit, 0.0, 0.98);
          gl_FragColor = vec4(col, alpha);
        }
      `
    });
    const innerLamps = new THREE.Points(lampGeo, lampMat);
    innerLamps.renderOrder = 4;
    treeGroup.add(innerLamps);
  }

  // =========================================================================
  // 5. 52 Focused Warm Gold Jewel Ornaments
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
    const y = TREE_BASE_Y + hNorm * TREE_HEIGHT + 0.14;
    const treeSlot = new THREE.Vector3(Math.sin(theta) * r, y, Math.cos(theta) * r);

    const ht = (i / JEWEL_COUNT) * Math.PI * 2;
    const heartSlot = new THREE.Vector3(
      16 * Math.pow(Math.sin(ht), 3) * 0.185,
      3.95 + (13 * Math.cos(ht) - 5 * Math.cos(2 * ht) - 2 * Math.cos(3 * ht) - Math.cos(4 * ht)) * 0.185,
      Math.cos(i * 1.7) * 0.45
    );
    const sa = i * 2.39996 + 1.1;
    const sr = 1.1 + ((i * 17) % 23) / 22 * 5.2;
    const scatterSlot = new THREE.Vector3(Math.cos(sa) * sr, 0.18, Math.sin(sa) * sr);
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
  // 6. Delicate Warm Gold Garland Ribbon + Fairy Pearls (Brighten as tree lights up!)
  // =========================================================================
  const ribbonUniformsList = [];
  function createGarlandRibbon(phaseOffset, colorHex, radiusMul = 1.02, tubeRad = 0.014) {
    const pts = [];
    for (let i = 0; i <= 160; i++) {
      const h = (i / 160) * 0.94;
      const pt = getSpiralPoint(h, phaseOffset);
      pt.x *= radiusMul;
      pt.z *= radiusMul;
      pt.y += 0.10;
      pts.push(pt);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 160, tubeRad, 6, false);
    const uniforms = {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uAccent: { value: new THREE.Color(0xfff6dc) },
      uOpacity: { value: 0.24 }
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
          float flow = pow(sin(vUv.x * 18.0 - uTime * 2.2) * 0.5 + 0.5, 3.0);
          float core = sin(vUv.y * 3.14159265);
          vec3 col = mix(uColor * 0.72, uAccent, flow * 0.55);
          float alpha = uOpacity * (0.35 + flow * 0.65) * (0.45 + 0.55 * core);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.82));
        }
      `
    });
    return new THREE.Mesh(geo, mat);
  }
  const ribbonA = createGarlandRibbon(0, initPal.ribbons[0], 1.01, 0.014);
  const ribbonB = createGarlandRibbon(Math.PI, initPal.ribbons[1], 1.00, 0.011);
  treeGroup.add(ribbonA, ribbonB);

  const FAIRY_PEARL_COUNT = 110;
  const fairyPearlGeo = new THREE.BufferGeometry();
  const fairyPearlPos = new Float32Array(FAIRY_PEARL_COUNT * 3);
  for (let i = 0; i < FAIRY_PEARL_COUNT; i++) {
    const strand = i % 2;
    const h = (i / FAIRY_PEARL_COUNT) * 0.93;
    const pt = getSpiralPoint(h, strand * Math.PI);
    fairyPearlPos[i * 3]     = pt.x * 1.02;
    fairyPearlPos[i * 3 + 1] = pt.y + 0.10;
    fairyPearlPos[i * 3 + 2] = pt.z * 1.02;
  }
  fairyPearlGeo.setAttribute('position', new THREE.BufferAttribute(fairyPearlPos, 3));
  const fairyPearlMat = new THREE.PointsMaterial({
    size: 0.14,
    map: warmGlowTex,
    color: new THREE.Color('#ffe6a0'),
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  treeGroup.add(new THREE.Points(fairyPearlGeo, fairyPearlMat));

  // Subtle downward Starlight Shaft inside the globe
  const godRayUniforms = {
    uTime: { value: 0 },
    uColorA: { value: new THREE.Color('#ffe49c') },
    uOpacity: { value: 0.042 }
  };
  const godRayMesh = new THREE.Mesh(
    new THREE.ConeGeometry(3.6, 7.6, 36, 1, true),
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
  // 7. Primary Hero Light Source: Pure Bethlehem Star Finial
  //    (Removed the brass rings & single slash that looked like a prohibition sign!)
  // =========================================================================
  const starGroup = new THREE.Group();
  starGroup.position.set(0, STAR_HOME_Y, 0);
  treeGroup.add(starGroup);

  const starCoreMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initPal.starCore),
    emissive: new THREE.Color(initPal.starEmissive),
    emissiveIntensity: 1.55,
    roughness: 0.10,
    metalness: 0.45
  });

  const starOcta = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), starCoreMat);
  starOcta.scale.set(0.86, 1.48, 0.48);
  starGroup.add(starOcta);

  const starCrossH = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), starCoreMat);
  starCrossH.scale.set(1.42, 0.66, 0.44);
  starGroup.add(starCrossH);

  const starCrossDiag = new THREE.Mesh(new THREE.OctahedronGeometry(0.21, 0), starCoreMat);
  starCrossDiag.rotation.z = Math.PI * 0.25;
  starCrossDiag.scale.set(0.88, 0.88, 0.38);
  starGroup.add(starCrossDiag);

  const starHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: warmGlowTex,
    color: new THREE.Color(initPal.starEmissive),
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  starHalo.scale.set(2.65, 2.65, 1);
  starGroup.add(starHalo);

  // Clean symmetrical 8-point optical starburst (Horizontal + Vertical + paired ±45° glints)
  const starFlareStreak = new THREE.Sprite(new THREE.SpriteMaterial({
    map: warmGlowTex,
    color: 0xfff8e6,
    transparent: true,
    opacity: 0.46,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  starFlareStreak.scale.set(3.8, 0.11, 1);
  starGroup.add(starFlareStreak);

  const starFlareVert = new THREE.Sprite(new THREE.SpriteMaterial({
    map: warmGlowTex,
    color: 0xffe9b0,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  starFlareVert.scale.set(0.11, 3.0, 1);
  starGroup.add(starFlareVert);

  const starFlareDiagA = new THREE.Sprite(new THREE.SpriteMaterial({
    map: warmGlowTex,
    color: 0xfff2cc,
    transparent: true,
    opacity: 0.20,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    rotation: Math.PI * 0.25
  }));
  starFlareDiagA.scale.set(2.1, 0.08, 1);
  starGroup.add(starFlareDiagA);

  const starFlareDiagB = new THREE.Sprite(new THREE.SpriteMaterial({
    map: warmGlowTex,
    color: 0xfff2cc,
    transparent: true,
    opacity: 0.20,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    rotation: -Math.PI * 0.25
  }));
  starFlareDiagB.scale.set(2.1, 0.08, 1);
  starGroup.add(starFlareDiagB);

  const starHitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  starGroup.add(starHitMesh);

  // =========================================================================
  // 8. Breath-Fog Condensation CanvasTexture (Wipe on Glass -> Turns into Stars!)
  // =========================================================================
  const FROST_W = 512;
  const FROST_H = 256;
  const frostCanvas = document.createElement('canvas');
  frostCanvas.width = FROST_W;
  frostCanvas.height = FROST_H;
  const frostCtx = frostCanvas.getContext('2d');
  frostCtx.fillStyle = '#000000';
  frostCtx.fillRect(0, 0, FROST_W, FROST_H);

  const frostTex = new THREE.CanvasTexture(frostCanvas);
  frostTex.wrapS = THREE.RepeatWrapping;
  frostTex.wrapT = THREE.ClampToEdgeWrapping;
  frostTex.minFilter = THREE.LinearFilter;
  frostTex.magFilter = THREE.LinearFilter;

  const breathStrokePoints3D = []; // World points along user's wiped frost trails
  let frostDirty = false;
  let frostFadeAccum = 0;
  let lastWipeUV = null;

  function wipeFrostAtHit(uv, worldPoint, { radiusPx = 15, isNewStroke = false } = {}) {
    if (!uv) return;
    const x = uv.x * FROST_W;
    const y = (1.0 - uv.y) * FROST_H;

    frostCtx.save();
    frostCtx.globalCompositeOperation = 'lighter';
    frostCtx.lineCap = 'round';
    frostCtx.lineJoin = 'round';

    const drawStamp = (px, py) => {
      const grad = frostCtx.createRadialGradient(px, py, radiusPx * 0.15, px, py, radiusPx);
      grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
      grad.addColorStop(0.65, 'rgba(220, 220, 220, 0.55)');
      grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
      frostCtx.fillStyle = grad;
      frostCtx.beginPath();
      frostCtx.arc(px, py, radiusPx, 0, Math.PI * 2);
      frostCtx.fill();
    };

    if (!isNewStroke && lastWipeUV) {
      const lx = lastWipeUV.x * FROST_W;
      const ly = (1.0 - lastWipeUV.y) * FROST_H;
      const dist = Math.hypot(x - lx, y - ly);
      // Avoid seam jump across u=0/1
      if (dist < FROST_W * 0.35) {
        const steps = Math.max(1, Math.ceil(dist / (radiusPx * 0.35)));
        for (let s = 1; s <= steps; s++) {
          const f = s / steps;
          drawStamp(lerp(lx, x, f), lerp(ly, y, f));
        }
      } else {
        drawStamp(x, y);
      }
    } else {
      drawStamp(x, y);
    }
    frostCtx.restore();

    lastWipeUV = { x: uv.x, y: uv.y };
    frostDirty = true;

    if (worldPoint) {
      const prev = breathStrokePoints3D[breathStrokePoints3D.length - 1];
      if (!prev || prev.distanceTo(worldPoint) > 0.18) {
        breathStrokePoints3D.push(worldPoint.clone());
        if (breathStrokePoints3D.length > 240) breathStrokePoints3D.shift();
      }
    }
    state.breathStrokeCount = breathStrokePoints3D.length;
  }

  function endFrostStroke() {
    lastWipeUV = null;
  }

  function clearFrostStrokes() {
    frostCtx.globalCompositeOperation = 'source-over';
    frostCtx.fillStyle = '#000000';
    frostCtx.fillRect(0, 0, FROST_W, FROST_H);
    frostTex.needsUpdate = true;
    breathStrokePoints3D.length = 0;
    state.breathStrokeCount = 0;
    lastWipeUV = null;
  }

  function harvestFrostPoints() {
    const pts = breathStrokePoints3D.map((p) => p.clone());
    clearFrostStrokes();
    return pts;
  }

  // =========================================================================
  // 9. TRUE Blown Crystal Snow Globe (Dedicated Glass Overlay Scene:
  //    Soft Curved Studio-Window Reflection + Edge Refraction & Rainbow Dispersion
  //    + Breath-Fog Condensation Layer + Clean Termination at Brass Collar!)
  // =========================================================================
  const glassScene = new THREE.Scene();
  glassScene.visible = false; // Strictly hidden until sanctuary emerges (fixes Earth intro ring bug!)

  const globePhiMax = Math.acos(clamp(-(SNOW_GLOBE_CENTER_Y - GLOBE_COLLAR_Y) / SNOW_GLOBE_RADIUS, -0.98, 0.98));

  const snowGlobeUniforms = {
    tScene: { value: null },
    tFrostMask: { value: frostTex },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uTime: { value: 0 },
    uAlpha: { value: 1.0 },
    uInsideFade: { value: 1.0 },
    uShakeEnergy: { value: 0.0 },
    uBreathMode: { value: 0.0 },
    uRimGold: { value: new THREE.Color('#ffe094') },
    uRimCyan: { value: new THREE.Color('#88d8f8') }
  };

  const snowGlobeMesh = new THREE.Mesh(
    new THREE.SphereGeometry(SNOW_GLOBE_RADIUS, 64, 48, 0, Math.PI * 2, 0, globePhiMax),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: true,
      side: THREE.FrontSide,
      blending: THREE.NormalBlending,
      uniforms: snowGlobeUniforms,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;
        void main() {
          vUv = uv;
          vLocalPos = position;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D tScene;
        uniform sampler2D tFrostMask;
        uniform vec2 uResolution;
        uniform float uTime;
        uniform float uAlpha;
        uniform float uInsideFade;
        uniform float uShakeEnergy;
        uniform float uBreathMode;
        uniform vec3 uRimGold;
        uniform vec3 uRimCyan;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float vNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        // Soft curved studio window reflection patch (the #1 realism cue for blown glass!)
        float windowReflection(vec3 R) {
          // Upper-left arched window pane in view-reflected space (gracefully clear of the tree silhouette!)
          vec2 p = R.xy - vec2(-0.50, 0.50);
          p = mat2(0.92, 0.39, -0.39, 0.92) * p;
          // Gentle spherical pincushion warp so mullions curve naturally with the blown glass
          p.x *= 1.0 + p.y * p.y * 0.45;
          vec2 halfSize = vec2(0.19, 0.26);
          vec2 d = abs(p) - halfSize;
          float boxDist = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
          float pane = 1.0 - smoothstep(-0.07, 0.14, boxDist);
          // Soft feathered window cross-mullions (2x2 curved panes)
          float mullionV = smoothstep(0.010, 0.036, abs(p.x));
          float mullionH = smoothstep(0.010, 0.036, abs(p.y - 0.015));
          float grad = smoothstep(-0.32, 0.28, p.y) * 0.60 + 0.40;
          return pane * mullionV * mullionH * grad * smoothstep(-0.18, 0.32, R.z);
        }

        void main() {
          float effAlpha = uAlpha * uInsideFade;
          if (effAlpha < 0.008) discard;

          vec3 N = normalize(vNormal);
          vec3 V = normalize(vViewDir);
          float ndv = clamp(dot(N, V), 0.0, 1.0);

          // Physical crystal Fresnel curve (center stays ultra-clear; thick edge refracts & disperses)
          float fresnel = pow(1.0 - ndv, 3.2);
          float thinRim = pow(1.0 - ndv, 6.8);

          // Strong authentic curved-wall optical refraction + subtle rainbow spectral dispersion at rim!
          vec2 screenUv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
          float refractAmt = (0.010 + pow(1.0 - ndv, 2.2) * 0.070) * effAlpha;
          vec2 refractOffset = -N.xy * refractAmt;

          // Prismatic spectral dispersion (replaces flat cyan outline with true subtle RGB glass refraction)
          vec2 caDisp = N.xy * (0.0085 * fresnel * effAlpha);
          vec2 uvR = clamp(screenUv + refractOffset + caDisp * 1.15, 0.002, 0.998);
          vec2 uvG = clamp(screenUv + refractOffset, 0.002, 0.998);
          vec2 uvB = clamp(screenUv + refractOffset - caDisp * 1.25, 0.002, 0.998);

          vec3 refracted = vec3(
            texture2D(tScene, uvR).r,
            texture2D(tScene, uvG).g,
            texture2D(tScene, uvB).b
          );

          // Breath-Fog Condensation Layer on lower glass (whisper-subtle at rest -> lush frosted canvas in Breath-Write mode!)
          float normH = clamp((vLocalPos.y + 3.70) / 8.92, 0.0, 1.0);
          float frostNoise = vNoise(vUv * vec2(26.0, 14.0)) * 0.6 + vNoise(vUv * vec2(58.0, 30.0)) * 0.4;
          float restFrost = (1.0 - smoothstep(0.04, 0.24, normH)) * (0.18 + 0.12 * frostNoise);
          float activeFrost = (1.0 - smoothstep(0.45, 0.88, normH)) * (0.62 + 0.22 * frostNoise);
          float baseFrost = mix(restFrost, activeFrost, uBreathMode);
          baseFrost *= (0.55 + 0.45 * ndv);

          float wiped = texture2D(tFrostMask, vUv).r;
          float wetEdge = smoothstep(0.08, 0.45, wiped) * (1.0 - smoothstep(0.45, 0.92, wiped));
          float frostAmt = clamp(baseFrost * (1.0 - smoothstep(0.15, 0.72, wiped)), 0.0, 0.85);

          // Softly frost-blur the refracted image where breath condensation sits
          if (frostAmt > 0.025) {
            vec2 fOff = vec2(0.007, 0.011) * frostAmt;
            vec3 blurRefr = (
              texture2D(tScene, clamp(uvG + vec2(fOff.x, fOff.y), 0.002, 0.998)).rgb +
              texture2D(tScene, clamp(uvG + vec2(-fOff.x, fOff.y), 0.002, 0.998)).rgb +
              texture2D(tScene, clamp(uvG + vec2(fOff.x, -fOff.y), 0.002, 0.998)).rgb +
              texture2D(tScene, clamp(uvG + vec2(-fOff.x, -fOff.y), 0.002, 0.998)).rgb
            ) * 0.25;
            refracted = mix(refracted, blurRefr, frostAmt * 0.82);
          }

          // Curved Studio Window Specular Reflection Patch + Soft Secondary Rim Reflection
          vec3 R = reflect(-V, N);
          float winPatch = windowReflection(R);
          vec2 p2 = R.xy - vec2(0.56, -0.22);
          float secondaryArc = exp(-dot(p2 * vec2(2.6, 1.5), p2 * vec2(2.6, 1.5))) * 0.20 * smoothstep(-0.2, 0.3, R.z);

          vec3 moonDir = normalize(vec3(-0.46, 0.74, 0.50));
          float moonSpec = pow(max(0.0, dot(reflect(-moonDir, N), V)), 96.0) * 0.50;

          // Subtle rainbow prismatic dispersion ONLY along the thin optical rim (cyan strictly as delicate accent!)
          float prismAng = atan(N.y, N.x) * 2.0 + uTime * 0.18;
          vec3 prismCol = vec3(
            0.55 + 0.45 * sin(prismAng),
            0.58 + 0.42 * sin(prismAng + 2.094),
            0.65 + 0.35 * sin(prismAng + 4.188)
          );
          vec3 rimCol = mix(uRimGold * 0.65, mix(uRimCyan, prismCol, 0.55), 0.52);

          float shakeGlint = uShakeEnergy * fresnel * (0.24 + 0.18 * sin(vLocalPos.y * 9.0 + uTime * 12.0));
          vec3 frostCol = mix(vec3(0.58, 0.68, 0.84), vec3(0.95, 0.86, 0.68), 0.28 + 0.25 * (1.0 - normH));

          vec3 glassCol = refracted
            + vec3(0.88, 0.94, 1.0) * (winPatch * 0.25 + secondaryArc * 0.22 + moonSpec)
            + rimCol * (fresnel * 0.18 + thinRim * 0.54)
            + vec3(1.0, 0.96, 0.86) * shakeGlint;

          glassCol = mix(glassCol, frostCol, frostAmt * 0.54);
          glassCol += vec3(1.0, 0.92, 0.68) * wetEdge * (0.36 + uBreathMode * 0.48);

          float glassCoverage = clamp(
            (0.05 + fresnel * 0.60 + thinRim * 0.26 + winPatch * 0.44 + secondaryArc * 0.22 + frostAmt * 0.50 + wetEdge * 0.48) * effAlpha,
            0.0,
            0.94
          );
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
    boughUniforms.uSeasonBlend.value = effectiveSeason;
    snowFloorUniforms.uSeasonBlend.value = effectiveSeason;
    innerLampUniforms.uSeasonBlend.value = effectiveSeason;
  }

  function update(dt, elapsed, paletteTargets, cRate, chordStarCol = null) {
    const tw = state.timeWarpBlend;
    const res = state.resonance;

    // Smoothly ramp each mochi's permanent lit level into the 128x1 DataTexture
    let litChanged = false;
    let litSum = 0;
    for (let i = 0; i < LIT_TEX_SIZE; i++) {
      const diff = mochiLitTarget[i] - mochiLitCur[i];
      if (Math.abs(diff) > 0.002) {
        mochiLitCur[i] = lerp(mochiLitCur[i], mochiLitTarget[i], Math.min(1, dt * 3.8));
        const b = Math.round(clamp(mochiLitCur[i], 0, 1) * 255);
        mochiLitBytes[i * 4] = b;
        mochiLitBytes[i * 4 + 1] = b;
        mochiLitBytes[i * 4 + 2] = b;
        mochiLitBytes[i * 4 + 3] = 255;
        litChanged = true;
      }
      if (i < 64) litSum += mochiLitCur[i];
    }
    if (litChanged) mochiLitTex.needsUpdate = true;

    // Full tree glows warmly once ~26 unique mochis (or song progression) are lit!
    const computedLit = clamp(litSum / 26.0, 0, 1);
    state.treeLitTarget = Math.max(state.treeLitTarget || 0, computedLit);
    state.treeLitProgress = lerp(state.treeLitProgress || 0, state.treeLitTarget, Math.min(1, dt * 1.8));
    const litP = state.treeLitProgress;

    foliageUniforms.uTime.value = elapsed;
    foliageUniforms.uAudioPulse.value = state.audioPulse;
    foliageUniforms.uLitProgress.value = litP;
    boughUniforms.uLitProgress.value = litP;
    snowFloorUniforms.uLitProgress.value = litP;
    innerLampUniforms.uTime.value = elapsed;
    innerLampUniforms.uLitProgress.value = litP;
    innerLampUniforms.uAudioPulse.value = state.audioPulse;
    applySeasonVisuals(state.seasonBlend);

    // Slowly re-fog wiped breath handwriting trails back over ~16 seconds
    if (breathStrokePoints3D.length > 0 || frostDirty) {
      frostFadeAccum += dt;
      if (frostFadeAccum >= 0.14) {
        frostFadeAccum = 0;
        // Fade slightly faster when NOT actively in breath-write mode
        const fadeAlpha = state.breathWriteActive ? 0.006 : 0.022;
        frostCtx.save();
        frostCtx.globalCompositeOperation = 'source-over';
        frostCtx.fillStyle = `rgba(0, 0, 0, ${fadeAlpha})`;
        frostCtx.fillRect(0, 0, FROST_W, FROST_H);
        frostCtx.restore();
        frostTex.needsUpdate = true;
        frostDirty = false;
      }
    }

    godRayUniforms.uTime.value = elapsed;
    snowGlobeUniforms.uTime.value = elapsed;
    snowGlobeUniforms.uShakeEnergy.value = clamp(state.globeShakeEnergy || 0, 0, 1.2);
    snowGlobeUniforms.uInsideFade.value = clamp(1.0 - (state.insideGlobeFactor || 0) * 1.18, 0, 1);
    snowGlobeUniforms.uBreathMode.value = lerp(snowGlobeUniforms.uBreathMode.value, state.breathWriteActive ? 1.0 : 0.0, Math.min(1, dt * 3.5));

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
    snowGlobeUniforms.uRimGold.value.lerp(chordStarCol || paletteTargets.auroraA, cRate);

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
      jewelMaterials[jm].emissiveIntensity = (jm === 1 ? 0.16 : 0.08) + litP * 0.24;
    }

    const starTargetCol = chordStarCol || paletteTargets.starEmissive;
    starCoreMat.color.lerp(paletteTargets.starCore, cRate);
    starCoreMat.emissive.lerp(starTargetCol, cRate);
    starCoreMat.emissiveIntensity = 1.48 + res * 0.45 + state.audioPulse * 0.35 + litP * 0.25;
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
    innerLampUniforms.uNonTree.value = nonTree;
    ribbonUniformsList[0].uOpacity.value = (0.14 + litP * 0.28 + state.audioPulse * 0.08) * (1 - nonTree);
    ribbonUniformsList[1].uOpacity.value = (0.10 + litP * 0.20 + state.audioPulse * 0.06) * (1 - nonTree);
    godRayUniforms.uOpacity.value = (0.042 + state.audioPulse * 0.028 + res * 0.028) * (1 - nonTree);
    godRayMesh.visible = nonTree < 0.85;
    fairyPearlMat.opacity = (0.20 + litP * 0.58 + 0.14 * Math.sin(elapsed * 2.6)) * (1 - nonTree);
    pedestalGroup.visible = nonTree < 0.65;
    globeBaseGroup.visible = worldPivot.visible && nonTree < 0.82 && !state.gatherActive;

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

    // Sync dedicated glassScene transform to worldPivot (strictly hidden during Earth opening!)
    const introGlassMask = state.introActive ? smoothstep(0.64, 0.86, state.introProgress || 0) : 1.0;
    state.globeAlpha = lerp(state.globeAlpha, state.snowGlobeEnabled ? 1.0 : 0.0, dt * 4.2);
    snowGlobeUniforms.uAlpha.value = state.globeAlpha * introGlassMask;
    glassScene.visible = worldPivot.visible && snowGlobeUniforms.uAlpha.value > 0.01 && snowGlobeUniforms.uInsideFade.value > 0.01;
    snowGlobeMesh.position.set(
      worldPivot.position.x,
      worldPivot.position.y + SNOW_GLOBE_CENTER_Y * worldPivot.scale.y,
      worldPivot.position.z
    );
    snowGlobeMesh.rotation.y = worldPivot.rotation.y;
    snowGlobeMesh.scale.copy(worldPivot.scale);

    // Pure Starburst Animation (no prohibition rings!)
    const starDir = lerp(1.0, -2.2, tw);
    starGroup.rotation.y += dt * 0.65 * starDir;
    const starBoost = 2.6 + Math.sin(elapsed * 2.8) * 0.16 + state.audioPulse * 0.46 + res * 0.42;
    starHalo.scale.setScalar(starBoost);
    const flarePulse = 1.0 + state.audioPulse * 0.34 + tw * 0.38 + res * 0.22;
    starFlareStreak.scale.set(3.8 * flarePulse, 0.11 + state.audioPulse * 0.035, 1);
    starFlareStreak.material.opacity = 0.44 + 0.14 * Math.sin(elapsed * 2.6) + state.audioPulse * 0.22;
    starFlareVert.scale.set(0.11 + state.audioPulse * 0.035, 3.0 * flarePulse, 1);
    starFlareVert.material.opacity = 0.36 + 0.12 * Math.cos(elapsed * 2.2) + state.audioPulse * 0.20;
    const diagOp = 0.18 + 0.08 * Math.sin(elapsed * 3.0) + res * 0.14;
    starFlareDiagA.scale.set(2.1 * flarePulse, 0.08, 1);
    starFlareDiagA.material.opacity = diagOp;
    starFlareDiagB.scale.set(2.1 * flarePulse, 0.08, 1);
    starFlareDiagB.material.opacity = diagOp;
  }

  function setPixelRatio(dpr) {
    const capped = Math.min(dpr, 1.75);
    foliageUniforms.uPixelRatio.value = capped;
    innerLampUniforms.uPixelRatio.value = capped;
  }

  return {
    foliageUniforms,
    starGroup,
    starHitMesh,
    snowGlobeMesh,
    globeBaseGroup,
    glassScene,
    snowGlobeUniforms,
    setMochiLitLevel,
    setAllLampsLit,
    resetAllLamps,
    wipeFrostAtHit,
    endFrostStroke,
    clearFrostStrokes,
    harvestFrostPoints,
    triggerEnergyWave,
    applySeasonVisuals,
    update,
    setPixelRatio
  };
}
