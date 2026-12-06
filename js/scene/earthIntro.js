/* global THREE */
import { clamp, lerp, smoothstep } from '../utils.js';

/**
 * Cinema-Grade 3D Planet Earth (Authentic NASA Blue Marble + Black Marble City Lights +
 * NASA Satellite Clouds + Silky Ocean Sun Glint + True Hugging Rayleigh Atmosphere +
 * World-Aligned Sun Limb Flare + 3D Starlight Dive Streaks)
 */
export function createEarthIntro({ scene, textures }) {
  const EARTH_RADIUS = 3.15;
  const EARTH_CENTER = new THREE.Vector3(0, 4.05, 0);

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

  // Outer container positioned in world space (holds sun flare & atmosphere aligned to sunDir)
  const earthRoot = new THREE.Group();
  earthRoot.position.copy(EARTH_CENTER);
  scene.add(earthRoot);

  // Inner tilted rotating planet group
  const earthGroup = new THREE.Group();
  earthGroup.rotation.z = -0.22;
  earthGroup.rotation.x = 0.22;
  earthRoot.add(earthGroup);

  // Sculptural side-crescent sunlight from upper-right-front (~56% sunlit day, ~44% sparkling golden night!)
  const sunDir = new THREE.Vector3(0.86, 0.26, 0.44).normalize();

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

        // Subtle cloud drop-shadow onto ocean & continents
        vec2 shadowUv = vec2(fract(vUv.x - 0.0028 - uTime * 0.0020), clamp(vUv.y + 0.0015, 0.001, 0.999));
        float cloudShadow = texture2D(tClouds, shadowUv).a * 0.36;

        // Enrich NASA Blue Marble color depth (deep velvety sapphire ocean + crisp natural land)
        vec3 dayRich = pow(max(daySample, vec3(0.0)), vec3(1.06));
        dayRich = mix(dayRich, dayRich * vec3(0.88, 1.00, 1.18), oceanMask * 0.48);

        float ndl = dot(N, L);
        float dayLight = smoothstep(-0.14, 0.24, ndl);
        float diffuse = max(ndl, 0.0);

        // Silky, natural ocean sun sheen (tight specular, never a harsh white blob)
        vec3 H = normalize(L + V);
        float specSharp = pow(max(dot(N, H), 0.0), 96.0) * oceanMask;
        float specBroad = pow(max(dot(N, H), 0.0), 22.0) * oceanMask * 0.10;
        vec3 specCol = vec3(1.0, 0.97, 0.92) * (specSharp * 0.42 + specBroad) * smoothstep(0.05, 0.40, ndl) * (1.0 - cloudShadow);

        // Razor-thin, whisper-subtle sunset scattering along terminator (no muddy orange band!)
        float terminator = exp(-pow((ndl + 0.01) * 14.0, 2.0));
        vec3 twilightCol = vec3(0.95, 0.56, 0.38) * terminator * 0.095;

        // Authentic NASA Black Marble golden metropolitan city lights on the night hemisphere
        float nightMask = 1.0 - smoothstep(-0.20, 0.08, ndl);
        float cityLuma = dot(nightSample, vec3(0.35, 0.50, 0.15));
        float twinkle = 0.92 + 0.08 * sin(uTime * 2.4 + vUv.x * 160.0 + vUv.y * 90.0);
        vec3 cityLights = pow(max(nightSample, vec3(0.0)), vec3(1.08)) * vec3(1.28, 1.08, 0.78) * (1.55 + cityLuma * 0.95) * nightMask * twinkle;

        // Delicate northern polar aurora veil foreshadowing MochiTree's sanctuary sky
        float northOval = exp(-pow((vLocalPos.y - 0.85) * 18.0, 2.0));
        float lon = atan(vLocalPos.z, vLocalPos.x);
        float aurCurtain = sin(lon * 5.0 + uTime * 0.55) * cos(lon * 3.0 - uTime * 0.35) * 0.5 + 0.5;
        vec3 polarAurora = mix(vec3(0.16, 0.88, 0.66), vec3(0.92, 0.82, 0.52), aurCurtain) * northOval * (0.14 + 0.38 * nightMask);

        vec3 nightFloor = dayRich * vec3(0.022, 0.042, 0.092);
        vec3 dayLit = dayRich * (0.07 + diffuse * 1.12) * (1.0 - cloudShadow * 0.55) + specCol;
        vec3 col = mix(nightFloor, dayLit, dayLight) + twilightCol + cityLights + polarAurora;

        // Tight ISS-style luminous sapphire-ice Rayleigh limb scatter hugging the planet edge
        float viewAngle = max(dot(N, V), 0.0);
        float fresnel = pow(1.0 - viewAngle, 3.8);
        vec3 atmoDay = vec3(0.36, 0.74, 1.0);
        vec3 atmoNight = vec3(0.10, 0.28, 0.65);
        vec3 atmoRim = mix(atmoNight, atmoDay, smoothstep(-0.28, 0.42, ndl));
        col += atmoRim * fresnel * (0.36 + dayLight * 0.88);

        col = mix(col, vec3(0.18, 0.42, 0.66), uDiveGlow * 0.42);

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
    new THREE.SphereGeometry(EARTH_RADIUS * 1.012, 72, 48),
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
          vec2 uv = vec2(fract(vUv.x - uTime * 0.0020), vUv.y);
          vec4 cTex = texture2D(tClouds, uv);
          float alpha = cTex.a * 0.78;
          if (alpha < 0.01) discard;

          vec3 N = normalize(vNormalW);
          vec3 L = normalize(uSunDir);
          float ndl = dot(N, L);
          float day = smoothstep(-0.16, 0.28, ndl);
          float sunset = exp(-pow((ndl + 0.01) * 12.0, 2.0));

          vec3 nightCloud = vec3(0.05, 0.09, 0.18);
          vec3 dayCloud = vec3(0.98, 0.99, 1.00);
          vec3 col = mix(nightCloud, dayCloud, day) + vec3(1.0, 0.62, 0.42) * sunset * 0.16;

          float limb = pow(max(dot(N, normalize(vViewDir)), 0.0), 0.25);
          gl_FragColor = vec4(col, alpha * limb * uOpacity);
        }
      `
    })
  );
  earthGroup.add(cloudSphere);

  // 3. Physically Seamless Hugging Rayleigh Atmosphere (BackSide — peaks right at Earth's limb, zero gap!)
  const haloUniforms = {
    uSunDir: { value: sunDir.clone() },
    uOpacity: { value: 1.0 }
  };

  const atmoHalo = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_RADIUS * 1.15, 64, 48),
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
          // For BackSide sphere R_halo = 1.15 * R_earth:
          // viewDot = 0 at outer mesh edge, increases smoothly to ~0.494 right at Earth's surface limb!
          // (Earth's opaque depthWrite occludes viewDot > 0.494, leaving a seamless hugging atmosphere!)
          float viewDot = clamp(dot(-normalize(vNormalW), normalize(vViewDir)), 0.0, 1.0);
          float halo = pow(smoothstep(0.0, 0.51, viewDot), 3.0);
          float sunSide = 0.16 + 0.84 * smoothstep(-0.25, 0.58, dot(normalize(vNormalW), normalize(uSunDir)));
          vec3 col = mix(vec3(0.16, 0.48, 1.0), vec3(0.66, 0.90, 1.0), halo);
          gl_FragColor = vec4(col, halo * sunSide * 0.92 * uOpacity);
        }
      `
    })
  );
  earthRoot.add(atmoHalo);

  // 4. World-Aligned Sun Limb Lens Flare (Strictly on the BRIGHT upper-right sunlit horizon!)
  const sunFlareCore = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.warmGlowTex,
    color: 0xfff6e0,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  sunFlareCore.position.set(EARTH_RADIUS * 1.02, EARTH_RADIUS * 0.32, 0.15);
  sunFlareCore.scale.set(2.1, 2.1, 1);
  earthRoot.add(sunFlareCore);

  const sunFlareStreak = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.warmGlowTex,
    color: 0x8ec8ff,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  sunFlareStreak.position.copy(sunFlareCore.position);
  sunFlareStreak.scale.set(6.8, 0.32, 1);
  earthRoot.add(sunFlareStreak);

  // 5. 3D Cosmic Pullback Starlight Motes (drifting softly as Earth shrinks into the universe)
  const DIVE_PARTICLE_COUNT = 220;
  const diveGeo = new THREE.BufferGeometry();
  const divePositions = new Float32Array(DIVE_PARTICLE_COUNT * 3);
  const diveSeeds = new Float32Array(DIVE_PARTICLE_COUNT);
  for (let i = 0; i < DIVE_PARTICLE_COUNT; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 1.4 + Math.random() * 8.5;
    divePositions[i * 3] = Math.cos(ang) * rad;
    divePositions[i * 3 + 1] = EARTH_CENTER.y + Math.sin(ang) * rad * 0.72;
    divePositions[i * 3 + 2] = -6.0 + Math.random() * 18.0;
    diveSeeds[i] = Math.random();
  }
  diveGeo.setAttribute('position', new THREE.BufferAttribute(divePositions, 3));
  const diveMat = new THREE.PointsMaterial({
    size: 0.14,
    map: textures.warmGlowTex,
    color: 0xffeec8,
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
    earthRoot.visible = Boolean(vis);
    if (!vis) diveStreaks.visible = false;
  }

  function update(rawT, elapsed) {
    // Smooth cosmic transition: Earth shrinks & drifts into the distant cosmos, revealing MochiTree right there!
    const pullbackT = smoothstep(0.30, 0.76, rawT);
    const pullbackEase = pullbackT * pullbackT * (3 - 2 * pullbackT);
    const spaceDarkness = 1.0 - smoothstep(0.46, 0.80, rawT);

    // Whisper-soft cosmic stardust drift (no blinding white flash!)
    const streakIn = smoothstep(0.28, 0.46, rawT);
    const streakOut = 1.0 - smoothstep(0.68, 0.88, rawT);
    const streakAlpha = clamp(streakIn * streakOut, 0, 1);
    if (streakAlpha > 0.01) {
      diveStreaks.visible = true;
      diveMat.opacity = streakAlpha * 0.56;
      const arr = diveGeo.attributes.position.array;
      for (let i = 0; i < DIVE_PARTICLE_COUNT; i++) {
        arr[i * 3 + 2] -= (0.09 + diveSeeds[i] * 0.14) * (0.5 + streakAlpha);
        if (arr[i * 3 + 2] < -8.0) arr[i * 3 + 2] = 12.0;
      }
      diveGeo.attributes.position.needsUpdate = true;
    } else {
      diveStreaks.visible = false;
    }

    const earthFade = 1.0 - smoothstep(0.68, 0.86, rawT);
    if (earthFade <= 0.002) {
      earthRoot.visible = false;
      return { earthOpacity: 0, diveVeil: 0, spaceDarkness };
    }

    earthRoot.visible = true;
    earthSurfaceMat.depthWrite = earthFade > 0.92;

    surfaceUniforms.uTime.value = elapsed;
    cloudUniforms.uTime.value = elapsed;

    // Gentle orbital spin of Earth as it shrinks into the starry heavens
    earthGroup.rotation.y = -2.95 + elapsed * 0.045 + pullbackEase * 0.45;
    earthGroup.rotation.x = lerp(0.20, 0.12, pullbackEase);

    // Shrink Earth gracefully from full hero globe (1.0) -> jewel-like distant planet (0.055) in upper-right cosmos!
    const shrinkScale = lerp(1.0, 0.055, Math.pow(pullbackEase, 0.82));
    earthRoot.scale.setScalar(shrinkScale);
    earthRoot.position.set(
      lerp(0.0, 5.4, pullbackEase),
      lerp(EARTH_CENTER.y, 8.8, pullbackEase),
      lerp(0.0, -14.5, pullbackEase)
    );

    surfaceUniforms.uOpacity.value = earthFade;
    surfaceUniforms.uDiveGlow.value = pullbackEase * 0.25;
    cloudUniforms.uOpacity.value = earthFade;
    haloUniforms.uOpacity.value = earthFade * (1.0 + pullbackEase * 0.45);

    sunFlareCore.material.opacity = (0.62 + Math.sin(elapsed * 2.0) * 0.05) * earthFade;
    sunFlareStreak.material.opacity = 0.28 * earthFade;

    return {
      earthOpacity: earthFade,
      diveVeil: 0,
      spaceDarkness
    };
  }

  return {
    earthGroup: earthRoot,
    EARTH_CENTER,
    setVisible,
    update
  };
}
