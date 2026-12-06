/* global THREE */

/**
 * MochiTree Cinema Post-Processor:
 *  - Screen-Space Snow Globe Glass Refraction Pass (Zero-Artifact Overlay)
 *  - High-Threshold Selective Optical Bloom (Only Stars, Lantern Cores & Plucked Nailongs Glow)
 *  - Depth-Buffer + Tilt-Shift Miniature Bokeh Depth-of-Field (12-Tap Golden-Angle Vogel Disk)
 *  - Water-Crossing Mirror Flip Veil & Earth-Dive Cloud Veil
 *  - Deep Blue-Hour Filmic Grading + Subtle Archival Paper Grain
 */
export function createPostFX(renderer) {
  const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fsGeo = new THREE.PlaneGeometry(2, 2);
  const fsScene = new THREE.Scene();
  const fsQuad = new THREE.Mesh(fsGeo, null);
  fsScene.add(fsQuad);

  const supportsDepthTex = Boolean(
    renderer.capabilities.isWebGL2 || renderer.extensions.get('WEBGL_depth_texture')
  );

  const rtOpts = {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat
  };

  const sceneRT = new THREE.WebGLRenderTarget(1, 1, {
    ...rtOpts,
    depthBuffer: true,
    stencilBuffer: false
  });
  sceneRT.texture.encoding = THREE.sRGBEncoding;

  if (supportsDepthTex) {
    const depthTex = new THREE.DepthTexture();
    depthTex.type = renderer.capabilities.isWebGL2 ? THREE.UnsignedIntType : THREE.UnsignedShortType;
    depthTex.minFilter = THREE.NearestFilter;
    depthTex.magFilter = THREE.NearestFilter;
    sceneRT.depthTexture = depthTex;
  }

  const refractRT = new THREE.WebGLRenderTarget(1, 1, rtOpts);
  refractRT.texture.encoding = THREE.sRGBEncoding;

  const dofRT = new THREE.WebGLRenderTarget(1, 1, rtOpts);
  const bloomHalfA = new THREE.WebGLRenderTarget(1, 1, rtOpts);
  const bloomHalfB = new THREE.WebGLRenderTarget(1, 1, rtOpts);
  const bloomQtrA = new THREE.WebGLRenderTarget(1, 1, rtOpts);
  const bloomQtrB = new THREE.WebGLRenderTarget(1, 1, rtOpts);
  const godRayRT = new THREE.WebGLRenderTarget(1, 1, rtOpts);

  const commonVert = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  // Simple blit copy for Screen-Space Snow Globe Glass Refraction
  const copyMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tDiffuse: { value: null }
    },
    vertexShader: commonVert,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      varying vec2 vUv;
      void main() {
        gl_FragColor = texture2D(tDiffuse, vUv);
      }
    `
  });

  // High-Threshold Selective Bloom (only true light sources bloom)
  const threshMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tDiffuse: { value: null },
      uThreshold: { value: 0.90 }
    },
    vertexShader: commonVert,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float uThreshold;
      varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float maxCh = max(c.r, max(c.g, c.b));
        float peak = mix(luma, maxCh, 0.55);
        float soft = smoothstep(uThreshold - 0.06, uThreshold + 0.09, peak);
        gl_FragColor = vec4(c * soft * soft, 1.0);
      }
    `
  });

  // Separable Gaussian Blur for Bloom
  const blurMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tDiffuse: { value: null },
      uDir: { value: new THREE.Vector2(1, 0) },
      uTexel: { value: new THREE.Vector2(1 / 512, 1 / 512) }
    },
    vertexShader: commonVert,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform vec2 uDir;
      uniform vec2 uTexel;
      varying vec2 vUv;
      void main() {
        vec2 stepUv = uDir * uTexel;
        vec3 sum = texture2D(tDiffuse, vUv).rgb * 0.227027;
        sum += texture2D(tDiffuse, vUv + stepUv * 1.384615).rgb * 0.316216;
        sum += texture2D(tDiffuse, vUv - stepUv * 1.384615).rgb * 0.316216;
        sum += texture2D(tDiffuse, vUv + stepUv * 3.230769).rgb * 0.070270;
        sum += texture2D(tDiffuse, vUv - stepUv * 3.230769).rgb * 0.070270;
        gl_FragColor = vec4(sum, 1.0);
      }
    `
  });

  // Star-Centered Volumetric Tyndall Light Shafts (16-Tap Radial Scattering + Volumetric Cone!)
  const godRayMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tDiffuse: { value: null },
      uStarUv: { value: new THREE.Vector2(0.5, 0.74) },
      uAspect: { value: 1.777 },
      uTime: { value: 0 },
      uStrength: { value: 0.52 }
    },
    vertexShader: commonVert,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform vec2 uStarUv;
      uniform float uAspect;
      uniform float uTime;
      uniform float uStrength;
      varying vec2 vUv;

      void main() {
        vec2 delta = vUv - uStarUv;
        vec2 aspDelta = vec2(delta.x * uAspect, delta.y);
        float radDist = length(aspDelta);
        float coneEnvelope = exp(-radDist * 1.55);

        // Animated multi-frequency crepuscular ray ribs pouring diagonally down from the Bethlehem Star
        float ang = atan(aspDelta.y, aspDelta.x);
        float ribA = pow(sin(ang * 7.0 + uTime * 0.14) * 0.5 + 0.5, 2.2);
        float ribB = pow(sin(ang * 13.0 - uTime * 0.11 + 1.2) * 0.5 + 0.5, 2.6);
        float rayRibs = 0.45 + 0.35 * ribA + 0.28 * ribB;

        // 16-tap radial scatter from the bright-pass buffer (star + lit tree lamps)
        vec2 stepUv = delta * (0.82 / 16.0);
        vec2 sampleUv = vUv;
        vec3 accum = vec3(0.0);
        float decay = 1.0;

        for (int i = 0; i < 16; i++) {
          sampleUv -= stepUv;
          vec2 clamped = clamp(sampleUv, 0.002, 0.998);
          vec3 s = texture2D(tDiffuse, clamped).rgb;
          accum += s * decay;
          decay *= 0.905;
        }
        vec3 scatterRays = (accum * 0.145) * coneEnvelope * rayRibs;

        // Direct volumetric Tyndall light-cone pouring downward from the star through the snow globe
        float belowStar = smoothstep(0.08, -0.06, delta.y);
        float coneAngle = abs(aspDelta.x) / max(0.045, -delta.y + 0.08);
        float coneProfile = exp(-pow(coneAngle * 1.25, 2.0));
        float distFade = smoothstep(0.56, 0.04, radDist) * smoothstep(0.0, 0.035, radDist);
        float directShafts = belowStar * coneProfile * distFade * (0.28 + 0.72 * (ribA * 0.65 + ribB * 0.35));

        vec3 warmShaftTint = vec3(1.12, 0.94, 0.68);
        vec3 rayCol = (scatterRays + warmShaftTint * directShafts * 0.24) * warmShaftTint * uStrength;
        gl_FragColor = vec4(clamp(rayCol, 0.0, 0.75), 1.0);
      }
    `
  });

  // 8-Tap Golden-Angle Vogel Disk Bokeh Gather:
  // Skipped at rest for razor-sharp snow globe; activates smoothly when a Nailong is plucked!
  const dofMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tDiffuse: { value: null },
      tDepth: { value: null },
      uHasDepth: { value: supportsDepthTex ? 1.0 : 0.0 },
      uTexel: { value: new THREE.Vector2(1 / 640, 1 / 360) },
      uCameraNear: { value: 0.1 },
      uCameraFar: { value: 140.0 },
      uFocusDist: { value: 18.6 },
      uRackFocus: { value: 0.0 },
      uDofStrength: { value: 0.45 }
    },
    vertexShader: commonVert,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform sampler2D tDepth;
      uniform float uHasDepth;
      uniform vec2 uTexel;
      uniform float uCameraNear;
      uniform float uCameraFar;
      uniform float uFocusDist;
      uniform float uRackFocus;
      uniform float uDofStrength;
      varying vec2 vUv;

      float linearizeDepth(float z) {
        float ndc = z * 2.0 - 1.0;
        return (2.0 * uCameraNear * uCameraFar) / max(0.0001, (uCameraFar + uCameraNear - ndc * (uCameraFar - uCameraNear)));
      }

      float computeCoC(vec2 uv) {
        if (uHasDepth < 0.5) {
          float r = length(uv - vec2(0.5, 0.5));
          return clamp(smoothstep(0.24, 0.64, r) * uRackFocus * 0.48 * uDofStrength, 0.0, 0.75);
        }
        float rawZ = texture2D(tDepth, uv).r;
        float viewDist = linearizeDepth(rawZ);
        float distDiff = abs(viewDist - uFocusDist);
        float innerSharp = mix(7.5, 1.05, uRackFocus);
        float outerBlur  = mix(24.0, 6.2, uRackFocus);
        float depthCoc = smoothstep(innerSharp, outerBlur, distDiff);
        float effStrength = mix(0.20, 0.88, uRackFocus) * uDofStrength;
        return clamp(depthCoc * effStrength, 0.0, 0.90);
      }

      void main() {
        float coc = computeCoC(vUv);
        vec3 base = texture2D(tDiffuse, vUv).rgb;
        if (coc < 0.015) {
          gl_FragColor = vec4(base, 0.0);
          return;
        }

        vec2 aspectFix = vec2(uTexel.x, uTexel.y);
        float maxRadius = mix(1.0, 3.6, coc);
        vec3 acc = base * 0.85;
        float wSum = 0.85;

        for (int i = 0; i < 8; i++) {
          float fi = float(i) + 0.5;
          float rn = sqrt(fi / 8.0);
          float r = rn * maxRadius;
          float theta = fi * 2.39996323;
          vec2 offset = vec2(cos(theta), sin(theta)) * r * aspectFix;
          vec2 suv = clamp(vUv + offset, 0.002, 0.998);
          vec3 s = texture2D(tDiffuse, suv).rgb;
          float luma = dot(s, vec3(0.2126, 0.7152, 0.0722));
          float gauss = exp(-rn * rn * 1.35);
          float w = gauss * (1.0 + smoothstep(0.55, 0.98, luma) * 1.45);
          acc += s * w;
          wSum += w;
        }

        vec3 bokehCol = acc / max(wSum, 0.001);
        gl_FragColor = vec4(bokehCol, coc);
      }
    `
  });

  // Final Filmic Composite
  const compositeMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tScene: { value: null },
      tDof: { value: null },
      tBloomTight: { value: null },
      tBloomWide: { value: null },
      tGodRays: { value: null },
      uBloomStrength: { value: 0.24 },
      uBloomEnabled: { value: 1.0 },
      uGodRayEnabled: { value: 1.0 },
      uAnamorphic: { value: 0.07 },
      uDofAmount: { value: 1.0 },
      uTimeWarp: { value: 0.0 },
      uDiveVeil: { value: 0.0 },
      uWaterCross: { value: 0.0 },
      uChordWarmth: { value: 0.65 },
      uSeasonBlend: { value: 0.0 },
      uTime: { value: 0 },
      uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) }
    },
    vertexShader: commonVert,
    fragmentShader: `
      uniform sampler2D tScene;
      uniform sampler2D tDof;
      uniform sampler2D tBloomTight;
      uniform sampler2D tBloomWide;
      uniform sampler2D tGodRays;
      uniform float uBloomStrength;
      uniform float uBloomEnabled;
      uniform float uGodRayEnabled;
      uniform float uAnamorphic;
      uniform float uDofAmount;
      uniform float uTimeWarp;
      uniform float uDiveVeil;
      uniform float uWaterCross;
      uniform float uChordWarmth;
      uniform float uSeasonBlend;
      uniform float uTime;
      uniform vec2 uTexel;
      varying vec2 vUv;

      float hash12(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      float luma3(vec3 c) {
        return dot(c, vec3(0.2126, 0.7152, 0.0722));
      }

      vec3 acesFilm(vec3 x) {
        return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
      }

      void main() {
        vec2 uv = vUv;
        vec2 centered = uv - 0.5;
        float dist = length(centered);
        vec2 radDir = dist > 0.0001 ? centered / dist : vec2(0.0);

        // Shimmering liquid ripple distortion during the lake-crossing flip
        if (uWaterCross > 0.004) {
          float ripple = sin(uv.y * 28.0 + uTime * 9.0) * 0.012 + cos(uv.x * 22.0 - uTime * 7.5) * 0.009;
          uv = clamp(uv + vec2(ripple, ripple * 0.7) * uWaterCross, 0.002, 0.998);
        }

        // Apply chromatic shift ONLY during active water-crossing / cloud-dive
        float warpEffect = max(uWaterCross * 0.85, max(uDiveVeil * 0.35, uTimeWarp * 0.14));
        float caShift = warpEffect * (0.0018 + dist * 0.0045);

        vec3 sharpSample;
        if (warpEffect > 0.005) {
          sharpSample = vec3(
            texture2D(tScene, clamp(uv + radDir * caShift, 0.0, 1.0)).r,
            texture2D(tScene, uv).g,
            texture2D(tScene, clamp(uv - radDir * caShift, 0.0, 1.0)).b
          );
        } else {
          sharpSample = texture2D(tScene, uv).rgb;
        }

        // Blend rack-focus Depth-of-Field bokeh smoothly using computed CoC
        vec4 dofSample = texture2D(tDof, uv);
        float dofMix = clamp(dofSample.a * uDofAmount, 0.0, 0.90);
        vec3 baseSrgb = mix(sharpSample, dofSample.rgb, dofMix);

        // Selective high-threshold warm halation bloom + volumetric star Tyndall god rays
        vec3 glow = vec3(0.0);
        if (uBloomEnabled > 0.5) {
          vec3 bTight = texture2D(tBloomTight, uv).rgb;
          vec3 bWide = texture2D(tBloomWide, uv).rgb;
          vec3 streak = (
            texture2D(tBloomWide, uv + vec2(0.015, 0.0)).rgb +
            texture2D(tBloomWide, uv - vec2(0.015, 0.0)).rgb
          ) * 0.22;
          float effBloom = uBloomStrength + uTimeWarp * 0.15 + uDiveVeil * 0.20;
          vec3 warmHalation = bWide * vec3(1.12, 0.98, 0.82);
          glow = bTight * (0.48 * effBloom) + warmHalation * (0.52 * effBloom) + streak * (uAnamorphic * effBloom);
        }
        if (uGodRayEnabled > 0.5) {
          vec3 tyndall = texture2D(tGodRays, uv).rgb;
          glow += tyndall * (1.0 - uDiveVeil * 0.85);
        }

        // Cohesive Indigo + Warm Gold filmic grading
        vec3 coolGrade = vec3(0.96, 0.99, 1.05);
        vec3 warmGrade = vec3(1.04, 1.00, 0.94);
        vec3 chordGrade = mix(coolGrade, warmGrade, clamp(uChordWarmth, 0.0, 1.0));
        vec3 summerGrade = vec3(1.03, 1.00, 0.99);
        vec3 filmGrade = mix(chordGrade, summerGrade, uSeasonBlend * 0.42);

        vec3 lin = pow(max(baseSrgb, vec3(0.0)), vec3(2.16)) * 0.96;
        vec3 linGlow = pow(max(glow, vec3(0.0)), vec3(1.85)) * 0.92;
        vec3 col = pow(acesFilm((lin + linGlow) * filmGrade), vec3(1.0 / 2.2));

        // Preserve rich midnight Prussian-indigo darks
        float lum = luma3(col);
        float shadowDeep = 1.0 - smoothstep(0.0, 0.24, lum);
        vec3 indigoLift = vec3(0.008, 0.014, 0.036);
        col += indigoLift * shadowDeep * (1.0 - uDiveVeil * 0.7);

        // Soft optical vignette drawing focus inward to the Snow Globe
        float vig = smoothstep(0.52, 1.14, dist);
        col = mix(col, col * vec3(0.68, 0.74, 0.86), vig * 0.30);

        // Water-surface crossing shimmer veil ("go back in time" mirror plunge)
        if (uWaterCross > 0.004) {
          vec3 waterVeilCol = mix(vec3(0.08, 0.22, 0.42), vec3(0.75, 0.88, 1.0), 0.35 + 0.35 * sin(uv.y * 12.0 + uTime * 6.0));
          col = mix(col, waterVeilCol, uWaterCross * 0.54);
        }

        // Nocturnal cloud dive veil during Earth -> Snow Globe descent
        if (uDiveVeil > 0.002) {
          float veilRadial = 1.0 - smoothstep(0.0, 1.05, dist);
          float cloudWisp = sin(vUv.x * 7.5 + uTime * 0.65) * cos(vUv.y * 6.0 - uTime * 0.45) * 0.5 + 0.5;
          vec3 cloudMist = mix(vec3(0.020, 0.045, 0.115), vec3(0.14, 0.28, 0.46), clamp(veilRadial * 0.60 + cloudWisp * 0.22, 0.0, 1.0));
          cloudMist += vec3(0.95, 0.82, 0.52) * pow(veilRadial, 3.2) * 0.32;
          float veilAlpha = clamp(pow(uDiveVeil, 0.85), 0.0, 1.0);
          col = mix(col, cloudMist, veilAlpha);
        }

        // Whisper-fine analog film grain (prevents dark sky banding)
        float grain = (hash12(gl_FragCoord.xy + fract(uTime * 12.0)) - 0.5) * 0.011;
        gl_FragColor = vec4(clamp(col + grain, 0.0, 1.0), 1.0);
      }
    `
  });

  let curW = 1;
  let curH = 1;

  function resize(w, h, dpr) {
    const rw = Math.max(2, Math.round(w * dpr));
    const rh = Math.max(2, Math.round(h * dpr));
    curW = rw;
    curH = rh;
    sceneRT.setSize(rw, rh);
    refractRT.setSize(Math.max(2, rw >> 1), Math.max(2, rh >> 1));
    dofRT.setSize(Math.max(2, rw >> 1), Math.max(2, rh >> 1));
    dofMat.uniforms.uTexel.value.set(1 / Math.max(2, rw >> 1), 1 / Math.max(2, rh >> 1));
    compositeMat.uniforms.uTexel.value.set(1 / rw, 1 / rh);
    bloomHalfA.setSize(Math.max(2, rw >> 1), Math.max(2, rh >> 1));
    bloomHalfB.setSize(Math.max(2, rw >> 1), Math.max(2, rh >> 1));
    bloomQtrA.setSize(Math.max(2, rw >> 2), Math.max(2, rh >> 2));
    bloomQtrB.setSize(Math.max(2, rw >> 2), Math.max(2, rh >> 2));
    godRayRT.setSize(Math.max(2, rw >> 2), Math.max(2, rh >> 2));
    godRayMat.uniforms.uAspect.value = rw / Math.max(1, rh);
  }

  function render(
    sc,
    cam,
    elapsed,
    strength = 0.24,
    enabled = true,
    {
      timeWarp = 0.0,
      diveVeil = 0.0,
      waterCross = 0.0,
      focusDist = 18.6,
      rackFocus = 0.0,
      dofStrength = 1.0,
      chordWarmth = 0.65,
      seasonBlend = 0.0,
      starScreenUv = null,
      godRayStrength = 0.0,
      glassScene = null,
      glassUniforms = null
    } = {}
  ) {
    // 1. Render main 3D scene (excluding the glass snow globe overlay) into sceneRT (+ DepthTexture)
    renderer.setRenderTarget(sceneRT);
    renderer.clear(true, true, true);
    renderer.render(sc, cam);

    // 1b. True Screen-Space Snow Globe Glass Refraction Pass
    if (glassScene && glassScene.visible && glassUniforms) {
      copyMat.uniforms.tDiffuse.value = sceneRT.texture;
      fsQuad.material = copyMat;
      renderer.setRenderTarget(refractRT);
      renderer.render(fsScene, fsCam);

      glassUniforms.tScene.value = refractRT.texture;
      glassUniforms.uResolution.value.set(curW, curH);

      renderer.setRenderTarget(sceneRT);
      const prevAutoClear = renderer.autoClear;
      renderer.autoClear = false;
      renderer.render(glassScene, cam);
      renderer.autoClear = prevAutoClear;
    }

    // 2. Dynamic Rack-Focus Depth-of-Field Pass (Skipped at rest for razor-sharp whole tree!)
    const runDof = dofStrength > 0.01 && rackFocus > 0.015;
    if (runDof) {
      dofMat.uniforms.tDiffuse.value = sceneRT.texture;
      dofMat.uniforms.tDepth.value = supportsDepthTex ? sceneRT.depthTexture : null;
      dofMat.uniforms.uCameraNear.value = cam.near;
      dofMat.uniforms.uCameraFar.value = cam.far;
      dofMat.uniforms.uFocusDist.value = focusDist;
      dofMat.uniforms.uRackFocus.value = rackFocus;
      dofMat.uniforms.uDofStrength.value = dofStrength;
      fsQuad.material = dofMat;
      renderer.setRenderTarget(dofRT);
      renderer.render(fsScene, fsCam);
    }

    // 3. High-Threshold Selective Optical Bloom + Star-Centered Volumetric Tyndall Shafts
    const runGodRays = Boolean(enabled && starScreenUv && godRayStrength > 0.01);
    if (enabled) {
      threshMat.uniforms.tDiffuse.value = sceneRT.texture;
      fsQuad.material = threshMat;
      renderer.setRenderTarget(bloomHalfA);
      renderer.render(fsScene, fsCam);

      if (runGodRays) {
        godRayMat.uniforms.tDiffuse.value = bloomHalfA.texture;
        godRayMat.uniforms.uStarUv.value.set(starScreenUv.x, starScreenUv.y);
        godRayMat.uniforms.uTime.value = elapsed;
        godRayMat.uniforms.uStrength.value = godRayStrength;
        fsQuad.material = godRayMat;
        renderer.setRenderTarget(godRayRT);
        renderer.render(fsScene, fsCam);
      }

      fsQuad.material = blurMat;
      blurMat.uniforms.uTexel.value.set(1.25 / bloomHalfA.width, 1.25 / bloomHalfA.height);
      blurMat.uniforms.tDiffuse.value = bloomHalfA.texture;
      blurMat.uniforms.uDir.value.set(1, 0);
      renderer.setRenderTarget(bloomHalfB);
      renderer.render(fsScene, fsCam);

      blurMat.uniforms.tDiffuse.value = bloomHalfB.texture;
      blurMat.uniforms.uDir.value.set(0, 1);
      renderer.setRenderTarget(bloomHalfA);
      renderer.render(fsScene, fsCam);

      blurMat.uniforms.uTexel.value.set(1.85 / bloomQtrA.width, 1.85 / bloomQtrA.height);
      blurMat.uniforms.tDiffuse.value = bloomHalfA.texture;
      blurMat.uniforms.uDir.value.set(1.4, 0);
      renderer.setRenderTarget(bloomQtrB);
      renderer.render(fsScene, fsCam);

      blurMat.uniforms.tDiffuse.value = bloomQtrB.texture;
      blurMat.uniforms.uDir.value.set(0, 1.2);
      renderer.setRenderTarget(bloomQtrA);
      renderer.render(fsScene, fsCam);
    }

    // 4. Final Filmic Composite
    compositeMat.uniforms.tScene.value = sceneRT.texture;
    compositeMat.uniforms.tDof.value = dofRT.texture;
    compositeMat.uniforms.tBloomTight.value = bloomHalfA.texture;
    compositeMat.uniforms.tBloomWide.value = bloomQtrA.texture;
    compositeMat.uniforms.tGodRays.value = godRayRT.texture;
    compositeMat.uniforms.uBloomStrength.value = enabled ? strength : 0.0;
    compositeMat.uniforms.uBloomEnabled.value = enabled ? 1.0 : 0.0;
    compositeMat.uniforms.uGodRayEnabled.value = runGodRays ? 1.0 : 0.0;
    compositeMat.uniforms.uDofAmount.value = runDof ? dofStrength : 0.0;
    compositeMat.uniforms.uTimeWarp.value = timeWarp;
    compositeMat.uniforms.uDiveVeil.value = diveVeil;
    compositeMat.uniforms.uWaterCross.value = waterCross;
    compositeMat.uniforms.uChordWarmth.value = chordWarmth;
    compositeMat.uniforms.uSeasonBlend.value = seasonBlend;
    compositeMat.uniforms.uTime.value = elapsed;

    fsQuad.material = compositeMat;
    renderer.setRenderTarget(null);
    renderer.render(fsScene, fsCam);
  }

  return { resize, render, supportsDepthTex };
}
