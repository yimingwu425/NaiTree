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

  // 4b. Warm Golden Sanctuary Beacon on Earth's Night Hemisphere (the exact point the camera dives into!)
  const beaconSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.warmGlowTex,
    color: 0xffe084,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  beaconSprite.position.set(-0.28, 0.35, EARTH_RADIUS * 1.025);
  beaconSprite.scale.set(0.75, 0.75, 1);
  earthRoot.add(beaconSprite);

  // 5. 3D Nocturnal Cloud-Dive Starlight Streaks (rush past camera during plunge into Earth's night light)
  const DIVE_PARTICLE_COUNT = 160;
  const diveGeo = new THREE.BufferGeometry();
  const divePositions = new Float32Array(DIVE_PARTICLE_COUNT * 3);
  const diveSeeds = new Float32Array(DIVE_PARTICLE_COUNT);
  for (let i = 0; i < DIVE_PARTICLE_COUNT; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 1.2 + Math.random() * 8.0;
    divePositions[i * 3] = Math.cos(ang) * rad;
    divePositions[i * 3 + 1] = EARTH_CENTER.y + Math.sin(ang) * rad * 0.72;
    divePositions[i * 3 + 2] = -6.0 + Math.random() * 18.0;
    diveSeeds[i] = Math.random();
  }
  diveGeo.setAttribute('position', new THREE.BufferAttribute(divePositions, 3));
  const diveMat = new THREE.PointsMaterial({
    size: 0.13,
    map: textures.warmGlowTex,
    color: 0xffe4a8,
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

  function setOutroBackdrop(outroBlend, elapsed) {
    if (outroBlend <= 0.01) {
      earthRoot.visible = false;
      return;
    }
    earthRoot.visible = true;
    diveStreaks.visible = false;
    earthSurfaceMat.depthWrite = false;
    surfaceUniforms.uTime.value = elapsed;
    cloudUniforms.uTime.value = elapsed;
    // Frame Earth gracefully outside the dark bedroom window in the distant night sky!
    earthRoot.position.set(10.5, 11.2, -32.0);
    earthRoot.scale.setScalar(2.4);
    earthGroup.rotation.y = -0.78 + elapsed * 0.018;
    earthGroup.rotation.x = 0.16;
    const op = clamp(outroBlend * 0.92, 0, 0.95);
    surfaceUniforms.uOpacity.value = op;
    surfaceUniforms.uDiveGlow.value = 0.0;
    cloudUniforms.uOpacity.value = op * 0.85;
    haloUniforms.uOpacity.value = op * 0.85;
    sunFlareCore.material.opacity = 0.35 * op;
    sunFlareStreak.material.opacity = 0.16 * op;
    beaconSprite.material.opacity = (0.45 + 0.25 * Math.sin(elapsed * 2.8)) * op;
    beaconSprite.scale.setScalar(0.55);
  }

  function update(rawT, elapsed) {
    // Cohesive 3-Act Dive:
    // Act 1 (0..0.34): Orbit Earth's night hemisphere with one golden glowing beacon
    // Act 2 (0.34..0.68): Plunge INTO that golden beacon through midnight clouds
    // Act 3 (0.62..1.00): Clouds part right in front of the crystal Snow Globe!
    const diveT = smoothstep(0.32, 0.68, rawT);
    const diveEase = diveT * diveT * (3 - 2 * diveT);
    const spaceDarkness = 1.0 - smoothstep(0.54, 0.78, rawT);

    // Smooth cloud-layer veil peaking right at the moment we pierce the atmosphere (rawT ~ 0.62)
    const veilIn = smoothstep(0.46, 0.61, rawT);
    const veilOut = 1.0 - smoothstep(0.64, 0.84, rawT);
    const diveVeil = clamp(veilIn * veilOut * 0.96, 0, 0.96);

    const streakIn = smoothstep(0.34, 0.50, rawT);
    const streakOut = 1.0 - smoothstep(0.66, 0.82, rawT);
    const streakAlpha = clamp(streakIn * streakOut, 0, 1);
    if (streakAlpha > 0.01) {
      diveStreaks.visible = true;
      diveMat.opacity = streakAlpha * 0.58;
      const arr = diveGeo.attributes.position.array;
      for (let i = 0; i < DIVE_PARTICLE_COUNT; i++) {
        arr[i * 3 + 2] += (0.24 + diveSeeds[i] * 0.28) * (0.6 + streakAlpha);
        if (arr[i * 3 + 2] > 12.0) arr[i * 3 + 2] = -8.0;
      }
      diveGeo.attributes.position.needsUpdate = true;
    } else {
      diveStreaks.visible = false;
    }

    const earthFade = 1.0 - smoothstep(0.60, 0.72, rawT);
    if (earthFade <= 0.002) {
      earthRoot.visible = false;
      return { earthOpacity: 0, diveVeil, spaceDarkness };
    }

    earthRoot.visible = true;
    earthSurfaceMat.depthWrite = earthFade > 0.90;
    surfaceUniforms.uTime.value = elapsed;
    cloudUniforms.uTime.value = elapsed;

    // Position the night hemisphere + glowing city lights directly facing camera!
    earthGroup.rotation.y = -0.82 + elapsed * 0.035;
    earthGroup.rotation.x = lerp(0.18, 0.10, diveEase);

    // Dive straight INTO the golden beacon on the night hemisphere (scale up smoothly as we rush in)
    const zoomScale = lerp(1.0, 3.65, Math.pow(diveEase, 1.45));
    earthRoot.scale.setScalar(zoomScale);
    earthRoot.position.set(
      lerp(0.0, 0.95, diveEase),
      lerp(EARTH_CENTER.y, EARTH_CENTER.y - 1.15, diveEase),
      lerp(0.0, 5.2, diveEase)
    );

    const beaconPulse = 0.72 + 0.28 * Math.sin(elapsed * 4.5);
    beaconSprite.scale.setScalar(lerp(0.75, 2.2, diveEase) * beaconPulse);
    beaconSprite.material.opacity = clamp((0.88 + diveEase * 0.12) * earthFade, 0, 1);

    surfaceUniforms.uOpacity.value = earthFade;
    surfaceUniforms.uDiveGlow.value = diveEase * 0.35;
    cloudUniforms.uOpacity.value = earthFade;
    haloUniforms.uOpacity.value = earthFade * (1.0 + diveEase * 0.4);

    sunFlareCore.material.opacity = (0.48 + Math.sin(elapsed * 2.0) * 0.05) * earthFade;
    sunFlareStreak.material.opacity = 0.20 * earthFade;

    return {
      earthOpacity: earthFade,
      diveVeil,
      spaceDarkness
    };
  }

  return {
    earthGroup: earthRoot,
    EARTH_CENTER,
    setVisible,
    setOutroBackdrop,
    update
  };
}
