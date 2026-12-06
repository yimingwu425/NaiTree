/* global THREE */
import { clamp, lerp, smoothstep, pulseAura } from '../utils.js';
import {
  TREE_BASE_Y,
  TREE_HEIGHT,
  TREE_BASE_RADIUS,
  STAR_HOME_Y,
  MAX_MOCHIS,
  HAUTE_PALETTES,
  MOCHI_TIERS,
  CARD_TEMPLATES,
  getSpiralPoint
} from '../config.js?v=13';

export function createMochiSystem({
  scene,
  camera,
  worldPivot,
  treeGroup,
  mirrorGroup,
  state,
  textures,
  atlas,
  sound,
  effects,
  triggerIceRipple,
  triggerEnergyWave,
  onMochiLit = null
}) {
  const { warmGlowTex } = textures;
  const initPal = HAUTE_PALETTES[0];

  const sharedMochiRimA = { value: new THREE.Color(initPal.auroraA) };
  const sharedMochiRimB = { value: new THREE.Color(initPal.auroraB) };
  const sharedMochiStarPos = { value: new THREE.Vector3(0, STAR_HOME_Y, 0) };
  const sharedMochiStarColor = { value: new THREE.Color('#ffe498') };
  const sharedMochiLightMode = { value: state.lightModeBlend };
  const sharedMochiMacroJelly = { value: 0.0 };
  const sharedMochiTime = { value: 0.0 };
  const sharedMochiCamYaw = { value: 0.0 };

  // Cream-yellow, honey-orange, and caramel natural glaze variations so 64 Nailongs aren't identical stickers
  const MOCHI_WARM_PALETTE = [
    new THREE.Color('#fff4c4'), // 奶黄 cream yellow
    new THREE.Color('#ffe29c'), // 暖黄 warm custard
    new THREE.Color('#ffc97c'), // 蜜橙 honey orange
    new THREE.Color('#f4b46c'), // 浅焦糖 soft caramel
    new THREE.Color('#e8a360'), // 焦糖 caramel
    new THREE.Color('#ffd68a')  // 蜂蜜 honey gold
  ];
  const GOLDEN_MOCHI_INDEX = 37;

  // Invisible conical tree core occluder: blocks raycasts from passing through the tree onto back-side Nailongs!
  const treeOccluderMesh = new THREE.Mesh(
    new THREE.ConeGeometry(TREE_BASE_RADIUS * 0.86, TREE_HEIGHT * 0.96, 24),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  treeOccluderMesh.position.y = TREE_BASE_Y + TREE_HEIGHT * 0.48;
  treeGroup.add(treeOccluderMesh);

  const mochiQuadGeo = new THREE.PlaneGeometry(0.76, 0.78, 8, 14);
  mochiQuadGeo.translate(0, -0.36, 0);

  const goldThreadMat = new THREE.MeshStandardMaterial({ color: 0xdcb45c, metalness: 0.72, roughness: 0.30 });
  const claspRingGeo = new THREE.TorusGeometry(0.024, 0.0055, 6, 12);
  const threadGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.14, 5);
  const hitSphereGeo = new THREE.SphereGeometry(0.36, 8, 8);
  const hitHiddenMat = new THREE.MeshBasicMaterial({ visible: false });

  function createMochiShaderMaterial(mochiTintCol, isGolden = false) {
    return new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: true,
      alphaTest: 0.06,
      uniforms: {
        uAtlas: { value: atlas.mochiAtlasTex },
        uAngleIdx: { value: 8.0 },
        uFlipX: { value: 0.0 },
        uSquish: { value: 0.0 },
        uSwayPhase: { value: 0.0 },
        uWiggleAmp: { value: 0.02 },
        uCrownPinch: { value: 0.0 },
        uClipTopV: { value: 0.0 },
        uHoverGlow: { value: 0.0 },
        uGuideGlow: { value: 0.0 },
        uLitGlow: { value: 0.0 },
        uColorTint: { value: mochiTintCol.clone() },
        uIsGolden: { value: isGolden ? 1.0 : 0.0 },
        uStarDirLocal: { value: new THREE.Vector3(0.0, 0.92, 0.38) },
        uStarFalloff: { value: 0.55 },
        uRimColorA: sharedMochiRimA,
        uRimColorB: sharedMochiRimB,
        uStarColor: sharedMochiStarColor,
        uLightMode: sharedMochiLightMode,
        uMacroJelly: sharedMochiMacroJelly,
        uTime: sharedMochiTime,
        uCamYaw: sharedMochiCamYaw
      },
      vertexShader: `
        uniform float uSquish;
        uniform float uSwayPhase;
        uniform float uWiggleAmp;
        uniform float uCrownPinch;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          float v = 1.0 - uv.y;
          vec3 p = position;

          float bell = 0.45 + 0.75 * sin(v * 3.14159265);
          float stretchY = clamp(1.0 + uSquish * 0.34 * bell, 0.64, 1.44);
          float scaleX = 1.0 / sqrt(stretchY);

          if (uCrownPinch > 0.001 && v < 0.24) {
            float cf = pow(1.0 - v / 0.24, 1.6);
            stretchY += uCrownPinch * 0.38 * cf;
            scaleX *= (1.0 - uCrownPinch * 0.26 * cf);
          }

          p.y *= stretchY;
          p.x *= scaleX;

          float pend = pow(clamp((v - 0.12) / 0.88, 0.0, 1.0), 1.45);
          p.x += sin(uSwayPhase - v * 2.2) * uWiggleAmp * pend;
          p.z += sin(uv.x * 3.14159265) * sin(uv.y * 3.14159265) * 0.065;

          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uAtlas;
        uniform float uAngleIdx;
        uniform float uFlipX;
        uniform float uClipTopV;
        uniform float uHoverGlow;
        uniform float uGuideGlow;
        uniform float uLitGlow;
        uniform vec3 uColorTint;
        uniform float uIsGolden;
        uniform vec3 uStarDirLocal;
        uniform float uStarFalloff;
        uniform vec3 uRimColorA;
        uniform vec3 uRimColorB;
        uniform vec3 uStarColor;
        uniform float uMacroJelly;
        uniform float uTime;
        varying vec2 vUv;

        vec4 sampleCellAt(float idx, float flip, vec2 uvIn) {
          float c = mod(idx, 3.0);
          float r = floor(idx / 3.0);
          vec2 local = vec2(uvIn.x, 1.0 - uvIn.y);
          if (flip > 0.5 && idx > 0.5 && idx < 7.5) {
            local.x = 1.0 - local.x;
          }
          local = clamp(local, vec2(0.004), vec2(0.996));
          return texture2D(uAtlas, (vec2(c, r) + local) / 3.0);
        }

        void main() {
          float v = 1.0 - vUv.y;
          if (v < uClipTopV) discard;

          float idx0 = clamp(floor(uAngleIdx), 0.0, 8.0);
          float idx1 = clamp(idx0 + 1.0, 0.0, 8.0);
          float frac = smoothstep(0.0, 1.0, uAngleIdx - idx0);

          vec4 colA = sampleCellAt(idx0, uFlipX, vUv);
          vec4 colB = sampleCellAt(idx1, uFlipX, vUv);
          vec4 texel = mix(colA, colB, frac);

          // Crisp warm sepia-indigo ink outline (4-tap fast edge detect)
          float inkStep = 0.0125;
          float nA = max(
            max(sampleCellAt(idx0, uFlipX, vUv + vec2(inkStep, 0.0)).a, sampleCellAt(idx0, uFlipX, vUv - vec2(inkStep, 0.0)).a),
            max(sampleCellAt(idx0, uFlipX, vUv + vec2(0.0, inkStep)).a, sampleCellAt(idx0, uFlipX, vUv - vec2(0.0, inkStep)).a)
          );
          float combinedAlpha = max(texel.a, nA * 0.85);
          if (combinedAlpha < 0.06) discard;
          float outerOutline = smoothstep(0.08, 0.52, nA) * (1.0 - smoothstep(0.18, 0.60, texel.a));

          // Procedural spherical 3D volume normal for authentic single-source starlight shading
          vec2 centered = (vUv - vec2(0.5, 0.48)) * vec2(2.12, 1.98);
          float r2 = dot(centered, centered);
          vec3 N = normalize(vec3(centered.x * 0.82, centered.y * 0.78, sqrt(max(0.08, 1.0 - min(r2, 0.92)))));
          vec3 V = vec3(0.0, 0.0, 1.0);

          float texLuma = dot(texel.rgb, vec3(0.299, 0.587, 0.114));
          float bodyMask = smoothstep(0.14, 0.36, texLuma);

          vec3 tintedBody = texel.rgb * mix(vec3(1.0), uColorTint, bodyMask * 0.92);

          // Single Primary Light Source: Top Bethlehem Star!
          // Unlit Nailongs sit in moody starlit blue-hour shadow; once played, uLitGlow keeps them warmly illuminated!
          vec3 L = normalize(uStarDirLocal);
          float ndl = dot(N, L);
          float starKey = smoothstep(-0.12, 0.65, ndl);
          float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.2);
          float starFacingRim = fresnel * smoothstep(-0.05, 0.72, ndl) * (0.42 + uStarFalloff * 0.72);

          vec3 blueHourShadow = vec3(0.22, 0.31, 0.54);
          vec3 warmStarLit = mix(vec3(0.68, 0.72, 0.82), vec3(1.02, 0.94, 0.80), 0.36 + uStarFalloff * 0.58);
          vec3 shade = mix(blueHourShadow, warmStarLit, starKey);

          float activeBoost = clamp(uHoverGlow * 0.92 + uGuideGlow * 0.48 + uLitGlow * 0.52, 0.0, 1.15);
          shade = mix(shade, vec3(1.10, 1.02, 0.88), activeBoost * 0.68);

          float bottomAO = mix(1.0, 0.72, smoothstep(0.66, 0.98, v) * (1.0 - activeBoost * 0.55));
          vec3 lit = tintedBody * mix(vec3(1.0), shade, bodyMask * 0.92) * bottomAO;

          // Warm golden rim light on the star-facing silhouette edge
          lit += uStarColor * (starFacingRim * 0.52 * bodyMask);

          // Warm inner lantern bloom when plucked, guided, or permanently lit!
          float bellyDist = length((vUv - vec2(0.5, 0.40)) * vec2(2.3, 2.1));
          float activeGlow = exp(-bellyDist * bellyDist * 2.2) * (uHoverGlow * 0.56 + uGuideGlow * 0.24 + uLitGlow * 0.26);
          lit += mix(uStarColor, vec3(1.0, 0.94, 0.74), 0.5) * activeGlow * bodyMask;
          lit += uStarColor * (fresnel * (uHoverGlow * 0.55 + uGuideGlow * 0.38 + uLitGlow * 0.24) * bodyMask);

          // Hidden Golden Nailong secret brushed-gold metallic sheen & glimmer
          if (uIsGolden > 0.5) {
            float shimmerBand = exp(-pow((centered.x * 0.8 + centered.y * 0.6 - sin(uTime * 1.9) * 0.95) * 4.5, 2.0));
            vec3 goldMetal = vec3(1.0, 0.84, 0.34) * (0.55 + 0.55 * starKey + fresnel * 0.65);
            lit = mix(lit, goldMetal * (0.82 + texLuma * 0.45), bodyMask * 0.72);
            lit += vec3(1.0, 0.97, 0.82) * shimmerBand * 0.58 * bodyMask;
          }

          vec3 inkCol = mix(vec3(0.08, 0.10, 0.19), vec3(0.32, 0.22, 0.12), activeBoost * 0.5 + uIsGolden * 0.5);
          vec3 finalCol = mix(lit, inkCol, outerOutline * 0.86);

          gl_FragColor = vec4(finalCol, clamp(combinedAlpha, 0.0, 1.0));
        }
      `
    });
  }

  function createMochiFrogOrnamentRig(mochiTintCol = MOCHI_WARM_PALETTE[0], isGolden = false) {
    const root = new THREE.Group();

    const clasp = new THREE.Mesh(claspRingGeo, goldThreadMat);
    clasp.position.y = 0.05;
    root.add(clasp);

    const thread = new THREE.Mesh(threadGeo, goldThreadMat);
    thread.position.y = -0.01;
    root.add(thread);

    const billboard = new THREE.Group();
    root.add(billboard);

    const shaderMat = createMochiShaderMaterial(mochiTintCol, isGolden);
    const mesh = new THREE.Mesh(mochiQuadGeo, shaderMat);
    billboard.add(mesh);

    const aura = new THREE.Sprite(new THREE.SpriteMaterial({
      map: warmGlowTex,
      color: isGolden ? 0xffdf70 : 0xf8ce46,
      transparent: true,
      opacity: isGolden ? 0.36 : 0.02,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    aura.position.set(0, -0.38, -0.04);
    aura.scale.set(isGolden ? 1.15 : 0.88, isGolden ? 1.15 : 0.88, 1);
    billboard.add(aura);

    const hitMesh = new THREE.Mesh(hitSphereGeo, hitHiddenMat);
    hitMesh.position.y = -0.36;
    billboard.add(hitMesh);

    return { root, billboard, mesh, shaderMat, clasp, thread, aura, hitMesh };
  }

  const mochiItems = [];
  const mochiHitMeshes = [];

  function computeModeSlots(idx, totalEst, hangSlot) {
    const t = ((idx % totalEst) / totalEst) * Math.PI * 2;
    const heartSlot = new THREE.Vector3(
      16 * Math.pow(Math.sin(t), 3) * 0.195,
      4.15 + (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.195,
      Math.sin(idx * 1.9) * 0.55
    );

    const sa = idx * 2.39996 + 0.4;
    const sr = 1.45 + ((idx * 13) % 19) / 18 * 4.95;
    const scatterSlot = new THREE.Vector3(Math.cos(sa) * sr, 0.76, Math.sin(sa) * sr);

    const ga = idx * 2.39996;
    const yn = 1 - 2 * (((idx % totalEst) + 0.5) / totalEst);
    const rh = Math.sqrt(Math.max(0.06, 1 - yn * yn));
    const nr = 2.9 + (idx % 5) * 0.58;
    const nebulaSlot = new THREE.Vector3(Math.cos(ga) * rh * nr, 3.85 + yn * nr * 0.62, Math.sin(ga) * rh * nr);

    const va = ((idx % totalEst) / totalEst) * Math.PI * 2;
    const vr = idx % 2 === 0 ? 3.45 : 4.95;
    const vz = Math.sin(va) * vr;
    const vortexSlot = new THREE.Vector3(Math.cos(va) * vr, 3.95 + vz * 0.34, vz * 0.94);

    const hhM = (idx % totalEst) / totalEst;
    const hAngM = hhM * 3.4 * Math.PI * 2 + (idx % 2 === 0 ? 0 : Math.PI);
    const hRadM = 2.25 + Math.sin(hhM * Math.PI) * 0.65;
    const helixSlot = new THREE.Vector3(Math.cos(hAngM) * hRadM, 0.85 + hhM * 6.4, Math.sin(hAngM) * hRadM);

    const col = idx % 6;
    const row = Math.floor(idx / 6);
    const colAng = (col / 6) * Math.PI * 2 + 0.28;
    const stackSlot = new THREE.Vector3(Math.sin(colAng) * 3.15, 0.78 + row * 0.52, Math.cos(colAng) * 3.15);

    let gatherSlot = hangSlot.clone();
    if (idx < 12) {
      const pAng = (idx / 12) * Math.PI * 2;
      gatherSlot = new THREE.Vector3(Math.sin(pAng) * 4.35, 0.88, Math.cos(pAng) * 4.35);
    }

    return { heartSlot, scatterSlot, nebulaSlot, vortexSlot, helixSlot, stackSlot, gatherSlot };
  }

  function updateCountBadge(animateBump = false) {
    const numEl = document.getElementById('nailongCountNum');
    const pillEl = document.getElementById('nailongCountBadge');
    if (numEl) numEl.textContent = String(mochiItems.length);
    if (animateBump && pillEl) {
      pillEl.classList.remove('bump');
      void pillEl.offsetWidth;
      pillEl.classList.add('bump');
      setTimeout(() => pillEl.classList.remove('bump'), 320);
    }
  }

  function spawnMochiOrnament({ hNorm, theta, baseScale, fromNozzle = false }) {
    const idx = mochiItems.length;
    const yTree = TREE_BASE_Y + hNorm * TREE_HEIGHT + 0.32;
    const coneRadius = TREE_BASE_RADIUS * Math.pow(1.0 - hNorm, 0.88) * 0.98 + 0.16;
    const hangJitterY = Math.sin(idx * 2.41) * 0.045;

    const hangSlot = new THREE.Vector3(Math.sin(theta) * coneRadius, yTree + hangJitterY, Math.cos(theta) * coneRadius);
    const neatSlot = new THREE.Vector3(Math.sin(theta) * (coneRadius + 0.04), yTree, Math.cos(theta) * (coneRadius + 0.04));

    const isGolden = !fromNozzle && idx === GOLDEN_MOCHI_INDEX;
    const tintBase = MOCHI_WARM_PALETTE[(idx * 7 + Math.floor(hNorm * 11)) % MOCHI_WARM_PALETTE.length];
    const rig = createMochiFrogOrnamentRig(tintBase, isGolden);
    const anchor = new THREE.Group();
    const startPos = fromNozzle ? new THREE.Vector3(0, STAR_HOME_Y + 1.02, 0.25) : hangSlot.clone();
    anchor.position.copy(startPos);
    treeGroup.add(anchor);
    anchor.add(rig.root);

    // Individual autonomous micro-life: sleepy nodding, cute yawning, or peeking at the camera
    const traitRoll = (idx * 13) % 10;
    const personality = traitRoll < 3 ? 'sleepy' : (traitRoll < 6 ? 'yawn' : (traitRoll < 8 ? 'peek' : 'cheerful'));

    const slots = computeModeSlots(idx, 76, hangSlot);
    const item = {
      index: idx,
      hNorm,
      theta,
      baseScale,
      isGolden,
      personality,
      lifeClock: Math.random() * 14.0,
      lifeNextEvent: 3.5 + Math.random() * 9.0,
      lifeActionT: 0,
      anchor,
      rig,
      hangSlot,
      neatSlot,
      ...slots,
      curPos: startPos.clone(),
      curScale: fromNozzle ? 0.35 : baseScale,
      squish: fromNozzle ? 0.55 : (Math.random() - 0.5) * 0.06,
      squishVel: fromNozzle ? -4.2 : 0,
      angZ: 0,
      velZ: fromNozzle ? (Math.random() - 0.5) * 3.8 : 0,
      hopOffset: 0,
      hopVel: fromNozzle ? 2.4 : 0,
      spinAngle: fromNozzle ? Math.PI : 0,
      spinTarget: 0,
      wavePhase: Math.random() * Math.PI * 2,
      flightT: fromNozzle ? 0.0 : 1.0,
      flightFrom: startPos.clone(),
      isDragged: false,
      dragLocalTarget: new THREE.Vector3(),
      hoverGlow: fromNozzle ? 1.0 : 0.0,
      isLit: Boolean(fromNozzle),
      litGlow: fromNozzle ? 1.0 : 0.0
    };

    rig.hitMesh.userData.mochiItem = item;
    mochiHitMeshes.push(rig.hitMesh);
    mochiItems.push(item);

    updateCountBadge(fromNozzle);
    return item;
  }

  MOCHI_TIERS.forEach((tier, tierIdx) => {
    const phase = (tierIdx % 2) * (Math.PI / tier.count);
    for (let k = 0; k < tier.count; k++) {
      const theta = (k / tier.count) * Math.PI * 2 + phase;
      spawnMochiOrnament({ hNorm: tier.hNorm, theta, baseScale: tier.scale, fromNozzle: false });
    }
  });

  // Overhead MochiServe Nozzle
  const nozzleGroup = new THREE.Group();
  nozzleGroup.position.set(0, STAR_HOME_Y + 1.32, 0.25);
  nozzleGroup.visible = false;
  scene.add(nozzleGroup);

  const hoodSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: atlas.hoodTex,
    transparent: true,
    depthWrite: false
  }));
  hoodSprite.scale.set(1.65, 1.02, 1);
  hoodSprite.position.set(0, 0.44, 0.06);
  hoodSprite.renderOrder = 6;
  nozzleGroup.add(hoodSprite);

  const emergingRig = createMochiFrogOrnamentRig();
  emergingRig.clasp.visible = false;
  emergingRig.thread.visible = false;
  emergingRig.shaderMat.uniforms.uAngleIdx.value = 0.0;
  emergingRig.root.scale.setScalar(0.001);
  nozzleGroup.add(emergingRig.root);

  const tetherGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const tetherLine = new THREE.Line(
    tetherGeo,
    new THREE.LineBasicMaterial({ color: 0xf8ce46, transparent: true, opacity: 0.85 })
  );
  tetherLine.frustumCulled = false;
  tetherLine.visible = false;
  treeGroup.add(tetherLine);

  // 12-Seat Hearth Circle
  const partyTableGroup = new THREE.Group();
  partyTableGroup.visible = false;
  worldPivot.add(partyTableGroup);

  const tableRim = new THREE.Mesh(
    new THREE.TorusGeometry(3.48, 0.09, 12, 48),
    new THREE.MeshStandardMaterial({ color: 0x9c6b3b, roughness: 0.38, metalness: 0.35 })
  );
  tableRim.rotation.x = Math.PI * 0.5;
  tableRim.position.y = 0.48;
  partyTableGroup.add(tableRim);

  const hearthFireLight = new THREE.PointLight(0xff9c3b, 0.0, 12);
  hearthFireLight.position.set(0, 1.35, 0);
  partyTableGroup.add(hearthFireLight);

  const hearthFireAura = new THREE.Sprite(new THREE.SpriteMaterial({
    map: warmGlowTex,
    color: 0xffa640,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  hearthFireAura.position.set(0, 0.92, 0);
  hearthFireAura.scale.set(2.8, 2.1, 1);
  partyTableGroup.add(hearthFireAura);

  const partySeats = [];
  const partyCupHits = [];
  const cupGeo = new THREE.CylinderGeometry(0.10, 0.08, 0.15, 14);
  const cocoaMat = new THREE.MeshBasicMaterial({ color: 0xf8ce46 });

  for (let s = 0; s < 12; s++) {
    const ang = (s / 12) * Math.PI * 2;
    const cupGroup = new THREE.Group();
    cupGroup.position.set(Math.sin(ang) * 3.48, 0.56, Math.cos(ang) * 3.48);
    partyTableGroup.add(cupGroup);

    cupGroup.add(new THREE.Mesh(cupGeo, new THREE.MeshStandardMaterial({ color: 0xfff7ea, roughness: 0.3 })));
    const topCocoa = new THREE.Mesh(new THREE.CircleGeometry(0.088, 12), cocoaMat);
    topCocoa.rotation.x = -Math.PI * 0.5;
    topCocoa.position.y = 0.078;
    cupGroup.add(topCocoa);

    const steam = new THREE.Sprite(new THREE.SpriteMaterial({
      map: warmGlowTex,
      color: 0xffe9b5,
      transparent: true,
      opacity: 0.50,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    steam.position.y = 0.22;
    steam.scale.set(0.34, 0.44, 1);
    cupGroup.add(steam);

    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), hitHiddenMat);
    hit.userData.partySeatIdx = s;
    cupGroup.add(hit);
    partyCupHits.push(hit);

    partySeats.push({ seatIdx: s, theta: ang, occupied: true, cupGroup, steam });
  }

  // 8 Golden Artwork Photo Frames
  const photoCards = [];
  const photoHitMeshes = [];

  function makeAbstractPaletteArt(idx) {
    const cvs = document.createElement('canvas');
    cvs.width = 256;
    cvs.height = 256;
    const c = cvs.getContext('2d');
    const pals = [
      ['#eef3fc', '#dbe7fa', '#e5a92b', '#149968'],
      ['#f0f7f4', '#d8eee4', '#18a873', '#e5a92b'],
      ['#fdf1f5', '#f5dce6', '#d9486e', '#e5a92b'],
      ['#faf5eb', '#f2e4c8', '#d98a2b', '#2563eb']
    ];
    const pal = pals[idx % pals.length];
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, pal[0]);
    g.addColorStop(1, pal[1]);
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 22; k++) {
      c.fillStyle = k % 2 === 0 ? `${pal[2]}44` : `${pal[3]}33`;
      c.beginPath();
      c.arc((k * 59) % 256, (k * 43) % 256, 8 + (k % 7) * 5, 0, Math.PI * 2);
      c.fill();
    }
    const tex = new THREE.CanvasTexture(cvs);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  for (let i = 0; i < 8; i++) {
    const root = new THREE.Group();
    scene.add(root);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.90, 0.90, 0.032),
      new THREE.MeshStandardMaterial({ color: 0xf5cf76, metalness: 0.78, roughness: 0.24 })
    );
    root.add(frame);

    const photoMat = new THREE.MeshBasicMaterial({ map: makeAbstractPaletteArt(i) });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.78), photoMat);
    front.position.z = 0.019;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.78), photoMat);
    back.rotation.y = Math.PI;
    back.position.z = -0.019;
    root.add(front, back);

    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.02, 0.2), hitHiddenMat);
    root.add(hit);

    const hNorm = 0.16 + (i / 8) * 0.68;
    const treeSlot = getSpiralPoint(hNorm, i * 2.1 + 0.8).multiplyScalar(0.91);
    const galAng = (i / 8) * Math.PI * 2;
    const nebulaSlot = new THREE.Vector3(Math.cos(galAng) * 3.45, 2.8 + (i % 3) * 0.85, Math.sin(galAng) * 3.45);

    const cardObj = { index: i, root, photoMat, treeSlot, nebulaSlot, curScale: 0.20, hasUserPhoto: false };
    root.visible = false;
    hit.userData.photoCard = cardObj;
    photoHitMeshes.push(hit);
    photoCards.push(cardObj);
  }

  // 3D Wax-Sealed Greeting Envelopes (hydrated dynamically via lettersService!)
  const greetingCards3D = [];
  const greetingCardHits = [];

  function syncCardCountBadges() {
    const count = String(greetingCards3D.length);
    const badge = document.getElementById('cardCountBadge');
    if (badge) badge.textContent = count;
    const tabCount = document.getElementById('letterTabCount');
    if (tabCount) tabCount.textContent = count;
  }

  function create3DHangingGreetingCard(data) {
    const idx = greetingCards3D.length;
    const hNorm = 0.18 + ((idx * 0.19) % 0.66);
    const slot = getSpiralPoint(hNorm, idx * 2.45 + 1.25).multiplyScalar(1.03);

    const anchor = new THREE.Group();
    anchor.position.copy(slot);
    treeGroup.add(anchor);

    const envColor = data.paper === 'blush' ? 0xffd6e4 : (data.paper === 'mint' ? 0xd2f5e0 : (data.paper === 'velvet' ? 0x262f52 : 0xfff0c2));
    const sealColor = data.paper === 'velvet' ? 0xe8c374 : 0xa62e32;
    const envMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.22, 0.022),
      new THREE.MeshStandardMaterial({ color: envColor, roughness: 0.35, metalness: 0.12 })
    );
    envMesh.position.y = -0.14;
    anchor.add(envMesh);

    const waxDot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.040, 0.040, 0.028, 14),
      new THREE.MeshStandardMaterial({ color: sealColor, roughness: 0.28, metalness: 0.22 })
    );
    waxDot.rotation.x = Math.PI * 0.5;
    waxDot.position.set(0, -0.14, 0.013);
    anchor.add(waxDot);

    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), hitHiddenMat);
    hit.position.y = -0.14;
    anchor.add(hit);

    const entry = { index: idx, id: data.id, data, anchor, hit, treeSlot: slot };
    hit.userData.greetingCardIdx = idx;
    greetingCardHits.push(hit);
    greetingCards3D.push(entry);

    syncCardCountBadges();
    return entry;
  }

  function remove3DHangingGreetingCard(id) {
    const pos = greetingCards3D.findIndex((g) => g.id === id || (g.data && g.data.id === id));
    if (pos < 0) return false;
    const [removed] = greetingCards3D.splice(pos, 1);
    treeGroup.remove(removed.anchor);
    const hitPos = greetingCardHits.indexOf(removed.hit);
    if (hitPos >= 0) greetingCardHits.splice(hitPos, 1);
    greetingCards3D.forEach((g, i) => {
      g.index = i;
      g.hit.userData.greetingCardIdx = i;
    });
    syncCardCountBadges();
    return true;
  }

  // Gameplay Choreography
  function syncNavigationUI() {
    document.querySelectorAll('.spatial-mode-btn').forEach((btn) => {
      const isAct = btn.dataset.mode === state.spatialMode;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });
    document.querySelectorAll('.nailong-pose-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.pose === state.nailongPose);
    });

    document.body.classList.toggle('gather-active', state.spatialMode === 'tree' && state.gatherActive);
    const partyBtn = document.getElementById('partyGatherBtn');
    if (partyBtn) partyBtn.classList.toggle('active', state.gatherActive);
    const sitBtn = document.getElementById('sitPovBtn');
    if (sitBtn) sitBtn.classList.toggle('active', state.sitPovActive);

    const occCount = partySeats.filter((s) => s.occupied).length;
    const seatTxt = document.getElementById('hearthSeatCountText');
    if (seatTxt) seatTxt.textContent = `${occCount}/12`;
  }

  function setSpatialMode(mode, silent = false) {
    state.spatialMode = mode;
    if (mode !== 'tree') {
      state.gatherActive = false;
      state.sitPovActive = false;
    }
    if (mode !== 'nebula') {
      state.focusedPhotoCard = null;
    }
    if (!silent) {
      sound.unlockAndEnable();
      sound.playFoley('reveal');
      triggerIceRipple(0, 0);
      pulseAura();
    }
    syncNavigationUI();
  }

  function setGatherParty(activeFlag) {
    sound.unlockAndEnable();
    pulseAura();
    if (activeFlag && state.spatialMode !== 'tree') state.spatialMode = 'tree';
    state.gatherActive = Boolean(activeFlag);
    if (!state.gatherActive) {
      state.sitPovActive = false;
    } else {
      state.nailongPose = 'hang';
      for (let i = 0; i < 12 && i < mochiItems.length; i++) {
        mochiItems[i].hopVel = 2.6;
        mochiItems[i].squishVel = -3.8;
      }
    }
    sound.playFoley('reveal');
    triggerIceRipple(0, 0);
    syncNavigationUI();
  }

  function findNextOpenTreeSlot() {
    const count = mochiItems.length;
    const hNorm = clamp(0.10 + ((count * 0.6180339) % 0.77), 0.08, 0.86);
    const theta = count * 2.3999632;
    const baseScale = lerp(1.22, 0.88, hNorm);
    return { hNorm, theta, baseScale };
  }

  function triggerMochiDominoWave(silentAudio = false) {
    sound.unlockAndEnable();
    pulseAura();
    triggerEnergyWave();
    mochiItems.forEach((m, idx) => {
      setTimeout(() => {
        m.squishVel -= 4.4 * (0.55 + state.bounciness * 0.75);
        m.hopVel = 2.0;
        m.hoverGlow = 0.88;
        m.velZ += (idx % 2 === 0 ? 1 : -1) * 3.2;
        if (!silentAudio && idx % 4 === 0) {
          sound.playFoley('celesta', m.hNorm, clamp(m.curPos.x / 3.5, -0.8, 0.8));
        }
      }, idx * 18);
    });
    state.auroraBoost = 0.92;
    triggerIceRipple(0, 0);
  }

  function dispenseNewMochiOntoTree() {
    sound.unlockAndEnable();
    pulseAura();
    if (mochiItems.length >= MAX_MOCHIS) {
      triggerMochiDominoWave();
      return;
    }
    if (state.spatialMode !== 'tree') setSpatialMode('tree', true);

    state.nozzleVis = 1.0;
    const slotSpec = findNextOpenTreeSlot();
    const item = spawnMochiOrnament({ ...slotSpec, fromNozzle: true });

    state.yaw = -Math.atan2(Math.sin(slotSpec.theta), Math.cos(slotSpec.theta)) * 0.28 + state.yaw * 0.72;
    sound.playFoley('pinch');
    setTimeout(() => {
      sound.playFoley('bounce', slotSpec.hNorm);
      sound.playFoley('celesta', slotSpec.hNorm);
      const wp = new THREE.Vector3();
      item.anchor.getWorldPosition(wp);
      effects.spawnStardustBurst(wp, 16, false);
      triggerIceRipple(item.hangSlot.x * 0.4, item.hangSlot.z * 0.4);
    }, 360);
  }

  function triggerSuperMochiBurst() {
    sound.unlockAndEnable();
    pulseAura();
    const canAdd = Math.min(10, MAX_MOCHIS - mochiItems.length);
    if (canAdd <= 0) {
      triggerMochiDominoWave();
      if (typeof window.confetti === 'function') {
        window.confetti({ particleCount: 55, spread: 70, colors: ['#f8ce46', '#65c47b', '#efe0c2'], origin: { y: 0.6 } });
      }
      return;
    }
    for (let i = 0; i < canAdd; i++) {
      setTimeout(() => dispenseNewMochiOntoTree(), i * 130);
    }
    effects.launchFireworkVolley(3);
    setTimeout(() => {
      if (typeof window.confetti === 'function') {
        window.confetti({
          particleCount: 48,
          spread: 66,
          colors: ['#f8ce46', '#65c47b', '#efe0c2', '#ec9e38'],
          origin: { y: 0.58 }
        });
      }
    }, canAdd * 130 + 200);
  }

  function propagateNeighborShockwave(sourceItem, strength = 1.0) {
    const origin = sourceItem.curPos;
    mochiItems.forEach((other) => {
      if (other === sourceItem) return;
      const dist = other.curPos.distanceTo(origin);
      if (dist < 2.45) {
        const falloff = (1.0 - dist / 2.45) * strength;
        const delayMs = Math.round(dist * 58);
        setTimeout(() => {
          other.squishVel -= 3.8 * falloff * (0.55 + state.bounciness * 0.7);
          other.hopVel += 1.45 * falloff;
          other.hoverGlow = Math.max(other.hoverGlow, 0.75 * falloff);
          const pushSign = other.curPos.x >= origin.x ? 1 : -1;
          other.velZ += pushSign * 2.5 * falloff;
          if (falloff > 0.45 && Math.random() < 0.45) {
            sound.playFoley('celesta', other.hNorm, clamp(other.curPos.x / 3.5, -0.8, 0.8));
          }
        }, delayMs);
      }
    });
  }

  function showGoldenDiscoveryBanner() {
    const toast = document.getElementById('spatialToast');
    if (toast) {
      toast.textContent = '✦ 你发现了隐藏的金色奶龙';
      toast.classList.add('visible', 'has-text');
      setTimeout(() => {
        toast.classList.remove('visible', 'has-text');
        toast.textContent = '';
      }, 3600);
    }
  }

  function lightUpMochi(item) {
    if (!item) return;
    if (!item.isLit) {
      item.isLit = true;
      state.litCount = (state.litCount || 0) + 1;
    }
    // Lock dynamic rack-focus DoF briefly onto the plucked Nailong!
    state.rackFocusMochi = item;
    state.rackFocusHold = 2.4;
    if (onMochiLit) onMochiLit(item.index, 1.0);
  }

  function lightAllMochis() {
    for (let i = 0; i < mochiItems.length; i++) {
      mochiItems[i].isLit = true;
    }
    state.litCount = mochiItems.length;
    state.treeLitTarget = 1.0;
    if (onMochiLit) onMochiLit(-1, 1.0);
  }

  function resetLitMochis() {
    for (let i = 0; i < mochiItems.length; i++) {
      mochiItems[i].isLit = false;
      mochiItems[i].litGlow = 0;
    }
    state.litCount = 0;
    state.treeLitTarget = 0;
    state.treeLitProgress = 0;
    state.rackFocusMochi = null;
    state.rackFocusHold = 0;
    if (onMochiLit) onMochiLit(-2, 0.0);
  }

  function pokeMochi(item, { playNote = true } = {}) {
    sound.unlockAndEnable();
    pulseAura();
    item.squishVel -= 6.2 * (0.6 + state.bounciness * 0.8);
    item.hopVel = 2.7;
    item.hoverGlow = 1.0;
    item.spinTarget += Math.PI * 2;
    item.velZ += 3.6;
    lightUpMochi(item);

    const wp = new THREE.Vector3();
    item.rig.hitMesh.getWorldPosition(wp);
    const pan = clamp(wp.x / 4.2, -0.82, 0.82);
    // Synchronized mirror lake ripple directly beneath the plucked Nailong!
    triggerIceRipple(clamp(wp.x * 0.72, -6, 6), clamp(wp.z * 0.72, -6, 6));

    if (item.isGolden) {
      state.goldenMochiFound = true;
      effects.spawnStardustBurst(wp, 34, true);
      sound.playFoley('golden', 1.0, pan);
      showGoldenDiscoveryBanner();
      if (typeof window.confetti === 'function') {
        window.confetti({
          particleCount: 60,
          spread: 74,
          colors: ['#ffd85c', '#fff6cc', '#f6b84c', '#ffe89c'],
          origin: { y: 0.54 }
        });
      }
      propagateNeighborShockwave(item, 1.3);
      return;
    }

    effects.spawnStardustBurst(wp, 16, Math.random() > 0.5);
    sound.playFoley('bounce', item.hNorm, pan);
    if (playNote) sound.playFoley('celesta', item.hNorm, pan);
    propagateNeighborShockwave(item, 0.95);
  }

  // Triggered automatically upon completing the《Time Machine》chorus ("I wish I could go back in time")!
  function triggerTimeMachineClimax() {
    lightAllMochis();
    state.timeWarpPulse = 1.0;
    state.auroraBoost = 1.05;
    triggerMochiDominoWave(true);
    effects.launchFireworkVolley(3);
    mochiItems.forEach((m, i) => {
      if (i % 2 === 0) m.spinTarget += Math.PI * 2;
    });
  }

  function updateLeverVisuals(pullNorm) {
    const p = clamp(pullNorm, 0, 1);
    state.leverPull = p;
    if (p > 0.03) {
      state.nozzleVis = 1.0;
      const clipV = clamp(1.0 - p * 1.12, 0.0, 0.98);
      const sliceLocalY = 0.03 - clipV * 0.78;
      emergingRig.root.scale.setScalar(1.08);
      emergingRig.root.position.set(0, -0.05 - sliceLocalY * 1.08, 0);
      emergingRig.shaderMat.uniforms.uCrownPinch.value = Math.sin(p * Math.PI) * 0.85;
      emergingRig.shaderMat.uniforms.uClipTopV.value = clipV;
    } else {
      emergingRig.root.scale.setScalar(0.001);
    }
  }

  const tmpBaseSlot = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();
  const tmpFrontDir = new THREE.Vector3();
  const tmpWorldPos = new THREE.Vector3();
  const tmpPhotoTarget = new THREE.Vector3();
  const dummyObj = new THREE.Object3D();

  function update(dt, elapsed, paletteTargets, cRate, chordStarCol = null) {
    sharedMochiLightMode.value = 0;
    sharedMochiRimA.value.lerp(paletteTargets.auroraA, cRate);
    sharedMochiRimB.value.lerp(paletteTargets.auroraB, cRate);
    sharedMochiStarColor.value.lerp(chordStarCol || paletteTargets.starEmissive, cRate);
    const macroTarget = state.lensIdx === 2 ? 1.0 : clamp((8.8 - state.camDistCur) / 3.8, 0.0, 1.0);
    state.macroJellyFactor = lerp(state.macroJellyFactor, macroTarget, Math.min(1, dt * 4.5));
    sharedMochiMacroJelly.value = state.macroJellyFactor;
    sharedMochiTime.value = elapsed;
    sharedMochiCamYaw.value = state.yaw;

    if (!state.isDraggingLever && state.leverPull > 0.002) {
      updateLeverVisuals(lerp(state.leverPull, 0, Math.min(1, dt * 10)));
    }

    if (state.nozzleVis > 0.01) {
      nozzleGroup.visible = true;
      if (!state.isDraggingLever) state.nozzleVis = Math.max(0, state.nozzleVis - dt * 0.72);
      const nzScale = smoothstep(0, 0.25, state.nozzleVis);
      nozzleGroup.scale.setScalar(nzScale);
      nozzleGroup.position.set(0, STAR_HOME_Y + 0.95 + Math.sin(elapsed * 3.2) * 0.03, 0.25);
    } else {
      nozzleGroup.visible = false;
    }

    state.gatherBlend = lerp(state.gatherBlend, (state.spatialMode === 'tree' && state.gatherActive) ? 1 : 0, dt * 4.5);
    partyTableGroup.visible = state.gatherBlend > 0.02;
    partyTableGroup.scale.setScalar(Math.max(0.01, state.gatherBlend));
    hearthFireLight.intensity = state.gatherBlend * (1.85 + Math.sin(elapsed * 9.5) * 0.28 + Math.sin(elapsed * 15.2) * 0.14);
    hearthFireAura.scale.set(2.6 + Math.sin(elapsed * 7.2) * 0.25, 2.0 + Math.cos(elapsed * 8.4) * 0.22, 1);

    const nonTree = clamp(state.heartBlend + state.scatterBlend + state.nebulaBlend + state.vortexBlend + state.helixBlend, 0, 1);
    const helixSpin = elapsed * 0.52;
    const hCos = Math.cos(helixSpin);
    const hSin = Math.sin(helixSpin);

    const stiffness = 135 + state.wiggleTempo * 195;
    const damping = 11.5 - state.bounciness * 7.6;
    const wiggleFreq = 2.4 + state.wiggleTempo * 3.8;
    const starWorldY = STAR_HOME_Y * worldPivot.scale.y + worldPivot.position.y;

    for (let i = 0; i < mochiItems.length; i++) {
      const m = mochiItems[i];
      tmpBaseSlot.copy(state.nailongPose === 'neat' ? m.neatSlot : (state.nailongPose === 'stack' ? m.stackSlot : m.hangSlot));

      const inPartySeat = (m.index < 12 && state.gatherBlend > 0.01 && partySeats[m.index].occupied);
      if (inPartySeat) tmpBaseSlot.lerp(m.gatherSlot, state.gatherBlend);

      tmpTarget.copy(tmpBaseSlot);
      if (state.heartBlend > 0.005) tmpTarget.lerp(m.heartSlot, state.heartBlend);
      if (state.scatterBlend > 0.005) tmpTarget.lerp(m.scatterSlot, state.scatterBlend);
      if (state.nebulaBlend > 0.005) tmpTarget.lerp(m.nebulaSlot, state.nebulaBlend);
      if (state.vortexBlend > 0.005) tmpTarget.lerp(m.vortexSlot, state.vortexBlend);
      if (state.helixBlend > 0.005) {
        tmpFrontDir.set(m.helixSlot.x * hCos - m.helixSlot.z * hSin, m.helixSlot.y, m.helixSlot.x * hSin + m.helixSlot.z * hCos);
        tmpTarget.lerp(tmpFrontDir, state.helixBlend);
      }

      // Gentle zero-G harmonic levitation during Time Warp!
      if (state.timeWarpBlend > 0.01) {
        tmpTarget.y += Math.sin(elapsed * 2.2 + m.wavePhase) * 0.22 * state.timeWarpBlend;
      }

      if (m.flightT < 1.0) {
        m.flightT = Math.min(1.0, m.flightT + dt * 2.4);
        const ft = smoothstep(0, 1, m.flightT);
        m.curPos.lerpVectors(m.flightFrom, tmpTarget, ft);
        m.curPos.y += Math.sin(ft * Math.PI) * 1.05;
      } else if (m.isDragged) {
        m.curPos.lerp(m.dragLocalTarget, Math.min(1, dt * 16));
        m.hoverGlow = lerp(m.hoverGlow, 1.0, Math.min(1, dt * 10));
        const posArr = tetherGeo.attributes.position.array;
        posArr[0] = tmpTarget.x; posArr[1] = tmpTarget.y; posArr[2] = tmpTarget.z;
        posArr[3] = m.curPos.x;  posArr[4] = m.curPos.y;  posArr[5] = m.curPos.z;
        tetherGeo.attributes.position.needsUpdate = true;
        tetherLine.visible = true;
      } else {
        m.curPos.lerp(tmpTarget, Math.min(1, dt * 6.8));
      }

      // Autonomous personality micro-life (sleepy nod / yawn stretch / curious camera peek)
      m.lifeClock += dt;
      let lifeSquish = 0;
      let lifeRoll = 0;
      let peekBlend = 0;
      if (m.lifeClock >= m.lifeNextEvent) {
        m.lifeActionT = 1.0;
        m.lifeClock = 0;
        m.lifeNextEvent = 6.5 + Math.random() * 11.0;
      }
      if (m.lifeActionT > 0) {
        m.lifeActionT = Math.max(0, m.lifeActionT - dt * 0.45);
        const env = Math.sin(m.lifeActionT * Math.PI);
        if (m.personality === 'sleepy') {
          lifeRoll = env * 0.16 * (i % 2 === 0 ? 1 : -1);
          lifeSquish = -env * 0.11;
        } else if (m.personality === 'yawn') {
          lifeSquish = env * 0.24;
        } else if (m.personality === 'peek') {
          peekBlend = env;
        }
      }

      m.hoverGlow = Math.max(0, m.hoverGlow - dt * 1.65);

      m.hopVel -= 14.5 * m.hopOffset * dt;
      m.hopVel *= Math.exp(-5.5 * dt);
      m.hopOffset += m.hopVel * dt;

      m.anchor.position.set(m.curPos.x, m.curPos.y + m.hopOffset, m.curPos.z);

      const sqForce = -stiffness * m.squish - damping * m.squishVel;
      m.squishVel += sqForce * dt;
      m.squish = clamp(m.squish + m.squishVel * dt, -0.42, 0.48);

      m.velZ += (-26 * m.angZ - 3.6 * m.velZ) * dt;
      m.angZ = clamp(m.angZ + m.velZ * dt, -0.58, 0.58);
      m.spinAngle = lerp(m.spinAngle, m.spinTarget, Math.min(1, dt * 6.5));

      m.curScale = lerp(m.curScale, m.baseScale, Math.min(1, dt * 6));
      m.rig.root.scale.setScalar(m.curScale);

      const hideThread = state.scatterBlend > 0.4 || state.nailongPose === 'stack' || (inPartySeat && state.gatherBlend > 0.4);
      m.rig.clasp.visible = !hideThread;
      m.rig.thread.visible = !hideThread;

      tmpWorldPos.copy(m.anchor.position).applyMatrix4(treeGroup.matrixWorld);
      const toCamX = camera.position.x - tmpWorldPos.x;
      const toCamZ = camera.position.z - tmpWorldPos.z;
      const toCamLen = Math.max(0.001, Math.hypot(toCamX, toCamZ));
      const vx = toCamX / toCamLen;
      const vz = toCamZ / toCamLen;

      const worldBillboardYaw = Math.atan2(vx, vz);
      const idleRoll = Math.sin(elapsed * (1.2 + state.wiggleTempo) + m.wavePhase) * 0.042;
      const organicRoll = (state.nailongPose === 'hang' && nonTree < 0.3) ? Math.sin(i * 2.1) * 0.045 : 0;
      m.rig.billboard.rotation.set(0, worldBillboardYaw - state.yaw, m.angZ + idleRoll + organicRoll + lifeRoll);

      const localOutYaw = Math.atan2(m.curPos.x, m.curPos.z) + (inPartySeat && state.gatherBlend > 0.5 ? Math.PI : 0);
      let frogWorldYaw = localOutYaw + state.yaw + m.spinAngle;
      // Curious 'peek' Nailongs briefly turn their face toward the camera!
      if (peekBlend > 0.01) {
        const diff = Math.atan2(Math.sin(worldBillboardYaw - frogWorldYaw), Math.cos(worldBillboardYaw - frogWorldYaw));
        frogWorldYaw += diff * peekBlend * 0.65;
      }
      const fx = Math.sin(frogWorldYaw);
      const fz = Math.cos(frogWorldYaw);

      const dotFV = clamp(fx * vx + fz * vz, -1, 1);
      const dotFRight = fx * vz - fz * vx;
      const angleDeg = Math.acos(clamp(-dotFV, -1, 1)) * (180 / Math.PI);

      // Single Primary Light Source: Top Bethlehem Star vector projected into this Nailong's billboard space!
      const sx = worldPivot.position.x - tmpWorldPos.x;
      const sy = starWorldY - tmpWorldPos.y;
      const sz = worldPivot.position.z - tmpWorldPos.z;
      const starDist = Math.max(0.2, Math.hypot(sx, sy, sz));
      const starLocalX = (sx * vz - sz * vx) / starDist;
      const starLocalY = sy / starDist;
      const starLocalZ = (sx * vx + sz * vz) / starDist + 0.34;
      const slLen = Math.max(0.001, Math.hypot(starLocalX, starLocalY, starLocalZ));

      m.litGlow = lerp(m.litGlow || 0, m.isLit ? 1.0 : 0.0, Math.min(1, dt * 3.6));

      const u = m.rig.shaderMat.uniforms;
      u.uAngleIdx.value = clamp(angleDeg / 22.5, 0.0, 8.0);
      u.uFlipX.value = dotFRight < 0 ? 1.0 : 0.0;
      u.uSquish.value = m.squish + lifeSquish + Math.sin(elapsed * 2.0 + m.wavePhase) * 0.03;
      u.uSwayPhase.value = elapsed * wiggleFreq + m.wavePhase;
      u.uWiggleAmp.value = 0.013 + state.wiggleTempo * 0.020 + Math.abs(m.velZ) * 0.008;
      u.uHoverGlow.value = m.hoverGlow + state.audioPulse * 0.06;
      u.uLitGlow.value = m.litGlow;
      u.uStarDirLocal.value.set(starLocalX / slLen, starLocalY / slLen, starLocalZ / slLen);
      u.uStarFalloff.value = Math.exp(-starDist * 0.22);

      // Selective glow: unlit Nailongs sit quietly; lit Nailongs leave a permanent warm lantern glow!
      const litIdleAura = m.litGlow * (0.28 + 0.07 * Math.sin(elapsed * 2.4 + m.wavePhase));
      const goldenIdleAura = m.isGolden ? (0.30 + 0.16 * Math.sin(elapsed * 3.8)) : 0.014;
      m.rig.aura.material.opacity = clamp(Math.max(goldenIdleAura, litIdleAura) + m.hoverGlow * 0.78, 0, 0.92);
    }

    if (partyTableGroup.visible) {
      partySeats.forEach((seat, sIdx) => {
        seat.steam.visible = seat.occupied;
        seat.steam.position.y = 0.20 + ((elapsed * 0.25 + sIdx * 0.13) % 0.22);
        seat.steam.material.opacity = seat.occupied ? 0.44 : 0;
      });
    }

    // NEVER show empty white placeholder frames in Nebula mode (only real user photos!)
    photoCards.forEach((pc) => {
      const shouldShow = Boolean(pc.hasUserPhoto) || state.focusedPhotoCard === pc;
      pc.root.visible = shouldShow;
      if (!shouldShow) return;
      if (state.focusedPhotoCard === pc) {
        tmpFrontDir.set(0, 0, -3.4).applyQuaternion(camera.quaternion).add(camera.position);
        pc.root.position.lerp(tmpFrontDir, Math.min(1, dt * 7));
        pc.root.quaternion.slerp(camera.quaternion, Math.min(1, dt * 7));
        pc.curScale = lerp(pc.curScale, 1.32, Math.min(1, dt * 7));
      } else {
        tmpPhotoTarget.lerpVectors(pc.treeSlot, pc.nebulaSlot, state.nebulaBlend);
        tmpPhotoTarget.applyMatrix4(worldPivot.matrixWorld);
        pc.root.position.lerp(tmpPhotoTarget, Math.min(1, dt * 6));
        dummyObj.position.copy(pc.root.position);
        dummyObj.lookAt(camera.position);
        pc.root.quaternion.slerp(dummyObj.quaternion, Math.min(1, dt * 6));
        const targetSc = state.nebulaBlend > 0.3 ? 0.86 : 0.22;
        pc.curScale = lerp(pc.curScale, targetSc, Math.min(1, dt * 6));
      }
      pc.root.scale.setScalar(pc.curScale);
    });

    greetingCards3D.forEach((gc, idx) => {
      gc.anchor.visible = nonTree < 0.5;
      gc.anchor.rotation.z = Math.sin(elapsed * 1.8 + idx) * 0.08;
      gc.anchor.rotation.y = Math.atan2(gc.treeSlot.x, gc.treeSlot.z);
    });
  }

  return {
    mochiItems,
    mochiHitMeshes,
    treeOccluderMesh,
    partySeats,
    partyCupHits,
    photoCards,
    photoHitMeshes,
    greetingCards3D,
    greetingCardHits,
    nozzleGroup,
    tetherLine,
    create3DHangingGreetingCard,
    remove3DHangingGreetingCard,
    syncNavigationUI,
    setSpatialMode,
    setGatherParty,
    dispenseNewMochiOntoTree,
    triggerSuperMochiBurst,
    triggerMochiDominoWave,
    propagateNeighborShockwave,
    lightUpMochi,
    lightAllMochis,
    resetLitMochis,
    pokeMochi,
    triggerTimeMachineClimax,
    updateLeverVisuals,
    update
  };
}
