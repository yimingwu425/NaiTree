/* global THREE */
import { clamp, pulseAura } from '../utils.js';
import { CAMERA_LENSES } from '../config.js?v=13';

const TIP_DICTIONARY = {
  '火漆信': '火漆信',
  '空间音效': '空间音效',
  '随机灵感': '随机灵感',
  '复制链接': '复制链接',
  '星光共鸣': '星光共鸣',
  '撤回此信': '撤回此信'
};

export function setupControls({
  renderer,
  state,
  sound,
  atlas,
  tree,
  environment,
  mochiSystem,
  constellations,
  startCinemaOpening,
  cancelIntroIfActive,
  onBreathRelease = null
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
    lightUpMochi,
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

  function showWhisperToast(msg, duration = 3000) {
    const toast = document.getElementById('spatialToast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('visible', 'has-text');
    clearTimeout(toast._hideTid);
    toast._hideTid = setTimeout(() => {
      toast.classList.remove('visible', 'has-text');
      toast.textContent = '';
    }, duration);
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
    }, 3400);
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

  // Song Selector (8-Song Music-Box Repertoire)
  function selectSong(songId, { preview = true } = {}) {
    const song = sound.setSong(songId);
    if (!song) return;
    state.songId = song.id;
    document.title = `奶树 — ${song.title}`;
    document.querySelectorAll('.song-pick-btn').forEach((btn) => {
      const act = btn.dataset.song === song.id;
      btn.classList.toggle('active', act);
      btn.setAttribute('aria-pressed', String(act));
    });
    constellations.resetChain();
    triggerIceRipple(0, 0);
    pulseAura();

    if (preview) {
      showWhisperToast(`✦《${song.title}》— ${song.artist}`, 2600);
      if (state.autoConcert) {
        if (state.concertTimer) {
          clearTimeout(state.concertTimer);
          state.concertTimer = null;
        }
        concertExpectedAtMs = 0;
        scheduleNextConcertStep();
      } else {
        const noteInfo = sound.playTimeMachineStep(0, { fromAuto: false });
        const target = constellations.getGuideTarget() || mochiItems[0];
        if (target && !state.introActive) {
          target.squishVel -= 2.6;
          target.hopVel = 1.1;
          target.hoverGlow = 1.0;
          if (lightUpMochi) lightUpMochi(target);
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
    setOutroReveal(false, true);
    setAtelierOpen(false);
    if (startCinemaOpening) startCinemaOpening();
  }

  // Lake Mirror Crossing & Time-Rewind Toggle (T key, Drawer switch, or "go back in time" climax!)
  const timeWarpSwitch = document.getElementById('timeWarpSwitch');
  function setTimeWarp(on, { silentToast = false } = {}) {
    sound.unlockAndEnable();
    const next = Boolean(on);
    state.timeWarpActive = next;
    state.mirrorWorldActive = next;
    if (next) state.outroActive = false;
    if (outroRevealSwitch && next) outroRevealSwitch.checked = false;
    document.body.classList.toggle('time-warp-active', next);
    if (timeWarpSwitch) timeWarpSwitch.checked = next;
    sound.playTimeWarp(next);
    triggerIceRipple(0, 0);
    triggerEnergyWave();
    if (!silentToast) {
      showWhisperToast(next ? '✦ 穿过镜湖 · 翻入夏夜樱萤倒影' : '✦ 穿回水面 · 回到冬夜雪景球', 3200);
    } else {
      pulseAura();
    }
  }
  if (timeWarpSwitch) {
    timeWarpSwitch.addEventListener('change', (e) => {
      e.stopPropagation();
      wakeUI();
      if (cancelIntroIfActive) cancelIntroIfActive();
      setTimeWarp(Boolean(timeWarpSwitch.checked));
    });
  }

  // Inception Windowsill Outro Reveal Toggle (E key, Drawer switch, or Song Outro!)
  const outroRevealSwitch = document.getElementById('outroRevealSwitch');
  function setOutroReveal(on, silent = false) {
    const next = Boolean(on);
    state.outroActive = next;
    if (outroRevealSwitch) outroRevealSwitch.checked = next;
    if (next) {
      state.sitPovActive = false;
      setAtelierOpen(false);
    }
    if (!silent) {
      sound.unlockAndEnable();
      sound.playFoley('reveal');
      if (next) showWhisperToast('✦ 窗台上的雪景球 · 窗外是今夜的地球', 3600);
    }
  }
  if (outroRevealSwitch) {
    outroRevealSwitch.addEventListener('change', (e) => {
      e.stopPropagation();
      wakeUI();
      if (cancelIntroIfActive) cancelIntroIfActive();
      setOutroReveal(Boolean(outroRevealSwitch.checked));
    });
  }

  // Shake Snow Globe (Button, S key, fast drag, or mobile DeviceMotion!)
  function shakeSnowGlobe(strength = 1.0) {
    sound.unlockAndEnable();
    state.globeShakeEnergy = clamp((state.globeShakeEnergy || 0) + strength, 0, 1.45);
    sound.playFoley('shake', clamp(strength, 0.4, 1.0));
    triggerIceRipple(0, 0);
    mochiItems.forEach((m, idx) => {
      if (idx % 3 === 0) {
        m.velZ += (Math.random() - 0.5) * 2.4 * strength;
        m.squishVel -= 1.2 * strength;
      }
    });
  }

  const shakeGlobeBtn = document.getElementById('shakeGlobeBtn');
  if (shakeGlobeBtn) {
    shakeGlobeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      if (cancelIntroIfActive) cancelIntroIfActive();
      setAtelierOpen(false);
      shakeSnowGlobe(1.15);
      showWhisperToast('✦ 摇动雪景球 · 漫天细雪扬起', 2600);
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
    setOutroReveal(false, true);
    document.querySelectorAll('.cam-lens-btn').forEach((b) => {
      const act = b.dataset.lens === '0';
      b.classList.toggle('active', act);
      b.setAttribute('aria-pressed', String(act));
    });
    if (state.spatialMode !== 'tree') setSpatialMode('tree', true);
    syncNavigationUI();
    pulseAura();
  });

  const nailongWaveBtn = document.getElementById('nailongWaveBtn');
  if (nailongWaveBtn) {
    nailongWaveBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      if (cancelIntroIfActive) cancelIntroIfActive();
      setAtelierOpen(false);
      triggerMochiDominoWave();
    });
  }

  document.getElementById('partyGatherBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    if (cancelIntroIfActive) cancelIntroIfActive();
    setOutroReveal(false, true);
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
      const nextLens = parseInt(btn.dataset.lens || '0', 10) || 0;
      state.lensIdx = nextLens;
      state.lensDists[nextLens] = CAMERA_LENSES[nextLens].dist;
      state.sitPovActive = false;
      setOutroReveal(false, true);
      syncPressedGroup('.cam-lens-btn', btn);
      syncNavigationUI();
      if (nextLens === 2) {
        showWhisperToast('✦ 已潜入雪景球内 · 声场豁然打开', 2400);
      } else if (nextLens === 0) {
        showWhisperToast('✦ 退至雪景球外 · 隔窗听八音盒', 2200);
      }
    });
  });

  // Frame-rate-independent dispenser animation (~180ms)
  let isDispensingAnim = false;
  function runAnimatedLeverDispense() {
    if (isDispensingAnim) return;
    if (cancelIntroIfActive) cancelIntroIfActive();
    setOutroReveal(false, true);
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

  const superBurstBtn = document.getElementById('superBurstBtn');
  if (superBurstBtn) {
    superBurstBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      if (cancelIntroIfActive) cancelIntroIfActive();
      setAtelierOpen(false);
      triggerSuperMochiBurst();
    });
  }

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
      snowMat.size = state.weatherMode === 3 ? 0.175 : 0.125;
      syncPressedGroup('.weather-btn', btn);
    });
  });

  // Auto Concert (Exact original-song BPM with drift-compensated clock + Mirror Crossing on climax!)
  const autoConcertBtn = document.getElementById('autoConcertBtn');
  let autoMochiCursor = 0;
  let concertExpectedAtMs = 0;

  function scheduleNextConcertStep() {
    if (!state.autoConcert) return;
    const nowMs = performance.now();
    if (!concertExpectedAtMs || Math.abs(nowMs - concertExpectedAtMs) > 1200) {
      concertExpectedAtMs = nowMs;
    }

    const m = mochiItems[autoMochiCursor % mochiItems.length];
    autoMochiCursor = (autoMochiCursor + 3) % Math.max(1, mochiItems.length);
    const pan = m ? clamp(m.curPos.x / 3.8, -0.75, 0.75) : 0;
    const noteInfo = sound.playTimeMachineStep(pan, { fromAuto: true });

    state.resonance = clamp(state.resonance + (noteInfo.chorus ? 0.08 : 0.055), 0, 1);

    if (m) {
      const accent = noteInfo.hasChordHit || noteInfo.climax ? 1.15 : 0.85;
      m.squishVel -= 3.2 * accent;
      m.hopVel = Math.max(m.hopVel, 1.25 * accent);
      m.velZ += 2.0 * accent;
      m.hoverGlow = 0.98;
      if (lightUpMochi) lightUpMochi(m);
      constellations.onTimeMachineNotePlayed(m, noteInfo);
      triggerIceRipple(clamp(m.curPos.x * 0.65, -5.5, 5.5), clamp(m.curPos.z * 0.65, -5.5, 5.5));
    }

    // Song climax -> pierce the mirror lake & cross into the opposite season!
    if (noteInfo.climax) {
      triggerTimeMachineClimax();
      setTimeWarp(!state.mirrorWorldActive);
    }

    // Song Outro -> pull back to reveal the Snow Globe sitting on a moonlit windowsill overlooking Earth!
    if (noteInfo.isSongEnd) {
      setTimeout(() => {
        if (state.autoConcert) setOutroReveal(true);
      }, 900);
    }

    // Exact original-tempo beat scheduling with drift compensation (zero 1.18x drag!)
    const stepMs = Math.max(115, noteInfo.nextDelayMs || 380);
    concertExpectedAtMs += stepMs;
    const waitMs = Math.max(16, Math.round(concertExpectedAtMs - performance.now()));
    state.concertTimer = setTimeout(scheduleNextConcertStep, waitMs);
  }

  function setAutoConcert(on) {
    state.autoConcert = Boolean(on);
    if (autoConcertBtn) autoConcertBtn.checked = state.autoConcert;
    if (state.concertTimer) {
      clearTimeout(state.concertTimer);
      state.concertTimer = null;
    }
    concertExpectedAtMs = 0;
    if (state.autoConcert) {
      setOutroReveal(false, true);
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

  // Cinema Tour (Automated IMAX Camera Showcase: Outside -> Inside Globe -> Mirror Lake -> Windowsill!)
  const cinemaTourSwitch = document.getElementById('cinemaTourSwitch');
  function setCinemaTour(on) {
    const next = Boolean(on);
    state.cinemaTour = next;
    if (cinemaTourSwitch) cinemaTourSwitch.checked = next;
    if (next) {
      state.cinemaClock = 0;
      state.sitPovActive = false;
      setBreathWriteMode(false, true);
      setOutroReveal(false, true);
      setAtelierOpen(false);
      if (!state.autoConcert) setAutoConcert(true);
      showWhisperToast('✦ 电影运镜开启 · 沉浸漫游奶树星夜', 3200);
    } else {
      showWhisperToast('✦ 已切回自由视角', 2000);
    }
  }
  if (cinemaTourSwitch) {
    cinemaTourSwitch.addEventListener('change', (e) => {
      e.stopPropagation();
      if (cancelIntroIfActive) cancelIntroIfActive();
      sound.unlockAndEnable();
      setCinemaTour(Boolean(cinemaTourSwitch.checked));
    });
  }

  // Breath-Fog Glass Writing Mode (Wipe condensation on the crystal dome -> rise into constellation stars!)
  const containerEl = document.getElementById('canvasContainer');
  function setBreathWriteMode(on, silent = false) {
    const next = Boolean(on);
    state.breathWriteActive = next;
    document.body.classList.toggle('breath-write-active', next);
    if (containerEl) containerEl.classList.toggle('breath-writing', next);
    const btn = document.getElementById('breathWriteBtn');
    if (btn) btn.classList.toggle('active', next);
    if (next) {
      setOutroReveal(false, true);
      setAtelierOpen(false);
      if (state.gatherActive) setGatherParty(false);
      // Frame the outside of the frosted snow globe cleanly for comfortable drawing
      state.lensIdx = 0;
      state.lensDists[0] = Math.min(state.lensDists[0] || CAMERA_LENSES[0].dist, 15.2);
      state.targetPitchOffset = 0;
      state.sitPovActive = false;
      document.querySelectorAll('.cam-lens-btn').forEach((b) => {
        const act = b.dataset.lens === '0';
        b.classList.toggle('active', act);
        b.setAttribute('aria-pressed', String(act));
      });
      if (!silent) {
        sound.unlockAndEnable();
        sound.playFoley('reveal');
        showWhisperToast('✦ 在玻璃雾气上轻滑写字 · 写完点击「化作星辰」', 3800);
      }
    } else if (!silent) {
      sound.playFoley('click');
    }
  }

  const breathWriteBtn = document.getElementById('breathWriteBtn');
  if (breathWriteBtn) {
    breathWriteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      if (cancelIntroIfActive) cancelIntroIfActive();
      setBreathWriteMode(!state.breathWriteActive);
    });
  }

  const drawerBreathBtn = document.getElementById('drawerBreathBtn');
  if (drawerBreathBtn) {
    drawerBreathBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      if (cancelIntroIfActive) cancelIntroIfActive();
      setBreathWriteMode(true);
    });
  }

  const breathReleaseBtn = document.getElementById('breathReleaseBtn');
  if (breathReleaseBtn) {
    breathReleaseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      sound.unlockAndEnable();
      const pts = tree.harvestFrostPoints ? tree.harvestFrostPoints() : [];
      if (!pts.length) {
        showWhisperToast('✦ 先用手指或鼠标在雾蒙蒙的玻璃球上写点什么吧', 2800);
        return;
      }
      if (onBreathRelease) onBreathRelease(pts);
      setBreathWriteMode(false, true);
      showWhisperToast('✦ 雾中字迹化作星光 · 正飞向夜空星座', 3400);
    });
  }

  const breathClearBtn = document.getElementById('breathClearBtn');
  if (breathClearBtn) {
    breathClearBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      if (tree.clearFrostStrokes) tree.clearFrostStrokes();
      sound.playFoley('click');
      showWhisperToast('✦ 玻璃重新起雾，可以再写一笔', 2000);
    });
  }

  const breathExitBtn = document.getElementById('breathExitBtn');
  if (breathExitBtn) {
    breathExitBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      setBreathWriteMode(false);
    });
  }

  // Capture High-Res Editorial Postcard PNG ("奶 树 · TIME MACHINE")
  function capturePostcard() {
    if (!renderer || !renderer.domElement) return;
    setAtelierOpen(false);
    requestAnimationFrame(() => {
      try {
        const src = renderer.domElement;
        const w = src.width;
        const h = src.height;
        const cvs = document.createElement('canvas');
        cvs.width = w;
        cvs.height = h;
        const c = cvs.getContext('2d');
        c.drawImage(src, 0, 0, w, h);

        const pad = Math.round(Math.min(w, h) * 0.045);
        const grad = c.createLinearGradient(0, h - pad * 4.5, 0, h);
        grad.addColorStop(0, 'rgba(4, 9, 22, 0)');
        grad.addColorStop(1, 'rgba(4, 9, 22, 0.52)');
        c.fillStyle = grad;
        c.fillRect(0, h - pad * 4.5, w, pad * 4.5);

        c.fillStyle = 'rgba(255, 248, 232, 0.92)';
        c.font = `600 ${Math.round(Math.max(22, h * 0.036))}px "Noto Serif SC", "Songti SC", Georgia, serif`;
        c.textAlign = 'right';
        c.textBaseline = 'bottom';
        c.fillText('奶  树', w - pad, h - pad * 1.15);

        c.fillStyle = 'rgba(243, 210, 132, 0.78)';
        c.font = `500 ${Math.round(Math.max(11, h * 0.015))}px -apple-system, BlinkMacSystemFont, sans-serif`;
        const seasonTag = state.mirrorWorldActive ? 'SUMMER MIRROR · 夏夜樱萤' : 'WINTER GLOBE · 蓝调雪夜';
        c.fillText(`TIME MACHINE · ${seasonTag}`, w - pad, h - pad * 0.55);

        const link = document.createElement('a');
        link.download = `naishu-${Date.now()}.png`;
        link.href = cvs.toDataURL('image/png');
        link.click();
        sound.playFoley('celesta', 0.85);
        showWhisperToast('✦ 已保存「奶树」星夜明信片', 3000);
      } catch (_) {
        showWhisperToast('✦ 截图保存失败，请重试', 2400);
      }
    });
  }

  const capturePostcardBtn = document.getElementById('capturePostcardBtn');
  if (capturePostcardBtn) {
    capturePostcardBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      if (cancelIntroIfActive) cancelIntroIfActive();
      sound.unlockAndEnable();
      capturePostcard();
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
    showWhisperToast,
    setAtelierOpen,
    setAutoConcert,
    setCinemaTour,
    setBreathWriteMode,
    capturePostcard,
    setGuideMode,
    selectSong,
    replayCinemaOpening,
    setTimeWarp,
    setOutroReveal,
    shakeSnowGlobe,
    runAnimatedLeverDispense,
    hideHudTip
  };
}
