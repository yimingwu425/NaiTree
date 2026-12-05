/* global THREE */
import { clamp, lerp, smoothstep } from '../utils.js';

/**
 * Procedural 3D Planet Earth & Dreamy Polar Aurora Sanctuary
 * Powers the seamless Space -> Cloud Mist Dive -> MochiTree Sanctuary opening.
 * Zero external textures: GLSL FBM continents, ocean sun-glint, warm twilight
 * terminator, twinkling coastal city lights, polar aurora crown, drifting clouds,
 * and feathered Rayleigh atmospheric scattering halo.
 */
export function createEarthIntro({ scene, textures }) {
  const EARTH_RADIUS = 3.10;
  const EARTH_CENTER = new THREE.Vector3(0, 3.85, 0);

  const earthGroup = new THREE.Group();
  earthGroup.position.copy(EARTH_CENTER);
  earthGroup.rotation.z = -0.22;
  earthGroup.rotation.x = 0.16;
  scene.add(earthGroup);

  // Oblique sculptural sun angle revealing ~40% golden-lit night hemisphere + warm sunset terminator
  const sunDir = new THREE.Vector3(0.84, 0.28, 0.34).normalize();

  // 1. Planet Earth Surface
  const surfaceUniforms = {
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
      varying vec3 vNormalW;
      varying vec3 vLocalPos;
      varying vec3 vViewDir;
      void main() {
        vLocalPos = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform float uOpacity;
      uniform float uDiveGlow;
      varying vec3 vNormalW;
      varying vec3 vLocalPos;
      varying vec3 vViewDir;

      float hash31(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise3(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
        float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
        float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
        float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
        float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
        float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
        float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
        float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
        float nx00 = mix(n000, n100, f.x);
        float nx10 = mix(n010, n110, f.x);
        float nx01 = mix(n001, n101, f.x);
        float nx11 = mix(n011, n111, f.x);
        float nxy0 = mix(nx00, nx10, f.y);
        float nxy1 = mix(nx01, nx11, f.y);
        return mix(nxy0, nxy1, f.z);
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.52;
        for (int i = 0; i < 5; i++) {
          v += a * noise3(p);
          p = p * 2.04 + vec3(1.7, -2.3, 1.1);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(vViewDir);
        vec3 L = normalize(uSunDir);

        // Organic tectonic continents
        vec3 q = vLocalPos * 2.15 + vec3(0.35, -0.18, 0.62);
        float warp = fbm(q * 1.35 + vec3(3.2));
        float h = fbm(q + vec3(warp * 0.65));
        float detail = fbm(vLocalPos * 7.8 + vec3(1.4));

        float lat = abs(vLocalPos.y);
        float seaLevel = 0.502;
        float landMask = smoothstep(seaLevel - 0.014, seaLevel + 0.018, h);
        float coastMask = smoothstep(seaLevel - 0.075, seaLevel, h) * (1.0 - landMask);

        // Deep sapphire ocean -> turquoise coastal shelf
        vec3 deepOcean = vec3(0.028, 0.088, 0.238);
        vec3 midOcean = vec3(0.052, 0.200, 0.435);
        vec3 shallowSea = vec3(0.115, 0.455, 0.625);
        vec3 oceanCol = mix(deepOcean, midOcean, smoothstep(0.28, seaLevel, h));
        oceanCol = mix(oceanCol, shallowSea, coastMask * 0.72);

        // Continents: emerald -> savannah -> alpine -> polar snow
        float elev = clamp((h - seaLevel) / 0.34, 0.0, 1.0);
        vec3 forest = vec3(0.112, 0.330, 0.252);
        vec3 steppe = vec3(0.355, 0.425, 0.295);
        vec3 highland = vec3(0.505, 0.450, 0.375);
        vec3 snow = vec3(0.920, 0.960, 1.000);

        vec3 landCol = mix(forest, steppe, smoothstep(0.12, 0.52, detail) * (1.0 - lat * 0.55));
        landCol = mix(landCol, highland, smoothstep(0.45, 0.85, elev));
        float polarIce = smoothstep(0.75, 0.90, lat + (detail - 0.5) * 0.14);
        landCol = mix(landCol, snow, max(smoothstep(0.76, 0.96, elev), polarIce));

        vec3 albedo = mix(oceanCol, landCol, landMask);
        albedo = mix(albedo, vec3(0.84, 0.93, 1.0), smoothstep(0.84, 0.95, lat) * (1.0 - landMask));

        // Sculptural day/night shading + warm rose-amber twilight sunset terminator
        float ndl = dot(N, L);
        float dayLight = smoothstep(-0.18, 0.28, ndl);
        float diffuse = max(ndl, 0.0);

        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 42.0) * (1.0 - landMask) * smoothstep(0.0, 0.35, ndl);
        vec3 specCol = vec3(0.92, 0.96, 1.0) * spec * 0.58;

        float twilight = exp(-pow((ndl + 0.01) * 7.8, 2.0));
        vec3 twilightCol = vec3(0.95, 0.54, 0.36) * twilight * 0.24;

        // Twinkling golden night-side city lights along coasts & continents
        float nightMask = 1.0 - smoothstep(-0.24, 0.10, ndl);
        float cityNoise = noise3(vLocalPos * 25.0) * noise3(vLocalPos * 52.0 + vec3(2.1));
        float cities = smoothstep(0.40, 0.68, cityNoise) * landMask * (1.0 - polarIce) * nightMask;
        float twinkle = 0.82 + 0.18 * sin(uTime * 2.2 + vLocalPos.x * 38.0 + vLocalPos.z * 34.0);
        vec3 cityGlow = vec3(1.0, 0.85, 0.54) * cities * 1.35 * twinkle;

        // Delicate northern polar aurora oval foreshadowing MochiTree's sanctuary sky
        float northBand = exp(-pow((vLocalPos.y - 0.83) * 14.0, 2.0));
        float auroraWave = sin(atan(vLocalPos.z, vLocalPos.x) * 4.0 + uTime * 0.65) * 0.5 + 0.5;
        vec3 polarAurora = mix(vec3(0.22, 0.92, 0.68), vec3(0.96, 0.84, 0.48), auroraWave) * northBand * (0.28 + 0.35 * nightMask);

        vec3 nightBase = albedo * vec3(0.07, 0.12, 0.23);
        vec3 dayBase = albedo * (0.20 + diffuse * 0.98) + specCol;
        vec3 col = mix(nightBase, dayBase, dayLight) + twilightCol + cityGlow + polarAurora;

        // Rayleigh blue atmospheric rim
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.85);
        vec3 atmoColor = mix(vec3(0.24, 0.58, 1.0), vec3(0.56, 0.86, 1.0), dayLight);
        col += atmoColor * fresnel * (0.48 + dayLight * 0.58);

        col = mix(col, vec3(0.62, 0.80, 0.98), uDiveGlow * 0.48);

        gl_FragColor = vec4(col, uOpacity);
      }
    `
  });

  const earthSurface = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_RADIUS, 72, 54),
    earthSurfaceMat
  );
  earthGroup.add(earthSurface);

  // 2. Drifting Soft Cloud Sphere
  const cloudUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: sunDir.clone() },
    uOpacity: { value: 1.0 }
  };

  const cloudSphere = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_RADIUS * 1.022, 60, 44),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: cloudUniforms,
      vertexShader: `
        varying vec3 vNormalW;
        varying vec3 vLocalPos;
        varying vec3 vViewDir;
        void main() {
          vLocalPos = normalize(position);
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform float uOpacity;
        varying vec3 vNormalW;
        varying vec3 vLocalPos;
        varying vec3 vViewDir;

        float hash31(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }

        float noise3(vec3 p) {
          vec3 i = floor(p);
          vec3 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash31(i), hash31(i + vec3(1,0,0)), f.x),
                mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
                mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
            f.z
          );
        }

        float fbm(vec3 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise3(p);
            p = p * 2.15 + vec3(2.1, -1.4, 0.9);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 p = vLocalPos;
          float drift = uTime * 0.025;
          float cRot = cos(drift);
          float sRot = sin(drift);
          p.xz = mat2(cRot, -sRot, sRot, cRot) * p.xz;

          float swirl = fbm(p * 2.6 + vec3(0.0, p.y * 1.4, 0.0));
          float cl = fbm(p * 3.8 + vec3(swirl * 1.25));
          float cloudAlpha = smoothstep(0.50, 0.78, cl) * 0.62;

          float ndl = dot(normalize(vNormalW), normalize(uSunDir));
          float day = smoothstep(-0.22, 0.34, ndl);
          float sunset = exp(-pow((ndl + 0.02) * 7.0, 2.0));
          vec3 cCol = mix(vec3(0.16, 0.26, 0.46), vec3(0.96, 0.98, 1.00), day) + vec3(0.95, 0.65, 0.48) * sunset * 0.22;

          float edge = pow(max(dot(normalize(vNormalW), normalize(vViewDir)), 0.0), 0.35);
          gl_FragColor = vec4(cCol, cloudAlpha * edge * uOpacity);
        }
      `
    })
  );
  earthGroup.add(cloudSphere);

  // 3. Feathered Outer Atmospheric Rayleigh Halo (BackSide — feathers smoothly to 0 at silhouette edge!)
  const haloUniforms = {
    uSunDir: { value: sunDir.clone() },
    uOpacity: { value: 1.0 }
  };

  const atmoHalo = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_RADIUS * 1.24, 56, 40),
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
          // On BackSide sphere, viewDot = 0 at outermost silhouette and increases inward toward Earth's limb
          float viewDot = clamp(dot(-normalize(vNormalW), normalize(vViewDir)), 0.0, 1.0);
          // Smooth bell peak near Earth's limb (~0.45) that feathers cleanly to 0.0 at the outer mesh boundary!
          float outerFeather = smoothstep(0.0, 0.44, viewDot);
          float innerGlow = pow(clamp(1.0 - max(viewDot - 0.32, 0.0) * 1.35, 0.0, 1.0), 2.4);
          float halo = outerFeather * innerGlow;
          float sunSide = 0.36 + 0.64 * smoothstep(-0.4, 0.6, dot(normalize(vNormalW), normalize(uSunDir)));
          vec3 col = mix(vec3(0.24, 0.56, 1.0), vec3(0.68, 0.90, 1.0), halo);
          gl_FragColor = vec4(col, halo * sunSide * 0.85 * uOpacity);
        }
      `
    })
  );
  earthGroup.add(atmoHalo);

  // 4. Gossamer Starlight Sanctuary Glow (Poetic soft light blooms instead of hard GPS rings)
  const beaconLocalDir = new THREE.Vector3(0.04, 0.24, 0.970).normalize();
  const beaconAnchor = new THREE.Group();
  beaconAnchor.position.copy(beaconLocalDir).multiplyScalar(EARTH_RADIUS * 1.032);
  beaconAnchor.lookAt(beaconLocalDir.clone().multiplyScalar(EARTH_RADIUS * 2.2));
  earthGroup.add(beaconAnchor);

  const sanctuaryHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.jadeGlowTex,
    color: 0x9ef5dc,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  sanctuaryHalo.scale.set(1.15, 1.15, 1);
  beaconAnchor.add(sanctuaryHalo);

  const sanctuaryCore = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.warmGlowTex,
    color: 0xfff4cf,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  sanctuaryCore.scale.set(0.56, 0.56, 1);
  beaconAnchor.add(sanctuaryCore);

  const sanctuaryPulse = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.warmGlowTex,
    color: 0xb6dcff,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  sanctuaryPulse.scale.set(0.85, 0.85, 1);
  beaconAnchor.add(sanctuaryPulse);

  function setVisible(vis) {
    earthGroup.visible = Boolean(vis);
  }

  /**
   * Updates the 3D Earth & decoupled atmospheric cloud-veil transition across rawT ∈ [0, 1].
   * - 0.00 -> 0.36: Serene orbital view of Earth rotating gently in 360° cosmos
   * - 0.36 -> 0.55: Curved approach toward the glowing starlight sanctuary (never clips sphere)
   * - 0.545 -> 0.585: 100%-opaque twilight cloud-mist plateau masks Earth -> Sanctuary handoff
   * - 0.585 -> 0.72: Mist parts cleanly as camera descends from aurora sky into MochiTree
   */
  function update(rawT, elapsed) {
    // Decoupled cloud mist plateau & cosmic sky blend (NEVER snaps to 0 on early return!)
    const veilIn = smoothstep(0.45, 0.545, rawT);
    const veilOut = 1.0 - smoothstep(0.585, 0.72, rawT);
    const diveVeil = clamp(veilIn * veilOut, 0, 1);
    const spaceDarkness = 1.0 - smoothstep(0.545, 0.72, rawT);

    // Earth finishes fading completely inside the 100%-opaque cloud plateau (before rawT = 0.565)
    const earthFade = 1.0 - smoothstep(0.47, 0.56, rawT);

    if (earthFade <= 0.002) {
      earthGroup.visible = false;
      return { earthOpacity: 0, diveVeil, spaceDarkness };
    }

    earthGroup.visible = true;
    earthSurfaceMat.depthWrite = earthFade > 0.99;

    surfaceUniforms.uTime.value = elapsed;
    cloudUniforms.uTime.value = elapsed;

    const diveAlign = smoothstep(0.22, 0.52, rawT);
    const rotY = lerp(-0.56, -0.04, diveAlign) + (1.0 - diveAlign) * elapsed * 0.036;
    earthGroup.rotation.y = rotY;
    earthGroup.rotation.x = lerp(0.16, 0.22, diveAlign);

    // Gentle optical magnification capped at 1.18 so radius (3.74) stays safely below dive camDist (4.65)
    const diveExpand = smoothstep(0.38, 0.56, rawT);
    earthGroup.scale.setScalar(1.0 + diveExpand * 0.18);

    surfaceUniforms.uOpacity.value = earthFade;
    surfaceUniforms.uDiveGlow.value = diveVeil;
    cloudUniforms.uOpacity.value = earthFade;
    haloUniforms.uOpacity.value = earthFade * (1.0 + diveVeil * 0.35);

    const pulse = (elapsed * 0.58) % 1.0;
    sanctuaryPulse.scale.setScalar(0.55 + pulse * 1.45);
    sanctuaryPulse.material.opacity = Math.sin(pulse * Math.PI) * 0.52 * earthFade;
    sanctuaryHalo.scale.setScalar(1.05 + Math.sin(elapsed * 2.2) * 0.16 + diveVeil * 0.65);
    sanctuaryHalo.material.opacity = (0.48 + diveVeil * 0.35) * earthFade;
    sanctuaryCore.scale.setScalar(0.54 + Math.sin(elapsed * 3.0) * 0.10 + diveVeil * 0.45);
    sanctuaryCore.material.opacity = Math.min(1, (0.90 + diveVeil * 0.25) * earthFade);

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
