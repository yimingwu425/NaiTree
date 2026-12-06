/* global THREE */
import { clamp, lerp, smoothstep, makeGlowTexture, pulseAura } from './utils.js';
import {
  CAMERA_LENSES,
  CHORD_COLOR_MOODS,
  HAUTE_PALETTES,
  STAR_HOME_Y,
  SNOW_GLOBE_CENTER_Y,
  SNOW_GLOBE_RADIUS,
  createInitialState,
  createPaletteTargets
} from './config.js?v=13';
import { createSoundEngine } from './audio/soundEngine.js?v=11';
import { createPostFX } from './scene/postfx.js?v=14';
import { createMochiAtlas } from './scene/mochiAtlas.js';
import { createEnvironment } from './scene/environment.js?v=14';
import { createDreamscape } from './scene/dreamscape.js?v=13';
import { createEarthIntro } from './scene/earthIntro.js?v=10';
import { createWindowSill } from './scene/windowSill.js?v=13';
import { createTreeArchitecture } from './scene/tree.js?v=14';
import { createEffectsSystem } from './scene/effects.js';
import { createMochiSystem } from './scene/mochiSystem.js?v=13';
import { createConstellationSystem } from './scene/constellations.js?v=13';
import { createLetterConstellation } from './scene/letterConstellation.js?v=13';
import { setupControls } from './ui/controls.js?v=14';
import { setupModals } from './ui/modals.js?v=13';
import { setupInteraction } from './ui/interaction.js?v=13';

