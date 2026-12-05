/* global THREE */
import { clamp, pulseAura } from '../utils.js';
import { HAUTE_PALETTES } from '../config.js';

export function createEffectsSystem({ scene, state, textures, sound, triggerIceRipple, spawnShootingStar }) {
  const { warmGlowTex, jadeGlowTex } = textures;

  const emberBursts = [];
  const activeFireworks = [];
  const activeRockets = [];
  const FW_SPARKS = 160;

  const fwUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
  };

  function spawnStardustBurst(worldPos, count = 18, useJade = false) {
    for (let i = 0; i < count; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: useJade ? jadeGlowTex : warmGlowTex,
        color: useJade ? 0x65c47b : 0xf8ce46,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      sp.position.copy(worldPos);
      const s = 0.16 + Math.random() * 0.20;
      sp.scale.set(s, s, 1);
      scene.add(sp);

      const a = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 2.1;
      emberBursts.push({
        sprite: sp,
        vx: Math.cos(a) * spd,
        vy: (Math.random() - 0.2) * 2.6 + 1.0,
        vz: Math.sin(a) * spd,
        age: 0,
        life: 0.62 + Math.random() * 0.42
      });
    }
  }

  function explodeFireworkAt(origin, customColorA = null, customColorB = null) {
    const pal = HAUTE_PALETTES[state.auroraIdx] || HAUTE_PALETTES[0];
    const colA = customColorA || new THREE.Color(pal.auroraA);
    const colB = customColorB || new THREE.Color(pal.auroraB);
    const colC = new THREE.Color(pal.auroraC);

    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(FW_SPARKS * 3);
    const vel = new Float32Array(FW_SPARKS * 3);
    const col = new Float32Array(FW_SPARKS * 3);
    const size = new Float32Array(FW_SPARKS);
    const seed = new Float32Array(FW_SPARKS);

    const isRing = Math.random() < 0.35;
    for (let i = 0; i < FW_SPARKS; i++) {
      pos[i * 3] = origin.x;
      pos[i * 3 + 1] = origin.y;
      pos[i * 3 + 2] = origin.z;

      let vx, vy, vz;
      const innerShell = i < 48;
      if (isRing && !innerShell) {
        const ang = (i / (FW_SPARKS - 48)) * Math.PI * 2;
        const spd = 3.8 + Math.random() * 1.1;
        vx = Math.cos(ang) * spd;
        vy = (Math.random() - 0.5) * 0.85;
        vz = Math.sin(ang) * spd;
      } else {
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        const spd = innerShell ? (1.4 + Math.random() * 1.2) : (3.1 + Math.random() * 2.4);
        vx = Math.sin(phi) * Math.cos(theta) * spd;
        vy = Math.cos(phi) * spd;
        vz = Math.sin(phi) * Math.sin(theta) * spd;
      }
      vel[i * 3] = vx;
      vel[i * 3 + 1] = vy;
      vel[i * 3 + 2] = vz;

      const pickCol = innerShell ? colC : (i % 2 === 0 ? colA : colB);
      col[i * 3] = pickCol.r;
      col[i * 3 + 1] = pickCol.g;
      col[i * 3 + 2] = pickCol.b;
      size[i] = innerShell ? (11 + Math.random() * 9) : (14 + Math.random() * 13);
      seed[i] = Math.random() * 50;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));

    const isLightFw = state.lightModeBlend > 0.5;
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: isLightFw ? THREE.NormalBlending : THREE.AdditiveBlending,
      uniforms: {
        uTime: fwUniforms.uTime,
        uPixelRatio: fwUniforms.uPixelRatio,
        uAlpha: { value: 1.0 },
        uLightMode: { value: isLightFw ? 1.0 : 0.0 }
      },
      vertexShader: `
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uAlpha;
        uniform float uLightMode;
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aSeed;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float strobe = 0.55 + 0.45 * sin(uTime * 18.0 + aSeed * 9.0);
          vec3 darkC = mix(aColor, vec3(1.0), strobe * 0.35);
          vec3 lightC = pow(max(aColor, vec3(0.02)), vec3(1.3)) * 0.85;
          vColor = mix(darkC, lightC, uLightMode);
          vAlpha = uAlpha * strobe;
          gl_PointSize = aSize * uPixelRatio * (1.0 / max(1.5, -mv.z)) * (0.65 + 0.45 * uAlpha);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv) * 2.0;
          if (d > 1.0) discard;
          float core = exp(-d * d * 4.5);
          float star = (exp(-abs(uv.x) * 22.0) * exp(-abs(uv.y) * 5.0) + exp(-abs(uv.y) * 22.0) * exp(-abs(uv.x) * 5.0)) * 0.55;
          gl_FragColor = vec4(vColor * 1.18, clamp((core + star) * vAlpha, 0.0, 1.0));
        }
      `
    });

    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    scene.add(pts);

    const flash = new THREE.Sprite(new THREE.SpriteMaterial({
      map: warmGlowTex,
      color: colA,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    flash.position.copy(origin);
    flash.scale.set(3.2, 3.2, 1);
    scene.add(flash);

    activeFireworks.push({ pts, geo, mat, vel, flash, age: 0, life: 2.15 });
    state.auroraBoost = Math.min(1.25, state.auroraBoost + 0.45);
    triggerIceRipple(clamp(origin.x * 0.45, -7, 7), clamp(origin.z * 0.45, -7, 7));
    sound.playFoley('firework', 0.6, clamp(origin.x / 8, -0.8, 0.8));
  }

  function launchFirework(targetX = null, targetY = null, targetZ = null) {
    sound.unlockAndEnable();
    const tx = targetX !== null ? targetX : (Math.random() - 0.5) * 11.5;
    const ty = targetY !== null ? targetY : (6.8 + Math.random() * 3.8);
    const tz = targetZ !== null ? targetZ : (-3.5 - Math.random() * 5.5);
    const start = new THREE.Vector3(tx * 0.55, 0.2, tz);
    const head = new THREE.Sprite(new THREE.SpriteMaterial({
      map: warmGlowTex,
      color: 0xfff4c2,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    head.scale.set(0.62, 0.62, 1);
    head.position.copy(start);
    scene.add(head);

    activeRockets.push({
      head,
      start,
      target: new THREE.Vector3(tx, ty, tz),
      age: 0,
      dur: 0.55 + Math.random() * 0.25
    });
    sound.playFoley('pinch', 0.85, clamp(tx / 8, -0.8, 0.8));
  }

  function launchFireworkVolley(count = 4) {
    pulseAura();
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const spreadX = (i - (count - 1) * 0.5) * 2.8 + (Math.random() - 0.5) * 1.2;
        launchFirework(spreadX, 6.8 + Math.random() * 3.2, -4.0 - Math.random() * 4.0);
      }, i * 240);
    }
    spawnShootingStar();
  }

  function update(dt, elapsed) {
    fwUniforms.uTime.value = elapsed;

    // During Time Warp, firework gravity gently floats!
    const gravScale = 1.0 - state.timeWarpBlend * 1.45;

    for (let i = activeRockets.length - 1; i >= 0; i--) {
      const rk = activeRockets[i];
      rk.age += dt;
      const t = clamp(rk.age / rk.dur, 0, 1);
      const eased = 1 - Math.pow(1 - t, 2.2);
      rk.head.position.lerpVectors(rk.start, rk.target, eased);
      rk.head.position.x += Math.sin(t * Math.PI * 3) * 0.12;
      if (Math.random() < 0.65) {
        spawnStardustBurst(rk.head.position, 1, false);
      }
      if (t >= 1.0) {
        scene.remove(rk.head);
        rk.head.material.dispose();
        explodeFireworkAt(rk.target);
        activeRockets.splice(i, 1);
      }
    }

    for (let i = activeFireworks.length - 1; i >= 0; i--) {
      const fw = activeFireworks[i];
      fw.age += dt;
      if (fw.age >= fw.life) {
        scene.remove(fw.pts);
        scene.remove(fw.flash);
        fw.geo.dispose();
        fw.mat.dispose();
        fw.flash.material.dispose();
        activeFireworks.splice(i, 1);
        continue;
      }
      const arr = fw.geo.attributes.position.array;
      const drag = Math.exp(-1.55 * dt);
      for (let k = 0; k < FW_SPARKS; k++) {
        const k3 = k * 3;
        fw.vel[k3]     *= drag;
        fw.vel[k3 + 1]  = fw.vel[k3 + 1] * drag - 1.55 * gravScale * dt;
        fw.vel[k3 + 2] *= drag;
        arr[k3]     += fw.vel[k3] * dt;
        arr[k3 + 1] += fw.vel[k3 + 1] * dt;
        arr[k3 + 2] += fw.vel[k3 + 2] * dt;
      }
      fw.geo.attributes.position.needsUpdate = true;
      const prog = fw.age / fw.life;
      fw.mat.uniforms.uAlpha.value = Math.pow(1 - prog, 1.35);
      fw.flash.material.opacity = Math.max(0, 1 - fw.age * 4.2) * 0.85;
      fw.flash.scale.setScalar(3.2 + fw.age * 5.0);
    }

    for (let i = emberBursts.length - 1; i >= 0; i--) {
      const b = emberBursts[i];
      b.age += dt;
      if (b.age >= b.life) {
        scene.remove(b.sprite);
        b.sprite.material.dispose();
        emberBursts.splice(i, 1);
        continue;
      }
      b.vy -= 3.2 * gravScale * dt;
      b.sprite.position.x += b.vx * dt;
      b.sprite.position.y += b.vy * dt;
      b.sprite.position.z += b.vz * dt;
      b.sprite.material.opacity = 1 - b.age / b.life;
    }
  }

  function setPixelRatio(dpr) {
    fwUniforms.uPixelRatio.value = dpr;
  }

  return {
    spawnStardustBurst,
    launchFirework,
    launchFireworkVolley,
    update,
    setPixelRatio
  };
}
