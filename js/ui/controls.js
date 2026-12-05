/* global THREE */
import { clamp, pulseAura } from '../utils.js';
import { CAMERA_LENSES, HAUTE_PALETTES } from '../config.js';

const TIP_DICTIONARY = {
  '星光导引 (G)': '星光导引 · G',
  '电影开场 (O)': '电影开场 · O',
  '时光倒流 (T)': '时光倒流 · T',
  '星穹烟火': '星穹烟火',
  '写火漆信': '写火漆信',
  '典藏海报': '典藏海报',
  '空间音效': '空间音效',
  '显示界面': '显示界面'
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
  startCinemaOpening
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

  let zenTimer = null;
  function wakeUI() {
    document.body.classList.remove('zen-idle');
    if (zenTimer) clearTimeout(zenTimer);
    zenTimer = setTimeout(() => {
      if (!document.getElementById('atelierDrawer').classList.contains('open') &&
          !document.getElementById('cardStudioModal').classList.contains('open') &&
          !document.getElementById('cardViewerModal').classList.contains('open')) {
        document.body.classList.add('zen-idle');
      }
    }, 5000);
  }
  wakeUI();

  // First-Visit Sound Wake Pill: unlocks audio AND plays the full Audio+Visual Cinema Opening!
  const soundWakeBanner = document.getElementById('soundWakeBanner');
  if (soundWakeBanner) {
    soundWakeBanner.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      sound.unlockAndEnable();
      soundWakeBanner.classList.add('dismissed');
      if (startCinemaOpening) startCinemaOpening(true);
    });
  }

  // Sky-Style Starlight Guide Mode Toggle (G key, navbar icon, or Atelier switch)
  const guideModeBtn = document.getElementById('guideModeBtn');
  const guideModeSwitch = document.getElementById('guideModeSwitch');
  function setGuideMode(on) {
    state.guideMode = Boolean(on);
    if (guideModeBtn) {
      guideModeBtn.classList.toggle('active', state.guideMode);
      guideModeBtn.setAttribute('aria-pressed', String(state.guideMode));
    }
    if (guideModeSwitch) guideModeSwitch.checked = state.guideMode;
    if (state.guideMode) {
      constellations.pickNextGuideTarget(mochiItems, null);
    }
    sound.playFoley('click');
    pulseAura();
  }
  if (guideModeBtn) {
    guideModeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      sound.unlockAndEnable();
      setGuideMode(!state.guideMode);
    });
  }
  if (guideModeSwitch) {
    guideModeSwitch.addEventListener('change', (e) => {
      e.stopPropagation();
      wakeUI();
      sound.unlockAndEnable();
      setGuideMode(Boolean(guideModeSwitch.checked));
    });
  }

  // Replay Choreographed 3.6s Cinema Opening Sequence (O key or navbar play icon)
  function replayCinemaOpening() {
    wakeUI();
    sound.unlockAndEnable();
    if (soundWakeBanner) soundWakeBanner.classList.add('dismissed');
    if (startCinemaOpening) startCinemaOpening(true);
  }
  const cinemaIntroBtn = document.getElementById('cinemaIntroBtn');
  if (cinemaIntroBtn) {
    cinemaIntroBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      replayCinemaOpening();
    });
  }

  // Performance Recording, Replay & Shareable Time-Replay Link (#replay=...)
  const tmRecordBtn = document.getElementById('tmRecordBtn');
  const tmRecordLabel = document.getElementById('tmRecordLabel');
  const tmReplayBtn = document.getElementById('tmReplayBtn');
  const tmShareReplayBtn = document.getElementById('tmShareReplayBtn');
  let replayTimers = [];

  function stopReplay() {
    replayTimers.forEach((id) => clearTimeout(id));
    replayTimers = [];
    state.isReplaying = false;
    if (tmReplayBtn) {
      tmReplayBtn.classList.remove('active');
      tmReplayBtn.textContent = '回放';
    }
  }

  function playRecordedEvents(events) {
    if (!events || !events.length) return;
    stopReplay();
    sound.unlockAndEnable();
    state.isReplaying = true;
    constellations.resetChain();
    if (tmReplayBtn) {
      tmReplayBtn.hidden = false;
      tmReplayBtn.classList.add('active');
      tmReplayBtn.textContent = '停止回放';
    }
    if (tmShareReplayBtn) tmShareReplayBtn.hidden = false;

    const lastT = events[events.length - 1].t || 0;
    events.forEach((ev) => {
      const tid = setTimeout(() => {
        if (!state.isReplaying) return;
        const m = mochiItems[ev.i % mochiItems.length];
        if (!m) return;
        const pan = clamp(m.curPos.x / 3.8, -0.78, 0.78);
        const noteInfo = sound.playTimeMachineNoteAt(ev.n, pan);
        m.squishVel -= 3.2;
        m.velZ += 2.2;
        m.hoverGlow = 1.0;
        state.resonance = clamp(state.resonance + 0.08, 0, 1);
        constellations.onTimeMachineNotePlayed(m, noteInfo, { isGuidedHit: true });
        if (noteInfo.hasChordHit) triggerIceRipple(clamp(m.curPos.x * 0.6, -5, 5), clamp(m.curPos.z * 0.6, -5, 5));
        if (noteInfo.climax) {
          triggerTimeMachineClimax();
          sound.playTimeWarp(true);
        }
      }, ev.t);
      replayTimers.push(tid);
    });
    const endTid = setTimeout(() => {
      stopReplay();
    }, lastT + 1200);
    replayTimers.push(endTid);
  }

  if (tmRecordBtn) {
    tmRecordBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      sound.unlockAndEnable();
      stopReplay();

      if (!state.isRecording) {
        state.isRecording = true;
        state.recordedEvents = [];
        state.recordStartMs = performance.now();
        sound.resetTimeMachine();
        constellations.resetChain();
        tmRecordBtn.classList.add('recording');
        if (tmRecordLabel) tmRecordLabel.textContent = '停止录制';
        if (tmReplayBtn) tmReplayBtn.hidden = true;
        if (tmShareReplayBtn) tmShareReplayBtn.hidden = true;
        const hudEl = document.getElementById('timeMachineHud');
        if (hudEl) hudEl.classList.add('visible');
        pulseAura();
      } else {
        state.isRecording = false;
        tmRecordBtn.classList.remove('recording');
        if (tmRecordLabel) tmRecordLabel.textContent = '录制';
        const hasRec = state.recordedEvents.length > 0;
        if (tmReplayBtn) tmReplayBtn.hidden = !hasRec;
        if (tmShareReplayBtn) tmShareReplayBtn.hidden = !hasRec;
        if (hasRec) {
          sound.playFoley('reveal');
          playRecordedEvents(state.recordedEvents);
        }
      }
    });
  }

  if (tmReplayBtn) {
    tmReplayBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      if (state.isReplaying) {
        stopReplay();
      } else {
        playRecordedEvents(state.recordedEvents);
      }
    });
  }

  if (tmShareReplayBtn) {
    tmShareReplayBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      wakeUI();
      const encoded = constellations.encodeReplayEvents(state.recordedEvents);
      if (!encoded) return;
      const shareUrl = `${window.location.href.split('#')[0]}#replay=${encodeURIComponent(encoded)}`;
      let copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(shareUrl);
          copied = true;
        }
      } catch (_) {}
      if (!copied) {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (_) {}
        document.body.removeChild(ta);
      }
      const prevTxt = tmShareReplayBtn.textContent;
      tmShareReplayBtn.textContent = '已复制链接 ✓';
      tmShareReplayBtn.classList.add('active');
      pulseAura();
      setTimeout(() => {
        tmShareReplayBtn.textContent = prevTxt;
        tmShareReplayBtn.classList.remove('active');
      }, 2200);
    });
  }

  // Auto-load & play shared #replay=... URL if present!
  const sharedReplay = constellations.decodeReplayHash(window.location.hash);
  if (sharedReplay && sharedReplay.length) {
    state.recordedEvents = sharedReplay;
    if (tmReplayBtn) tmReplayBtn.hidden = false;
    if (tmShareReplayBtn) tmShareReplayBtn.hidden = false;
    setTimeout(() => {
      const hudEl = document.getElementById('timeMachineHud');
      if (hudEl) hudEl.classList.add('visible');
      playRecordedEvents(sharedReplay);
    }, 1100);
  }

  // Time Warp / Time Rewind Toggle (T key, navbar button, or drawer switch)
  const timeWarpBtn = document.getElementById('timeWarpBtn');
  const timeWarpSwitch = document.getElementById('timeWarpSwitch');
  function setTimeWarp(on) {
    sound.unlockAndEnable();
    state.timeWarpActive = Boolean(on);
    document.body.classList.toggle('time-warp-active', state.timeWarpActive);
    if (timeWarpBtn) {
      timeWarpBtn.classList.toggle('active', state.timeWarpActive);
      timeWarpBtn.setAttribute('aria-pressed', String(state.timeWarpActive));
    }
    if (timeWarpSwitch) timeWarpSwitch.checked = state.timeWarpActive;
    sound.playTimeWarp(state.timeWarpActive);
    triggerIceRipple(0, 0);
    triggerEnergyWave();
    pulseAura();
  }

  if (timeWarpBtn) {
    timeWarpBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      setTimeWarp(!state.timeWarpActive);
    });
  }
  if (timeWarpSwitch) {
    timeWarpSwitch.addEventListener('change', (e) => {
      e.stopPropagation();
      wakeUI();
      setTimeWarp(Boolean(timeWarpSwitch.checked));
    });
  }

  document.getElementById('islandOrbBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    sound.unlockAndEnable();
    sound.playFoley('click');
    state.lensIdx = 0;
    state.targetPitchOffset = 0;
    state.sitPovActive = false;
    CAMERA_LENSES[0].dist = 12.9;
    document.querySelectorAll('.cam-lens-btn').forEach((b) => b.classList.toggle('active', b.dataset.lens === '0'));
    if (state.spatialMode !== 'tree') setSpatialMode('tree', true);
    syncNavigationUI();
    pulseAura();
  });

  document.querySelectorAll('.nailong-pose-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      sound.unlockAndEnable();
      if (state.spatialMode !== 'tree') setSpatialMode('tree', true);
      state.nailongPose = btn.dataset.pose || 'hang';
      if (state.nailongPose === 'stack') state.gatherActive = false;
      triggerMochiDominoWave();
      syncNavigationUI();
    });
  });

  document.getElementById('nailongWaveBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    triggerMochiDominoWave();
  });

  document.getElementById('fireworksBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    effects.launchFireworkVolley(4);
    triggerEnergyWave();
  });

  function setPureZen(on) {
    state.pureZen = Boolean(on);
    document.body.classList.toggle('pure-zen', state.pureZen);
    if (state.pureZen) setAtelierOpen(false);
  }

  document.getElementById('zenRestoreBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    setPureZen(false);
    wakeUI();
    sound.playFoley('click');
  });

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
    setGatherParty(!state.gatherActive);
  });

  document.querySelectorAll('.spatial-mode-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      setSpatialMode(btn.dataset.mode || 'tree');
    });
  });

  document.querySelectorAll('.mood-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      sound.unlockAndEnable();
      state.mood = btn.dataset.mood || 'smirk';
      document.querySelectorAll('.mood-btn').forEach((b) => b.classList.toggle('active', b === btn));
      atlas.update(state.smoothLookX, state.smoothLookY, state.blinkAmount, state.mood, state.glazeEdition, true);
      mochiItems.forEach((m) => { m.squishVel -= 2.0; });
      sound.playFoley('bounce', 0.6);
      pulseAura();
    });
  });

  document.querySelectorAll('.glaze-pebble').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      sound.unlockAndEnable();
      state.glazeEdition = btn.dataset.glaze || 'classic';
      document.querySelectorAll('.glaze-pebble').forEach((b) => b.classList.toggle('selected', b === btn));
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
      sound.unlockAndEnable();
      sound.playFoley('click');
      state.lensIdx = parseInt(btn.dataset.lens || '0', 10) || 0;
      state.sitPovActive = false;
      document.querySelectorAll('.cam-lens-btn').forEach((b) => b.classList.toggle('active', b === btn));
      syncNavigationUI();
    });
  });

  function runAnimatedLeverDispense() {
    wakeUI();
    sound.unlockAndEnable();
    sound.playFoley('extrude');
    let t = 0;
    const anim = () => {
      t += 0.11;
      if (t <= 1.0) {
        updateLeverVisuals(t);
        requestAnimationFrame(anim);
      } else {
        dispenseNewMochiOntoTree();
        updateLeverVisuals(0);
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

  // Atelier Drawer & Rheology Curve
  const atelierDrawer = document.getElementById('atelierDrawer');
  const atelierToggle = document.getElementById('atelierToggle');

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
    });
  }

  // Theme Toggle (Obsidian Dark <-> Cool Sky Light)
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const themeMoonSvg = document.getElementById('themeMoonSvg');
  const themeSunSvg = document.getElementById('themeSunSvg');

  function syncThemeUI() {
    const isDark = document.documentElement.dataset.theme === 'dark';
    state.lightModeTarget = isDark ? 0 : 1;
    if (themeMoonSvg) {
      if (isDark) themeMoonSvg.setAttribute('hidden', '');
      else themeMoonSvg.removeAttribute('hidden');
    }
    if (themeSunSvg) {
      if (isDark) themeSunSvg.removeAttribute('hidden');
      else themeSunSvg.setAttribute('hidden', '');
    }
    if (themeToggleBtn) {
      const tip = isDark ? '冷白瓷画廊' : '黑曜石夜境';
      themeToggleBtn.setAttribute('aria-label', tip);
      themeToggleBtn.setAttribute('data-tip', tip);
      themeToggleBtn.setAttribute('aria-pressed', String(isDark));
    }
  }
  syncThemeUI();

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
      sound.unlockAndEnable();
      sound.playFoley('click');
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('app-theme', next); } catch (_) {}
      syncThemeUI();
      pulseAura();
    });
  }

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
      b.classList.toggle('active', parseInt(b.dataset.palette || '0', 10) === safeIdx);
    });
  }

  const autoSymphonyBtn = document.getElementById('autoSymphonyBtn');
  document.querySelectorAll('.couture-orb-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      wakeUI();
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

  // Tooltips
  const hudTipEl = document.getElementById('appleHudTooltip');
  function showHudTip(el) {
    if (!hudTipEl || !el) return;
    const text = el.getAttribute('data-tip') || TIP_DICTIONARY[el.getAttribute('aria-label') || ''];
    if (!text) return;
    hudTipEl.textContent = text;
    const r = el.getBoundingClientRect();
    const cx = clamp(r.left + r.width * 0.5, 76, window.innerWidth - 76);
    const placeBelow = r.top < 72;
    const cy = placeBelow ? (r.bottom + 10) : (r.top - 34);
    hudTipEl.style.left = `${cx}px`;
    hudTipEl.style.top = `${cy}px`;
    hudTipEl.classList.add('visible');
  }
  function hideHudTip() {
    if (hudTipEl) hudTipEl.classList.remove('visible');
  }

  document.querySelectorAll('button, [data-tip]').forEach((el) => {
    el.addEventListener('pointerenter', () => showHudTip(el));
    el.addEventListener('pointerleave', hideHudTip);
    el.addEventListener('pointerdown', hideHudTip);
  });

  document.querySelectorAll('.weather-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.unlockAndEnable();
      sound.playFoley('click');
      state.weatherMode = parseInt(btn.dataset.weather || '0', 10) || 0;
      snowMat.size = state.weatherMode === 3 ? 0.19 : 0.135;
      document.querySelectorAll('.weather-btn').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  const snowGlobeBtn = document.getElementById('snowGlobeBtn');
  if (snowGlobeBtn) {
    snowGlobeBtn.addEventListener('change', (e) => {
      e.stopPropagation();
      sound.unlockAndEnable();
      state.snowGlobeEnabled = Boolean(snowGlobeBtn.checked);
      snowGlobeMesh.visible = true;
      sound.playFoley('reveal');
      pulseAura();
    });
  }

  // Time Machine Auto Concert (authentic 3/4 waltz rhythm + synced 3D constellation strings!)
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

    state.concertTimer = setTimeout(scheduleNextConcertStep, noteInfo.nextDelayMs || 390);
  }

  function setAutoConcert(on) {
    state.autoConcert = Boolean(on);
    if (autoConcertBtn) autoConcertBtn.checked = state.autoConcert;
    if (state.concertTimer) {
      clearTimeout(state.concertTimer);
      state.concertTimer = null;
    }
    if (state.autoConcert) {
      constellations.resetChain();
      scheduleNextConcertStep();
    }
  }

  if (autoConcertBtn) {
    autoConcertBtn.addEventListener('change', (e) => {
      e.stopPropagation();
      sound.unlockAndEnable();
      setAutoConcert(Boolean(autoConcertBtn.checked));
      pulseAura();
    });
  }

  const cinemaTourBtn = document.getElementById('cinemaTourBtn');
  function setCinemaTour(on) {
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

  // Breath / Wind Gust Sensor
  let breathStream = null;
  let breathAnalyser = null;
  let breathRaf = 0;
  const breathBtn = document.getElementById('breathToggle');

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
    sound.unlockAndEnable();

    if (state.breathEnabled) {
      state.breathEnabled = false;
      breathBtn.classList.remove('active');
      if (breathRaf) cancelAnimationFrame(breathRaf);
      if (breathStream) {
        breathStream.getTracks().forEach((t) => t.stop());
        breathStream = null;
      }
      return;
    }

    triggerBreezeSway();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;

    try {
      breathStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AC = window.AudioContext || window.webkitAudioContext;
      const ac = new AC();
      const src = ac.createMediaStreamSource(breathStream);
      breathAnalyser = ac.createAnalyser();
      breathAnalyser.fftSize = 256;
      src.connect(breathAnalyser);
      const buf = new Uint8Array(breathAnalyser.frequencyBinCount);
      state.breathEnabled = true;
      breathBtn.classList.add('active');

      const pollBreath = () => {
        if (!state.breathEnabled) return;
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
    } catch (_) {}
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
    sound.unlockAndEnable();
    pulseAura();

    if (state.gestureEnabled) {
      state.gestureEnabled = false;
      gestureBtn.classList.remove('active');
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
          hudCtx.fillStyle = '#f8ce46';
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
