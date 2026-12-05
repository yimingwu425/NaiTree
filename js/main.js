/* global THREE */
import { clamp, lerp, smoothstep, makeGlowTexture, pulseAura } from './utils.js';
import {
  CAMERA_LENSES,
  HAUTE_PALETTES,
  createInitialState,
  createPaletteTargets
} from './config.js?v=4';
import { createSoundEngine } from './audio/soundEngine.js?v=5';
import { createPostFX } from './scene/postfx.js?v=3';
import { createMochiAtlas } from './scene/mochiAtlas.js';
import { createEnvironment } from './scene/environment.js';
import { createDreamscape } from './scene/dreamscape.js?v=5';
import { createEarthIntro } from './scene/earthIntro.js?v=3';
import { createTreeArchitecture } from './scene/tree.js';
import { createEffectsSystem } from './scene/effects.js';
import { createMochiSystem } from './scene/mochiSystem.js?v=4';
import { createConstellationSystem } from './scene/constellations.js?v=4';
import { setupControls } from './ui/controls.js?v=4';
import { setupModals } from './ui/modals.js';
import { setupInteraction } from './ui/interaction.js?v=4';

function bootstrap() {
  const container = document.getElementById('canvasContainer');
  const overlayCanvas = document.getElementById('overlayFxCanvas');

  const state = createInitialState();
  const paletteCache = HAUTE_PALETTES.map(createPaletteTargets);
  const paletteTargets = createPaletteTargets(HAUTE_PALETTES[0]);

  function blendPaletteTargets(flowVal) {
    const n = paletteCache.length;
    const wrapped = ((flowVal % n) + n) % n;
    const idxA = Math.floor(wrapped);
    const idxB = (idxA + 1) % n;
    const rawFrac = wrapped - idxA;
    // Ultra-gentle smoothstep curve so palette transitions breathe like silk aurora
    const f = rawFrac * rawFrac * (3 - 2 * rawFrac);
    const a = paletteCache[idxA];
    const b = paletteCache[idxB];

    paletteTargets.skyTop.copy(a.skyTop).lerp(b.skyTop, f);
    paletteTargets.skyMid.copy(a.skyMid).lerp(b.skyMid, f);
    paletteTargets.auroraA.copy(a.auroraA).lerp(b.auroraA, f);
    paletteTargets.auroraB.copy(a.auroraB).lerp(b.auroraB, f);
    paletteTargets.auroraC.copy(a.auroraC).lerp(b.auroraC, f);
    for (let i = 0; i < paletteTargets.foliage.length; i++) {
      paletteTargets.foliage[i].copy(a.foliage[i]).lerp(b.foliage[i], f);
    }
    for (let i = 0; i < paletteTargets.ribbons.length; i++) {
      paletteTargets.ribbons[i].copy(a.ribbons[i]).lerp(b.ribbons[i], f);
    }
    for (let i = 0; i < paletteTargets.jewels.length; i++) {
      paletteTargets.jewels[i].copy(a.jewels[i]).lerp(b.jewels[i], f);
    }
    paletteTargets.lakeGlow.copy(a.lakeGlow).lerp(b.lakeGlow, f);
    paletteTargets.lakeSecondary.copy(a.lakeSecondary).lerp(b.lakeSecondary, f);
    paletteTargets.starCore.copy(a.starCore).lerp(b.starCore, f);
    paletteTargets.starEmissive.copy(a.starEmissive).lerp(b.starEmissive, f);
  }

  // Audio Engine (default ON with silent gesture resume + music-reactive color drift)
  const sound = createSoundEngine({
    onAudioPulse: (impulse) => {
      state.audioPulse = Math.min(1.5, Math.max(state.audioPulse, impulse));
    },
    onHarmonicShift: (shift) => {
      state.paletteFlowTarget += shift;
      state.auroraBoost = Math.min(1.15, Math.max(state.auroraBoost, shift * 1.4));
    }
  });

  // Three.js Scene, Camera & Renderer
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 140);
  camera.position.set(0, 4.25, 11.4);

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
  const dreamscape = createDreamscape({ scene, state, textures });
  const earthIntro = createEarthIntro({ scene, textures });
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
  // Frame-Clocked 7.0s 3-Act Cinema NASA Earth -> MochiTree Opening:
  // Act 1 (0.00–2.90s): IMAX orbital drift around NASA Blue/Black Marble Earth
  // Act 2 (2.90–4.10s): Swooping descent through 3D starlight streaks & cloud mist
  // Act 3 (4.10–7.00s): Emerge gracefully from aurora sky onto mirror-lake MochiTree
  // =========================================================================
  const INTRO_NOTE_TIMES = [0.55, 1.38, 2.04, 2.72, 4.15, 4.92, 5.68, 6.44];
  const INTRO_DIVE_SWELL_AT = 3.05;
  let introNextNoteIdx = 0;
  let introDiveSwellPlayed = false;
  let introNotesAudiblyPlayed = 0;
  let sanctuaryRevealed = false;
  let introChromeShown = false;
  let controls = null;
  let welcomeTimers = [];

  function clearWelcomeTimers() {
    welcomeTimers.forEach((id) => clearTimeout(id));
    welcomeTimers = [];
  }

  // If browser autoplay policy blocked initial load audio, launch a lush, slow
  // 4-note《Time Machine》welcome phrase the exact instant audio unlocks!
  sound.onAudioUnlocked(() => {
    if (introNotesAudiblyPlayed > 0 || state.autoConcert) return;
    clearWelcomeTimers();
    const offsets = state.introActive ? [0] : [0, 760, 1460, 2180];
    offsets.forEach((delayMs, idx) => {
      const tid = setTimeout(() => {
        if (!sound.isAudioRunning() || state.autoConcert) return;
        const noteInfo = sound.playTimeMachineStep((idx - 1.5) * 0.2, { fromAuto: true });
        if (noteInfo.audible) introNotesAudiblyPlayed += 1;
        state.resonance = clamp(state.resonance + 0.08, 0, 1);
        if (sanctuaryRevealed && !state.introActive) {
          const m = pickFrontArrivalMochi(idx);
          if (m) {
            m.squishVel -= 2.8;
            m.hopVel = 1.15;
            m.hoverGlow = 1.0;
            constellations.onTimeMachineNotePlayed(m, noteInfo, { isGuidedHit: true });
            if (noteInfo.hasChordHit) environment.triggerIceRipple(0, 0);
            return;
          }
        }
        constellations.showLyricHud(noteInfo);
      }, delayMs);
      welcomeTimers.push(tid);
    });
  });

  function revealSanctuaryObjects() {
    sanctuaryRevealed = true;
    earthIntro.setVisible(false);
    worldPivot.visible = true;
    environment.iceMirror.visible = true;
  }

  function cancelIntroIfActive() {
    if (!state.introActive) return false;
    state.introActive = false;
    state.introProgress = 1.0;
    document.body.classList.remove('intro-active');
    introChromeShown = true;
    revealSanctuaryObjects();
    if (state.guideMode) {
      constellations.pickNextGuideTarget(mochiSystem.mochiItems, null);
    }
    return true;
  }

  function pickFrontArrivalMochi(stepIndex) {
    const front = mochiSystem.mochiItems
      .filter((m) => constellations.isFrontVisible(m))
      .sort((a, b) => a.hNorm - b.hNorm);
    const pool = front.length ? front : mochiSystem.mochiItems;
    const ratio = clamp(0.14 + (stepIndex / 3) * 0.70, 0, 1);
    return pool[clamp(Math.floor(ratio * (pool.length - 1)), 0, pool.length - 1)];
  }

  function startCinemaOpening() {
    clearWelcomeTimers();
    if (controls && controls.setAutoConcert) controls.setAutoConcert(false);
    sound.cancelQuantizedQueue();

    if (state.spatialMode !== 'tree') mochiSystem.setSpatialMode('tree', true);
    state.gatherActive = false;
    state.gatherBlend = 0;
    document.body.classList.remove('gather-active');
    state.sitPovActive = false;
    state.sitPovBlend = 0;
    state.focusedPhotoCard = null;
    state.nozzleVis = 0;
    mochiSystem.nozzleGroup.visible = false;
    mochiSystem.photoCards.forEach((pc) => { pc.root.visible = false; });

    state.lensIdx = 0;
    state.targetPitchOffset = 0;
    state.introActive = true;
    state.introElapsed = 0;
    state.introProgress = 0;
    state.introDuration = 7.0;
    state.yaw = -0.92;
    state.auroraBoost = 0.0;

    introNextNoteIdx = 0;
    introDiveSwellPlayed = false;
    introNotesAudiblyPlayed = 0;
    sanctuaryRevealed = false;
    introChromeShown = false;

    document.body.classList.add('intro-active');

    earthIntro.setVisible(true);
    worldPivot.visible = false;
    environment.iceMirror.visible = false;
    constellations.resetChain();
    sound.resetTimeMachine();
  }

  // UI & Interactions
  const clock = new THREE.Clock();
  controls = setupControls({
    state,
    paletteTargets,
    sound,
    atlas,
    tree,
    environment,
    effects,
    mochiSystem,
    constellations,
    startCinemaOpening,
    cancelIntroIfActive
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
    wakeUI: controls.wakeUI,
    cancelIntroIfActive
  });
  setupInteraction({
    container,
    camera,
    worldPivot,
    treeGroup,
    state,
    sound,
    tree,
    environment,
    effects,
    mochiSystem,
    constellations,
    controls,
    modals,
    cancelIntroIfActive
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

  // Soft 550ms Opening Curtain Lift -> Immediate Luminous NASA Earth Orbit!
  const openingCurtain = document.getElementById('openingCurtain');
  if (openingCurtain) {
    requestAnimationFrame(() => {
      setTimeout(() => openingCurtain.classList.add('revealed'), 40);
      setTimeout(() => { openingCurtain.style.display = 'none'; }, 700);
    });
  }
  startCinemaOpening();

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

    // 3-Act NASA Earth -> Starlight Cloud Dive -> MochiTree Sanctuary Opening
    const lens = CAMERA_LENSES[state.lensIdx] || CAMERA_LENSES[0];
    const lensDist = state.lensDists[state.lensIdx] ?? lens.dist;
    const portraitBoost = camera.aspect < 0.85 ? 2.4 : 0.0;
    let diveVeil = 0;
    let spaceDarkness = 0;
    let orbitOffsetX = 0;

    if (state.introActive) {
      state.introElapsed += dt;
      const rawT = clamp(state.introElapsed / state.introDuration, 0, 1);
      state.introProgress = rawT;

      const earthRes = earthIntro.update(rawT, elapsed);
      diveVeil = earthRes.diveVeil;
      spaceDarkness = earthRes.spaceDarkness;

      if (!introDiveSwellPlayed && state.introElapsed >= INTRO_DIVE_SWELL_AT) {
        introDiveSwellPlayed = true;
        sound.playOrbitalDiveSwell();
      }

      if (rawT < 0.585) {
        // Act 1 & 2: Sweeping orbital dolly-arc around NASA Earth -> Smooth curved descent (never clips!)
        const orbitT = smoothstep(0.0, 0.42, rawT);
        const diveT = smoothstep(0.38, 0.585, rawT);
        const diveCurve = diveT * diveT * (3 - 2 * diveT);

        orbitOffsetX = lerp(-1.10, 0.0, smoothstep(0.0, 0.52, rawT));
        const orbitalDist = lerp(12.2 + portraitBoost * 0.6, 10.4 + portraitBoost * 0.5, orbitT);
        state.camDistCur = lerp(orbitalDist, 5.15, diveCurve);
        state.camYCur = lerp(4.45, 4.65, diveCurve) + Math.sin(elapsed * 0.42) * 0.06 * (1 - diveCurve);
        state.lookYCur = lerp(3.92, 4.25, diveCurve);
      } else {
        // Breakthrough inside 100%-opaque starlight cloud plateau -> Descend smoothly from aurora sky!
        if (!sanctuaryRevealed) {
          revealSanctuaryObjects();
          state.auroraBoost = 1.05;
          tree.triggerEnergyWave();
          environment.triggerIceRipple(0, 0);
          environment.spawnShootingStar();
        }
        const arriveT = clamp((rawT - 0.585) / 0.415, 0, 1);
        const arriveEase = 1 - Math.pow(1 - arriveT, 3);
        const arriveLift = smoothstep(0, 1, arriveT);

        state.yaw = lerp(-0.92, -0.30, arriveEase);
        state.camDistCur = lerp(16.6 + portraitBoost, lensDist + portraitBoost, arriveEase);
        state.camYCur = lerp(6.35, lens.camY, arriveLift);
        state.lookYCur = lerp(4.55, lens.lookY, arriveLift);
      }

      if (!introChromeShown && rawT >= 0.86) {
        introChromeShown = true;
        document.body.classList.remove('intro-active');
      }

      if (rawT >= 1.0) {
        state.introActive = false;
        state.yawVel = 0.0018;
        revealSanctuaryObjects();
        document.body.classList.remove('intro-active');
        if (state.guideMode) {
          constellations.pickNextGuideTarget(mochiSystem.mochiItems, null);
        }
      }
    } else {
      if (earthIntro.earthGroup.visible || !worldPivot.visible) {
        revealSanctuaryObjects();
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

      const warpZoom = state.timeWarpBlend * -0.85;
      state.camDistCur = lerp(state.camDistCur, lensDist + portraitBoost + cinemaZoom + warpZoom, Math.min(1, dt * 4.5));
      state.camYCur = lerp(state.camYCur, lens.camY + state.pitchOffset * 2.2, Math.min(1, dt * 4.5));
      state.lookYCur = lerp(state.lookYCur, lens.lookY, Math.min(1, dt * 4.5));
    }

    // Keep deep cosmos velvety dark during Earth orbit even in Light Gallery mode
    const effectiveLm = lm * (1.0 - spaceDarkness);

    hemiLight.groundColor.copy(tmpDarkGroundCol).lerp(tmpLightGroundCol, effectiveLm);
    hemiLight.intensity = lerp(0.85, 1.15, effectiveLm);
    keyLight.intensity = lerp(1.12, 1.24, effectiveLm);
    renderer.toneMappingExposure = lerp(1.08, 1.00, effectiveLm);

    // Always-ON Gentle Music-Reactive Color Drift:
    // Glides glacially at rest and flows smoothly with every chord, chorus & pulse
    if (!state.introActive || sanctuaryRevealed) {
      const musicFlowSpeed = 0.024 + state.audioPulse * 0.085 + state.resonance * 0.055;
      state.paletteFlowTarget += dt * musicFlowSpeed;
    }
    state.paletteFlow = lerp(state.paletteFlow, state.paletteFlowTarget, Math.min(1, dt * 0.85));
    blendPaletteTargets(state.paletteFlow);
    const nearestPalIdx = Math.round(state.paletteFlow);
    if (controls && controls.syncPaletteOrbUI) controls.syncPaletteOrbUI(nearestPalIdx);

    const cRate = Math.min(1, dt * 2.8);
    coreTreeLight.color.lerp(paletteTargets.foliage[3], cRate);
    coreTreeLight.intensity = 0.72 + state.audioPulse * 0.35 + state.resonance * 0.35;
    rimLightLeft.color.lerp(paletteTargets.foliage[2], cRate);
    rimLightRight.color.lerp(paletteTargets.foliage[4], cRate);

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

    worldPivot.rotation.y = state.yaw;
    state.sitPovBlend = lerp(state.sitPovBlend, state.sitPovActive ? 1 : 0, dt * 4.5);

    tmpOrbitPos.set(orbitOffsetX, state.camYCur, state.camDistCur);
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

    // Frame-clocked opening notes (zero setTimeout desync + front-facing Nailongs!)
    if (state.introActive && introNextNoteIdx < INTRO_NOTE_TIMES.length && state.introElapsed >= INTRO_NOTE_TIMES[introNextNoteIdx]) {
      const k = introNextNoteIdx;
      introNextNoteIdx += 1;
      const pan = ((k % 4) - 1.5) * 0.22;
      const noteInfo = sound.playTimeMachineStep(pan, { fromAuto: true });
      if (noteInfo.audible) introNotesAudiblyPlayed += 1;
      state.resonance = clamp(state.resonance + 0.08, 0, 1);

      if (k < 4 || !sanctuaryRevealed) {
        constellations.showLyricHud(noteInfo);
      } else {
        const m = pickFrontArrivalMochi(k - 4);
        if (m) {
          m.squishVel -= 3.0;
          m.hopVel = 1.25;
          m.hoverGlow = 1.0;
          const wp = new THREE.Vector3();
          m.rig.hitMesh.getWorldPosition(wp);
          effects.spawnStardustBurst(wp, 7, false);
          constellations.onTimeMachineNotePlayed(m, noteInfo, { isGuidedHit: true });
          if (noteInfo.hasChordHit) environment.triggerIceRipple(0, 0);
        }
      }
    }

    const savedLm = state.lightModeBlend;
    state.lightModeBlend = effectiveLm;
    environment.update(dt, elapsed, paletteTargets, cRate, spaceDarkness);
    dreamscape.update(dt, elapsed, paletteTargets, cRate, spaceDarkness);
    if (worldPivot.visible) {
      tree.update(dt, elapsed, paletteTargets, cRate);
      mochiSystem.update(dt, elapsed, paletteTargets, cRate);
    }
    effects.update(dt, elapsed);
    constellations.update(dt, mochiSystem.mochiItems);
    state.lightModeBlend = savedLm;

    const bloomStrength = 0.20 + state.shimmerIntensity * 0.19 + state.audioPulse * 0.08 + state.resonance * 0.10;
    postFX.render(scene, camera, elapsed, bloomStrength, state.bloomEnabled, effectiveLm, state.timeWarpBlend, diveVeil);
  }

  animate();
  setTimeout(pulseAura, 350);
}

bootstrap();
