/* global THREE */

/**
 * Dual-Scale Optical Bloom + Anamorphic Starlight Flare +
 * Real-Time Time-Warp Chromatic Aberration & Star-Tunnel Post-Processor
 */
export function createPostFX(renderer) {
  const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fsGeo = new THREE.PlaneGeometry(2, 2);
  const fsScene = new THREE.Scene();
  const fsQuad = new THREE.Mesh(fsGeo, null);
  fsScene.add(fsQuad);

  const rtOpts = {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat
  };

  const sceneRT = new THREE.WebGLRenderTarget(1, 1, { ...rtOpts, depthBuffer: true, stencilBuffer: false });
  sceneRT.texture.encoding = THREE.sRGBEncoding;
  const bloomHalfA = new THREE.WebGLRenderTarget(1, 1, rtOpts);
  const bloomHalfB = new THREE.WebGLRenderTarget(1, 1, rtOpts);
  const bloomQtrA = new THREE.WebGLRenderTarget(1, 1, rtOpts);
  const bloomQtrB = new THREE.WebGLRenderTarget(1, 1, rtOpts);

  const commonVert = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `;

  const threshMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tDiffuse: { value: null },
      uThreshold: { value: 0.88 }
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
        float peak = max(luma, maxCh * 0.94);
        float soft = smoothstep(uThreshold - 0.06, uThreshold + 0.10, peak);
        gl_FragColor = vec4(c * soft * soft, 1.0);
      }
    `
  });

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

  const compositeMat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tScene: { value: null },
      tBloomTight: { value: null },
      tBloomWide: { value: null },
      uBloomStrength: { value: 0.28 },
      uBloomEnabled: { value: 1.0 },
      uAnamorphic: { value: 0.11 },
      uLightMode: { value: 0.0 },
      uTimeWarp: { value: 0.0 },
      uDiveVeil: { value: 0.0 },
      uTime: { value: 0 },
      uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) }
    },
    vertexShader: commonVert,
    fragmentShader: `
      uniform sampler2D tScene;
      uniform sampler2D tBloomTight;
      uniform sampler2D tBloomWide;
      uniform float uBloomStrength;
      uniform float uBloomEnabled;
      uniform float uAnamorphic;
      uniform float uLightMode;
      uniform float uTimeWarp;
      uniform float uDiveVeil;
      uniform float uTime;
      uniform vec2 uTexel;
      varying vec2 vUv;

      float hash12(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      float pnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
          mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      // Cold-press archival watercolor paper fiber tooth (horizontal + vertical cotton weave + deckle grain)
      float watercolorPaper(vec2 fragCoord, float celStep) {
        vec2 p = fragCoord * 0.165 + vec2(celStep * 1.7, celStep * 0.9);
        float fiberH = pnoise(vec2(p.x * 0.36, p.y * 1.85));
        float fiberV = pnoise(vec2(p.x * 1.75, p.y * 0.42));
        float tooth = pnoise(p * 2.25);
        float deckle = pnoise(p * 0.55 + vec2(14.3, 7.9));
        return (fiberH * 0.30 + fiberV * 0.28 + tooth * 0.28 + deckle * 0.14) - 0.5;
      }

      float luma3(vec3 c) {
        return dot(c, vec3(0.2126, 0.7152, 0.0722));
      }

      vec3 acesFilm(vec3 x) {
        return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
      }

      void main() {
        vec2 centered = vUv - 0.5;
        float dist = length(centered);
        vec2 radDir = dist > 0.0001 ? centered / dist : vec2(0.0);

        // Subtle hand-painted cel-paper micro-wobble (6fps gentle analog film breath)
        float celTick = floor(uTime * 6.0);
        float paperGrain = watercolorPaper(gl_FragCoord.xy, celTick);

        float warpEffect = max(uTimeWarp, uDiveVeil * 0.42);
        float caShift = warpEffect * (0.0042 + dist * 0.010);
        vec2 uvR = clamp(vUv + radDir * caShift, 0.0, 1.0);
        vec2 uvB = clamp(vUv - radDir * caShift, 0.0, 1.0);

        vec3 centerSample;
        if (warpEffect > 0.005) {
          centerSample = vec3(
            texture2D(tScene, uvR).r,
            texture2D(tScene, vUv).g,
            texture2D(tScene, uvB).b
          );
          if (uBloomEnabled > 0.5) {
            vec3 radialTrail = (
              texture2D(tBloomWide, clamp(vUv - centered * 0.035 * warpEffect, 0.0, 1.0)).rgb +
              texture2D(tBloomWide, clamp(vUv - centered * 0.075 * warpEffect, 0.0, 1.0)).rgb * 0.65
            ) * (0.32 * warpEffect);
            centerSample += radialTrail;
          }
        } else {
          centerSample = texture2D(tScene, vUv).rgb;
        }

        // Studio Ghibli Gouache Brush-Dab Softening + Delicate Hand-Inked Cel Silhouette Accent
        vec2 brushStep = uTexel * 1.35;
        vec3 sTL = texture2D(tScene, clamp(vUv + vec2(-brushStep.x,  brushStep.y), 0.0, 1.0)).rgb;
        vec3 sTR = texture2D(tScene, clamp(vUv + vec2( brushStep.x,  brushStep.y), 0.0, 1.0)).rgb;
        vec3 sBL = texture2D(tScene, clamp(vUv + vec2(-brushStep.x, -brushStep.y), 0.0, 1.0)).rgb;
        vec3 sBR = texture2D(tScene, clamp(vUv + vec2( brushStep.x, -brushStep.y), 0.0, 1.0)).rgb;

        float lC = luma3(centerSample);
        float lTL = luma3(sTL);
        float lTR = luma3(sTR);
        float lBL = luma3(sBL);
        float lBR = luma3(sBR);

        float gx = (lTR + lBR) - (lTL + lBL);
        float gy = (lTL + lTR) - (lBL + lBR);
        float edgeMag = sqrt(gx * gx + gy * gy);

        // Edge-preserving painterly gouache blend: smooth digital ramps become creamy brushstrokes, while crisp stars & eyes stay sharp
        vec3 brushAvg = (centerSample * 2.0 + sTL + sTR + sBL + sBR) / 6.0;
        float painterlyMix = (1.0 - smoothstep(0.06, 0.24, edgeMag)) * 0.42 * (1.0 - uDiveVeil * 0.6);
        vec3 baseSrgb = mix(centerSample, brushAvg, painterlyMix);

        // Whisper-delicate warm indigo-sepia hand-inked contour ONLY on strong foreground subject edges
        float maxNeighborLuma = max(max(lTL, lTR), max(lBL, lBR));
        float inkMask = smoothstep(0.18, 0.46, edgeMag) * smoothstep(0.16, 0.42, maxNeighborLuma) * (1.0 - smoothstep(0.76, 0.96, lC));
        vec3 warmSepiaInk = vec3(0.075, 0.055, 0.125);
        baseSrgb = mix(baseSrgb, warmSepiaInk, inkMask * 0.26 * (1.0 - uDiveVeil));

        vec3 glow = vec3(0.0);
        if (uBloomEnabled > 0.5) {
          vec3 bTight = texture2D(tBloomTight, vUv).rgb;
          vec3 bWide = texture2D(tBloomWide, vUv).rgb;
          vec3 streak = (
            texture2D(tBloomWide, vUv + vec2(0.016, 0.0)).rgb +
            texture2D(tBloomWide, vUv - vec2(0.016, 0.0)).rgb +
            texture2D(tBloomWide, vUv + vec2(0.038, 0.0)).rgb * 0.45 +
            texture2D(tBloomWide, vUv - vec2(0.038, 0.0)).rgb * 0.45
          ) * 0.30;
          float effBloom = uBloomStrength + uTimeWarp * 0.24 + uDiveVeil * 0.36;
          // Warm 35mm anime film golden halation kiss on wide bloom
          vec3 warmHalation = bWide * vec3(1.12, 0.98, 0.84);
          glow = bTight * (0.48 * effBloom) + warmHalation * (0.58 * effBloom) + streak * ((uAnamorphic + uTimeWarp * 0.09) * effBloom);
        }

        // Warm 35mm Studio Ghibli film color grading (lift sterile blacks to Prussian-violet gouache indigo)
        vec3 warpTint = vec3(1.04, 0.99, 1.07);
        vec3 ghibliGrade = vec3(1.025, 1.008, 0.985);
        vec3 lin = pow(max(baseSrgb, vec3(0.0)), vec3(2.15)) * 0.95;
        vec3 linGlow = pow(max(glow, vec3(0.0)), vec3(1.75)) * 0.90;
        vec3 darkCol = pow(acesFilm((lin + linGlow) * ghibliGrade * mix(vec3(1.0), warpTint, uTimeWarp * 0.65)), vec3(1.0 / 2.2));

        // Lift deep digital shadow blacks gently into velvety hand-painted Prussian indigo
        float shadowFactor = 1.0 - smoothstep(0.0, 0.28, luma3(darkCol));
        darkCol += vec3(0.014, 0.018, 0.042) * shadowFactor * (1.0 - uDiveVeil * 0.7);

        vec3 lightCol = clamp(baseSrgb + glow * (0.14 + uTimeWarp * 0.14), 0.0, 1.0);
        vec3 col = mix(darkCol, lightCol, uLightMode);

        // Apply cold-press watercolor paper tooth (strongest in painterly midtones & highlights, velvety in night sky)
        float colLuma = luma3(col);
        float paperStrength = mix(0.026, 0.052, smoothstep(0.08, 0.65, colLuma)) * (1.0 - uDiveVeil * 0.55);
        vec3 paperTint = mix(vec3(0.96, 0.95, 1.02), vec3(1.04, 1.01, 0.94), smoothstep(0.18, 0.72, colLuma));
        col = col * (1.0 + paperGrain * paperStrength * 1.45) + paperTint * (paperGrain * paperStrength * 0.35);

        // Gentle warm storybook watercolor deckle vignette around corners
        float storyVig = smoothstep(0.54, 1.08, dist);
        col = mix(col, col * vec3(0.76, 0.78, 0.88) + vec3(0.012, 0.014, 0.032), storyVig * 0.24);

        // Dreamy layered midnight-aurora cloud mist during Earth -> Sanctuary descent
        if (uDiveVeil > 0.002) {
          float veilRadial = 1.0 - smoothstep(0.0, 1.05, dist);
          float cloudWisp = sin(vUv.x * 8.0 + uTime * 0.65) * cos(vUv.y * 6.5 - uTime * 0.45) * 0.5 + 0.5;
          vec3 darkCloud = mix(vec3(0.025, 0.055, 0.135), vec3(0.18, 0.42, 0.62), clamp(veilRadial * 0.65 + cloudWisp * 0.20, 0.0, 1.0));
          darkCloud += vec3(0.28, 0.58, 0.72) * pow(veilRadial, 2.4) * 0.45;
          vec3 lightCloud = mix(vec3(0.86, 0.91, 0.98), vec3(0.97, 0.98, 1.00), clamp(veilRadial * 0.75 + cloudWisp * 0.15, 0.0, 1.0));
          vec3 cloudMist = mix(darkCloud, lightCloud, uLightMode);
          float veilAlpha = clamp(pow(uDiveVeil, 0.85) * (1.0 + veilRadial * 0.14), 0.0, 1.0);
          col = mix(col, cloudMist, veilAlpha);
        }

        float dither = (hash12(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.0035;
        gl_FragColor = vec4(clamp(col + dither, 0.0, 1.0), 1.0);
      }
    `
  });

  function resize(w, h, dpr) {
    const rw = Math.max(2, Math.round(w * dpr));
    const rh = Math.max(2, Math.round(h * dpr));
    sceneRT.setSize(rw, rh);
    compositeMat.uniforms.uTexel.value.set(1 / rw, 1 / rh);
    bloomHalfA.setSize(Math.max(2, rw >> 1), Math.max(2, rh >> 1));
    bloomHalfB.setSize(Math.max(2, rw >> 1), Math.max(2, rh >> 1));
    bloomQtrA.setSize(Math.max(2, rw >> 2), Math.max(2, rh >> 2));
    bloomQtrB.setSize(Math.max(2, rw >> 2), Math.max(2, rh >> 2));
  }

  function render(sc, cam, elapsed, strength = 0.56, enabled = true, lightMode = 0.0, timeWarp = 0.0, diveVeil = 0.0) {
    const needsPostFX = enabled || timeWarp > 0.002 || diveVeil > 0.002;
    if (!needsPostFX) {
      renderer.setRenderTarget(null);
      renderer.render(sc, cam);
      return;
    }

    renderer.setRenderTarget(sceneRT);
    renderer.render(sc, cam);

    if (enabled) {
      threshMat.uniforms.tDiffuse.value = sceneRT.texture;
      fsQuad.material = threshMat;
      renderer.setRenderTarget(bloomHalfA);
      renderer.render(fsScene, fsCam);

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

    compositeMat.uniforms.tScene.value = sceneRT.texture;
    compositeMat.uniforms.tBloomTight.value = bloomHalfA.texture;
    compositeMat.uniforms.tBloomWide.value = bloomQtrA.texture;
    compositeMat.uniforms.uBloomStrength.value = enabled ? strength : 0.0;
    compositeMat.uniforms.uBloomEnabled.value = enabled ? 1.0 : 0.0;
    compositeMat.uniforms.uLightMode.value = lightMode;
    compositeMat.uniforms.uTimeWarp.value = timeWarp;
    compositeMat.uniforms.uDiveVeil.value = diveVeil;
    compositeMat.uniforms.uTime.value = elapsed;
    fsQuad.material = compositeMat;
    renderer.setRenderTarget(null);
    renderer.render(fsScene, fsCam);
  }

  return { resize, render };
}
