/* global THREE */
import { clamp, pulseAura } from '../utils.js';
import { CAMERA_LENSES } from '../config.js?v=6';

const TIP_DICTIONARY = {
  '火漆信': '火漆信',
  '空间音效': '空间音效',
  '随机灵感': '随机灵感',
  '复制链接': '复制链接',
  '星光共鸣': '星光共鸣',
  '撤回此信': '撤回此信'
};

export function setupControls({
  state,
  sound,
  atlas,
  tree,
  environment,
  mochiSystem,
  constellations,
  startCinemaOpening,
  cancelIntroIfActive
}) {
  const { triggerEnergyWave } = tree;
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
      const drawer = document.getElementById('atelierDrawer');
      const letterModal = document.getElementById('letterModal');
      if ((!drawer || !drawer.classList.contains('open')) &&
          (!letterModal || !letterModal.classList.contains('open'))) {
        document.body.classList.add('zen-idle');
      }
    }, 6500);
  }
  wakeUI();

  // Starlight Guide Mode Toggle (G key or Drawer switch)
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

  // Song Selector (Time Machine / Ed Sheeran — In Other Words)
  function selectSong(songId, { preview = true } = {}) {
    const song = sound.setSong(songId);
    if (!song) return;
    state.songId = song.id;
    document.title = `MochiTree — ${song.title}`;
    document.querySelectorAll('.song-pick-btn').forEach((btn) => {
      const act = btn.dataset.song === song.id;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-pressed', String(act));
    });
    constellations.resetChain();
    triggerIceRipple(0, 0);
    pulseAura();

    if (preview) {
      if (state.autoConcert) {
        if (state.concertTimer) {
          clearTimeout(state.concertTimer);
          state.concertTimer = null;
        }
        scheduleNextConcertStep();
      } else {
        const noteInfo = sound.playTimeMachineStep(0, { fromAuto: false });
        const target = constellations.getGuideTarget() || mochiItems[0];
        if (target && !state.introActive) {
          target.squishVel -= 2.6;
          target.hopVel = 1.1;
          target.hoverGlow = 1.0;
          constellations.onTimeMachineNotePlayed(target, noteInfo, { isGuidedHit: true });
        } else {
          constellations.showLyricHud(noteInfo);
        }
      }
    }
  }

  document.querySelectorAll('.song-pick-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      if (cancelIntroIfActive) cancelIntroIfActive();
      sound.unlockAndEnable();
      selectSong(btn.dataset.song || 'time-machine', { preview: true });
    });
  });

  // Replay Cosmic Opening via keyboard 'O'
  function replayCinemaOpening() {
    wakeUI();
    sound.unlockAndEnable();
    setAtelierOpen(false);
    if (startCinemaOpening) startCinemaOpening();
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

  document.getElementById('nailongWaveBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    if (cancelIntroIfActive) cancelIntroIfActive();
    triggerMochiDominoWave();
  });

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

  // Sync footer mood pills & mobile-drawer mood pills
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

  // Frame-rate-independent dispenser animation (~180ms)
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

  // Starlight Drawer (with inert keyboard protection when closed)
  const atelierDrawer = document.getElementById('atelierDrawer');
  const atelierToggle = document.getElementById('atelierToggle');
  atelierDrawer.inert = true;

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

  // Accessible Frosted Micro-Tooltip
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
    el.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      showHudTip(el);
    });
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

  // Auto Concert (unhurried dreamy rhythm + synced 3D constellation strings)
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

  document.getElementById('soundToggle').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    sound.toggle();
    pulseAura();
  });

  return {
    wakeUI,
    setAtelierOpen,
    setAutoConcert,
    setGuideMode,
    selectSong,
    replayCinemaOpening,
    setTimeWarp,
    runAnimatedLeverDispense,
    hideHudTip
  };
}
