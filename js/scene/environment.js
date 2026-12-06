/* global THREE */
import { clamp, lerp } from '../utils.js';
import {
  HAUTE_PALETTES,
  SNOW_GLOBE_CENTER_Y,
  SNOW_GLOBE_RADIUS
} from '../config.js';

export function createEnvironment({ scene, state, textures }) {
  const { warmGlowTex } = textures;
  const initPal = HAUTE_PALETTES[0];

  // =========================================================================
  // 1. Deep Blue-Hour Twilight Sky Dome (Winter Cobalt <-> Summer Sakura Night)
  // =========================================================================
  const skyUniforms = {
    uTime: { value: 0 },
    uTopColor: { value: new THREE.Color(initPal.skyTop) },
    uMidColor: { value: new THREE.Color(initPal.skyMid) },
    uChordSky: { value: new THREE.Color('#16284c') },
    uAuroraA: { value: new THREE.Color(initPal.auroraA) },
    uAuroraB: { value: new THREE.Color(initPal.auroraB) },
    uBoost: { value: 0 },
    uTimeWarp: { value: 0 },
    uSpaceDarkness: { value: 0 },
    uSeasonBlend: { value: 0 }
  };

  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(66, 40, 28),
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
        uniform vec3 uChordSky;
        uniform vec3 uAuroraA;
        uniform vec3 uAuroraB;
        uniform float uBoost;
        uniform float uTimeWarp;
        uniform float uSpaceDarkness;
        uniform float uSeasonBlend;
        varying vec3 vWorldPos;

        float hashS(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        float sNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hashS(i), hashS(i + vec2(1.0, 0.0)), f.x),
            mix(hashS(i + vec2(0.0, 1.0)), hashS(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
          float az = atan(dir.z, dir.x);
          float terrestrial = 1.0 - uSpaceDarkness * 0.94;

          // Subtle painterly sky-wash grain (deep Prussian blue-hour darks)
          float wash = sNoise(vec2(az * 2.5 + uTime * 0.01, dir.y * 8.0));
          float skyGrad = smoothstep(0.46, 0.94, h + (wash - 0.5) * 0.04 * terrestrial);

          // Winter: deep midnight Prussian indigo; Summer Mirror: warm twilight violet-sakura dusk
          vec3 winterMid = mix(uMidColor, uChordSky, 0.36);
          vec3 winterTop = uTopColor;
          vec3 summerMid = vec3(0.16, 0.11, 0.25);
          vec3 summerTop = vec3(0.05, 0.04, 0.13);

          vec3 midCol = mix(winterMid, summerMid, uSeasonBlend);
          vec3 topCol = mix(winterTop, summerTop, uSeasonBlend);
          vec3 sky = mix(midCol, topCol, skyGrad);

          // Restrained distant horizon twilight glow (never overexposed white!)
          float horizonBand = exp(-pow(abs(dir.y - 0.025) * 9.5, 2.0)) * terrestrial;
          vec3 winterHoriz = mix(vec3(0.12, 0.24, 0.44), uAuroraA * 0.45, 0.28);
          vec3 summerHoriz = vec3(0.42, 0.22, 0.34);
          sky += mix(winterHoriz, summerHoriz, uSeasonBlend) * horizonBand * (0.38 + uBoost * 0.14);

          // Faint high-altitude aurora whisper (restrained so stars & tree remain focal!)
          float tDir = mix(1.0, -1.6, uTimeWarp);
          float w1 = sin(dir.x * 3.4 + uTime * 0.22 * tDir + sin(dir.z * 2.4)) * 0.5 + 0.5;
          float w2 = cos(dir.z * 4.5 - uTime * 0.18 * tDir + dir.x * 2.1) * 0.5 + 0.5;
          float band = smoothstep(0.16, 0.44, dir.y) * (1.0 - smoothstep(0.48, 0.82, dir.y));
          float veil = pow(w1 * w2, 2.1) * band * (0.14 + uBoost * 0.16 + uTimeWarp * 0.18) * terrestrial;
          vec3 aurCol = mix(uAuroraB, uAuroraA, w1 * 0.55);
          aurCol = mix(aurCol, vec3(0.95, 0.62, 0.78), uSeasonBlend * 0.58);
          sky += aurCol * veil;

          // Pure deep-space black-indigo while orbiting Earth
          vec3 cosmicVoid = mix(vec3(0.008, 0.014, 0.032), vec3(0.003, 0.005, 0.014), smoothstep(0.0, 1.0, abs(dir.y)));
          sky = mix(sky, cosmicVoid, uSpaceDarkness * 0.94);

          gl_FragColor = vec4(sky, 1.0);
        }
      `
    })
  );
  scene.add(skyDome);

  // =========================================================================
  // 2. Clean 1,350-Star Exterior Cosmos (Outside the Snow Globe: Pure Starlight!)
  // =========================================================================
  const STARFIELD_COUNT = 1350;
  const starfieldUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
    uAudioPulse: { value: 0 },
    uTimeWarp: { value: 0 }
  };

  {
    const sfGeo = new THREE.BufferGeometry();
    const sfPos = new Float32Array(STARFIELD_COUNT * 3);
    const sfCol = new Float32Array(STARFIELD_COUNT * 3);
    const sfSize = new Float32Array(STARFIELD_COUNT);
    const sfSeed = new Float32Array(STARFIELD_COUNT);
    const starTints = [
      new THREE.Color('#fff7e6'),
      new THREE.Color('#cfe4ff'),
      new THREE.Color('#ffe2a0'),
      new THREE.Color('#f8d6e8'),
      new THREE.Color('#bdeee4')
    ];
    for (let i = 0; i < STARFIELD_COUNT; i++) {
      const isMilky = i < 420;
      const theta = Math.random() * Math.PI * 2;
      if (isMilky) {
        const bandU = Math.random() * Math.PI * 2;
        const spread = (Math.random() - 0.5) * 0.26;
        const r = 46 + Math.random() * 12;
        sfPos[i * 3]     = Math.cos(bandU) * r;
        sfPos[i * 3 + 1] = (Math.sin(bandU) * 0.74 + spread) * r + 2.0;
        sfPos[i * 3 + 2] = Math.sin(bandU) * Math.cos(0.65) * r + spread * 12;
      } else {
        const u = Math.random() < 0.34 ? (-Math.random() * 0.90) : (Math.random() * 0.95 + 0.05);
        const phi = Math.acos(clamp(u, -0.98, 0.98));
        const r = 45 + Math.random() * 14;
        sfPos[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
        sfPos[i * 3 + 1] = r * Math.cos(phi) + 1.2;
        sfPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      }
      const tc = starTints[i % starTints.length];
      sfCol[i * 3]     = tc.r;
      sfCol[i * 3 + 1] = tc.g;
      sfCol[i * 3 + 2] = tc.b;
      sfSize[i] = 1.2 + Math.pow(Math.random(), 3.6) * 4.4;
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
        uniform float uTimeWarp;
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aSeed;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          if (uTimeWarp > 0.01) {
            float spin = -uTime * 0.24 * uTimeWarp;
            float c = cos(spin);
            float s = sin(spin);
            p.xz = mat2(c, -s, s, c) * p.xz;
          }
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float tw = 0.42 + 0.58 * sin(uTime * (1.1 + mod(aSeed, 2.4)) + aSeed * 6.0);
          vAlpha = (0.30 + 0.62 * tw) * (1.0 + uAudioPulse * 0.18 + uTimeWarp * 0.30);
          vColor = aColor;
          gl_PointSize = aSize * uPixelRatio * (0.85 + 0.26 * tw + uTimeWarp * 0.28);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv) * 2.0;
          if (d > 1.0) discard;
          float core = exp(-d * d * 6.2);
          float glint = (exp(-abs(uv.x) * 22.0) * exp(-abs(uv.y) * 5.5) + exp(-abs(uv.y) * 22.0) * exp(-abs(uv.x) * 5.5)) * 0.30;
          gl_FragColor = vec4(vColor, clamp((core + glint) * vAlpha, 0.0, 0.95));
        }
      `
    });
    scene.add(new THREE.Points(sfGeo, sfMat));
  }

  // =========================================================================
  // 3. Wishing Meteors / Shooting Stars
  // =========================================================================
  const activeMeteors = [];
  function spawnShootingStar(targetPos = null) {
    const startX = (Math.random() - 0.5) * 32;
    const startY = 12 + Math.random() * 9;
    const startZ = -16 - Math.random() * 14;
    const dir = new THREE.Vector3(
      (startX > 0 ? -1 : 1) * (12 + Math.random() * 9),
      -(5.2 + Math.random() * 4.2),
      (Math.random() - 0.5) * 5
    );
    if (targetPos) {
      dir.copy(targetPos).sub(new THREE.Vector3(startX, startY, startZ)).normalize().multiplyScalar(21);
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
      color: skyUniforms.uAuroraA.value.clone().lerp(new THREE.Color('#ffffff'), 0.68),
      transparent: true,
      opacity: 0.92,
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
    head.scale.set(0.85, 0.85, 1);
    head.position.set(startX, startY, startZ);
    scene.add(head);

    activeMeteors.push({
      line, head, geo, mat,
      pos: new THREE.Vector3(startX, startY, startZ),
      vel: dir,
      age: 0,
      life: 1.1 + Math.random() * 0.4,
      tailLen
    });
  }

  // =========================================================================
  // 4. Real Planar Reflection Mirror Lake ("Another Season" Reflection!)
  // =========================================================================
  const reflectionRT = new THREE.WebGLRenderTarget(512, 512, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat
  });
  reflectionRT.texture.encoding = THREE.sRGBEncoding;
  const reflectionCam = new THREE.PerspectiveCamera(44, 1, 0.1, 140);
  const reflMatrix = new THREE.Matrix4();

  const MAX_RIPPLES = 10;
  const rippleCenters = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector2(0, 0));
  const rippleTimes = new Float32Array(MAX_RIPPLES).fill(-99);
  let rippleWriteIdx = 0;

  const iceUniforms = {
    uTime: { value: 0 },
    tReflection: { value: reflectionRT.texture },
    uReflMatrix: { value: reflMatrix },
    uRippleCenters: { value: rippleCenters },
    uRippleTimes: { value: rippleTimes },
    uLakeGlowA: { value: new THREE.Color(initPal.lakeGlow) },
    uLakeGlowB: { value: new THREE.Color(initPal.lakeSecondary) },
    uAudioPulse: { value: 0 },
    uSeasonBlend: { value: 0 },
    uTimeWarp: { value: 0 }
  };

  const iceMirror = new THREE.Mesh(
    new THREE.CircleGeometry(28, 72),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: iceUniforms,
      vertexShader: `
        uniform mat4 uReflMatrix;
        varying vec2 vWorldXZ;
        varying vec4 vReflClip;
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          vWorldXZ = wp.xz;
          vReflClip = uReflMatrix * wp;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform sampler2D tReflection;
        uniform vec2 uRippleCenters[10];
        uniform float uRippleTimes[10];
        uniform vec3 uLakeGlowA;
        uniform vec3 uLakeGlowB;
        uniform float uAudioPulse;
        uniform float uSeasonBlend;
        uniform float uTimeWarp;
        varying vec2 vWorldXZ;
        varying vec4 vReflClip;
        varying vec3 vWorldPos;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float wNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        void main() {
          float r = length(vWorldXZ);
          float edgeFade = 1.0 - smoothstep(11.0, 26.5, r);
          if (edgeFade < 0.005) discard;

          // Organic gentle water wave normals
          float wA = wNoise(vec2(vWorldXZ.x * 0.9 + uTime * 0.18, vWorldXZ.y * 2.4 - uTime * 0.22));
          float wB = wNoise(vec2(vWorldXZ.x * 2.1 - uTime * 0.14, vWorldXZ.y * 4.2 + uTime * 0.16));
          vec2 waveDisp = vec2(wA - 0.5, wB - 0.5) * 0.016 * (1.0 + uTimeWarp * 0.8);

          // Expanding interactive audio ripples + refraction push
          vec3 ringSum = vec3(0.0);
          vec2 rippleDisp = vec2(0.0);
          for (int i = 0; i < 10; i++) {
            float age = uTime - uRippleTimes[i];
            if (age > 0.0 && age < 4.4) {
              vec2 delta = vWorldXZ - uRippleCenters[i];
              float d = length(delta);
              float radius = age * 2.55;
              float fade = 1.0 - age / 4.4;
              float bandMain = exp(-pow((d - radius) * 3.6, 2.0)) * fade;
              if (d > 0.01) {
                rippleDisp += (delta / d) * bandMain * 0.022;
              }
              vec3 rCol = mix(uLakeGlowA, uLakeGlowB, clamp(age * 0.30, 0.0, 1.0));
              ringSum += rCol * bandMain * 0.58;
            }
          }

          // Sample true planar reflection of the OPPOSITE SEASON world!
          vec2 reflUv = (vReflClip.xy / max(0.0001, vReflClip.w)) * 0.5 + 0.5;
          reflUv = clamp(reflUv + waveDisp + rippleDisp, 0.004, 0.996);
          vec3 reflCol = texture2D(tReflection, reflUv).rgb;

          // Subtle opposite-season tint signature on the mirror surface:
          // Winter surface -> reflects warm Summer Sakura / Firefly twilight;
          // Summer surface -> reflects crisp Winter Cobalt snowlight!
          vec3 reflSignature = mix(vec3(1.06, 0.92, 1.04), vec3(0.84, 0.95, 1.14), uSeasonBlend);
          reflCol *= reflSignature;

          // Physical grazing-angle Fresnel so near water reveals deep dark indigo while grazing water mirrors vividly
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float ndv = clamp(abs(viewDir.y), 0.0, 1.0);
          float fresnel = mix(0.46, 0.92, pow(1.0 - ndv, 2.1));

          vec3 deepWater = mix(vec3(0.014, 0.026, 0.062), vec3(0.032, 0.018, 0.055), uSeasonBlend);
          float centerGlow = exp(-r * r * 0.055) * (0.14 + uAudioPulse * 0.09);

          vec3 col = mix(deepWater, reflCol, fresnel * 0.84)
            + uLakeGlowA * centerGlow * (0.65 + 0.35 * wA)
            + ringSum;

          // Soft shimmering snow-globe footprint rim on the lake
          float globeFootprint = exp(-pow((r - 5.2) * 2.2, 2.0)) * 0.10;
          col += mix(uLakeGlowA, vec3(0.82, 0.92, 1.0), 0.5) * globeFootprint;

          float alpha = clamp((0.88 + length(ringSum) * 0.25) * edgeFade, 0.0, 0.96);
          gl_FragColor = vec4(col, alpha);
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

  function renderLakeReflection(renderer, mainScene, mainCamera, { onEnterReflection, onExitReflection } = {}) {
    if (!iceMirror.visible) return;
    // Mirror main camera vertically across y = 0
    reflectionCam.fov = mainCamera.fov;
    reflectionCam.aspect = mainCamera.aspect;
    reflectionCam.near = mainCamera.near;
    reflectionCam.far = mainCamera.far;
    reflectionCam.updateProjectionMatrix();

    reflectionCam.position.set(mainCamera.position.x, -mainCamera.position.y, mainCamera.position.z);
    // Compute look target from mainCamera's forward ray
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(mainCamera.quaternion);
    const lookPt = mainCamera.position.clone().addScaledVector(fwd, 10.0);
    reflectionCam.up.set(0, 1, 0);
    reflectionCam.lookAt(lookPt.x, -lookPt.y, lookPt.z);
    reflectionCam.updateMatrixWorld(true);

    reflMatrix.multiplyMatrices(reflectionCam.projectionMatrix, reflectionCam.matrixWorldInverse);

    const prevIceVis = iceMirror.visible;
    iceMirror.visible = false;
    if (onEnterReflection) onEnterReflection();

    renderer.setRenderTarget(reflectionRT);
    renderer.clear(true, true, true);
    renderer.render(mainScene, reflectionCam);

    if (onExitReflection) onExitReflection();
    iceMirror.visible = prevIceVis;
  }

  // =========================================================================
  // 5. Real Snow-Globe Confined Snow (Strictly INSIDE the Glass Sphere!)
  //    + Opposite-Season Drifting Sakura Petals (Summer Night Mirror World)
  // =========================================================================
  const SNOW_COUNT = 520;
  const GLOBE_INNER_R = SNOW_GLOBE_RADIUS - 0.36;
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(SNOW_COUNT * 3);
  const snowVel = new Float32Array(SNOW_COUNT * 3); // vx, vy, vz
  const snowSeed = new Float32Array(SNOW_COUNT);

  function randomInsideGlobe(outArr, idx3, topBias = false) {
    // Rejection sample inside sphere centered at (0, SNOW_GLOBE_CENTER_Y, 0) with y >= 0.24
    for (let tries = 0; tries < 16; tries++) {
      const rx = (Math.random() * 2 - 1) * GLOBE_INNER_R;
      const ry = topBias
        ? (SNOW_GLOBE_CENTER_Y + (0.25 + Math.random() * 0.72) * GLOBE_INNER_R)
        : (0.24 + Math.random() * (SNOW_GLOBE_CENTER_Y + GLOBE_INNER_R - 0.35));
      const rz = (Math.random() * 2 - 1) * GLOBE_INNER_R;
      const dy = ry - SNOW_GLOBE_CENTER_Y;
      if (rx * rx + dy * dy + rz * rz <= GLOBE_INNER_R * GLOBE_INNER_R) {
        outArr[idx3] = rx;
        outArr[idx3 + 1] = ry;
        outArr[idx3 + 2] = rz;
        return;
      }
    }
    outArr[idx3] = (Math.random() - 0.5) * 3.0;
    outArr[idx3 + 1] = SNOW_GLOBE_CENTER_Y + 2.5;
    outArr[idx3 + 2] = (Math.random() - 0.5) * 3.0;
  }

  for (let i = 0; i < SNOW_COUNT; i++) {
    randomInsideGlobe(snowPos, i * 3, false);
    snowVel[i * 3] = (Math.random() - 0.5) * 0.15;
    snowVel[i * 3 + 1] = -(0.35 + Math.random() * 0.55);
    snowVel[i * 3 + 2] = (Math.random() - 0.5) * 0.15;
    snowSeed[i] = Math.random() * Math.PI * 2;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({
    size: 0.125,
    map: warmGlowTex,
    color: 0xeef6ff,
    transparent: true,
    opacity: 0.80,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  scene.add(snowPoints);

  // Opposite-Season Cherry Blossom Petals (bloom in Summer Mirror World & Lake Reflection!)
  const SAKURA_COUNT = 140;
  const sakuraGeo = new THREE.BufferGeometry();
  const sakuraPos = new Float32Array(SAKURA_COUNT * 3);
  const sakuraSeed = new Float32Array(SAKURA_COUNT * 2);
  for (let i = 0; i < SAKURA_COUNT; i++) {
    randomInsideGlobe(sakuraPos, i * 3, false);
    sakuraSeed[i * 2] = Math.random() * Math.PI * 2;
    sakuraSeed[i * 2 + 1] = 0.55 + Math.random() * 0.9;
  }
  sakuraGeo.setAttribute('position', new THREE.BufferAttribute(sakuraPos, 3));
  sakuraGeo.setAttribute('aSeed', new THREE.BufferAttribute(sakuraSeed, 2));

  const sakuraUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
    uOpacity: { value: 0.0 }
  };

  const sakuraMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: sakuraUniforms,
    vertexShader: `
      uniform float uTime;
      uniform float uPixelRatio;
      attribute vec2 aSeed;
      varying float vPhase;
      void main() {
        vPhase = aSeed.x + uTime * 1.8;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (64.0 * aSeed.y) * uPixelRatio / max(1.4, -mv.z);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying float vPhase;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float ca = cos(vPhase);
        float sa = sin(vPhase);
        vec2 r = vec2(uv.x * ca - uv.y * sa, uv.x * sa + uv.y * ca);
        // Sculpted delicate cherry blossom petal silhouette
        float petal = length(vec2(r.x * 2.1, r.y * 1.35 + abs(r.x) * 0.35));
        if (petal > 0.52) discard;
        float soft = 1.0 - smoothstep(0.28, 0.52, petal);
        vec3 col = mix(vec3(1.0, 0.68, 0.80), vec3(1.0, 0.93, 0.96), soft * 0.72);
        gl_FragColor = vec4(col, soft * uOpacity);
      }
    `
  });
  const sakuraPoints = new THREE.Points(sakuraGeo, sakuraMat);
  sakuraPoints.visible = false;
  scene.add(sakuraPoints);

  // Floating Summer Mirror Water-Lantern Blossoms (drift inside Winter's lake reflection & bloom in Summer!)
  const WATER_LANTERN_COUNT = 14;
  const waterLanternGroup = new THREE.Group();
  waterLanternGroup.visible = false;
  scene.add(waterLanternGroup);

  const wlBaseGeo = new THREE.CylinderGeometry(0.16, 0.12, 0.05, 10);
  const wlBaseMat = new THREE.MeshBasicMaterial({ color: 0x3a2018, transparent: true, opacity: 0 });
  const wlCupGeo = new THREE.CylinderGeometry(0.13, 0.10, 0.22, 10, 1, false);
  const wlCupMat = new THREE.MeshBasicMaterial({ color: 0xffd280, transparent: true, opacity: 0 });
  const waterLanterns = [];
  for (let i = 0; i < WATER_LANTERN_COUNT; i++) {
    const ang = (i / WATER_LANTERN_COUNT) * Math.PI * 2 + 0.35;
    const rad = 3.5 + (i % 4) * 1.45 + Math.random() * 0.6;
    const holder = new THREE.Group();
    holder.position.set(Math.cos(ang) * rad, 0.08, Math.sin(ang) * rad);
    const sc = 0.8 + (i % 3) * 0.22;
    holder.scale.setScalar(sc);
    holder.add(new THREE.Mesh(wlBaseGeo, wlBaseMat));
    const cup = new THREE.Mesh(wlCupGeo, wlCupMat);
    cup.position.y = 0.12;
    holder.add(cup);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: warmGlowTex,
      color: i % 2 === 0 ? 0xffcb74 : 0xffa6c4,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    glow.scale.set(1.25, 1.25, 1);
    glow.position.y = 0.14;
    holder.add(glow);
    waterLanternGroup.add(holder);
    waterLanterns.push({ holder, glow, ang, rad, speed: 0.035 + (i % 3) * 0.015, phase: i * 1.3 });
  }

  const weatherCols = [
    new THREE.Color(0xeef6ff),
    new THREE.Color(0xffe4a8),
    new THREE.Color(0xb8ffdf),
    new THREE.Color(0xffffff)
  ];
  const warpGoldCol = new THREE.Color(0xffe69c);

  let lastSpaceDarkness = 0;

  function applySeasonVisuals(effectiveSeason) {
    skyUniforms.uSeasonBlend.value = effectiveSeason;
    iceUniforms.uSeasonBlend.value = effectiveSeason;
    // Winter shows snow inside the globe; Summer shows sakura petals + glowing lotus water lanterns!
    const snowVis = (1.0 - effectiveSeason * 0.88) * (1.0 - lastSpaceDarkness);
    snowMat.opacity = clamp(0.80 * snowVis, 0, 0.92);
    snowPoints.visible = snowMat.opacity > 0.015;

    const sakVis = effectiveSeason * (1.0 - lastSpaceDarkness);
    sakuraUniforms.uOpacity.value = clamp(sakVis * 0.90, 0, 0.95);
    sakuraPoints.visible = sakVis > 0.02;

    const wlVis = clamp(effectiveSeason * (1.0 - lastSpaceDarkness) * (1.0 - (state.outroBlend || 0)), 0, 1);
    waterLanternGroup.visible = wlVis > 0.03;
    wlBaseMat.opacity = wlVis * 0.85;
    wlCupMat.opacity = wlVis * 0.92;
    for (let i = 0; i < waterLanterns.length; i++) {
      waterLanterns[i].glow.material.opacity = wlVis * 0.72;
    }
  }

  function update(dt, elapsed, paletteTargets, cRate, spaceDarkness = 0, chordSkyCol = null) {
    lastSpaceDarkness = spaceDarkness;
    const tw = state.timeWarpBlend;
    const shake = state.globeShakeEnergy || 0;

    skyUniforms.uTime.value = elapsed;
    skyUniforms.uTimeWarp.value = tw;
    skyUniforms.uSpaceDarkness.value = spaceDarkness;
    if (chordSkyCol) {
      skyUniforms.uChordSky.value.lerp(chordSkyCol, Math.min(1, dt * 1.8));
    }
    iceUniforms.uTime.value = elapsed;
    iceUniforms.uAudioPulse.value = state.audioPulse;
    iceUniforms.uTimeWarp.value = tw;
    starfieldUniforms.uTime.value = elapsed;
    starfieldUniforms.uAudioPulse.value = state.audioPulse;
    starfieldUniforms.uTimeWarp.value = tw;
    sakuraUniforms.uTime.value = elapsed;

    skyUniforms.uTopColor.value.lerp(paletteTargets.skyTop, cRate);
    skyUniforms.uMidColor.value.lerp(paletteTargets.skyMid, cRate);
    skyUniforms.uAuroraA.value.lerp(paletteTargets.auroraA, cRate);
    skyUniforms.uAuroraB.value.lerp(paletteTargets.auroraB, cRate);
    skyUniforms.uBoost.value = state.auroraBoost + state.audioPulse * 0.20 + state.resonance * 0.28;

    iceUniforms.uLakeGlowA.value.lerp(paletteTargets.lakeGlow, cRate);
    iceUniforms.uLakeGlowB.value.lerp(paletteTargets.lakeSecondary, cRate);

    const wIdx = clamp(state.weatherMode, 0, 3);
    snowMat.color.copy(weatherCols[wIdx]);
    if (tw > 0.02) snowMat.color.lerp(warpGoldCol, tw * 0.55);

    applySeasonVisuals(state.seasonBlend);

    // Drift Summer Lotus Water-Lanterns gently across the mirror lake
    const wlDir = lerp(1.0, -1.35, tw);
    for (let i = 0; i < waterLanterns.length; i++) {
      const wl = waterLanterns[i];
      wl.ang += wl.speed * wlDir * dt;
      wl.holder.position.set(
        Math.cos(wl.ang) * wl.rad,
        0.07 + Math.sin(elapsed * 1.6 + wl.phase) * 0.025,
        Math.sin(wl.ang) * wl.rad
      );
      wl.holder.rotation.y = wl.ang + elapsed * 0.2;
    }

    // Occasional wishing meteors
    if (elapsed >= state.nextMeteorAt) {
      if (spaceDarkness < 0.2) spawnShootingStar();
      const baseGap = state.resonance > 0.5 ? 4.4 : 7.0;
      state.nextMeteorAt = elapsed + baseGap + Math.random() * 5.8;
    }

    // Update Snow strictly inside the Snow Globe with Shake Vortex + Cursor Magnetic Swirl!
    const posAttr = snowGeo.attributes.position;
    const pArr = posAttr.array;
    const baseFall = state.weatherMode === 3 ? 1.85 : (state.weatherMode === 2 ? -0.45 : 0.72);
    const speedMul = lerp(baseFall, -1.35, tw);
    const rMax2 = GLOBE_INNER_R * GLOBE_INNER_R;
    const pw = state.pointerWorld3D;
    const cursorSwirl = clamp(state.pointerSpeed * 0.045, 0, 1.35);

    for (let i = 0; i < SNOW_COUNT; i++) {
      const i3 = i * 3;
      const sd = snowSeed[i];
      let x = pArr[i3];
      let y = pArr[i3 + 1];
      let z = pArr[i3 + 2];

      // Inject vortex swirl & upward snowstorm agitation when shaking/fast-dragging the snow globe!
      if (shake > 0.015) {
        const swirl = shake * 4.2;
        snowVel[i3]     += (-z * 0.65 + Math.sin(sd + elapsed * 7.0) * 1.6) * swirl * dt;
        snowVel[i3 + 1] += (1.35 + Math.cos(sd * 2.1 + elapsed * 5.0) * 0.9) * swirl * dt;
        snowVel[i3 + 2] += (x * 0.65 + Math.cos(sd + elapsed * 6.5) * 1.6) * swirl * dt;
      }

      // Interactive 3D cursor magnetic snow swirl inside the crystal sphere
      if (cursorSwirl > 0.05) {
        const cdx = x - pw.x;
        const cdy = y - pw.y;
        const cdz = z - pw.z;
        const cd2 = cdx * cdx + cdy * cdy + cdz * cdz;
        if (cd2 < 6.25 && cd2 > 0.04) {
          const push = (1.0 - cd2 / 6.25) * cursorSwirl * 2.6 * dt;
          snowVel[i3]     += (cdx - cdz * 0.65) * push;
          snowVel[i3 + 1] += (cdy * 0.45 + 0.45) * push;
          snowVel[i3 + 2] += (cdz + cdx * 0.65) * push;
        }
      }

      // Gentle drag back toward calm falling snowfall
      const targetVy = -(0.38 + (sd % 1.0) * 0.48) * speedMul;
      const drag = Math.exp(-1.75 * dt);
      snowVel[i3]     = snowVel[i3] * drag + Math.sin(elapsed * 0.85 + sd) * 0.14 * dt;
      snowVel[i3 + 1] = lerp(snowVel[i3 + 1], targetVy, Math.min(1, dt * (shake > 0.1 ? 0.55 : 1.6)));
      snowVel[i3 + 2] = snowVel[i3 + 2] * drag + Math.cos(elapsed * 0.72 + sd) * 0.14 * dt;

      x += snowVel[i3] * dt;
      y += snowVel[i3 + 1] * dt;
      z += snowVel[i3 + 2] * dt;

      // Confine strictly inside the blown crystal sphere!
      const dy = y - SNOW_GLOBE_CENTER_Y;
      const dist2 = x * x + dy * dy + z * z;
      if (dist2 > rMax2) {
        const inv = (GLOBE_INNER_R * 0.985) / Math.sqrt(dist2);
        x *= inv;
        y = SNOW_GLOBE_CENTER_Y + dy * inv;
        z *= inv;
        // Softly slide along the curved glass interior
        snowVel[i3] *= -0.35;
        snowVel[i3 + 2] *= -0.35;
      }

      // Respawn softly at upper dome interior when flake touches lake floor
      if (y < 0.24) {
        if (shake > 0.15) {
          y = 0.26;
          snowVel[i3 + 1] = Math.abs(snowVel[i3 + 1]) * 0.65 + shake * 1.8;
        } else {
          randomInsideGlobe(pArr, i3, true);
          continue;
        }
      }

      pArr[i3] = x;
      pArr[i3 + 1] = y;
      pArr[i3 + 2] = z;
    }
    posAttr.needsUpdate = true;

    // Update Summer Sakura Petals inside the globe (always animate so reflection is alive!)
    const sakArr = sakuraGeo.attributes.position.array;
    for (let i = 0; i < SAKURA_COUNT; i++) {
      const i3 = i * 3;
      const sd = sakuraSeed[i * 2];
      let x = sakArr[i3] + Math.sin(elapsed * 0.9 + sd) * 0.42 * dt;
      let y = sakArr[i3 + 1] - (0.34 + (sd % 0.45)) * dt * lerp(1.0, -0.9, tw);
      let z = sakArr[i3 + 2] + Math.cos(elapsed * 0.75 + sd) * 0.36 * dt;
      const dy = y - SNOW_GLOBE_CENTER_Y;
      if (y < 0.26 || x * x + dy * dy + z * z > rMax2) {
        randomInsideGlobe(sakArr, i3, true);
      } else {
        sakArr[i3] = x;
        sakArr[i3 + 1] = y;
        sakArr[i3 + 2] = z;
      }
    }
    sakuraGeo.attributes.position.needsUpdate = true;

    // Update Shooting Stars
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
      mt.mat.opacity = fade * 0.92;
      mt.head.material.opacity = fade;
    }
  }

  function setPixelRatio(dpr) {
    const safeDpr = Math.min(dpr, 1.75);
    starfieldUniforms.uPixelRatio.value = safeDpr;
    sakuraUniforms.uPixelRatio.value = safeDpr;
    const rw = clamp(Math.round(window.innerWidth * 0.45), 256, 640);
    const rh = clamp(Math.round(window.innerHeight * 0.45), 256, 640);
    reflectionRT.setSize(rw, rh);
  }

  return {
    skyUniforms,
    iceUniforms,
    iceMirror,
    snowMat,
    spawnShootingStar,
    triggerIceRipple,
    renderLakeReflection,
    applySeasonVisuals,
    update,
    setPixelRatio
  };
}
