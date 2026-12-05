/* global THREE */
import { clamp, lerp } from '../utils.js';
import { HAUTE_PALETTES } from '../config.js';

export function createEnvironment({ scene, state, textures }) {
  const { warmGlowTex } = textures;
  const initPal = HAUTE_PALETTES[0];

  const skyUniforms = {
    uTime: { value: 0 },
    uTopColor: { value: new THREE.Color(initPal.skyTop) },
    uMidColor: { value: new THREE.Color(initPal.skyMid) },
    uAuroraA: { value: new THREE.Color(initPal.auroraA) },
    uAuroraB: { value: new THREE.Color(initPal.auroraB) },
    uAuroraC: { value: new THREE.Color(initPal.auroraC) },
    uBoost: { value: 0 },
    uLightMode: { value: state.lightModeBlend },
    uTimeWarp: { value: 0 },
    uSpaceDarkness: { value: 0 }
  };

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(62, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uTopColor;
        uniform vec3 uMidColor;
        uniform vec3 uAuroraA;
        uniform vec3 uAuroraB;
        uniform vec3 uAuroraC;
        uniform float uBoost;
        uniform float uLightMode;
        uniform float uTimeWarp;
        uniform float uSpaceDarkness;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 darkSky = mix(uMidColor, uTopColor, smoothstep(0.42, 0.95, h));

          float tDir = mix(1.0, -1.65, uTimeWarp);
          float w1 = sin(dir.x * 3.8 + uTime * 0.28 * tDir + sin(dir.z * 2.9 + uTime * 0.14 * tDir)) * 0.5 + 0.5;
          float w2 = sin(dir.x * 6.9 - uTime * 0.21 * tDir + dir.z * 3.7) * 0.5 + 0.5;
          float w3 = cos(dir.z * 5.2 + uTime * 0.19 * tDir - dir.x * 2.4) * 0.5 + 0.5;

          float band1 = smoothstep(0.03, 0.32, dir.y) * (1.0 - smoothstep(0.38, 0.80, dir.y));
          float band2 = smoothstep(0.14, 0.48, dir.y) * (1.0 - smoothstep(0.52, 0.90, dir.y));

          float terrestrial = 1.0 - uSpaceDarkness * 0.94;
          float warpBoost = uBoost + uTimeWarp * 0.48;
          float curtain1 = pow(w1 * w2, 1.50) * band1 * (0.48 + warpBoost * 0.58) * terrestrial;
          float curtain2 = pow(w2 * w3, 1.80) * band2 * (0.34 + warpBoost * 0.45) * terrestrial;

          vec3 aurCol1 = mix(uAuroraA, uAuroraB, w2);
          vec3 aurCol2 = mix(uAuroraB, uAuroraC, w3);
          darkSky += aurCol1 * curtain1 + aurCol2 * curtain2;

          // Subtle celestial crescent / horizon glow (suppressed in deep orbital space)
          float horizonGlow = exp(-pow(abs(dir.y - 0.04) * 6.5, 2.0)) * (0.14 + uTimeWarp * 0.10) * terrestrial;
          darkSky += mix(uAuroraA, uAuroraC, 0.5) * horizonGlow;

          // Deep velvety obsidian cosmos while orbiting Planet Earth
          vec3 cosmicVoid = mix(vec3(0.010, 0.016, 0.038), vec3(0.004, 0.007, 0.018), smoothstep(0.0, 1.0, abs(dir.y)));
          darkSky = mix(darkSky, cosmicVoid, uSpaceDarkness * 0.92);

          vec3 porcelainLow  = vec3(0.955, 0.968, 0.990);
          vec3 porcelainHigh = vec3(0.916, 0.946, 0.988);
          vec3 lightSky = mix(porcelainLow, porcelainHigh, smoothstep(0.42, 0.94, h));
          float azureArc = smoothstep(0.04, 0.58, dir.y) * (0.55 + 0.45 * sin(dir.x * 1.6 + uTime * 0.08));
          lightSky = mix(lightSky, vec3(0.835, 0.902, 0.992), azureArc * 0.30);
          vec3 pastelHint = mix(vec3(0.95, 0.97, 1.0), mix(uAuroraA, uAuroraB, w2), 0.22 + uTimeWarp * 0.14);
          lightSky = mix(lightSky, pastelHint, band1 * (0.14 + warpBoost * 0.08));

          vec3 col = mix(darkSky, lightSky, uLightMode);
          gl_FragColor = vec4(col, 1.0);
        }
      `
    })
  );
  scene.add(skyDome);

  // 3,200-Star Spectral Milky-Way Starfield (Full 360° cosmos for Earth orbit + Sanctuary sky)
  const STARFIELD_COUNT = 3200;
  const starfieldUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    uAudioPulse: { value: 0 },
    uLightMode: { value: state.lightModeBlend },
    uTimeWarp: { value: 0 }
  };

  {
    const sfGeo = new THREE.BufferGeometry();
    const sfPos = new Float32Array(STARFIELD_COUNT * 3);
    const sfCol = new Float32Array(STARFIELD_COUNT * 3);
    const sfSize = new Float32Array(STARFIELD_COUNT);
    const sfSeed = new Float32Array(STARFIELD_COUNT);
    const starTints = [
      new THREE.Color('#fff9eb'),
      new THREE.Color('#d8ecff'),
      new THREE.Color('#ffe5a8'),
      new THREE.Color('#ffd6e8'),
      new THREE.Color('#b6f5e8')
    ];
    for (let i = 0; i < STARFIELD_COUNT; i++) {
      const isMilky = i < 1050;
      const theta = Math.random() * Math.PI * 2;
      if (isMilky) {
        const bandU = Math.random() * Math.PI * 2;
        const spread = (Math.random() - 0.5) * 0.30;
        const r = 44 + Math.random() * 12;
        sfPos[i * 3]     = Math.cos(bandU) * r;
        sfPos[i * 3 + 1] = (Math.sin(bandU) * 0.76 + spread) * r + 2.0;
        sfPos[i * 3 + 2] = Math.sin(bandU) * Math.cos(0.65) * r + spread * 14;
      } else {
        // Full sphere distribution (slightly weighted to upper dome, 38% below horizon for deep space)
        const u = Math.random() < 0.38 ? (-Math.random() * 0.92) : (Math.random() * 0.96 + 0.04);
        const phi = Math.acos(clamp(u, -0.98, 0.98));
        const r = 43 + Math.random() * 14;
        sfPos[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
        sfPos[i * 3 + 1] = r * Math.cos(phi) + 1.2;
        sfPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      }
      const tc = starTints[i % starTints.length];
      sfCol[i * 3]     = tc.r;
      sfCol[i * 3 + 1] = tc.g;
      sfCol[i * 3 + 2] = tc.b;
      sfSize[i] = (isMilky ? 1.5 : 1.9) + Math.pow(Math.random(), 3.2) * 5.2;
      sfSeed[i] = Math.random() * 100;
    }
    sfGeo.setAttribute('position', new THREE.BufferAttribute(sfPos, 3));
    sfGeo.setAttribute('aColor', new THREE.BufferAttribute(sfCol, 3));
    sfGeo.setAttribute('aSize', new THREE.BufferAttribute(sfSize, 1));
    sfGeo.setAttribute('aSeed', new THREE.BufferAttribute(sfSeed, 1));

    const sfMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: starfieldUniforms,
      vertexShader: `
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uAudioPulse;
        uniform float uLightMode;
        uniform float uTimeWarp;
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aSeed;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          if (uTimeWarp > 0.01) {
            float spin = -uTime * 0.22 * uTimeWarp;
            float c = cos(spin);
            float s = sin(spin);
            p.xz = mat2(c, -s, s, c) * p.xz;
          }
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float tw = 0.45 + 0.55 * sin(uTime * (1.2 + mod(aSeed, 2.8)) + aSeed * 6.0);
          vAlpha = (0.38 + 0.62 * tw) * (1.0 + uAudioPulse * 0.28 + uTimeWarp * 0.35) * (1.0 - uLightMode * 0.96);
          vColor = aColor;
          gl_PointSize = aSize * uPixelRatio * (0.85 + 0.3 * tw + uTimeWarp * 0.35);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv) * 2.0;
          if (d > 1.0) discard;
          float core = exp(-d * d * 5.2);
          float glint = (exp(-abs(uv.x) * 20.0) * exp(-abs(uv.y) * 5.0) + exp(-abs(uv.y) * 20.0) * exp(-abs(uv.x) * 5.0)) * 0.38;
          gl_FragColor = vec4(vColor, clamp((core + glint) * vAlpha, 0.0, 1.0));
        }
      `
    });
    scene.add(new THREE.Points(sfGeo, sfMat));
  }

  // Luminous Wishing Meteors / Shooting Stars
  const activeMeteors = [];
  function spawnShootingStar(targetPos = null) {
    const startX = (Math.random() - 0.5) * 34;
    const startY = 12 + Math.random() * 10;
    const startZ = -14 - Math.random() * 16;
    const dir = new THREE.Vector3(
      (startX > 0 ? -1 : 1) * (12 + Math.random() * 10),
      -(5.5 + Math.random() * 4.5),
      (Math.random() - 0.5) * 6
    );
    if (targetPos) {
      dir.copy(targetPos).sub(new THREE.Vector3(startX, startY, startZ)).normalize().multiplyScalar(22);
    }
    const tailLen = 14;
    const pts = new Float32Array(tailLen * 3);
    for (let i = 0; i < tailLen; i++) {
      pts[i * 3]     = startX;
      pts[i * 3 + 1] = startY;
      pts[i * 3 + 2] = startZ;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const mat = new THREE.LineBasicMaterial({
      color: skyUniforms.uAuroraA.value.clone().lerp(new THREE.Color('#ffffff'), 0.65),
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    scene.add(line);

    const head = new THREE.Sprite(new THREE.SpriteMaterial({
      map: warmGlowTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    head.scale.set(0.95, 0.95, 1);
    head.position.set(startX, startY, startZ);
    scene.add(head);

    activeMeteors.push({
      line, head, geo, mat,
      pos: new THREE.Vector3(startX, startY, startZ),
      vel: dir,
      age: 0,
      life: 1.15 + Math.random() * 0.45,
      tailLen
    });
  }

  // Obsidian Frozen Mirror Lake with Dual-Chromatic Caustics & 10 Expanding Audio Ripples
  const MAX_RIPPLES = 10;
  const rippleCenters = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector2(0, 0));
  const rippleTimes = new Float32Array(MAX_RIPPLES).fill(-99);
  let rippleWriteIdx = 0;

  const iceUniforms = {
    uTime: { value: 0 },
    uRippleCenters: { value: rippleCenters },
    uRippleTimes: { value: rippleTimes },
    uLakeGlowA: { value: new THREE.Color(initPal.lakeGlow) },
    uLakeGlowB: { value: new THREE.Color(initPal.lakeSecondary) },
    uAudioPulse: { value: 0 },
    uLightMode: { value: state.lightModeBlend }
  };

  const iceMirror = new THREE.Mesh(
    new THREE.CircleGeometry(28, 96),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: iceUniforms,
      vertexShader: `
        varying vec2 vWorldXZ;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldXZ = wp.xz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec2 uRippleCenters[10];
        uniform float uRippleTimes[10];
        uniform vec3 uLakeGlowA;
        uniform vec3 uLakeGlowB;
        uniform float uAudioPulse;
        uniform float uLightMode;
        varying vec2 vWorldXZ;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        void main() {
          float r = length(vWorldXZ);
          float edgeFade = 1.0 - smoothstep(10.5, 26.5, r);
          vec3 baseCol = vec3(0.028, 0.042, 0.088);

          float angle = atan(vWorldXZ.y, vWorldXZ.x);
          float caustic = sin(angle * 8.0 + uTime * 0.45) * sin(r * 2.2 - uTime * 0.6) * 0.5 + 0.5;
          float frostVein = pow(abs(sin(angle * 12.0 + sin(r * 1.4) * 1.6)), 14.0) * smoothstep(2.2, 11.5, r) * 0.14;
          vec2 spCell = floor(vWorldXZ * 9.0);
          vec2 spLocal = fract(vWorldXZ * 9.0) - 0.5;
          float spDot = 1.0 - smoothstep(0.0, 0.32, length(spLocal));
          float microSparkle = pow(hash(spCell), 18.0) * spDot * (0.35 + 0.65 * sin(uTime * 3.0 + r * 4.0)) * 0.42;

          float centerPool = exp(-r * r * 0.058) * (0.30 + uAudioPulse * 0.14);
          float outerPool = exp(-r * r * 0.016) * (0.12 + uAudioPulse * 0.06) * caustic;

          vec3 ringSum = vec3(0.0);
          float ringMask = 0.0;
          for (int i = 0; i < 10; i++) {
            float age = uTime - uRippleTimes[i];
            if (age > 0.0 && age < 4.8) {
              float d = length(vWorldXZ - uRippleCenters[i]);
              float radius = age * 2.65;
              float fade = 1.0 - age / 4.8;
              float bandMain = exp(-pow((d - radius) * 3.6, 2.0)) * fade;
              float bandHarmonic = exp(-pow((d - radius * 0.72) * 5.0, 2.0)) * fade * 0.45;
              vec3 rCol = mix(uLakeGlowA, uLakeGlowB, clamp(age * 0.32, 0.0, 1.0));
              ringSum += rCol * bandMain * 0.74 + mix(uLakeGlowB, vec3(1.0), 0.35) * bandHarmonic * 0.46;
              ringMask += bandMain * 0.75 + bandHarmonic * 0.40;
            }
          }

          vec3 darkCol = baseCol + uLakeGlowA * centerPool + uLakeGlowB * (outerPool + frostVein) + vec3(0.85, 0.94, 1.0) * microSparkle + ringSum;

          vec3 lightBase = vec3(0.922, 0.948, 0.986);
          float contactShade = exp(-r * r * 0.095) * 0.36;
          vec3 lightCol = mix(lightBase, vec3(0.79, 0.85, 0.94), contactShade);
          lightCol = mix(lightCol, mix(uLakeGlowB, vec3(0.74, 0.84, 0.96), 0.55), outerPool * 0.55 + frostVein * 0.65);
          vec3 lightRingTint = mix(uLakeGlowB * 0.58, vec3(0.18, 0.38, 0.78), 0.48);
          lightCol = mix(lightCol, lightRingTint, clamp(ringMask * 0.52, 0.0, 0.72));
          lightCol += vec3(1.0) * microSparkle * 0.45;

          vec3 col = mix(darkCol, lightCol, uLightMode);
          float darkAlpha = (0.76 + length(ringSum) * 0.34 + frostVein * 0.35) * edgeFade;
          float lightAlpha = (0.64 + contactShade * 0.24 + clamp(ringMask, 0.0, 1.0) * 0.28) * edgeFade;
          gl_FragColor = vec4(col, clamp(mix(darkAlpha, lightAlpha, uLightMode), 0.0, 0.94));
        }
      `
    })
  );
  iceMirror.rotation.x = -Math.PI * 0.5;
  scene.add(iceMirror);

  function triggerIceRipple(x, z) {
    rippleCenters[rippleWriteIdx].set(x, z);
    rippleTimes[rippleWriteIdx] = iceUniforms.uTime.value;
    rippleWriteIdx = (rippleWriteIdx + 1) % MAX_RIPPLES;
  }

  // Interactive 3D Snow / Stardust Fluid Particle Field (Cursor Repulsion + Time-Rewind Ascension)
  const SNOW_COUNT = 920;
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(SNOW_COUNT * 3);
  const snowVel = new Float32Array(SNOW_COUNT * 2);
  for (let i = 0; i < SNOW_COUNT; i++) {
    snowPos[i * 3]     = (Math.random() - 0.5) * 22;
    snowPos[i * 3 + 1] = Math.random() * 13;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 22;
    snowVel[i * 2]     = 0.45 + Math.random() * 0.75;
    snowVel[i * 2 + 1] = Math.random() * 10;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({
    size: 0.135,
    map: warmGlowTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.74,
    blending: THREE.NormalBlending,
    depthWrite: false
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  scene.add(snowPoints);

  const weatherDarkCols = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xffe09a),
    new THREE.Color(0xb8ffdf),
    new THREE.Color(0xeef6ff)
  ];
  const weatherLightCols = [
    new THREE.Color(0x6480ab),
    new THREE.Color(0xc48b2c),
    new THREE.Color(0x149968),
    new THREE.Color(0x4c6896)
  ];
  const warpGoldCol = new THREE.Color(0xffe69c);

  function update(dt, elapsed, paletteTargets, cRate, spaceDarkness = 0) {
    const lm = state.lightModeBlend;
    const tw = state.timeWarpBlend;

    skyUniforms.uTime.value = elapsed;
    skyUniforms.uLightMode.value = lm;
    skyUniforms.uTimeWarp.value = tw;
    skyUniforms.uSpaceDarkness.value = spaceDarkness;
    iceUniforms.uTime.value = elapsed;
    iceUniforms.uLightMode.value = lm;
    iceUniforms.uAudioPulse.value = state.audioPulse;
    starfieldUniforms.uTime.value = elapsed;
    starfieldUniforms.uLightMode.value = lm;
    starfieldUniforms.uAudioPulse.value = state.audioPulse;
    starfieldUniforms.uTimeWarp.value = tw;

    skyUniforms.uTopColor.value.lerp(paletteTargets.skyTop, cRate);
    skyUniforms.uMidColor.value.lerp(paletteTargets.skyMid, cRate);
    skyUniforms.uAuroraA.value.lerp(paletteTargets.auroraA, cRate);
    skyUniforms.uAuroraB.value.lerp(paletteTargets.auroraB, cRate);
    skyUniforms.uAuroraC.value.lerp(paletteTargets.auroraC, cRate);
    skyUniforms.uBoost.value = state.auroraBoost + state.audioPulse * 0.25 + state.resonance * 0.35;

    iceUniforms.uLakeGlowA.value.lerp(paletteTargets.lakeGlow, cRate);
    iceUniforms.uLakeGlowB.value.lerp(paletteTargets.lakeSecondary, cRate);

    const wIdx = clamp(state.weatherMode, 0, 3);
    snowMat.color.copy(weatherDarkCols[wIdx]).lerp(weatherLightCols[wIdx], lm);
    if (tw > 0.02) snowMat.color.lerp(warpGoldCol, tw * 0.65);
    snowMat.opacity = lerp(0.76, 0.58, lm) * (1.0 - spaceDarkness);
    snowPoints.visible = snowMat.opacity > 0.01;

    // Occasional natural wishing meteors in Dark Mode (suppressed while orbiting Earth in space)
    if (elapsed >= state.nextMeteorAt) {
      if (lm < 0.55 && spaceDarkness < 0.2) spawnShootingStar();
      const baseGap = state.cinemaTour ? 3.2 : (state.resonance > 0.5 ? 3.8 : 6.2);
      state.nextMeteorAt = elapsed + baseGap + Math.random() * 5.2;
    }

    // Update Snow / Stardust with Time-Rewind Anti-Gravity + 3D Cursor Fluid Repulsion!
    const posAttr = snowGeo.attributes.position;
    const pArr = posAttr.array;
    const baseSpeed = state.weatherMode === 3 ? 2.6 : (state.weatherMode === 2 ? -0.55 : 1.0);
    // Smoothly reverses snow upward like golden dust rewinding into the sky during Time Warp!
    const speedMul = lerp(baseSpeed, -1.65, tw);
    const pw = state.pointerWorld3D;
    const swirlBoost = clamp(state.pointerSpeed * 0.08, 0, 1.5);

    for (let i = 0; i < SNOW_COUNT; i++) {
      const i3 = i * 3;
      pArr[i3 + 1] -= snowVel[i * 2] * speedMul * dt;
      pArr[i3] += Math.sin(elapsed * 0.9 + snowVel[i * 2 + 1]) * 0.22 * dt;

      // Subtle 3D cursor vortex/parting force field
      const dx = pArr[i3] - pw.x;
      const dy = pArr[i3 + 1] - pw.y;
      const dz = pArr[i3 + 2] - pw.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < 9.0 && d2 > 0.02) {
        const push = (1.0 - d2 / 9.0) * (0.55 + swirlBoost) * dt;
        pArr[i3]     += (dx - dz * 0.45) * push;
        pArr[i3 + 1] += dy * push * 0.5;
        pArr[i3 + 2] += (dz + dx * 0.45) * push;
      }

      if (pArr[i3 + 1] < 0.05) pArr[i3 + 1] = 12.8;
      if (pArr[i3 + 1] > 13.0) pArr[i3 + 1] = 0.2;
      if (pArr[i3] < -11.5) pArr[i3] = 11.5;
      if (pArr[i3] > 11.5) pArr[i3] = -11.5;
    }
    posAttr.needsUpdate = true;

    // Update Shooting Stars (smoothly fly backwards during Time Warp!)
    const meteorDir = lerp(1.0, -0.85, tw);
    for (let i = activeMeteors.length - 1; i >= 0; i--) {
      const mt = activeMeteors[i];
      mt.age += dt;
      if (mt.age >= mt.life) {
        scene.remove(mt.line);
        scene.remove(mt.head);
        mt.geo.dispose();
        mt.mat.dispose();
        mt.head.material.dispose();
        activeMeteors.splice(i, 1);
        continue;
      }
      mt.pos.addScaledVector(mt.vel, dt * meteorDir);
      mt.head.position.copy(mt.pos);
      const arr = mt.geo.attributes.position.array;
      for (let k = mt.tailLen - 1; k > 0; k--) {
        arr[k * 3]     = arr[(k - 1) * 3];
        arr[k * 3 + 1] = arr[(k - 1) * 3 + 1];
        arr[k * 3 + 2] = arr[(k - 1) * 3 + 2];
      }
      arr[0] = mt.pos.x; arr[1] = mt.pos.y; arr[2] = mt.pos.z;
      mt.geo.attributes.position.needsUpdate = true;
      const fade = Math.sin((mt.age / mt.life) * Math.PI);
      mt.mat.opacity = fade * 0.95;
      mt.head.material.opacity = fade;
    }
  }

  function setPixelRatio(dpr) {
    starfieldUniforms.uPixelRatio.value = dpr;
  }

  return {
    skyUniforms,
    iceUniforms,
    iceMirror,
    snowMat,
    spawnShootingStar,
    triggerIceRipple,
    update,
    setPixelRatio
  };
}
