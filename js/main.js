/* global THREE */
import { lerp, makeGlowTexture, pulseAura } from './utils.js';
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
  camera.position.set(0, 3.92, 12.9);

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
    foliageUniforms: tree.foliageUniforms
  });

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
    constellations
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

  // Reveal Opening Curtain
  const openingCurtain = document.getElementById('openingCurtain');
  if (openingCurtain) {
    requestAnimationFrame(() => {
      setTimeout(() => openingCurtain.classList.add('revealed'), 90);
      setTimeout(() => { openingCurtain.style.display = 'none'; }, 1200);
    });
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

    // Smooth Time Warp blend (combines manual Time Warp toggle + automatic Chorus Climax pulse!)
    state.timeWarpPulse = Math.max(0, state.timeWarpPulse - dt * 0.24);
    const warpTarget = state.timeWarpActive ? 1.0 : state.timeWarpPulse;
    state.timeWarpBlend = lerp(state.timeWarpBlend, warpTarget, Math.min(1, dt * 3.6));

    // Gentle Resonance & Audio Pulse decay
    state.audioPulse = Math.max(0, state.audioPulse - dt * 2.5);
    state.auroraBoost = lerp(state.auroraBoost, 0, dt * 1.5);
    state.resonance = Math.max(0, state.resonance - dt * (state.autoConcert ? 0.04 : 0.065));
    state.pointerSpeed *= Math.exp(-8.0 * dt);

    // Lighting & Exposure
    hemiLight.groundColor.copy(tmpDarkGroundCol).lerp(tmpLightGroundCol, lm);
    hemiLight.intensity = lerp(0.85, 1.15, lm);
    keyLight.intensity = lerp(1.12, 1.24, lm);
    renderer.toneMappingExposure = lerp(1.08, 1.00, lm);

    const cRate = Math.min(1, dt * 2.8);
    coreTreeLight.color.lerp(paletteTargets.foliage[3], cRate);
    coreTreeLight.intensity = 0.72 + state.audioPulse * 0.35 + state.resonance * 0.35;
    rimLightLeft.color.lerp(paletteTargets.foliage[2], cRate);
    rimLightRight.color.lerp(paletteTargets.foliage[4], cRate);

    // Auto-Symphony & Cinema Tour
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

    // Gaze Tracking & Eyelid Blinks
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

    // Camera & Tree Orbit (gently reverses spin during Time Warp!)
    if (state.introProgress < 1.0) {
      state.introProgress = Math.min(1.0, state.introProgress + dt * 0.55);
    }
    if (!state.isDraggingScene && !state.draggedMochi && !state.sitPovActive) {
      const baseAuto = state.cinemaTour ? 0.0046 : 0.0018;
      const autoSpeed = lerp(baseAuto, -0.0068, state.timeWarpBlend);
      state.yawVel = lerp(state.yawVel, autoSpeed, dt * 2.0);
      state.yaw += state.yawVel;
    }
    const cinemaPitch = state.cinemaTour ? Math.sin(elapsed * 0.32) * 0.26 : 0;
    const cinemaZoom = state.cinemaTour ? Math.sin(elapsed * 0.24) * 1.45 : 0;
    state.pitchOffset = lerp(state.pitchOffset, state.targetPitchOffset + cinemaPitch, dt * 4.5);
    worldPivot.rotation.y = state.yaw;

    state.sitPovBlend = lerp(state.sitPovBlend, state.sitPovActive ? 1 : 0, dt * 4.5);
    const lens = CAMERA_LENSES[state.lensIdx] || CAMERA_LENSES[0];
    const portraitBoost = camera.aspect < 0.85 ? 2.4 : 0.0;
    const warpZoom = state.timeWarpBlend * -0.85;
    const camLerpRate = state.introProgress < 0.98 ? dt * 1.9 : dt * 4.5;
    state.camDistCur = lerp(state.camDistCur, lens.dist + portraitBoost + cinemaZoom + warpZoom, Math.min(1, camLerpRate));
    state.camYCur = lerp(state.camYCur, lens.camY + state.pitchOffset * 2.2, Math.min(1, camLerpRate));
    state.lookYCur = lerp(state.lookYCur, lens.lookY, Math.min(1, camLerpRate));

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
    constellations.update(dt);

    const bloomStrength = 0.20 + state.shimmerIntensity * 0.19 + state.audioPulse * 0.08 + state.resonance * 0.10;
    postFX.render(scene, camera, elapsed, bloomStrength, state.bloomEnabled, lm, state.timeWarpBlend);
  }

  animate();
  setTimeout(pulseAura, 350);
}

bootstrap();
