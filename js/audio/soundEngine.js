import { clamp, midiToHz, midiToName } from '../utils.js';
import { CHORD_VOICINGS, DB_MAJOR_MIDI, TIME_MACHINE_SCORE } from './timeMachineScore.js';

export function createSoundEngine({ onAudioPulse } = {}) {
  let ctx = null;
  let masterBus = null;
  let reverbNode = null;
  let reverbSend = null;
  let delayLeft = null;
  let delayRight = null;
  let delaySend = null;
  let padGain = null;
  const padOscs = [];

  let enabled = false;
  let songCursor = 0;
  let activeChordName = 'G♭maj7';
  let lastNoteTimeMs = 0;

  function buildImpulseResponse(ac, duration = 2.8, decay = 2.5) {
    const rate = ac.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = ac.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        const white = Math.random() * 2 - 1;
        lp = lp * 0.65 + white * 0.35;
        data[i] = lp * env * 0.56;
      }
    }
    return impulse;
  }

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -15;
      comp.knee.value = 18;
      comp.ratio.value = 3.8;
      comp.attack.value = 0.008;
      comp.release.value = 0.24;
      comp.connect(ctx.destination);

      masterBus = ctx.createGain();
      masterBus.gain.value = 0.92;
      masterBus.connect(comp);

      // Concert-hall Convolution Reverb
      reverbNode = ctx.createConvolver();
      reverbNode.buffer = buildImpulseResponse(ctx, 2.8, 2.5);
      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.46;
      reverbNode.connect(wetGain);
      wetGain.connect(masterBus);

      reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.66;
      reverbSend.connect(reverbNode);

      // Dreamy Lo-Fi Dotted-Eighth Stereo Shimmer Delay
      delaySend = ctx.createGain();
      delaySend.gain.value = 0.24;
      delayLeft = ctx.createDelay(1.0);
      delayRight = ctx.createDelay(1.0);
      delayLeft.delayTime.value = 0.28;
      delayRight.delayTime.value = 0.42;

      const dFilter = ctx.createBiquadFilter();
      dFilter.type = 'lowpass';
      dFilter.frequency.value = 2200;
      const dFbL = ctx.createGain();
      const dFbR = ctx.createGain();
      dFbL.gain.value = 0.26;
      dFbR.gain.value = 0.22;

      delaySend.connect(dFilter);
      dFilter.connect(delayLeft);
      dFilter.connect(delayRight);
      delayLeft.connect(dFbL).connect(delayRight);
      delayRight.connect(dFbR).connect(delayLeft);

      if (typeof ctx.createStereoPanner === 'function') {
        const panL = ctx.createStereoPanner();
        const panR = ctx.createStereoPanner();
        panL.pan.value = -0.58;
        panR.pan.value = 0.58;
        delayLeft.connect(panL).connect(masterBus);
        delayRight.connect(panR).connect(masterBus);
      } else {
        delayLeft.connect(masterBus);
        delayRight.connect(masterBus);
      }

      // Ethereal D♭maj7 Nocturnal Ambient Pad (Db3, Ab3, C4, F4)
      padGain = ctx.createGain();
      padGain.gain.value = 0.0;
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 430;
      padFilter.Q.value = 0.7;
      padGain.connect(padFilter);
      padFilter.connect(masterBus);
      padFilter.connect(reverbSend);

      [138.59, 207.65, 261.63, 349.23].forEach((hz, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = hz;
        osc.detune.value = (idx - 1.5) * 4.2;
        const g = ctx.createGain();
        g.gain.value = idx < 2 ? 0.30 : 0.14;
        osc.connect(g);
        g.connect(padGain);
        osc.start();
        padOscs.push(osc);
      });
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function setPadTarget(on) {
    if (!ctx || !padGain) return;
    const now = ctx.currentTime;
    padGain.gain.cancelScheduledValues(now);
    padGain.gain.setTargetAtTime(on ? 0.028 : 0.0, now, 0.9);
  }

  function connectWithPan(node, ac, pan = 0, sendReverb = true, sendDelay = false) {
    if (typeof ac.createStereoPanner === 'function') {
      const panner = ac.createStereoPanner();
      panner.pan.value = clamp(pan, -0.85, 0.85);
      node.connect(panner);
      panner.connect(masterBus);
      if (sendReverb && reverbSend) panner.connect(reverbSend);
      if (sendDelay && delaySend) panner.connect(delaySend);
    } else {
      node.connect(masterBus);
      if (sendReverb && reverbSend) node.connect(reverbSend);
      if (sendDelay && delaySend) node.connect(delaySend);
    }
  }

  function syncIcon() {
    const btn = document.getElementById('soundToggle');
    if (btn) btn.classList.toggle('muted', !enabled);
    const banner = document.getElementById('soundWakeBanner');
    if (banner && enabled) banner.classList.add('dismissed');
  }

  function unlockAndEnable() {
    ensureCtx();
    if (!enabled) {
      enabled = true;
      syncIcon();
      setPadTarget(true);
    }
  }

  function toggle() {
    ensureCtx();
    enabled = !enabled;
    syncIcon();
    setPadTarget(enabled);
    if (enabled) playFoley('reveal');
    return enabled;
  }

  function isEnabled() {
    return enabled;
  }

  // Velvet Jazz-7th Guitar/Rhodes Chord Swell underneath Time Machine downbeats
  function playChordSwell(chordName, ac, now, panX = 0, intensity = 1.0) {
    const voicing = CHORD_VOICINGS[chordName];
    if (!voicing) return;
    voicing.forEach((midi, idx) => {
      const start = now + idx * 0.026;
      const freq = midiToHz(midi);
      const osc = ac.createOscillator();
      const body = ac.createOscillator();
      const filt = ac.createBiquadFilter();
      const g = ac.createGain();

      osc.type = 'triangle';
      body.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      body.frequency.setValueAtTime(freq * 0.5, start);

      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(1450, start);
      filt.frequency.exponentialRampToValueAtTime(480, start + 1.6);

      const peak = (idx === 0 ? 0.040 : 0.026) * intensity;
      g.gain.setValueAtTime(0.0008, start);
      g.gain.linearRampToValueAtTime(peak, start + 0.032);
      g.gain.exponentialRampToValueAtTime(0.0006, start + 2.15);

      const bGain = ac.createGain();
      bGain.gain.value = idx === 0 ? 0.45 : 0.0;

      osc.connect(filt);
      body.connect(bGain).connect(filt);
      filt.connect(g);
      connectWithPan(g, ac, clamp(panX * 0.35 + (idx - 1.5) * 0.14, -0.7, 0.7), true, false);

      osc.start(start);
      body.start(start);
      osc.stop(start + 2.25);
      body.stop(start + 2.25);
    });
  }

  // Dreamy Rhodes Electric Piano + Music-Box Celesta + Warm Pluck lead note
  function synthTimeMachineLead(midi, ac, now, panX = 0, isChorus = false, isClimax = false) {
    const freq = midiToHz(midi);

    // 1. Warm Rhodes fundamental with subtle tine attack
    const fund = ac.createOscillator();
    const tine = ac.createOscillator();
    const sparkle = ac.createOscillator();

    fund.type = 'sine';
    tine.type = 'triangle';
    sparkle.type = 'sine';

    fund.frequency.setValueAtTime(freq, now);
    tine.frequency.setValueAtTime(freq * 2.0, now);
    sparkle.frequency.setValueAtTime(freq * 3.0, now);

    // Gentle lo-fi pitch micro-vibrato
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.frequency.value = 4.6;
    lfoGain.gain.value = freq * 0.0022;
    lfo.connect(lfoGain).connect(fund.frequency);

    const fundGain = ac.createGain();
    const tineGain = ac.createGain();
    const spGain = ac.createGain();
    const voiceBus = ac.createGain();

    const amp = isClimax ? 0.115 : (isChorus ? 0.095 : 0.082);
    const tail = isClimax ? 2.4 : 1.35;

    fundGain.gain.setValueAtTime(0.0008, now);
    fundGain.gain.linearRampToValueAtTime(amp, now + 0.011);
    fundGain.gain.exponentialRampToValueAtTime(0.0008, now + tail);

    // Tine bell hammer transient decays quickly -> dreamy glassy Rhodes attack
    tineGain.gain.setValueAtTime(0.0006, now);
    tineGain.gain.linearRampToValueAtTime(amp * 0.38, now + 0.006);
    tineGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.32);

    spGain.gain.setValueAtTime(0.0004, now);
    spGain.gain.linearRampToValueAtTime(amp * (isChorus ? 0.14 : 0.08), now + 0.005);
    spGain.gain.exponentialRampToValueAtTime(0.0004, now + 0.18);

    const toneFilter = ac.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.setValueAtTime(isChorus ? 4600 : 3400, now);
    toneFilter.frequency.exponentialRampToValueAtTime(1250, now + tail);

    fund.connect(fundGain).connect(toneFilter);
    tine.connect(tineGain).connect(toneFilter);
    sparkle.connect(spGain).connect(toneFilter);
    toneFilter.connect(voiceBus);

    connectWithPan(voiceBus, ac, panX, true, true);

    lfo.start(now);
    fund.start(now);
    tine.start(now);
    sparkle.start(now);

    const stopAt = now + tail + 0.08;
    lfo.stop(stopAt);
    fund.stop(stopAt);
    tine.stop(stopAt);
    sparkle.stop(stopAt);

    // Extra octave shimmer bloom on the climax note ("I wish I could go back in time")
    if (isClimax) {
      const hi = ac.createOscillator();
      const hiG = ac.createGain();
      hi.type = 'sine';
      hi.frequency.setValueAtTime(freq * 2, now + 0.06);
      hiG.gain.setValueAtTime(0.0005, now + 0.06);
      hiG.gain.linearRampToValueAtTime(0.048, now + 0.16);
      hiG.gain.exponentialRampToValueAtTime(0.0006, now + 2.6);
      hi.connect(hiG);
      connectWithPan(hiG, ac, 0, true, true);
      hi.start(now + 0.06);
      hi.stop(now + 2.7);
    }
  }

  /**
   * Advances ONE note of《Time Machine》(mj apanay ft. aren park).
   * Called every time the user brushes across a new Nailong OR by Auto Concert!
   */
  function playTimeMachineStep(panX = 0, { fromAuto = false } = {}) {
    const nowMs = performance.now();
    // If the user hasn't brushed for >7.5s, gently restart from the start of Verse or Chorus
    if (!fromAuto && lastNoteTimeMs > 0 && (nowMs - lastNoteTimeMs) > 7500 && songCursor > 0) {
      // Snap cleanly back to Verse 1 or Chorus 1 depending on where they paused
      songCursor = songCursor >= 38 ? 38 : 0;
    }
    lastNoteTimeMs = nowMs;

    const idx = songCursor % TIME_MACHINE_SCORE.length;
    const step = TIME_MACHINE_SCORE[idx];
    songCursor = (songCursor + 1) % TIME_MACHINE_SCORE.length;

    if (step.c) activeChordName = step.c;

    const noteInfo = {
      index: idx,
      total: TIME_MACHINE_SCORE.length,
      midi: step.m,
      noteName: midiToName(step.m),
      chord: activeChordName,
      hasChordHit: Boolean(step.c),
      lyric: step.l,
      chorus: Boolean(step.chorus),
      climax: Boolean(step.climax),
      nextDelayMs: step.ms
    };

    if (onAudioPulse) {
      onAudioPulse(step.climax ? 1.35 : (step.c ? 0.72 : 0.48));
    }

    if (!enabled) return noteInfo;
    const ac = ensureCtx();
    if (!ac || !masterBus) return noteInfo;
    const now = ac.currentTime;

    try {
      synthTimeMachineLead(step.m, ac, now, panX, noteInfo.chorus, noteInfo.climax);
      if (step.c) {
        playChordSwell(step.c, ac, now, panX, noteInfo.climax ? 1.35 : 1.0);
      }
    } catch (_) {}

    return noteInfo;
  }

  function resetTimeMachine() {
    songCursor = 0;
    activeChordName = 'G♭maj7';
  }

  // Dreamy Vinyl/Tape Reverse Sweep when toggling Time Warp / Time Rewind
  function playTimeWarp(entering = true) {
    if (onAudioPulse) onAudioPulse(1.15);
    if (!enabled) return;
    const ac = ensureCtx();
    if (!ac || !masterBus) return;
    const now = ac.currentTime;

    try {
      const notes = entering ? [61, 65, 68, 73, 77, 80] : [80, 77, 73, 68, 65, 61];
      notes.forEach((m, i) => {
        const t0 = now + i * 0.055;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sine';
        const f = midiToHz(m);
        osc.frequency.setValueAtTime(entering ? f * 0.96 : f * 1.04, t0);
        osc.frequency.exponentialRampToValueAtTime(f, t0 + 0.36);

        // Reverse-envelope swell for eerie Time Machine nostalgia
        g.gain.setValueAtTime(0.0005, t0);
        g.gain.exponentialRampToValueAtTime(0.044, t0 + 0.28);
        g.gain.exponentialRampToValueAtTime(0.0006, t0 + 0.72);

        osc.connect(g);
        connectWithPan(g, ac, (i - 2.5) * 0.22, true, true);
        osc.start(t0);
        osc.stop(t0 + 0.76);
      });
    } catch (_) {}
  }

  function playFoley(kind, pitchNorm = 0.5, panX = 0) {
    if (onAudioPulse) {
      const impulse = (kind === 'firework' || kind === 'reveal') ? 1.0 : (kind === 'celesta' || kind === 'bounce' ? 0.55 : 0.25);
      onAudioPulse(impulse);
    }
    if (!enabled) return;
    const ac = ensureCtx();
    if (!ac || !masterBus) return;
    const now = ac.currentTime;

    try {
      if (kind === 'click') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(277.18, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.048);
        gain.gain.setValueAtTime(0.065, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.052);
        osc.connect(gain);
        connectWithPan(gain, ac, panX, false, false);
        osc.start(now);
        osc.stop(now + 0.058);
      } else if (kind === 'extrude') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(124, now);
        osc.frequency.linearRampToValueAtTime(175, now + 0.22);
        gain.gain.setValueAtTime(0.002, now);
        gain.gain.linearRampToValueAtTime(0.055, now + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.connect(gain);
        connectWithPan(gain, ac, panX, true, false);
        osc.start(now);
        osc.stop(now + 0.26);
      } else if (kind === 'pinch') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(349.23, now);
        osc.frequency.exponentialRampToValueAtTime(739.99, now + 0.07);
        gain.gain.setValueAtTime(0.068, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain);
        connectWithPan(gain, ac, panX, true, false);
        osc.start(now);
        osc.stop(now + 0.085);
      } else if (kind === 'bounce' || kind === 'squeak') {
        const base = 155 + pitchNorm * 95;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base, now);
        osc.frequency.exponentialRampToValueAtTime(base * 2.02, now + 0.095);
        osc.frequency.exponentialRampToValueAtTime(base * 1.32, now + 0.24);
        gain.gain.setValueAtTime(0.092, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.connect(gain);
        connectWithPan(gain, ac, panX, true, false);
        osc.start(now);
        osc.stop(now + 0.27);
      } else if (kind === 'celesta') {
        // Harmonized in D♭ Major so all ambient taps blend seamlessly with Time Machine
        const idx = clamp(Math.floor(pitchNorm * DB_MAJOR_MIDI.length), 0, DB_MAJOR_MIDI.length - 1);
        synthTimeMachineLead(DB_MAJOR_MIDI[idx], ac, now, panX, false, false);
      } else if (kind === 'meteor') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1661.22, now);
        osc.frequency.exponentialRampToValueAtTime(698.46, now + 0.44);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.036, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.48);
        osc.connect(gain);
        connectWithPan(gain, ac, panX, true, true);
        osc.start(now);
        osc.stop(now + 0.50);
      } else if (kind === 'firework') {
        const bufSize = Math.floor(ac.sampleRate * 0.42);
        const nBuf = ac.createBuffer(1, bufSize, ac.sampleRate);
        const nData = nBuf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
          nData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 2.2);
        }
        const nSrc = ac.createBufferSource();
        nSrc.buffer = nBuf;
        const lp = ac.createBiquadFilter();
        lp.type = 'bandpass';
        lp.frequency.setValueAtTime(520, now);
        lp.frequency.exponentialRampToValueAtTime(160, now + 0.35);
        lp.Q.value = 0.9;
        const nGain = ac.createGain();
        nGain.gain.setValueAtTime(0.10, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.40);
        nSrc.connect(lp).connect(nGain);
        connectWithPan(nGain, ac, panX, true, false);
        nSrc.start(now);

        // D♭maj9 shimmering sparkle arpeggio
        [554.37, 698.46, 830.61, 1046.50, 1244.51].forEach((freq, i) => {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + i * 0.035);
          g.gain.setValueAtTime(0.038, now + i * 0.035);
          g.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.035 + 0.65);
          osc.connect(g);
          connectWithPan(g, ac, panX + (i - 2) * 0.14, true, true);
          osc.start(now + i * 0.035);
          osc.stop(now + i * 0.035 + 0.68);
        });
      } else if (kind === 'reveal') {
        // D♭maj7 celestial arpeggio
        [554.37, 698.46, 830.61, 1046.50].forEach((freq, i) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + i * 0.048);
          gain.gain.setValueAtTime(0.048, now + i * 0.048);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.048 + 0.58);
          osc.connect(gain);
          connectWithPan(gain, ac, (i - 1.5) * 0.2, true, true);
          osc.start(now + i * 0.048);
          osc.stop(now + i * 0.048 + 0.62);
        });
      }
    } catch (_) {}
  }

  // =========================================================================
  // Steady-Tempo Quantized Brush Engine
  // - Notes ONLY sound when the user genuinely brushes a Nailong
  // - Tempo stays locked to a smooth, musical《Time Machine》waltz groove
  //   (fast swipes queue at most 1 next-beat note; stopping stops immediately)
  // =========================================================================
  let nextBeatAllowedMs = 0;
  let pendingBrush = null;
  let pendingTimer = null;

  function cancelQuantizedQueue() {
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      pendingTimer = null;
    }
    pendingBrush = null;
  }

  function fireQuantizedBrush(payload) {
    const noteInfo = playTimeMachineStep(payload.panX);
    // Steady musical beat interval derived from the real waltz score (never erratic!)
    const beatMs = clamp(Math.round((noteInfo.nextDelayMs || 360) * 0.86), 275, 480);
    nextBeatAllowedMs = performance.now() + beatMs;
    if (payload.onFire) payload.onFire(payload.mochiItem, noteInfo);
  }

  function requestQuantizedTimeMachineStep(mochiItem, panX, onFire) {
    const now = performance.now();
    if (now >= nextBeatAllowedMs) {
      cancelQuantizedQueue();
      fireQuantizedBrush({ mochiItem, panX, onFire });
      return true;
    }
    // User brushed ahead of the beat: hold ONLY the latest touched Nailong for the exact next beat
    pendingBrush = { mochiItem, panX, onFire };
    if (!pendingTimer) {
      const waitMs = Math.max(12, nextBeatAllowedMs - now);
      pendingTimer = setTimeout(() => {
        pendingTimer = null;
        const job = pendingBrush;
        pendingBrush = null;
        if (job) fireQuantizedBrush(job);
      }, waitMs);
    }
    return false;
  }

  // Exact indexed playback for Shareable Time-Replay mode
  function playTimeMachineNoteAt(scoreIdx, panX = 0) {
    const safeIdx = ((scoreIdx % TIME_MACHINE_SCORE.length) + TIME_MACHINE_SCORE.length) % TIME_MACHINE_SCORE.length;
    songCursor = safeIdx;
    return playTimeMachineStep(panX, { fromAuto: true });
  }

  return {
    unlockAndEnable,
    toggle,
    isEnabled,
    playTimeMachineStep,
    requestQuantizedTimeMachineStep,
    cancelQuantizedQueue,
    playTimeMachineNoteAt,
    resetTimeMachine,
    playTimeWarp,
    playFoley
  };
}
