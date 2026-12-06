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
} from '../config.js';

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
  triggerEnergyWave
}) {
  const { warmGlowTex } = textures;
  const initPal = HAUTE_PALETTES[0];

  const sharedMochiRimA = { value: new THREE.Color(initPal.auroraA) };
  const sharedMochiRimB = { value: new THREE.Color(initPal.auroraB) };
  const sharedMochiLightMode = { value: state.lightModeBlend };
  const sharedMochiMacroJelly = { value: 0.0 };
  const sharedMochiTime = { value: 0.0 };
  const sharedMochiCamYaw = { value: 0.0 };

  // Invisible conical tree core occluder: blocks raycasts from passing through the tree onto back-side Nailongs!
  const treeOccluderMesh = new THREE.Mesh(
    new THREE.ConeGeometry(TREE_BASE_RADIUS * 0.86, TREE_HEIGHT * 0.96, 24),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  treeOccluderMesh.position.y = TREE_BASE_Y + TREE_HEIGHT * 0.48;
  treeGroup.add(treeOccluderMesh);

  const mochiQuadGeo = new THREE.PlaneGeometry(0.76, 0.78, 10, 18);
  mochiQuadGeo.translate(0, -0.36, 0);

  const goldThreadMat = new THREE.MeshStandardMaterial({ color: 0xf8ce46, metalness: 0.78, roughness: 0.22 });
  const claspRingGeo = new THREE.TorusGeometry(0.026, 0.006, 8, 14);
  const threadGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.14, 6);
  const hitSphereGeo = new THREE.SphereGeometry(0.36, 8, 8);
  const hitHiddenMat = new THREE.MeshBasicMaterial({ visible: false });

  function createMochiShaderMaterial() {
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
        uRimColorA: sharedMochiRimA,
        uRimColorB: sharedMochiRimB,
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
          float stretchY = clamp(1.0 + uSquish * 0.34 * bell, 0.64, 1.42);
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
        uniform vec3 uRimColorA;
        uniform vec3 uRimColorB;
        uniform float uLightMode;
        uniform float uMacroJelly;
        uniform float uTime;
        uniform float uCamYaw;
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

        float hashM(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        float gouacheGrain(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hashM(i), hashM(i + vec2(1.0, 0.0)), f.x),
            mix(hashM(i + vec2(0.0, 1.0)), hashM(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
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

          // 1. Hand-drawn warm umber ink outline around the Nailong silhouette (G-pen / cel ink line!)
          float brushWobble = 0.85 + 0.30 * gouacheGrain(vUv * 14.0);
          float inkStep = 0.0135 * brushWobble;
          float nA = max(
            max(sampleCellAt(idx0, uFlipX, vUv + vec2(inkStep, 0.0)).a, sampleCellAt(idx0, uFlipX, vUv - vec2(inkStep, 0.0)).a),
            max(sampleCellAt(idx0, uFlipX, vUv + vec2(0.0, inkStep)).a, sampleCellAt(idx0, uFlipX, vUv - vec2(0.0, inkStep)).a)
          );
          float nB = max(
            max(sampleCellAt(idx1, uFlipX, vUv + vec2(inkStep, 0.0)).a, sampleCellAt(idx1, uFlipX, vUv - vec2(inkStep, 0.0)).a),
            max(sampleCellAt(idx1, uFlipX, vUv + vec2(0.0, inkStep)).a, sampleCellAt(idx1, uFlipX, vUv - vec2(0.0, inkStep)).a)
          );
          float neighborAlpha = mix(nA, nB, frac);
          float minNeighborA = min(
            min(sampleCellAt(idx0, uFlipX, vUv + vec2(inkStep, 0.0)).a, sampleCellAt(idx0, uFlipX, vUv - vec2(inkStep, 0.0)).a),
            min(sampleCellAt(idx0, uFlipX, vUv + vec2(0.0, inkStep)).a, sampleCellAt(idx0, uFlipX, vUv - vec2(0.0, inkStep)).a)
          );

          float combinedAlpha = max(texel.a, neighborAlpha * 0.88);
          if (combinedAlpha < 0.06) discard;

          // Inner + outer hand-inked silhouette contour in warm chestnut sepia ink (#3b2217)
          float outerOutline = smoothstep(0.08, 0.55, neighborAlpha) * (1.0 - smoothstep(0.18, 0.62, texel.a));
          float innerContour = smoothstep(0.15, 0.68, texel.a) * (1.0 - smoothstep(0.32, 0.82, minNeighborA));
          float inkOutlineMask = clamp(outerOutline + innerContour * 0.65, 0.0, 1.0);

          // 2. Soft Procedural 3D Volume Normal for Miyazaki Hand-Painted Cel Shading
          vec2 centered = (vUv - vec2(0.5, 0.48)) * vec2(2.12, 1.98);
          float r2 = dot(centered, centered);
          float rad = clamp(sqrt(r2), 0.0, 1.0);
          vec3 N = normalize(vec3(centered.x * 0.78, centered.y * 0.72, sqrt(max(0.08, 1.0 - min(r2, 0.92)))));
          vec3 V = vec3(0.0, 0.0, 1.0);

          // Preserve crisp hand-drawn dark pupils & mouth ink
          float texLuma = dot(texel.rgb, vec3(0.299, 0.587, 0.114));
          float bodyMask = smoothstep(0.14, 0.38, texLuma);

          // 3. Tactile Gouache Paper & Sable-Brush Texture across the character body
          float brushTex = gouacheGrain(vUv * vec2(22.0, 18.0)) * 0.65 + gouacheGrain(vUv * vec2(48.0, 44.0)) * 0.35;
          float paperTooth = (brushTex - 0.5) * 0.095 * bodyMask;

          // 4. Stepped 3-Tone Studio Ghibli Cel-Animation Ramp (warm honey highlight -> golden mid -> soft periwinkle-ochre shadow)
          vec3 keyDir = normalize(vec3(0.34 + sin(uCamYaw) * 0.22, 0.64, 0.68));
          float ndl = dot(N, keyDir) + (brushTex - 0.5) * 0.14;
          float celMid = smoothstep(0.04, 0.26, ndl);
          float celHigh = smoothstep(0.54, 0.72, ndl);

          vec3 shadowTint = mix(vec3(0.76, 0.70, 0.84), vec3(0.88, 0.82, 0.78), uHoverGlow * 0.5);
          vec3 midTint = vec3(1.01, 0.98, 0.94);
          vec3 highTint = vec3(1.10, 1.07, 0.98);
          vec3 celTint = mix(shadowTint, midTint, celMid);
          celTint = mix(celTint, highTint, celHigh * 0.55);

          // Soft hand-painted oval gouache highlight (replaces harsh plastic specular)
          vec3 halfKey = normalize(keyDir + V);
          float paintedHighlight = smoothstep(0.86, 0.94, dot(N, halfKey) + (brushTex - 0.5) * 0.05) * (0.14 + uMacroJelly * 0.12);

          // 5. Gentle Warm Lantern Subsurface & Breathing Belly Glow (storybook firefly warmth)
          float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.15);
          float warmAmt = clamp(0.18 + uMacroJelly * 0.40 + uHoverGlow * 0.38 + uGuideGlow * 0.34, 0.0, 1.0);
          vec3 sssTint = mix(vec3(1.0, 0.80, 0.44), uRimColorA, 0.34);
          vec3 sssGlow = sssTint * fresnel * warmAmt * (0.28 * bodyMask);

          float bellyDist = length((vUv - vec2(0.5, 0.38)) * vec2(2.4, 2.2));
          float coreBreath = exp(-bellyDist * bellyDist * 2.5) * (0.045 + 0.025 * sin(uTime * 2.4) + uHoverGlow * 0.24 + uGuideGlow * 0.22);
          vec3 innerLum = mix(vec3(1.0, 0.92, 0.62), uRimColorA, 0.32) * coreBreath * bodyMask;

          // 6. Soft Watercolor Bottom Shading + Starlight Rim Halo
          float bottomAO = mix(1.0, 0.86, smoothstep(0.72, 0.98, v) * (1.0 - uHoverGlow * 0.45));
          float rimMask = smoothstep(0.60, 0.96, rad) * (0.09 + uHoverGlow * 0.30 + uGuideGlow * 0.40);
          vec3 rimTint = mix(uRimColorA, uRimColorB, smoothstep(-0.6, 0.6, centered.x));
          vec3 guideCol = vec3(1.0, 0.92, 0.62) * (uGuideGlow * (0.15 + fresnel * 0.36));

          vec3 baseCol = texel.rgb * mix(vec3(1.0), celTint, bodyMask * 0.88) * bottomAO;
          baseCol += vec3(paperTooth);

          vec3 lit = baseCol
            + sssGlow
            + innerLum
            + rimTint * rimMask
            + guideCol
            + vec3(1.0, 0.97, 0.88) * (paintedHighlight * bodyMask)
            + vec3(1.0, 0.97, 0.90) * (uHoverGlow * 0.08 * bodyMask);

          // Blend warm chestnut-umber hand-inked anime outline along the silhouette edge
          vec3 warmUmberInk = mix(vec3(0.22, 0.13, 0.09), vec3(0.42, 0.28, 0.16), uGuideGlow * 0.55 + uHoverGlow * 0.35);
          vec3 finalCol = mix(lit, warmUmberInk, inkOutlineMask * 0.86);

          gl_FragColor = vec4(finalCol, clamp(combinedAlpha, 0.0, 1.0));
        }
      `
    });
  }

  function createMochiFrogOrnamentRig() {
    const root = new THREE.Group();

    const clasp = new THREE.Mesh(claspRingGeo, goldThreadMat);
    clasp.position.y = 0.05;
    root.add(clasp);

    const thread = new THREE.Mesh(threadGeo, goldThreadMat);
    thread.position.y = -0.01;
    root.add(thread);

    const billboard = new THREE.Group();
    root.add(billboard);

    const shaderMat = createMochiShaderMaterial();
    const mesh = new THREE.Mesh(mochiQuadGeo, shaderMat);
    billboard.add(mesh);

    const aura = new THREE.Sprite(new THREE.SpriteMaterial({
      map: warmGlowTex,
      color: 0xf8ce46,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    aura.position.set(0, -0.38, -0.04);
    aura.scale.set(0.86, 0.86, 1);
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

    const rig = createMochiFrogOrnamentRig();
    const anchor = new THREE.Group();
    const startPos = fromNozzle ? new THREE.Vector3(0, STAR_HOME_Y + 1.02, 0.25) : hangSlot.clone();
    anchor.position.copy(startPos);
    treeGroup.add(anchor);
    anchor.add(rig.root);

    let mirrorSprite = null;
    if (hNorm < 0.42) {
      mirrorSprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: warmGlowTex,
        color: 0xf8ce46,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      mirrorSprite.position.copy(hangSlot);
      mirrorSprite.scale.set(0.85, 0.85, 1);
      mirrorGroup.add(mirrorSprite);
    }

    const slots = computeModeSlots(idx, 76, hangSlot);
    const item = {
      index: idx,
      hNorm,
      theta,
      baseScale,
      anchor,
      rig,
      mirrorSprite,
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
      hoverGlow: fromNozzle ? 1.0 : 0.0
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

  function pokeMochi(item, { playNote = true } = {}) {
    sound.unlockAndEnable();
    pulseAura();
    item.squishVel -= 5.8 * (0.6 + state.bounciness * 0.8);
    item.hopVel = 2.6;
    item.hoverGlow = 1.0;
    item.spinTarget += Math.PI * 2;
    item.velZ += 3.6;

    const wp = new THREE.Vector3();
    item.rig.hitMesh.getWorldPosition(wp);
    effects.spawnStardustBurst(wp, 18, Math.random() > 0.5);
    const pan = clamp(wp.x / 4.2, -0.82, 0.82);
    sound.playFoley('bounce', item.hNorm, pan);
    if (playNote) sound.playFoley('celesta', item.hNorm, pan);
    propagateNeighborShockwave(item, 0.95);
  }

  // Triggered automatically upon completing the《Time Machine》chorus ("I wish I could go back in time")!
  function triggerTimeMachineClimax() {
    state.timeWarpPulse = 1.0;
    state.auroraBoost = 1.3;
    triggerMochiDominoWave(true);
    effects.launchFireworkVolley(4);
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

  function update(dt, elapsed, paletteTargets, cRate) {
    const lm = state.lightModeBlend;
    sharedMochiLightMode.value = lm;
    sharedMochiRimA.value.lerp(paletteTargets.auroraA, cRate);
    sharedMochiRimB.value.lerp(paletteTargets.auroraB, cRate);
    // Smoothly ramp Subsurface Jelly Translucency (SSS) when zooming close or in Macro lens!
    const macroTarget = state.lensIdx === 2 ? 1.0 : clamp((9.6 - state.camDistCur) / 3.8, 0.0, 1.0);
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
    const helixSpin = elapsed * 0.55;
    const hCos = Math.cos(helixSpin);
    const hSin = Math.sin(helixSpin);

    const stiffness = 135 + state.wiggleTempo * 195;
    const damping = 11.5 - state.bounciness * 7.6;
    const wiggleFreq = 2.4 + state.wiggleTempo * 3.8;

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
      const idleRoll = Math.sin(elapsed * (1.3 + state.wiggleTempo) + m.wavePhase) * 0.045;
      const organicRoll = (state.nailongPose === 'hang' && nonTree < 0.3) ? Math.sin(i * 2.1) * 0.05 : 0;
      m.rig.billboard.rotation.set(0, worldBillboardYaw - state.yaw, m.angZ + idleRoll + organicRoll);

      const localOutYaw = Math.atan2(m.curPos.x, m.curPos.z) + (inPartySeat && state.gatherBlend > 0.5 ? Math.PI : 0);
      const frogWorldYaw = localOutYaw + state.yaw + m.spinAngle;
      const fx = Math.sin(frogWorldYaw);
      const fz = Math.cos(frogWorldYaw);

      const dotFV = clamp(fx * vx + fz * vz, -1, 1);
      const dotFRight = fx * vz - fz * vx;
      const angleDeg = Math.acos(clamp(-dotFV, -1, 1)) * (180 / Math.PI);

      const u = m.rig.shaderMat.uniforms;
      u.uAngleIdx.value = clamp(angleDeg / 22.5, 0.0, 8.0);
      u.uFlipX.value = dotFRight < 0 ? 1.0 : 0.0;
      u.uSquish.value = m.squish + Math.sin(elapsed * 2.2 + m.wavePhase) * 0.035;
      u.uSwayPhase.value = elapsed * wiggleFreq + m.wavePhase;
      u.uWiggleAmp.value = 0.014 + state.wiggleTempo * 0.022 + Math.abs(m.velZ) * 0.008;
      u.uHoverGlow.value = m.hoverGlow + state.audioPulse * 0.14;
      m.rig.aura.material.opacity = (0.26 + m.hoverGlow * 0.52 + state.audioPulse * 0.14) * (1.0 - lm * 0.80);

      if (m.mirrorSprite) {
        m.mirrorSprite.position.set(m.curPos.x, m.curPos.y * 0.72, m.curPos.z);
        m.mirrorSprite.material.opacity = 0.24 * (1.0 - lm * 0.72);
      }
    }

    if (partyTableGroup.visible) {
      partySeats.forEach((seat, sIdx) => {
        seat.steam.visible = seat.occupied;
        seat.steam.position.y = 0.20 + ((elapsed * 0.25 + sIdx * 0.13) % 0.22);
        seat.steam.material.opacity = seat.occupied ? 0.44 : 0;
      });
    }

    photoCards.forEach((pc) => {
      const shouldShow = pc.hasUserPhoto || state.nebulaBlend > 0.06 || state.focusedPhotoCard === pc;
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
    pokeMochi,
    triggerTimeMachineClimax,
    updateLeverVisuals,
    update
  };
}
