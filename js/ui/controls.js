/* global THREE */
import { clamp, pulseAura } from '../utils.js';
import { CAMERA_LENSES, HAUTE_PALETTES } from '../config.js';

const TIP_DICTIONARY = {
  '写火漆信': '写火漆信',
  '空间音效': '空间音效',
  '显示界面': '显示界面',
  '随机灵感': '随机灵感',
  '复制链接': '复制链接',
  '下载海报': '下载海报'
};

export function setupControls({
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
}) {
  const { foliageUniforms, snowGlobeMesh, triggerEnergyWave } = tree;
  const { snowMat, triggerIceRipple } = environment;
  const {
    mochiItems,
    partySeats,
    syncNavigationUI,
    setSpatialMode,
    setGatherParty,
    dispenseNewMochiOntoTree,
    triggerSuperMochiBurst,
    triggerMochiDominoWave,
    triggerTimeMachineClimax,
    updateLeverVisuals
  } = mochiSystem;

  function syncPressedGroup(selector, activeEl) {
    document.querySelectorAll(selector).forEach((el) => {
      const isActive = el === activeEl;
      el.classList.toggle('active', isActive);
      el.setAttribute('aria-pressed', String(isActive));
    });
  }

  let zenTimer = null;
  function wakeUI() {
    document.body.classList.remove('zen-idle');
    if (zenTimer) clearTimeout(zenTimer);
    zenTimer = setTimeout(() => {
      if (!document.getElementById('atelierDrawer').classList.contains('open') &&
          !document.getElementById('cardStudioModal').classList.contains('open') &&
          !document.getElementById('cardViewerModal').classList.contains('open') &&
          !document.getElementById('postcardModal').classList.contains('open')) {
        document.body.classList.add('zen-idle');
      }
    }, 6500);
  }
  wakeUI();

  // Starlight Guide Mode Toggle (G key or Atelier switch)
  const guideModeSwitch = document.getElementById('guideModeSwitch');
  function setGuideMode(on) {
    state.guideMode = Boolean(on);
    if (guideModeSwitch) guideModeSwitch.checked = state.guideMode;
    if (state.guideMode && !state.introActive) {
      constellations.pickNextGuideTarget(mochiItems, null);
    }
    sound.playFoley('click');
    pulseAura();
  }
  if (guideModeSwitch) {
    guideModeSwitch.addEventListener('change', (e) => {
      e.stopPropagation();
      wakeUI();
      sound.unlockAndEnable();
      setGuideMode(Boolean(guideModeSwitch.checked));
    });
  }

  // Replay 3-Act Earth -> MochiTree Cinematic Opening (O key or Drawer button)
  function replayCinemaOpening() {
    wakeUI();
    sound.unlockAndEnable();
    setAtelierOpen(false);
    if (startCinemaOpening) startCinemaOpening();
  }
  const cinemaIntroBtn = document.getElementById('cinemaIntroBtn');
  if (cinemaIntroBtn) {
    cinemaIntroBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      replayCinemaOpening();
    });
  }

  // Time Warp / Time Rewind Toggle (T key or Drawer switch)
  const timeWarpSwitch = document.getElementById('timeWarpSwitch');
  function setTimeWarp(on) {
    sound.unlockAndEnable();
    state.timeWarpActive = Boolean(on);
    document.body.classList.toggle('time-warp-active', state.timeWarpActive);
    if (timeWarpSwitch) timeWarpSwitch.checked = state.timeWarpActive;
    sound.playTimeWarp(state.timeWarpActive);
    triggerIceRipple(0, 0);
    triggerEnergyWave();
    pulseAura();
  }
  if (timeWarpSwitch) {
    timeWarpSwitch.addEventListener('change', (e) => {
      e.stopPropagation();
      wakeUI();
      if (cancelIntroIfActive) cancelIntroIfActive();
      setTimeWarp(Boolean(timeWarpSwitch.checked));
    });
  }

  document.getElementById('islandOrbBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    if (cancelIntroIfActive) cancelIntroIfActive();
    sound.unlockAndEnable();
    sound.playFoley('click');
    state.lensIdx = 0;
    state.lensDists = CAMERA_LENSES.map((l) => l.dist);
    state.targetPitchOffset = 0;
    state.sitPovActive = false;
    document.querySelectorAll('.cam-lens-btn').forEach((b) => {
      const act = b.dataset.lens === '0';
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', String(act));
    });
    if (state.spatialMode !== 'tree') setSpatialMode('tree', true);
    syncNavigationUI();
    pulseAura();
  });

  document.querySelectorAll('.nailong-pose-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      if (cancelIntroIfActive) cancelIntroIfActive();
      sound.unlockAndEnable();
      if (state.spatialMode !== 'tree') setSpatialMode('tree', true);
      state.nailongPose = btn.dataset.pose || 'hang';
      if (state.nailongPose === 'stack') state.gatherActive = false;
      syncPressedGroup('.nailong-pose-btn', btn);
      triggerMochiDominoWave();
      syncNavigationUI();
    });
  });

  document.getElementById('nailongWaveBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    if (cancelIntroIfActive) cancelIntroIfActive();
    triggerMochiDominoWave();
  });

  const fireworksBtn = document.getElementById('fireworksBtn');
  if (fireworksBtn) {
    fireworksBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      if (cancelIntroIfActive) cancelIntroIfActive();
      setAtelierOpen(false);
      effects.launchFireworkVolley(4);
      triggerEnergyWave();
    });
  }

  const zenRestoreBtn = document.getElementById('zenRestoreBtn');
  if (zenRestoreBtn) zenRestoreBtn.inert = true;

  function setPureZen(on) {
    state.pureZen = Boolean(on);
    document.body.classList.toggle('pure-zen', state.pureZen);
    if (zenRestoreBtn) zenRestoreBtn.inert = !state.pureZen;
    if (state.pureZen) setAtelierOpen(false);
  }

  if (zenRestoreBtn) {
    zenRestoreBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setPureZen(false);
      wakeUI();
      sound.playFoley('click');
    });
  }

  const pureZenBtn = document.getElementById('pureZenBtn');
  if (pureZenBtn) {
    pureZenBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.unlockAndEnable();
      sound.playFoley('click');
      setPureZen(true);
    });
  }

  document.getElementById('partyGatherBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    if (cancelIntroIfActive) cancelIntroIfActive();
    setGatherParty(!state.gatherActive);
  });

  document.querySelectorAll('.spatial-mode-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      if (cancelIntroIfActive) cancelIntroIfActive();
      setSpatialMode(btn.dataset.mode || 'tree');
    });
  });

  // Sync both footer mood pills & mobile-drawer mood pills
  function selectMood(moodVal) {
    state.mood = moodVal || 'smirk';
    document.querySelectorAll('.mood-btn, .drawer-mood-btn').forEach((b) => {
      const act = b.dataset.mood === state.mood;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', String(act));
    });
    atlas.update(state.smoothLookX, state.smoothLookY, state.blinkAmount, state.mood, state.glazeEdition, true);
    mochiItems.forEach((m) => { m.squishVel -= 2.0; });
    sound.playFoley('bounce', 0.6);
    pulseAura();
  }

  document.querySelectorAll('.mood-btn, .drawer-mood-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      if (cancelIntroIfActive) cancelIntroIfActive();
      sound.unlockAndEnable();
      selectMood(btn.dataset.mood);
    });
  });

  document.querySelectorAll('.glaze-pebble').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      if (cancelIntroIfActive) cancelIntroIfActive();
      sound.unlockAndEnable();
      state.glazeEdition = btn.dataset.glaze || 'classic';
      document.querySelectorAll('.glaze-pebble').forEach((b) => {
        const sel = b === btn;
        b.classList.toggle('selected', sel);
        b.setAttribute('aria-pressed', String(sel));
      });
      atlas.update(state.smoothLookX, state.smoothLookY, state.blinkAmount, state.mood, state.glazeEdition, true);
      mochiItems.forEach((m) => { m.squishVel -= 2.2; });
      sound.playFoley('reveal');
      pulseAura();
    });
  });

  document.querySelectorAll('.cam-lens-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      if (cancelIntroIfActive) cancelIntroIfActive();
      sound.unlockAndEnable();
      sound.playFoley('click');
      state.lensIdx = parseInt(btn.dataset.lens || '0', 10) || 0;
      state.sitPovActive = false;
      syncPressedGroup('.cam-lens-btn', btn);
      syncNavigationUI();
    });
  });

  // Frame-rate-independent dispenser animation (~180ms) with re-entrancy & lever guard
  let isDispensingAnim = false;
  function runAnimatedLeverDispense() {
    if (isDispensingAnim) return;
    if (cancelIntroIfActive) cancelIntroIfActive();
    isDispensingAnim = true;
    state.isDraggingLever = true;
    wakeUI();
    sound.unlockAndEnable();
    sound.playFoley('extrude');
    const startMs = performance.now();
    const durationMs = 180;
    const anim = (now) => {
      const t = clamp((now - startMs) / durationMs, 0, 1);
      if (t < 1.0) {
        updateLeverVisuals(t);
        requestAnimationFrame(anim);
      } else {
        dispenseNewMochiOntoTree();
        updateLeverVisuals(0);
        state.isDraggingLever = false;
        isDispensingAnim = false;
      }
    };
    requestAnimationFrame(anim);
  }

  document.getElementById('btnInstantDispense').addEventListener('click', (e) => {
    e.stopPropagation();
    runAnimatedLeverDispense();
  });

  document.getElementById('superBurstBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    if (cancelIntroIfActive) cancelIntroIfActive();
    triggerSuperMochiBurst();
  });

  document.getElementById('cheersToastBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    sound.unlockAndEnable();
    pulseAura();
    partySeats.forEach((s, idx) => {
      s.occupied = true;
      setTimeout(() => {
        if (mochiItems[idx]) {
          mochiItems[idx].hopVel = 3.0;
          mochiItems[idx].squishVel = -4.6;
          mochiItems[idx].spinTarget += Math.PI * 2;
        }
        sound.playFoley('celesta', idx / 12);
      }, idx * 34);
    });
    syncNavigationUI();
  });

  document.getElementById('sitPovBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    if (cancelIntroIfActive) cancelIntroIfActive();
    sound.unlockAndEnable();
    pulseAura();
    state.sitPovActive = !state.sitPovActive;
    state.sitLookYaw = 0;
    state.sitLookPitch = 0.18;
    sound.playFoley('bounce', 0.5);
    syncNavigationUI();
  });

  document.getElementById('returnTreeBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    setGatherParty(false);
  });

  // Atelier Drawer & Rheology Curve (with inert keyboard protection when closed)
  const atelierDrawer = document.getElementById('atelierDrawer');
  const atelierToggle = document.getElementById('atelierToggle');
  atelierDrawer.inert = true;

  function updateRheologyWaveSVG() {
    const pathEl = document.getElementById('rheologyWavePath');
    const fillEl = document.getElementById('rheologyWaveFill');
    if (!pathEl) return;
    const amp = 4 + state.bounciness * 15;
    const cycles = 1.8 + state.wiggleTempo * 3.2;
    const pts = [];
    for (let x = 4; x <= 236; x += 4) {
      const u = (x - 4) / 232;
      const env = Math.exp(-u * (3.2 - state.bounciness * 2.0));
      const y = 22 - Math.cos(u * cycles * Math.PI * 2) * amp * env;
      pts.push(`${x},${y.toFixed(1)}`);
    }
    const dLine = 'M ' + pts.join(' L ');
    pathEl.setAttribute('d', dLine);
    if (fillEl) fillEl.setAttribute('d', `${dLine} L 236,22 L 4,22 Z`);
  }
  updateRheologyWaveSVG();

  function setAtelierOpen(open) {
    atelierDrawer.classList.toggle('open', open);
    atelierDrawer.inert = !open;
    atelierToggle.classList.toggle('active', open);
    atelierToggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('atelier-open', open);
  }

  atelierToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    sound.unlockAndEnable();
    sound.playFoley('click');
    setAtelierOpen(!atelierDrawer.classList.contains('open'));
  });

  const atelierCloseBtn = document.getElementById('atelierCloseBtn');
  if (atelierCloseBtn) {
    atelierCloseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.playFoley('click');
      setAtelierOpen(false);
      atelierToggle.focus();
    });
  }

  // Dual-Entry Theme Persistence & Sync (§12.1: system | light | dark)
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const themeMoonSvg = document.getElementById('themeMoonSvg');
  const themeSunSvg = document.getElementById('themeSunSvg');
  const sysDarkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function getStoredThemeMode() {
    try {
      const t = localStorage.getItem('app-theme');
      if (t === 'light' || t === 'dark' || t === 'system') return t;
    } catch (_) {}
    return 'dark';
  }

  function isEffectiveDark(mode) {
    if (mode === 'dark') return true;
    if (mode === 'light') return false;
    return sysDarkQuery ? sysDarkQuery.matches : true;
  }

  function applyThemeMode(mode, persist = true) {
    if (mode === 'light' || mode === 'dark') {
      document.documentElement.dataset.theme = mode;
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    if (persist) {
      try { localStorage.setItem('app-theme', mode); } catch (_) {}
    }

    const dark = isEffectiveDark(mode);
    state.lightModeTarget = dark ? 0 : 1;

    if (themeMoonSvg) {
      if (dark) themeMoonSvg.setAttribute('hidden', '');
      else themeMoonSvg.removeAttribute('hidden');
    }
    if (themeSunSvg) {
      if (dark) themeSunSvg.removeAttribute('hidden');
      else themeSunSvg.setAttribute('hidden', '');
    }
    if (themeToggleBtn) {
      const tip = dark ? '切换浅色' : '切换深色';
      themeToggleBtn.setAttribute('aria-label', tip);
      themeToggleBtn.setAttribute('data-tip', tip);
      themeToggleBtn.setAttribute('aria-pressed', String(dark));
    }
    document.querySelectorAll('.theme-mode-btn').forEach((btn) => {
      const act = btn.dataset.themePick === mode;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-pressed', String(act));
    });
    window.dispatchEvent(new CustomEvent('app-theme-change', { detail: mode }));
  }

  applyThemeMode(getStoredThemeMode(), false);

  if (sysDarkQuery && typeof sysDarkQuery.addEventListener === 'function') {
    sysDarkQuery.addEventListener('change', () => {
      if (getStoredThemeMode() === 'system') {
        applyThemeMode('system', false);
      }
    });
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      sound.unlockAndEnable();
      sound.playFoley('click');
      const curDark = isEffectiveDark(getStoredThemeMode());
      applyThemeMode(curDark ? 'light' : 'dark', true);
      pulseAura();
    });
  }

  document.querySelectorAll('.theme-mode-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      sound.unlockAndEnable();
      sound.playFoley('click');
      applyThemeMode(btn.dataset.themePick || 'dark', true);
      pulseAura();
    });
  });

  const bouncinessVal = document.getElementById('bouncinessVal');
  const wiggleVal = document.getElementById('wiggleVal');
  const shimmerVal = document.getElementById('shimmerVal');

  document.getElementById('bouncinessSlider').addEventListener('input', (e) => {
    const v = parseInt(e.target.value, 10);
    state.bounciness = clamp(v / 100, 0.15, 1.0);
    if (bouncinessVal) bouncinessVal.textContent = String(v);
    updateRheologyWaveSVG();
    mochiItems.forEach((m, i) => {
      if (i % 3 === 0) m.squishVel -= 1.5 * state.bounciness;
    });
  });

  document.getElementById('wiggleSlider').addEventListener('input', (e) => {
    const v = parseInt(e.target.value, 10);
    state.wiggleTempo = clamp(v / 100, 0.10, 1.0);
    if (wiggleVal) wiggleVal.textContent = String(v);
    updateRheologyWaveSVG();
  });

  const shimmerSlider = document.getElementById('shimmerSlider');
  if (shimmerSlider) {
    shimmerSlider.addEventListener('input', (e) => {
      const v = parseInt(e.target.value, 10);
      state.shimmerIntensity = clamp(v / 100, 0.2, 1.0);
      if (shimmerVal) shimmerVal.textContent = String(v);
      foliageUniforms.uShimmer.value = state.shimmerIntensity;
    });
  }

  function applyHautePalette(idx, fromAuto = false) {
    const safeIdx = ((idx % HAUTE_PALETTES.length) + HAUTE_PALETTES.length) % HAUTE_PALETTES.length;
    state.auroraIdx = safeIdx;
    const pal = HAUTE_PALETTES[safeIdx];

    paletteTargets.skyTop.set(pal.skyTop);
    paletteTargets.skyMid.set(pal.skyMid);
    paletteTargets.auroraA.set(pal.auroraA);
    paletteTargets.auroraB.set(pal.auroraB);
    paletteTargets.auroraC.set(pal.auroraC);
    pal.foliage.forEach((hex, i) => paletteTargets.foliage[i].set(hex));
    pal.ribbons.forEach((hex, i) => paletteTargets.ribbons[i].set(hex));
    pal.jewels.forEach((hex, i) => paletteTargets.jewels[i].set(hex));
    paletteTargets.lakeGlow.set(pal.lakeGlow);
    paletteTargets.lakeSecondary.set(pal.lakeSecondary);
    paletteTargets.starCore.set(pal.starCore);
    paletteTargets.starEmissive.set(pal.starEmissive);

    state.auroraBoost = fromAuto ? 0.45 : 0.72;
    triggerEnergyWave();

    document.querySelectorAll('.couture-orb-btn').forEach((b) => {
      const act = parseInt(b.dataset.palette || '0', 10) === safeIdx;
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', String(act));
    });
  }

  const autoSymphonyBtn = document.getElementById('autoSymphonyBtn');
  document.querySelectorAll('.couture-orb-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      if (cancelIntroIfActive) cancelIntroIfActive();
      sound.unlockAndEnable();
      const idx = clamp(parseInt(btn.dataset.palette || '0', 10), 0, HAUTE_PALETTES.length - 1);
      sound.playFoley('celesta', 0.35 + idx * 0.1);
      pulseAura();
      state.autoSymphony = false;
      if (autoSymphonyBtn) autoSymphonyBtn.checked = false;
      applyHautePalette(idx, false);
      triggerIceRipple(0, 0);
    });
  });

  if (autoSymphonyBtn) {
    autoSymphonyBtn.addEventListener('change', (e) => {
      e.stopPropagation();
      wakeUI();
      sound.unlockAndEnable();
      state.autoSymphony = Boolean(autoSymphonyBtn.checked);
      if (state.autoSymphony) {
        state.symphonyClock = 0;
        applyHautePalette((state.auroraIdx + 1) % HAUTE_PALETTES.length, true);
      }
      sound.playFoley('reveal');
      pulseAura();
    });
  }

  // Accessible Frosted Micro-Tooltip (§7.18)
  const hudTipEl = document.getElementById('appleHudTooltip');
  let activeTipOwner = null;
  function showHudTip(el) {
    if (!hudTipEl || !el) return;
    const text = el.getAttribute('data-tip') || TIP_DICTIONARY[el.getAttribute('aria-label') || ''];
    if (!text) return;
    if (activeTipOwner && activeTipOwner !== el) {
      activeTipOwner.removeAttribute('aria-describedby');
    }
    activeTipOwner = el;
    el.setAttribute('aria-describedby', 'appleHudTooltip');
    hudTipEl.textContent = text;
    const r = el.getBoundingClientRect();
    const cx = clamp(r.left + r.width * 0.5, 76, window.innerWidth - 76);
    const placeBelow = r.top < 72;
    const cy = placeBelow ? (r.bottom + 10) : (r.top - 34);
    hudTipEl.style.left = `${cx}px`;
    hudTipEl.style.top = `${cy}px`;
    hudTipEl.setAttribute('aria-hidden', 'false');
    hudTipEl.classList.add('visible');
  }
  function hideHudTip() {
    if (activeTipOwner) {
      activeTipOwner.removeAttribute('aria-describedby');
      activeTipOwner = null;
    }
    if (hudTipEl) {
      hudTipEl.classList.remove('visible');
      hudTipEl.setAttribute('aria-hidden', 'true');
    }
  }

  document.querySelectorAll('button, [data-tip]').forEach((el) => {
    el.addEventListener('pointerenter', () => showHudTip(el));
    el.addEventListener('pointerleave', hideHudTip);
    el.addEventListener('pointerdown', hideHudTip);
    el.addEventListener('focus', () => {
      if (el.matches(':focus-visible')) showHudTip(el);
    });
    el.addEventListener('blur', hideHudTip);
  });

  document.querySelectorAll('.weather-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.unlockAndEnable();
      sound.playFoley('click');
      state.weatherMode = parseInt(btn.dataset.weather || '0', 10) || 0;
      snowMat.size = state.weatherMode === 3 ? 0.19 : 0.135;
      syncPressedGroup('.weather-btn', btn);
    });
  });

  const snowGlobeBtn = document.getElementById('snowGlobeBtn');
  if (snowGlobeBtn) {
    snowGlobeBtn.addEventListener('change', (e) => {
      e.stopPropagation();
      if (cancelIntroIfActive) cancelIntroIfActive();
      sound.unlockAndEnable();
      state.snowGlobeEnabled = Boolean(snowGlobeBtn.checked);
      snowGlobeMesh.visible = true;
      sound.playFoley('reveal');
      pulseAura();
    });
  }

  // Time Machine Auto Concert (unhurried dreamy 3/4 waltz rhythm + synced 3D constellation strings)
  const autoConcertBtn = document.getElementById('autoConcertBtn');
  let autoMochiCursor = 0;

  function scheduleNextConcertStep() {
    if (!state.autoConcert) return;
    const m = mochiItems[autoMochiCursor % mochiItems.length];
    autoMochiCursor = (autoMochiCursor + 3) % Math.max(1, mochiItems.length);
    const pan = m ? clamp(m.curPos.x / 3.8, -0.75, 0.75) : 0;
    const noteInfo = sound.playTimeMachineStep(pan, { fromAuto: true });

    state.resonance = clamp(state.resonance + (noteInfo.chorus ? 0.08 : 0.055), 0, 1);

    if (m) {
      m.squishVel -= 3.2;
      m.velZ += 2.2;
      m.hoverGlow = 0.95;
      constellations.onTimeMachineNotePlayed(m, noteInfo);
      if (noteInfo.hasChordHit) {
        triggerIceRipple(clamp(m.curPos.x * 0.6, -5, 5), clamp(m.curPos.z * 0.6, -5, 5));
      }
    }

    if (noteInfo.climax) {
      triggerTimeMachineClimax();
      sound.playTimeWarp(true);
    }

    const delayMs = Math.round((noteInfo.nextDelayMs || 420) * 1.18);
    state.concertTimer = setTimeout(scheduleNextConcertStep, delayMs);
  }

  function setAutoConcert(on) {
    state.autoConcert = Boolean(on);
    if (autoConcertBtn) autoConcertBtn.checked = state.autoConcert;
    if (state.concertTimer) {
      clearTimeout(state.concertTimer);
      state.concertTimer = null;
    }
    if (state.autoConcert) {
      sound.cancelQuantizedQueue();
      constellations.resetChain();
      scheduleNextConcertStep();
    }
  }

  if (autoConcertBtn) {
    autoConcertBtn.addEventListener('change', (e) => {
      e.stopPropagation();
      if (cancelIntroIfActive) cancelIntroIfActive();
      sound.unlockAndEnable();
      setAutoConcert(Boolean(autoConcertBtn.checked));
      pulseAura();
    });
  }

  const cinemaTourBtn = document.getElementById('cinemaTourBtn');
  function setCinemaTour(on) {
    if (cancelIntroIfActive) cancelIntroIfActive();
    sound.unlockAndEnable();
    state.cinemaTour = Boolean(on);
    if (cinemaTourBtn) cinemaTourBtn.checked = state.cinemaTour;
    if (state.cinemaTour) {
      state.cinemaClock = 0;
      state.autoSymphony = true;
      if (autoSymphonyBtn) autoSymphonyBtn.checked = true;
      if (!state.autoConcert) setAutoConcert(true);
      effects.launchFireworkVolley(2);
    }
    sound.playFoley('reveal');
    pulseAura();
  }
  function toggleCinemaTour() {
    setCinemaTour(!state.cinemaTour);
  }
  if (cinemaTourBtn) {
    cinemaTourBtn.addEventListener('change', (e) => {
      e.stopPropagation();
      setCinemaTour(Boolean(cinemaTourBtn.checked));
    });
  }

  const bloomToggleBtn = document.getElementById('bloomToggleBtn');
  if (bloomToggleBtn) {
    bloomToggleBtn.addEventListener('change', (e) => {
      e.stopPropagation();
      sound.unlockAndEnable();
      state.bloomEnabled = Boolean(bloomToggleBtn.checked);
      sound.playFoley('click');
      pulseAura();
    });
  }

  document.getElementById('soundToggle').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    sound.toggle();
    pulseAura();
  });

  // Breath / Wind Gust Sensor (clean AudioContext lifecycle & async double-click guard)
  let breathStream = null;
  let breathCtx = null;
  let breathAnalyser = null;
  let breathRaf = 0;
  let isRequestingBreath = false;
  const breathBtn = document.getElementById('breathToggle');

  function stopBreathSensor() {
    state.breathEnabled = false;
    breathBtn.classList.remove('active');
    breathBtn.setAttribute('aria-pressed', 'false');
    if (breathRaf) {
      cancelAnimationFrame(breathRaf);
      breathRaf = 0;
    }
    if (breathStream) {
      breathStream.getTracks().forEach((t) => t.stop());
      breathStream = null;
    }
    if (breathCtx) {
      try { breathCtx.close(); } catch (_) {}
      breathCtx = null;
    }
    breathAnalyser = null;
  }

  function triggerBreezeSway() {
    mochiItems.forEach((m) => {
      m.velZ += (Math.random() - 0.3) * 4.2;
      m.squishVel -= 2.2;
    });
    sound.playFoley('reveal');
    triggerIceRipple(0.5, -0.3);
    pulseAura();
  }

  breathBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    wakeUI();
    if (cancelIntroIfActive) cancelIntroIfActive();
    sound.unlockAndEnable();

    if (state.breathEnabled) {
      stopBreathSensor();
      return;
    }
    if (isRequestingBreath) return;

    triggerBreezeSway();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;

    isRequestingBreath = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!isRequestingBreath) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      breathStream = stream;
      const AC = window.AudioContext || window.webkitAudioContext;
      breathCtx = new AC();
      const src = breathCtx.createMediaStreamSource(breathStream);
      breathAnalyser = breathCtx.createAnalyser();
      breathAnalyser.fftSize = 256;
      src.connect(breathAnalyser);
      const buf = new Uint8Array(breathAnalyser.frequencyBinCount);
      state.breathEnabled = true;
      breathBtn.classList.add('active');
      breathBtn.setAttribute('aria-pressed', 'true');

      const pollBreath = () => {
        if (!state.breathEnabled || !breathAnalyser) return;
        breathAnalyser.getByteFrequencyData(buf);
        let sum = 0;
        for (let i = 0; i < 32; i++) sum += buf[i];
        const level = sum / 32;
        if (level > 45) {
          const norm = clamp((level - 45) / 110, 0, 1);
          state.audioPulse = Math.max(state.audioPulse, norm * 0.9);
          state.auroraBoost = Math.max(state.auroraBoost, norm * 0.55);
        }
        if (level > 75) {
          mochiItems.forEach((m) => { m.velZ += 0.28; });
        }
        breathRaf = requestAnimationFrame(pollBreath);
      };
      breathRaf = requestAnimationFrame(pollBreath);
    } catch (_) {
      stopBreathSensor();
    } finally {
      isRequestingBreath = false;
    }
  });

  // Webcam MediaPipe Hand-Gesture Controller
  const gestureBtn = document.getElementById('gestureToggle');
  const webcamVideo = document.getElementById('webcamVideo');
  const handHud = document.getElementById('handHud');
  const handHudCanvas = document.getElementById('handHudCanvas');
  const hudCtx = handHudCanvas.getContext('2d');
  let mpHands = null;
  let camStream = null;
  let gestureRaf = 0;
  let busyFrame = false;

  gestureBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    wakeUI();
    if (cancelIntroIfActive) cancelIntroIfActive();
    sound.unlockAndEnable();
    pulseAura();

    if (state.gestureEnabled) {
      state.gestureEnabled = false;
      gestureBtn.classList.remove('active');
      gestureBtn.setAttribute('aria-pressed', 'false');
      handHud.classList.remove('visible');
      if (gestureRaf) cancelAnimationFrame(gestureRaf);
      if (camStream) {
        camStream.getTracks().forEach((t) => t.stop());
        camStream = null;
      }
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof window.Hands !== 'function') return;

    try {
      camStream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
      webcamVideo.srcObject = camStream;
      await webcamVideo.play();

      if (!mpHands) {
        mpHands = new window.Hands({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}`
        });
        mpHands.setOptions({ maxNumHands: 1, modelComplexity: 0, minDetectionConfidence: 0.55, minTrackingConfidence: 0.55 });
        mpHands.onResults((res) => {
          hudCtx.clearRect(0, 0, handHudCanvas.width, handHudCanvas.height);
          const lms = res && res.multiHandLandmarks;
          if (!lms || !lms.length) return;
          const lm = lms[0];
          hudCtx.fillStyle = '#7a96ff';
          lm.forEach((pt) => {
            hudCtx.beginPath();
            hudCtx.arc((1 - pt.x) * handHudCanvas.width, pt.y * handHudCanvas.height, 3, 0, Math.PI * 2);
            hudCtx.fill();
          });
          state.pointerNormX = ((1 - lm[8].x) - 0.5) * 2;
          state.pointerNormY = -(lm[8].y - 0.5) * 2;
          const openSpan = Math.hypot(lm[8].x - lm[0].x, lm[8].y - lm[0].y);
          if (openSpan > 0.36 && state.spatialMode === 'tree') setSpatialMode('nebula');
          else if (openSpan < 0.19 && state.spatialMode === 'nebula') setSpatialMode('tree');
        });
      }

      state.gestureEnabled = true;
      gestureBtn.classList.add('active');
      gestureBtn.setAttribute('aria-pressed', 'true');
      handHud.classList.add('visible');

      const loop = async () => {
        if (!state.gestureEnabled) return;
        if (webcamVideo.readyState >= 2 && !busyFrame) {
          busyFrame = true;
          try { await mpHands.send({ image: webcamVideo }); } catch (_) {}
          busyFrame = false;
        }
        gestureRaf = requestAnimationFrame(loop);
      };
      gestureRaf = requestAnimationFrame(loop);
    } catch (_) {}
  });

  return {
    wakeUI,
    setAtelierOpen,
    setAutoConcert,
    setPureZen,
    setGuideMode,
    replayCinemaOpening,
    setTimeWarp,
    toggleCinemaTour,
    applyHautePalette,
    runAnimatedLeverDispense,
    hideHudTip
  };
}