function bootstrap() {
  const container = document.getElementById('canvasContainer');
  const overlayCanvas = document.getElementById('overlayFxCanvas');

  const state = createInitialState();
  const paletteCache = HAUTE_PALETTES.map(createPaletteTargets);
  const paletteTargets = createPaletteTargets(HAUTE_PALETTES[0]);

  // Chord-driven harmonic color grading state (smoothly breathes with every chord!)
  const chordSkyCol = new THREE.Color('#16284c');
  const chordStarCol = new THREE.Color('#ffe394');
  let chordWarmth = 0.72;
  let targetChordSkyCol = new THREE.Color('#16284c');
  let targetChordStarCol = new THREE.Color('#ffe394');
  let targetChordWarmth = 0.72;

  function applyChordMood(chordName) {
    if (!chordName) return;
    state.activeChord = chordName;
    const mood = CHORD_COLOR_MOODS[chordName];
    if (mood) {
      targetChordSkyCol.set(mood.skyTint);
      targetChordStarCol.set(mood.starTint);
      targetChordWarmth = mood.warmth;
    }
  }

  function blendPaletteTargets(flowVal) {
    const n = paletteCache.length;
    const wrapped = ((flowVal % n) + n) % n;
    const idxA = Math.floor(wrapped);
    const idxB = (idxA + 1) % n;
    const rawFrac = wrapped - idxA;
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

  // Audio Engine (with Snow-Globe Low-Pass Filter + Chord-Driven Harmonic Mood)
  const sound = createSoundEngine({
    onAudioPulse: (impulse) => {
      state.audioPulse = Math.min(1.4, Math.max(state.audioPulse, impulse));
    },
    onHarmonicShift: (shift, chordName) => {
      state.paletteFlowTarget += shift * 0.55;
      state.auroraBoost = Math.min(0.95, Math.max(state.auroraBoost, shift * 1.1));
      if (chordName) applyChordMood(chordName);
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  container.appendChild(renderer.domElement);

  const postFX = createPostFX(renderer);

  // Scene Hierarchy
  const worldPivot = new THREE.Group();
  scene.add(worldPivot);

  const treeGroup = new THREE.Group();
  worldPivot.add(treeGroup);

  const mirrorGroup = new THREE.Group();
  mirrorGroup.visible = false; // Replaced by real planar reflection in environment.js!
  worldPivot.add(mirrorGroup);

  // =========================================================================
  // Single Primary Light Source: Top Bethlehem Star + Deep Blue-Hour Ambient!
  // =========================================================================
  const hemiLight = new THREE.HemisphereLight(0x25447a, 0x050918, 0.44);
  scene.add(hemiLight);

  const starPointLight = new THREE.PointLight(0xffe296, 1.95, 22, 1.45);
  starPointLight.position.set(0, STAR_HOME_Y, 0);
  treeGroup.add(starPointLight);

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
  const windowSill = createWindowSill({ scene, textures });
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
    triggerEnergyWave: tree.triggerEnergyWave,
    onMochiLit: (idx, level) => {
      if (idx === -2) tree.resetAllLamps();
      else if (idx === -1) tree.setAllLampsLit(level);
      else tree.setMochiLitLevel(idx, level);
    }
  });
  const constellations = createConstellationSystem({
    treeGroup,
    camera,
    state,
    overlayCanvas,
    foliageUniforms: tree.foliageUniforms,
    textures
  });
  const letterConstellation = createLetterConstellation({
    scene,
    dreamscape,
    textures,
    effects
  });

  // =========================================================================
  // Cohesive 6.4s Opening:
  // Act 1 (0.00–0.46): Orbit Earth's night hemisphere with clean "奶 树" title card (NO lyrics yet!)
  // Act 2 (0.46–0.64): Title card dissolves; dive directly INTO the golden beacon through clouds
  // Act 3 (0.62–1.00): Clouds part onto the Snow Globe & handwritten lyrics softly appear!
  // =========================================================================
  const INTRO_NOTE_TIMES = [0.55, 1.32, 1.98, 2.65, 4.35, 5.05, 5.65, 6.20];
  let introNextNoteIdx = 0;
  let introDiveSwellPlayed = false;
  let introNotesAudiblyPlayed = 0;
  let sanctuaryRevealed = false;
  let introChromeShown = false;
  let controls = null;
  let modals = null;
  let welcomeTimers = [];

  function clearWelcomeTimers() {
    welcomeTimers.forEach((id) => clearTimeout(id));
    welcomeTimers = [];
  }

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
            m.squishVel -= 3.2;
            m.hopVel = 1.25;
            m.hoverGlow = 1.0;
            mochiSystem.lightUpMochi(m);
            constellations.onTimeMachineNotePlayed(m, noteInfo, { isGuidedHit: true });
            environment.triggerIceRipple(clamp(m.curPos.x * 0.65, -5.5, 5.5), clamp(m.curPos.z * 0.65, -5.5, 5.5));
            return;
          }
        }
        constellations.showLyricHud(noteInfo);
      }, delayMs);
      welcomeTimers.push(tid);
    });
  });

  function revealSanctuaryObjects({ hideEarth = true } = {}) {
    sanctuaryRevealed = true;
    if (hideEarth) earthIntro.setVisible(false);
    worldPivot.visible = true;
    worldPivot.scale.setScalar(1.0);
    environment.iceMirror.visible = true;
  }

  function cancelIntroIfActive() {
    if (!state.introActive) return false;
    state.introActive = false;
    state.introProgress = 1.0;
    state.titleCardVisible = false;
    document.body.classList.remove('intro-active', 'title-card-active');
    introChromeShown = true;
    revealSanctuaryObjects({ hideEarth: true });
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
    if (controls && controls.setBreathWriteMode) controls.setBreathWriteMode(false, true);
    sound.cancelQuantizedQueue();

    if (state.spatialMode !== 'tree') mochiSystem.setSpatialMode('tree', true);
    state.gatherActive = false;
    state.gatherBlend = 0;
    document.body.classList.remove('gather-active');
    state.sitPovActive = false;
    state.sitPovBlend = 0;
    state.outroActive = false;
    state.outroBlend = 0;
    state.mirrorWorldActive = false;
    state.mirrorFlipProgress = 0;
    state.seasonBlend = 0;
    state.timeWarpActive = false;
    state.focusedPhotoCard = null;
    state.nozzleVis = 0;
    mochiSystem.nozzleGroup.visible = false;
    mochiSystem.photoCards.forEach((pc) => { pc.root.visible = false; });
    mochiSystem.resetLitMochis();

    state.lensIdx = 0;
    state.targetPitchOffset = 0;
    state.introActive = true;
    state.introElapsed = 0;
    state.introProgress = 0;
    state.introDuration = 6.4;
    state.titleCardVisible = true;
    state.yaw = -0.62;
    state.auroraBoost = 0.0;

    introNextNoteIdx = 0;
    introDiveSwellPlayed = false;
    introNotesAudiblyPlayed = 0;
    sanctuaryRevealed = false;
    introChromeShown = false;

    document.body.classList.add('intro-active', 'title-card-active');

    earthIntro.setVisible(true);
    worldPivot.visible = false;
    worldPivot.scale.setScalar(0.01);
    tree.glassScene.visible = false; // Strictly hide crystal snow globe during Earth opening!
    environment.iceMirror.visible = false;
    constellations.resetChain();
    sound.resetTimeMachine();
  }

  // UI & Interactions
  const clock = new THREE.Clock();
  controls = setupControls({
    renderer,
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
    cancelIntroIfActive,
    onBreathRelease: (pts) => {
      if (modals && modals.launchBreathWritingStar) {
        modals.launchBreathWritingStar(pts);
      }
    }
  });
  modals = setupModals({
    scene,
    camera,
    renderer,
    postFX,
    clock,
    state,
    sound,
    effects,
    mochiSystem,
    letterConstellation,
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
    letterConstellation,
    controls,
    modals,
    cancelIntroIfActive
  });

  // Resize Handler (Capped DPR <= 1.75 for crisp clarity + high FPS!)
  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h);
    postFX.resize(w, h, dpr);
    overlayCanvas.width = Math.round(w * dpr);
    overlayCanvas.height = Math.round(h * dpr);
    tree.setPixelRatio(dpr);
    environment.setPixelRatio(dpr);
    dreamscape.setPixelRatio(dpr);
    effects.setPixelRatio(dpr);
  }
  window.addEventListener('resize', handleResize);
  handleResize();

  const openingCurtain = document.getElementById('openingCurtain');
  if (openingCurtain) {
    requestAnimationFrame(() => {
      setTimeout(() => openingCurtain.classList.add('revealed'), 40);
      setTimeout(() => { openingCurtain.style.display = 'none'; }, 700);
    });
  }
  startCinemaOpening();

  // Master 60fps Loop
  const tmpOrbitPos = new THREE.Vector3();
  const tmpOrbitLook = new THREE.Vector3();
  const tmpPovPos = new THREE.Vector3();
  const tmpPovLook = new THREE.Vector3();
  const tmpLookLerp = new THREE.Vector3();
  const globeCenter = new THREE.Vector3(0, SNOW_GLOBE_CENTER_Y, 0);
  let frameCounter = 0;

  function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    // Smooth Chord-Driven Harmonic Color Mood
    const chordRate = Math.min(1, dt * 1.45);
    chordSkyCol.lerp(targetChordSkyCol, chordRate);
    chordStarCol.lerp(targetChordStarCol, chordRate);
    chordWarmth = lerp(chordWarmth, targetChordWarmth, chordRate);

    // Smooth Snow-Globe Shake Decay
    state.globeShakeEnergy = Math.max(0, (state.globeShakeEnergy || 0) - dt * 0.42);

    // Smooth Time-Warp & Lake Mirror-World Crossing Progress (0 = Winter Snow, 1 = Summer Sakura Mirror!)
    state.timeWarpPulse = Math.max(0, state.timeWarpPulse - dt * 0.24);
    const warpTarget = state.timeWarpActive ? 1.0 : state.timeWarpPulse;
    state.timeWarpBlend = lerp(state.timeWarpBlend, warpTarget, Math.min(1, dt * 3.2));

    const mirrorTarget = state.mirrorWorldActive ? 1.0 : 0.0;
    const mirrorStep = dt * 0.68; // Graceful ~1.45s water-surface plunge & flip!
    if (Math.abs(mirrorTarget - state.mirrorFlipProgress) <= mirrorStep) {
      state.mirrorFlipProgress = mirrorTarget;
    } else {
      state.mirrorFlipProgress += Math.sign(mirrorTarget - state.mirrorFlipProgress) * mirrorStep;
    }
    const pFlip = state.mirrorFlipProgress;
    // Peak crossing intensity right as camera pierces the lake surface (pFlip ~ 0.5)
    const waterCross = Math.pow(Math.sin(pFlip * Math.PI), 1.6);
    state.seasonBlend = smoothstep(0.32, 0.68, pFlip);

    // Smooth Windowsill Outro Reveal Blend
    state.outroBlend = lerp(state.outroBlend, state.outroActive ? 1.0 : 0.0, Math.min(1, dt * 2.2));

    state.audioPulse = Math.max(0, state.audioPulse - dt * 2.5);
    state.auroraBoost = lerp(state.auroraBoost, 0, dt * 1.5);
    state.resonance = Math.max(0, state.resonance - dt * (state.autoConcert ? 0.04 : 0.065));
    state.pointerSpeed *= Math.exp(-8.0 * dt);

    const lens = CAMERA_LENSES[state.lensIdx] || CAMERA_LENSES[0];
    const lensDist = state.lensDists[state.lensIdx] ?? lens.dist;
    const portraitBoost = camera.aspect < 0.85 ? clamp((0.85 - camera.aspect) * 8.0 + 1.6, 1.6, 4.8) : 0.0;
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

      // Dissolve "奶 树" title card cleanly during cloud dive BEFORE lyrics appear!
      if (state.titleCardVisible && rawT >= 0.48) {
        state.titleCardVisible = false;
        document.body.classList.remove('title-card-active');
      }

      if (!introDiveSwellPlayed && state.introElapsed >= 2.05) {
        introDiveSwellPlayed = true;
        sound.playOrbitalDiveSwell();
      }

      // Smooth camera plunge into Earth's night beacon -> clouds part onto the Snow Globe
      const emergeT = smoothstep(0.58, 1.0, rawT);
      const emergeEase = 1 - Math.pow(1 - emergeT, 3);
      state.camDistCur = lerp(9.2 + portraitBoost * 0.45, lensDist + portraitBoost, emergeEase);
      state.camYCur = lerp(4.15, lens.camY, emergeEase);
      state.lookYCur = lerp(4.05, lens.lookY, emergeEase);
      orbitOffsetX = lerp(-0.35, 0.0, smoothstep(0.0, 0.58, rawT));

      if (rawT >= 0.58) {
        if (!sanctuaryRevealed) {
          revealSanctuaryObjects({ hideEarth: false });
          state.auroraBoost = 0.62;
          tree.triggerEnergyWave();
          environment.triggerIceRipple(0, 0);
          environment.spawnShootingStar();
        }
        const bloomT = smoothstep(0.58, 0.86, rawT);
        const treeScale = 1.0 - Math.pow(1.0 - bloomT, 3) * 0.45;
        worldPivot.scale.setScalar(Math.max(0.55, treeScale));
        state.yaw = lerp(-0.62, -0.24, smoothstep(0.58, 1.0, rawT));
      }

      if (!introChromeShown && rawT >= 0.88) {
        introChromeShown = true;
        document.body.classList.remove('intro-active');
      }

      if (rawT >= 1.0) {
        state.introActive = false;
        state.titleCardVisible = false;
        state.yawVel = 0.0014;
        revealSanctuaryObjects({ hideEarth: true });
        document.body.classList.remove('intro-active', 'title-card-active');
        if (state.guideMode) {
          constellations.pickNextGuideTarget(mochiSystem.mochiItems, null);
        }
      }
    } else {
      if (!state.outroActive && state.outroBlend < 0.01 && (earthIntro.earthGroup.visible || !worldPivot.visible)) {
        revealSanctuaryObjects({ hideEarth: true });
      }
      if (!state.isDraggingScene && !state.draggedMochi && !state.sitPovActive && !state.breathWriteActive) {
        const autoSpeed = state.cinemaTour ? 0.0026 : lerp(0.0014, -0.0052, state.timeWarpBlend);
        state.yawVel = lerp(state.yawVel, autoSpeed, dt * 2.0);
        state.yaw += state.yawVel;
      }
      state.pitchOffset = lerp(state.pitchOffset, state.targetPitchOffset, dt * 4.5);

      let baseTargetDist = lerp(lensDist + portraitBoost, 24.0 + portraitBoost * 0.65, state.outroBlend);
      let baseTargetCamY = lerp(lens.camY + state.pitchOffset * 2.2, 4.95, state.outroBlend);
      let baseTargetLookY = lerp(lens.lookY, 3.35, state.outroBlend);

      // Automated IMAX Cinema Tour Choreography (44s continuous showcase loop)
      if (state.cinemaTour) {
        state.cinemaClock = (state.cinemaClock + dt) % 44.0;
        const ct = state.cinemaClock;
        const wantOutro = ct >= 32.0 && ct < 41.0;
        if (state.outroActive !== wantOutro) {
          state.outroActive = wantOutro;
          const outSw = document.getElementById('outroRevealSwitch');
          if (outSw) outSw.checked = wantOutro;
        }
        if (ct < 10.0) {
          // Act 1: Heroic Snow Globe orbit showing sculpted base & crystal-clear summer sakura reflection
          baseTargetDist = 18.6 + portraitBoost;
          baseTargetCamY = 4.55;
          baseTargetLookY = 2.55;
        } else if (ct < 21.0) {
          // Act 2: Glide straight THROUGH the glass sphere into the Snow Globe (audio opens up!)
          baseTargetDist = 4.45;
          baseTargetCamY = 3.95 + Math.sin(ct * 0.45) * 0.55;
          baseTargetLookY = 3.95;
        } else if (ct < 32.0) {
          // Act 3: Skim low across the mirror lake watching opposite-season reflection
          baseTargetDist = 14.4 + portraitBoost * 0.5;
          baseTargetCamY = 1.75;
          baseTargetLookY = 2.95;
        } else {
          // Act 4: Pull back to the Moonlit Windowsill revealing the engraved 奶树 base & Earth!
          baseTargetDist = lerp(18.6 + portraitBoost, 24.2 + portraitBoost * 0.65, state.outroBlend);
          baseTargetCamY = lerp(4.55, 5.05, state.outroBlend);
          baseTargetLookY = 3.35;
        }
      }

      const camLerpRate = state.cinemaTour ? 1.35 : 4.2;
      state.camDistCur = lerp(state.camDistCur, baseTargetDist, Math.min(1, dt * camLerpRate));
      state.camYCur = lerp(state.camYCur, baseTargetCamY, Math.min(1, dt * camLerpRate));
      state.lookYCur = lerp(state.lookYCur, baseTargetLookY, Math.min(1, dt * camLerpRate));
    }

    // Gentle Palette + Chord Harmonic Drift (stays strictly inside cohesive Indigo + Warm Gold family)
    if (!state.introActive || sanctuaryRevealed) {
      const musicFlowSpeed = 0.010 + state.audioPulse * 0.032 + state.resonance * 0.020;
      state.paletteFlowTarget += dt * musicFlowSpeed;
    }
    state.paletteFlow = lerp(state.paletteFlow, state.paletteFlowTarget, Math.min(1, dt * 0.75));
    blendPaletteTargets(state.paletteFlow);

    const cRate = Math.min(1, dt * 2.2);
    starPointLight.color.copy(chordStarCol);
    starPointLight.intensity = 1.95 + state.audioPulse * 0.45 + state.resonance * 0.35 + (state.treeLitProgress || 0) * 0.35;

    // Eye Tracking & Blink Atlas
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

    // Camera Dive Through the Mirror Lake Surface during Season Flip!
    const plungeCamY = lerp(state.camYCur, 0.14, waterCross * 0.92);
    const plungeDist = state.camDistCur - waterCross * 2.4;
    tmpOrbitPos.set(orbitOffsetX, plungeCamY, plungeDist);
    tmpOrbitLook.set(0, lerp(state.lookYCur, 1.85, waterCross * 0.7), 0);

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
      camera.up.set(0, 1, 0);
      camera.lookAt(tmpLookLerp);
    } else {
      camera.position.copy(tmpOrbitPos);
      const rollAngle = Math.sin(pFlip * Math.PI) * Math.PI;
      camera.up.set(Math.sin(rollAngle), Math.cos(rollAngle), 0);
      camera.lookAt(tmpOrbitLook);
    }

    // Snow-Globe Acoustic Immersion: Outside glass = muffled music-box low-pass; Inside globe = crystal open!
    const distToGlobe = camera.position.distanceTo(globeCenter);
    const insideTarget = state.introActive
      ? 0.0
      : (1.0 - smoothstep(SNOW_GLOBE_RADIUS - 0.75, SNOW_GLOBE_RADIUS + 1.05, distToGlobe));
    state.insideGlobeFactor = lerp(state.insideGlobeFactor, insideTarget, Math.min(1, dt * 5.0));
    sound.setGlobeImmersion(state.insideGlobeFactor);

    worldPivot.updateMatrixWorld();

    // Frame-clocked opening notes (lyrics strictly staggered until title card has dissolved!)
    if (state.introActive && introNextNoteIdx < INTRO_NOTE_TIMES.length && state.introElapsed >= INTRO_NOTE_TIMES[introNextNoteIdx]) {
      const k = introNextNoteIdx;
      introNextNoteIdx += 1;
      const pan = ((k % 4) - 1.5) * 0.22;
      const noteInfo = sound.playTimeMachineStep(pan, { fromAuto: true });
      if (noteInfo.audible) introNotesAudiblyPlayed += 1;
      state.resonance = clamp(state.resonance + 0.08, 0, 1);

      if (k < 4 || !sanctuaryRevealed) {
        if (!state.titleCardVisible) constellations.showLyricHud(noteInfo);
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
          environment.triggerIceRipple(clamp(wp.x * 0.65, -5.5, 5.5), clamp(wp.z * 0.65, -5.5, 5.5));
        }
      }
    }

    // Update Windowsill Outro & Exterior Earth Backdrop
    windowSill.update(state.outroBlend, elapsed);
    if (!state.introActive) {
      earthIntro.setOutroBackdrop(state.outroBlend, elapsed);
      environment.iceMirror.visible = worldPivot.visible && state.outroBlend < 0.78;
    }

    // Update All Scene Subsystems
    environment.update(dt, elapsed, paletteTargets, cRate, spaceDarkness, chordSkyCol);
    dreamscape.update(dt, elapsed, paletteTargets, cRate, spaceDarkness);
    if (worldPivot.visible) {
      tree.update(dt, elapsed, paletteTargets, cRate, chordStarCol);
      mochiSystem.update(dt, elapsed, paletteTargets, cRate, chordStarCol);
    } else {
      tree.glassScene.visible = false;
    }
    effects.update(dt, elapsed);
    constellations.update(dt, mochiSystem.mochiItems);
    letterConstellation.update(dt, elapsed, camera, spaceDarkness);

    // =========================================================================
    // Real Planar Mirror-Lake Reflection Pass (Renders the OPPOSITE SEASON!)
    // Updates every 2nd frame at steady state (every frame during water-crossing)
    // =========================================================================
    frameCounter += 1;
    const shouldUpdateRefl = (frameCounter % 2 === 0) || waterCross > 0.01 || frameCounter <= 4;
    if (shouldUpdateRefl && worldPivot.visible && environment.iceMirror.visible && waterCross < 0.82 && !state.introActive) {
      const oppSeason = 1.0 - state.seasonBlend;
      const prevSillVis = windowSill.sillGroup.visible;
      environment.renderLakeReflection(renderer, scene, camera, {
        onEnterReflection: () => {
          windowSill.sillGroup.visible = false;
          environment.applySeasonVisuals(oppSeason, { isReflectionPass: true });
          dreamscape.applySeasonVisuals(oppSeason);
          tree.applySeasonVisuals(oppSeason);
        },
        onExitReflection: () => {
          windowSill.sillGroup.visible = prevSillVis;
          environment.applySeasonVisuals(state.seasonBlend, { isReflectionPass: false });
          dreamscape.applySeasonVisuals(state.seasonBlend);
          tree.applySeasonVisuals(state.seasonBlend);
        }
      });
    }

    // =========================================================================
    // Project Bethlehem Star to Screen UV (Volumetric Tyndall Light Shafts)
    // + Dynamic Rack-Focus DoF (Crisp Whole Tree at Rest -> Follows Plucked Nailong!)
    // =========================================================================
    let starScreenUv = null;
    let godRayStrength = 0.0;
    if (worldPivot.visible && !state.introActive && state.spatialMode === 'tree') {
      const starW = new THREE.Vector3();
      tree.starGroup.getWorldPosition(starW);
      const starProj = starW.clone().project(camera);
      if (starProj.z < 1.0 && starProj.z > -1.0) {
        starScreenUv = {
          x: starProj.x * 0.5 + 0.5,
          y: starProj.y * 0.5 + 0.5
        };
        godRayStrength = (0.46 + state.audioPulse * 0.16 + (state.treeLitProgress || 0) * 0.18) * (1.0 - state.outroBlend * 0.45);
      }
    }

    // Update dynamic rack-focus DoF distance & blend
    if (state.rackFocusHold > 0 && state.rackFocusMochi && !state.introActive && !state.breathWriteActive) {
      state.rackFocusHold = Math.max(0, state.rackFocusHold - dt);
      const mWp = new THREE.Vector3();
      state.rackFocusMochi.rig.hitMesh.getWorldPosition(mWp);
      const mDist = clamp(camera.position.distanceTo(mWp), 2.0, 34.0);
      state.rackFocusDist = lerp(state.rackFocusDist || distToGlobe, mDist, Math.min(1, dt * 6.5));
      state.rackFocusBlend = lerp(state.rackFocusBlend || 0, 1.0, Math.min(1, dt * 5.2));
    } else {
      state.rackFocusDist = lerp(state.rackFocusDist || distToGlobe, Math.max(3.2, distToGlobe), Math.min(1, dt * 3.5));
      state.rackFocusBlend = lerp(state.rackFocusBlend || 0, 0.0, Math.min(1, dt * 2.4));
    }

    const bloomStrength = 0.24 + state.audioPulse * 0.08 + state.resonance * 0.08 + (state.treeLitProgress || 0) * 0.06;
    const focusDist = Math.max(2.5, state.rackFocusDist || distToGlobe);
    const dofStrength = state.introActive || state.breathWriteActive ? 0.0 : lerp(0.85, 0.45, state.outroBlend);

    postFX.render(scene, camera, elapsed, bloomStrength, state.bloomEnabled, {
      timeWarp: state.timeWarpBlend,
      diveVeil,
      waterCross,
      focusDist,
      rackFocus: state.rackFocusBlend,
      dofStrength,
      chordWarmth,
      seasonBlend: state.seasonBlend,
      starScreenUv,
      godRayStrength,
      glassScene: tree.glassScene,
      glassUniforms: tree.snowGlobeUniforms
    });
  }

  animate();
  setTimeout(pulseAura, 350);
}

bootstrap();
