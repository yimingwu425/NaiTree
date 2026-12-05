/* global THREE */
import { clamp, lerp, smoothstep, makeGlowTexture, pulseAura } from './utils.js';
import {
  CAMERA_LENSES,
  HAUTE_PALETTES,
  createInitialState,
  createPaletteTargets
} from './config.js';
import { createSoundEngine } from './audio/soundEngine.js';
import { createPostFX } from './scene/postfx.js';
import { createMochiAtlas } from './scene/mochiAtlas.js';
import { createEnvironment } from './scene/environment.js';
import { createTreeArchitecture } from './scene/tree.js';
import { createEffectsSystem } from './scene/effects.js';
import { createMochiSystem } from './scene/mochiSystem.js';
import { createConstellationSystem } from './scene/constellations.js';
import { setupControls } from './ui/controls.js';
import { setupModals } from './ui/modals.js';
import { setupInteraction } from './ui/interaction.js';

function bootstrap() {
  const container = document.getElementById('canvasContainer');
  const overlayCanvas = document.getElementById('overlayFxCanvas');

  const state = createInitialState();
  const initPal = HAUTE_PALETTES[0];
  const paletteTargets = createPaletteTargets(initPal);

  // Audio Engine
  const sound = createSoundEngine({
    onAudioPulse: (impulse) => {
      state.audioPulse = Math.min(1.5, Math.max(state.audioPulse, impulse));
    }
  });

  // Three.js Scene, Camera & Renderer
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 140);
  camera.position.set(0, 0.78, 16.4);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.appendChild(renderer.domElement);

  const postFX = createPostFX(renderer);

  // Scene Hierarchy
  const worldPivot = new THREE.Group();
  scene.add(worldPivot);

  const treeGroup = new THREE.Group();
  worldPivot.add(treeGroup);

  const mirrorGroup = new THREE.Group();
  mirrorGroup.scale.y = -1;
  worldPivot.add(mirrorGroup);

  // Lights
  const hemiLight = new THREE.HemisphereLight(0xfff8ee, 0x141a30, 0.85);
  scene.add(hemiLight);
  const keyLight = new THREE.DirectionalLight(0xfff4de, 1.12);
  keyLight.position.set(5.8, 10.2, 7.8);
  scene.add(keyLight);

  const rimLightLeft = new THREE.PointLight(0x6ee7b7, 0.88, 22);
  rimLightLeft.position.set(-6.5, 5.2, -4.5);
  scene.add(rimLightLeft);

  const rimLightRight = new THREE.PointLight(0xf46d85, 0.82, 22);
  rimLightRight.position.set(6.2, 4.4, -3.8);
  scene.add(rimLightRight);

  const coreTreeLight = new THREE.PointLight(0xffdf7d, 0.72, 9);
  coreTreeLight.position.set(0, 3.4, 0);
  treeGroup.add(coreTreeLight);

  // Shared Procedural Glow Textures
  const textures = {
    warmGlowTex: makeGlowTexture('rgba(255,252,232,1)', 'rgba(255,223,125,0.46)'),
    jadeGlowTex: makeGlowTexture('rgba(235,255,245,1)', 'rgba(110,231,183,0.42)'),
    roseGlowTex: makeGlowTexture('rgba(255,240,246,1)', 'rgba(244,109,133,0.42)')
  };

  // Modular Subsystems
  const atlas = createMochiAtlas();
  const environment = createEnvironment({ scene, state, textures });
  const tree = createTreeArchitecture({ scene, worldPivot, treeGroup, mirrorGroup, state, textures });
  const effects = createEffectsSystem({
    scene,
    state,
    textures,
    sound,
    triggerIceRipple: environment.triggerIceRipple,
    spawnShootingStar: environment.spawnShootingStar
  });
  const mochiSystem = createMochiSystem({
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
    triggerIceRipple: environment.triggerIceRipple,
    triggerEnergyWave: tree.triggerEnergyWave
  });
  const constellations = createConstellationSystem({
    treeGroup,
    camera,
    state,
    overlayCanvas,
    foliageUniforms: tree.foliageUniforms,
    textures
  });

  // =========================================================================
  // Choreographed 3.6-Second Cinematic Opening Crane Shot:
  // Skims low over the obsidian mirror lake -> rises through the Chronos
  // Astrolabe rings -> sweeps golden《Time Machine》prelude up the tree!
  // =========================================================================
  let introTimers = [];
  function startCinemaOpening(withAudio = false) {
    introTimers.forEach((id) => clearTimeout(id));
    introTimers = [];

    if (state.spatialMode !== 'tree') mochiSystem.setSpatialMode('tree', true);
    state.sitPovActive = false;
    state.lensIdx = 0;
    state.targetPitchOffset = 0;
    state.introActive = true;
    state.introElapsed = 0;
    state.introProgress = 0;
    state.yaw = -1.18;
    state.auroraBoost = 1.05;
    tree.triggerEnergyWave();
    environment.triggerIceRipple(0, 0);
    environment.spawnShootingStar();
    constellations.resetChain();

    if (withAudio) {
      sound.unlockAndEnable();
      sound.resetTimeMachine();
    }

    // Light up 8 ascending front-facing Nailongs synced to the opening 8 notes of《Time Machine》!
    const preludeSteps = 8;
    const stepGap = 350;
    for (let k = 0; k < preludeSteps; k++) {
      const tid = setTimeout(() => {
        if (!state.introActive) return;
        const tierRatio = k / (preludeSteps - 1);
        const idx = clamp(Math.floor(tierRatio * (mochiSystem.mochiItems.length - 1)), 0, mochiSystem.mochiItems.length - 1);
        const m = mochiSystem.mochiItems[idx];
        if (!m) return;
        m.squishVel -= 3.2;
        m.hopVel = 1.35;
        m.hoverGlow = 1.0;

        const wp = new THREE.Vector3();
        m.anchor.getWorldPosition(wp);
        effects.spawnStardustBurst(wp.clone().add(new THREE.Vector3(0, -0.25, 0)), 7, false);

        if (withAudio) {
          const noteInfo = sound.playTimeMachineStep((k % 4 - 1.5) * 0.25, { fromAuto: true });
          state.resonance = clamp(state.resonance + 0.08, 0, 1);
          constellations.onTimeMachineNotePlayed(m, noteInfo, { isGuidedHit: true });
          if (noteInfo.hasChordHit) environment.triggerIceRipple(0, 0);
        }
      }, 360 + k * stepGap);
      introTimers.push(tid);
    }

    // Reset cursor cleanly to note 0 after silent visual intro, or seamlessly continue after audio prelude
    const endTid = setTimeout(() => {
      if (state.guideMode) {
        constellations.pickNextGuideTarget(mochiSystem.mochiItems, null);
      }
    }, 360 + preludeSteps * stepGap + 150);
    introTimers.push(endTid);
  }

  // UI & Interactions
  const clock = new THREE.Clock();
  const controls = setupControls({
    state,
    paletteTargets,
    sound,
    atlas,
    tree,
    environment,
    effects,
    mochiSystem,
    constellations,
    startCinemaOpening
  });
  const modals = setupModals({
    scene,
    camera,
    renderer,
    postFX,
    clock,
    state,
    sound,
    effects,
    mochiSystem,
    wakeUI: controls.wakeUI
  });
  setupInteraction({
    container,
    camera,
    treeGroup,
    state,
    sound,
    tree,
    environment,
    effects,
    mochiSystem,
    constellations,
    controls,
    modals
  });

  // Resize Handler
  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h);
    postFX.resize(w, h, dpr);
    overlayCanvas.width = Math.round(w * dpr);
    overlayCanvas.height = Math.round(h * dpr);
    tree.setPixelRatio(dpr);
    environment.setPixelRatio(dpr);
    effects.setPixelRatio(dpr);
  }
  window.addEventListener('resize', handleResize);
  handleResize();

  // Reveal Opening Curtain & Launch Silent Visual Crane Opening on Load!
  const openingCurtain = document.getElementById('openingCurtain');
  if (openingCurtain) {
    requestAnimationFrame(() => {
      setTimeout(() => openingCurtain.classList.add('revealed'), 90);
      setTimeout(() => { openingCurtain.style.display = 'none'; }, 1200);
    });
  }
  // If user didn't arrive via a shared #replay link, play the grand opening crane shot immediately!
  if (!window.location.hash.startsWith('#replay=')) {
    startCinemaOpening(false);
  } else {
    state.introActive = false;
    state.introProgress = 1.0;
  }

  // Master 60fps Loop
  const tmpDarkGroundCol = new THREE.Color(0x141a30);
  const tmpLightGroundCol = new THREE.Color(0x9fb2cf);
  const tmpOrbitPos = new THREE.Vector3();
  const tmpOrbitLook = new THREE.Vector3();
  const tmpPovPos = new THREE.Vector3();
  const tmpPovLook = new THREE.Vector3();
  const tmpLookLerp = new THREE.Vector3();

  function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    state.lightModeBlend = lerp(state.lightModeBlend, state.lightModeTarget, Math.min(1, dt * 3.8));
    const lm = state.lightModeBlend;

    state.timeWarpPulse = Math.max(0, state.timeWarpPulse - dt * 0.24);
    const warpTarget = state.timeWarpActive ? 1.0 : state.timeWarpPulse;
    state.timeWarpBlend = lerp(state.timeWarpBlend, warpTarget, Math.min(1, dt * 3.6));

    state.audioPulse = Math.max(0, state.audioPulse - dt * 2.5);
    state.auroraBoost = lerp(state.auroraBoost, 0, dt * 1.5);
    state.resonance = Math.max(0, state.resonance - dt * (state.autoConcert ? 0.04 : 0.065));
    state.pointerSpeed *= Math.exp(-8.0 * dt);

    hemiLight.groundColor.copy(tmpDarkGroundCol).lerp(tmpLightGroundCol, lm);
    hemiLight.intensity = lerp(0.85, 1.15, lm);
    keyLight.intensity = lerp(1.12, 1.24, lm);
    renderer.toneMappingExposure = lerp(1.08, 1.00, lm);

    const cRate = Math.min(1, dt * 2.8);
    coreTreeLight.color.lerp(paletteTargets.foliage[3], cRate);
    coreTreeLight.intensity = 0.72 + state.audioPulse * 0.35 + state.resonance * 0.35;
    rimLightLeft.color.lerp(paletteTargets.foliage[2], cRate);
    rimLightRight.color.lerp(paletteTargets.foliage[4], cRate);

    if (state.autoSymphony) {
      state.symphonyClock += dt;
      if (state.symphonyClock >= 5.2) {
        state.symphonyClock = 0;
        controls.applyHautePalette((state.auroraIdx + 1) % HAUTE_PALETTES.length, true);
      }
    }
    if (state.cinemaTour) {
      state.cinemaClock += dt;
      if (state.cinemaClock >= 7.5) {
        state.cinemaClock = 0;
        effects.launchFirework();
      }
    }

    state.smoothLookX = lerp(state.smoothLookX, state.pointerNormX, Math.min(1, dt * 8.5));
    state.smoothLookY = lerp(state.smoothLookY, -state.pointerNormY, Math.min(1, dt * 8.5));
    if (elapsed >= state.nextBlinkAt) {
      const bPhase = (elapsed - state.nextBlinkAt) / 0.16;
      if (bPhase <= 1.0) {
        state.blinkAmount = Math.sin(bPhase * Math.PI);
      } else {
        state.blinkAmount = 0;
        state.nextBlinkAt = elapsed + 2.6 + Math.random() * 2.8;
      }
    }
    atlas.update(state.smoothLookX, state.smoothLookY, state.blinkAmount, state.mood, state.glazeEdition, false);

    // Choreographed Opening Crane Shot -> Seamless Handoff to Free Orbit!
    const lens = CAMERA_LENSES[state.lensIdx] || CAMERA_LENSES[0];
    const portraitBoost = camera.aspect < 0.85 ? 2.4 : 0.0;

    if (state.introActive) {
      state.introElapsed += dt;
      const rawT = clamp(state.introElapsed / state.introDuration, 0, 1);
      // Silky Apple-style cubic ease-out crane curve
      const ease = 1 - Math.pow(1 - rawT, 3);
      const lift = smoothstep(0, 1, rawT);
      state.introProgress = rawT;

      state.yaw = lerp(-1.18, -0.36, ease);
      state.camDistCur = lerp(16.6 + portraitBoost, lens.dist + portraitBoost, ease) - Math.sin(rawT * Math.PI) * 1.4;
      state.camYCur = lerp(0.72, lens.camY, lift);
      state.lookYCur = lerp(5.45, lens.lookY, lift);

      if (rawT >= 1.0) {
        state.introActive = false;
        state.yawVel = 0.0018;
      }
    } else {
      if (!state.isDraggingScene && !state.draggedMochi && !state.sitPovActive) {
        const baseAuto = state.cinemaTour ? 0.0046 : 0.0018;
        const autoSpeed = lerp(baseAuto, -0.0068, state.timeWarpBlend);
        state.yawVel = lerp(state.yawVel, autoSpeed, dt * 2.0);
        state.yaw += state.yawVel;
      }
      const cinemaPitch = state.cinemaTour ? Math.sin(elapsed * 0.32) * 0.26 : 0;
      const cinemaZoom = state.cinemaTour ? Math.sin(elapsed * 0.24) * 1.45 : 0;
      state.pitchOffset = lerp(state.pitchOffset, state.targetPitchOffset + cinemaPitch, dt * 4.5);

      const warpZoom = state.timeWarpBlend * -0.85;
      state.camDistCur = lerp(state.camDistCur, lens.dist + portraitBoost + cinemaZoom + warpZoom, Math.min(1, dt * 4.5));
      state.camYCur = lerp(state.camYCur, lens.camY + state.pitchOffset * 2.2, Math.min(1, dt * 4.5));
      state.lookYCur = lerp(state.lookYCur, lens.lookY, Math.min(1, dt * 4.5));
    }

    worldPivot.rotation.y = state.yaw;
    state.sitPovBlend = lerp(state.sitPovBlend, state.sitPovActive ? 1 : 0, dt * 4.5);

    tmpOrbitPos.set(0, state.camYCur, state.camDistCur);
    tmpOrbitLook.set(0, state.lookYCur, 0);

    if (state.sitPovBlend > 0.005) {
      const seatAng = state.yaw;
      tmpPovPos.set(Math.sin(seatAng) * 4.35, 0.92, Math.cos(seatAng) * 4.35);
      const lookAng = seatAng + Math.PI + state.sitLookYaw;
      tmpPovLook.set(
        tmpPovPos.x + Math.sin(lookAng) * 4.5,
        1.45 + state.sitLookPitch * 5.2,
        tmpPovPos.z + Math.cos(lookAng) * 4.5
      );
      camera.position.lerpVectors(tmpOrbitPos, tmpPovPos, state.sitPovBlend);
      tmpLookLerp.lerpVectors(tmpOrbitLook, tmpPovLook, state.sitPovBlend);
      camera.lookAt(tmpLookLerp);
    } else {
      camera.position.copy(tmpOrbitPos);
      camera.lookAt(tmpOrbitLook);
    }

    worldPivot.updateMatrixWorld();

    // Update Subsystems
    environment.update(dt, elapsed, paletteTargets, cRate);
    tree.update(dt, elapsed, paletteTargets, cRate);
    mochiSystem.update(dt, elapsed, paletteTargets, cRate);
    effects.update(dt, elapsed);
    constellations.update(dt, mochiSystem.mochiItems);

    const bloomStrength = 0.20 + state.shimmerIntensity * 0.19 + state.audioPulse * 0.08 + state.resonance * 0.10;
    postFX.render(scene, camera, elapsed, bloomStrength, state.bloomEnabled, lm, state.timeWarpBlend);
  }

  animate();
  setTimeout(pulseAura, 350);
}

bootstrap();
