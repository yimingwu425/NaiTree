/* global THREE */
import { clamp, lerp, smoothstep } from '../utils.js';

/**
 * Cinema-Grade 3D Planet Earth (Authentic NASA Blue Marble + Black Marble City Lights +
 * NASA Satellite Clouds + Ocean Specular Glint + ISS-Scale Rayleigh Atmospheric Limb +
 * Distant Sun Lens Flare + 3D Starlight Dive Streaks)
 */
export function createEarthIntro({ scene, textures }) {
  const EARTH_RADIUS = 3.25;
  const EARTH_CENTER = new THREE.Vector3(0, 3.85, 0);

  const loader = new THREE.TextureLoader();

  function loadEarthTex(url, isSrgb = true) {
    const tex = loader.load(url);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 8;
    if (isSrgb) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  const dayTex = loadEarthTex('./assets/earth/earth-day.webp', true);
  const nightTex = loadEarthTex('./assets/earth/earth-night.webp', true);
  const cloudTex = loadEarthTex('./assets/earth/earth-clouds.webp', true);
  const specTex = loadEarthTex('./assets/earth/earth-spec.webp', false);

  const earthGroup = new THREE.Group();
  earthGroup.position.copy(EARTH_CENTER);
  // Iconic orbital axial tilt framing East Asia, Pacific twilight & polar aurora gracefully
  earthGroup.rotation.z = -0.23;
  earthGroup.rotation.x = 0.24;
  scene.add(earthGroup);

  // Sculptural side-crescent sunlight illuminating ~58% day & ~42% sparkling night city lights
  const sunDir = new THREE.Vector3(0.84, 0.24, 0.48).normalize();

  // 1. Photorealistic NASA Multi-Layer Planet Earth Surface
  const surfaceUniforms = {
    tDay: { value: dayTex },
    tNight: { value: nightTex },
    tSpec: { value: specTex },
    tClouds: { value: cloudTex },
    uTime: { value: 0 },
    uSunDir: { value: sunDir.clone() },
    uOpacity: { value: 1.0 },
    uDiveGlow: { value: 0.0 }
  };

  const earthSurfaceMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: surfaceUniforms,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vLocalPos;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vLocalPos = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D tDay;
      uniform sampler2D tNight;
      uniform sampler2D tSpec;
      uniform sampler2D tClouds;
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform float uOpacity;
      uniform float uDiveGlow;

      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vLocalPos;
      varying vec3 vViewDir;

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(vViewDir);
        vec3 L = normalize(uSunDir);

        vec3 daySample = texture2D(tDay, vUv).rgb;
        vec3 nightSample = texture2D(tNight, vUv).rgb;
        float oceanMask = texture2D(tSpec, vUv).r;

        // Subtle cloud drop-shadow cast onto ocean & continents below
        vec2 shadowUv = vec2(fract(vUv.x - 0.0032 - uTime * 0.0022), clamp(vUv.y + 0.0018, 0.001, 0.999));
        float cloudShadow = texture2D(tClouds, shadowUv).a * 0.42;

        // Enrich NASA Blue Marble color depth (deep cinematic sapphire ocean + lush emerald land)
        vec3 dayRich = pow(max(daySample, vec3(0.0)), vec3(1.08));
        dayRich = mix(dayRich, dayRich * vec3(0.92, 1.02, 1.18), oceanMask * 0.45);

        float ndl = dot(N, L);
        float dayLight = smoothstep(-0.14, 0.24, ndl);
        float diffuse = max(ndl, 0.0);

        // Crisp sun specular reflection exclusively across open oceans
        vec3 H = normalize(L + V);
        float specSharp = pow(max(dot(N, H), 0.0), 56.0) * oceanMask;
        float specBroad = pow(max(dot(N, H), 0.0), 14.0) * oceanMask * 0.28;
        vec3 specCol = vec3(1.0, 0.96, 0.88) * (specSharp * 0.72 + specBroad) * smoothstep(0.0, 0.32, ndl) * (1.0 - cloudShadow);

        // Warm golden-amber sunset scattering right along the twilight terminator
        float terminator = exp(-pow((ndl + 0.015) * 8.5, 2.0));
        vec3 twilightCol = vec3(1.0, 0.50, 0.24) * terminator * 0.30;

        // Authentic NASA Black Marble golden metropolitan city lights on the night hemisphere
        float nightMask = 1.0 - smoothstep(-0.22, 0.09, ndl);
        float cityLuma = dot(nightSample, vec3(0.35, 0.50, 0.15));
        float twinkle = 0.90 + 0.10 * sin(uTime * 2.6 + vUv.x * 160.0 + vUv.y * 90.0);
        vec3 cityLights = pow(max(nightSample, vec3(0.0)), vec3(1.12)) * vec3(1.22, 1.04, 0.78) * (1.35 + cityLuma * 0.8) * nightMask * twinkle;

        // Delicate northern polar aurora veil foreshadowing MochiTree's emerald-gold sanctuary sky
        float northOval = exp(-pow((vLocalPos.y - 0.84) * 16.0, 2.0));
        float lon = atan(vLocalPos.z, vLocalPos.x);
        float aurCurtain = sin(lon * 5.0 + uTime * 0.55) * cos(lon * 3.0 - uTime * 0.35) * 0.5 + 0.5;
        vec3 polarAurora = mix(vec3(0.18, 0.92, 0.68), vec3(0.98, 0.84, 0.48), aurCurtain) * northOval * (0.20 + 0.45 * nightMask);

        // Subtle starlit night-side ocean/land floor + vivid sunlit day hemisphere
        vec3 nightFloor = dayRich * vec3(0.025, 0.045, 0.095);
        vec3 dayLit = dayRich * (0.08 + diffuse * 1.12) * (1.0 - cloudShadow * 0.62) + specCol;
        vec3 col = mix(nightFloor, dayLit, dayLight) + twilightCol + cityLights + polarAurora;

        // Realistic ISS-style sapphire Rayleigh atmospheric Fresnel limb scatter
        float viewAngle = max(dot(N, V), 0.0);
        float fresnel = pow(1.0 - viewAngle, 3.4);
        vec3 atmoDay = vec3(0.32, 0.68, 1.0);
        vec3 atmoNight = vec3(0.12, 0.30, 0.68);
        vec3 atmoRim = mix(atmoNight, atmoDay, smoothstep(-0.30, 0.42, ndl));
        col += atmoRim * fresnel * (0.45 + dayLight * 0.82);

        // Soft starlit lift during cloud-dive entry
        col = mix(col, vec3(0.42, 0.64, 0.92), uDiveGlow * 0.45);

        gl_FragColor = vec4(col, uOpacity);
      }
    `
  });

  const earthSurface = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_RADIUS, 96, 64),
    earthSurfaceMat
  );
  earthGroup.add(earthSurface);

  // 2. Real NASA Satellite Cloud Sphere (drifting slowly above the surface)
  const cloudUniforms = {
    tClouds: { value: cloudTex },
    uTime: { value: 0 },
    uSunDir: { value: sunDir.clone() },
    uOpacity: { value: 1.0 }
  };

  const cloudSphere = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_RADIUS * 1.014, 72, 48),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: cloudUniforms,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform sampler2D tClouds;
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vViewDir;

        void main() {
          vec2 uv = vec2(fract(vUv.x - uTime * 0.0022), vUv.y);
          vec4 cTex = texture2D(tClouds, uv);
          float alpha = cTex.a * 0.82;
          if (alpha < 0.01) discard;

          vec3 N = normalize(vNormalW);
          vec3 L = normalize(uSunDir);
          float ndl = dot(N, L);
          float day = smoothstep(-0.18, 0.30, ndl);
          float sunset = exp(-pow((ndl + 0.01) * 7.8, 2.0));

          vec3 nightCloud = vec3(0.06, 0.10, 0.20);
          vec3 dayCloud = vec3(0.98, 0.99, 1.00);
          vec3 col = mix(nightCloud, dayCloud, day) + vec3(1.0, 0.56, 0.32) * sunset * 0.38;

          float limb = pow(max(dot(N, normalize(vViewDir)), 0.0), 0.25);
          gl_FragColor = vec4(col, alpha * limb * uOpacity);
        }
      `
    })
  );
  earthGroup.add(cloudSphere);

  // 3. Tight, Physically Inspired ISS Atmospheric Rayleigh Halo (BackSide — feathers cleanly to 0!)
  const haloUniforms = {
    uSunDir: { value: sunDir.clone() },
    uOpacity: { value: 1.0 }
  };

  const atmoHalo = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_RADIUS * 1.135, 64, 48),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: haloUniforms,
      vertexShader: `
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        uniform float uOpacity;
        varying vec3 vNormalW;
        varying vec3 vViewDir;
        void main() {
          float viewDot = clamp(dot(-normalize(vNormalW), normalize(vViewDir)), 0.0, 1.0);
          float outerFeather = smoothstep(0.0, 0.42, viewDot);
          float innerFocus = pow(clamp(1.0 - max(viewDot - 0.30, 0.0) * 1.48, 0.0, 1.0), 2.8);
          float halo = outerFeather * innerFocus;
          float sunSide = 0.22 + 0.78 * smoothstep(-0.32, 0.55, dot(normalize(vNormalW), normalize(uSunDir)));
          vec3 col = mix(vec3(0.18, 0.52, 1.0), vec3(0.68, 0.90, 1.0), halo);
          gl_FragColor = vec4(col, halo * sunSide * 0.95 * uOpacity);
        }
      `
    })
  );
  earthGroup.add(atmoHalo);

  // 4. Subtle Distant Sun Horizon Lens Flare off Earth's upper-right sunlit limb
  const sunFlareCore = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.warmGlowTex,
    color: 0xfff8e6,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  sunFlareCore.position.set(EARTH_RADIUS * 1.08, EARTH_RADIUS * 0.36, -0.2);
  sunFlareCore.scale.set(2.4, 2.4, 1);
  earthGroup.add(sunFlareCore);

  const sunFlareStreak = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.warmGlowTex,
    color: 0x99ccff,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  sunFlareStreak.position.copy(sunFlareCore.position);
  sunFlareStreak.scale.set(7.6, 0.42, 1);
  earthGroup.add(sunFlareStreak);

  // 5. Whisper-Soft Sanctuary Sparkle nestled on Earth's twilight coastline
  const sanctuaryPos = new THREE.Vector3(-0.08, 0.42, 0.904).normalize().multiplyScalar(EARTH_RADIUS * 1.018);
  const sanctuaryStar = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.warmGlowTex,
    color: 0xffe8a3,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  sanctuaryStar.position.copy(sanctuaryPos);
  sanctuaryStar.scale.set(0.36, 0.36, 1);
  earthGroup.add(sanctuaryStar);

  // 6. 3D Starlight Atmospheric Dive Streaks (gliding past camera during the descent!)
  const DIVE_PARTICLE_COUNT = 220;
  const diveGeo = new THREE.BufferGeometry();
  const divePositions = new Float32Array(DIVE_PARTICLE_COUNT * 3);
  const diveSeeds = new Float32Array(DIVE_PARTICLE_COUNT);
  for (let i = 0; i < DIVE_PARTICLE_COUNT; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 0.7 + Math.random() * 5.2;
    divePositions[i * 3] = Math.cos(ang) * rad;
    divePositions[i * 3 + 1] = EARTH_CENTER.y + Math.sin(ang) * rad * 0.75;
    divePositions[i * 3 + 2] = 2.0 + Math.random() * 14.0;
    diveSeeds[i] = Math.random();
  }
  diveGeo.setAttribute('position', new THREE.BufferAttribute(divePositions, 3));
  const diveMat = new THREE.PointsMaterial({
    size: 0.14,
    map: textures.warmGlowTex,
    color: 0xd8ecff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const diveStreaks = new THREE.Points(diveGeo, diveMat);
  diveStreaks.frustumCulled = false;
  diveStreaks.visible = false;
  scene.add(diveStreaks);

  function setVisible(vis) {
    earthGroup.visible = Boolean(vis);
    if (!vis) diveStreaks.visible = false;
  }

  /**
   * 3-Act Orbital -> Starlight Cloud Descent -> MochiTree Sanctuary
   * - 0.00 -> 0.42: Sweeping IMAX orbital view of NASA Blue Marble + Black Marble city lights
   * - 0.42 -> 0.58: Curved descent through rushing starlight wisps into luminous twilight cloud veil
   * - 0.56 -> 0.61: Full-frame luminous cloud veil plateau cleanly hands off to MochiTree Sanctuary
   * - 0.61 -> 0.74: Cloud veil dissolves gently as camera glides down onto the mirror lake
   */
  function update(rawT, elapsed) {
    const veilIn = smoothstep(0.47, 0.565, rawT);
    const veilOut = 1.0 - smoothstep(0.605, 0.74, rawT);
    const diveVeil = clamp(veilIn * veilOut, 0, 1);
    const spaceDarkness = 1.0 - smoothstep(0.565, 0.73, rawT);

    // Animate 3D starlight descent streaks rushing smoothly past the lens during dive (0.38 -> 0.74)
    const streakIn = smoothstep(0.36, 0.50, rawT);
    const streakOut = 1.0 - smoothstep(0.62, 0.76, rawT);
    const streakAlpha = clamp(streakIn * streakOut, 0, 1);
    if (streakAlpha > 0.01) {
      diveStreaks.visible = true;
      diveMat.opacity = streakAlpha * 0.72;
      const arr = diveGeo.attributes.position.array;
      for (let i = 0; i < DIVE_PARTICLE_COUNT; i++) {
        arr[i * 3 + 2] += (0.16 + diveSeeds[i] * 0.24) * (0.6 + streakAlpha * 1.6);
        if (arr[i * 3 + 2] > 16.5) arr[i * 3 + 2] = 2.0;
      }
      diveGeo.attributes.position.needsUpdate = true;
    } else {
      diveStreaks.visible = false;
    }

    const earthFade = 1.0 - smoothstep(0.49, 0.58, rawT);
    if (earthFade <= 0.002) {
      earthGroup.visible = false;
      return { earthOpacity: 0, diveVeil, spaceDarkness };
    }

    earthGroup.visible = true;
    earthSurfaceMat.depthWrite = earthFade > 0.99;

    surfaceUniforms.uTime.value = elapsed;
    cloudUniforms.uTime.value = elapsed;

    // Orient Earth to showcase East Asia / Pacific / Europe transitioning smoothly along the sunlit/night boundary!
    const diveAlign = smoothstep(0.24, 0.56, rawT);
    // Rotation ~ -2.65 rad places East Asia / Pacific twilight gracefully front-and-center!
    earthGroup.rotation.y = lerp(-3.15, -2.55, diveAlign) + (1.0 - diveAlign) * elapsed * 0.025;
    earthGroup.rotation.x = lerp(0.24, 0.30, diveAlign);

    // Gentle magnification capped at 1.16 (max cloud r = 3.82 < min dive camDist = 4.95)
    const diveExpand = smoothstep(0.40, 0.58, rawT);
    earthGroup.scale.setScalar(1.0 + diveExpand * 0.16);

    surfaceUniforms.uOpacity.value = earthFade;
    surfaceUniforms.uDiveGlow.value = diveVeil;
    cloudUniforms.uOpacity.value = earthFade;
    haloUniforms.uOpacity.value = earthFade * (1.0 + diveVeil * 0.35);

    sunFlareCore.material.opacity = (0.76 + Math.sin(elapsed * 2.0) * 0.06) * earthFade;
    sunFlareStreak.material.opacity = 0.34 * earthFade;

    sanctuaryStar.scale.setScalar(0.34 + Math.sin(elapsed * 3.2) * 0.08 + diveVeil * 0.45);
    sanctuaryStar.material.opacity = Math.min(1, (0.82 + diveVeil * 0.25) * earthFade);

    return {
      earthOpacity: earthFade,
      diveVeil,
      spaceDarkness
    };
  }

  return {
    earthGroup,
    EARTH_CENTER,
    setVisible,
    update
  };
}
