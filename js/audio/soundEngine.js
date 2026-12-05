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

  let enabled = true;
  let songCursor = 0;
  let activeChordName = 'G♭maj7';
  let lastNoteTimeMs = 0;
  let resumeListenersAttached = false;

  // Lush concert-hall IR with 22ms pre-delay & gentle high-frequency air damping
  function buildImpulseResponse(ac, duration = 3.2, decay = 2.6) {
    const rate = ac.sampleRate;
    const preDelay = Math.floor(rate * 0.022);
    const length = Math.floor(rate * duration);
    const impulse = ac.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = preDelay; i < length; i++) {
        const u = (i - preDelay) / (length - preDelay);
        const env = Math.pow(1 - u, decay);
        const white = Math.random() * 2 - 1;
        // Progressive high-frequency absorption over tail
        const lpCoeff = 0.58 + u * 0.34;
        lp = lp * lpCoeff + white * (1 - lpCoeff);
        data[i] = lp * env * 0.54;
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
      reverbNode.buffer = buildImpulseResponse(ctx, 3.2, 2.6);
      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.48;
      reverbNode.connect(wetGain);
      wetGain.connect(masterBus);

      reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.68;
      reverbSend.connect(reverbNode);

      // Dreamy Lo-Fi Dotted-Eighth Stereo Shimmer Delay (lightly fed into reverb mist)
      delaySend = ctx.createGain();
      delaySend.gain.value = 0.22;
      delayLeft = ctx.createDelay(1.0);
      delayRight = ctx.createDelay(1.0);
      delayLeft.delayTime.value = 0.34;
      delayRight.delayTime.value = 0.51;

      const dFilter = ctx.createBiquadFilter();
      dFilter.type = 'lowpass';
      dFilter.frequency.value = 2000;
      const dFbL = ctx.createGain();
      const dFbR = ctx.createGain();
      dFbL.gain.value = 0.24;
      dFbR.gain.value = 0.20;
      const dToVerb = ctx.createGain();
      dToVerb.gain.value = 0.24;

      delaySend.connect(dFilter);
      dFilter.connect(delayLeft);
      dFilter.connect(delayRight);
      delayLeft.connect(dFbL).connect(delayRight);
      delayRight.connect(dFbR).connect(delayLeft);
      delayLeft.connect(dToVerb);
      delayRight.connect(dToVerb);
      dToVerb.connect(reverbSend);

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

      // Open Consonant D♭5/add9 Nocturnal Pad (Db3, Ab3, Db4, F4 — zero clash with Gbmaj7 / Ebm7 / Ab7!)
      padGain = ctx.createGain();
      padGain.gain.value = 0.0;
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 410;
      padFilter.Q.value = 0.65;
      padGain.connect(padFilter);
      padFilter.connect(masterBus);
      padFilter.connect(reverbSend);

      [138.59, 207.65, 277.18, 349.23].forEach((hz, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = hz;
        osc.detune.value = (idx - 1.5) * 3.6;
        const g = ctx.createGain();
        g.gain.value = idx < 2 ? 0.28 : 0.12;
        osc.connect(g);
        g.connect(padGain);
        osc.start();
        padOscs.push(osc);
      });
    }
    return ctx;
  }

  function setPadTarget(on) {
    if (!ctx || !padGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    padGain.gain.cancelScheduledValues(now);
    padGain.gain.setTargetAtTime(on ? 0.024 : 0.0, now, 1.35);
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
    if (btn) {
      btn.classList.toggle('muted', !enabled);
      btn.setAttribute('aria-pressed', String(enabled));
    }
  }

  const GESTURE_EVENTS = ['pointerdown', 'touchstart', 'keydown'];

  function removeResumeListeners() {
    if (!resumeListenersAttached) return;
    resumeListenersAttached = false;
    GESTURE_EVENTS.forEach((evt) => {
      window.removeEventListener(evt, handleFirstGestureResume, true);
    });
  }

  function handleFirstGestureResume() {
    const a = ensureCtx();
    if (!a) return;
    if (a.state === 'running') {
      removeResumeListeners();
      if (enabled) setPadTarget(true);
      return;
    }
    if (a.state === 'suspended') {
      a.resume().then(() => {
        removeResumeListeners();
        if (enabled) setPadTarget(true);
      }).catch(() => {});
    }
  }

  // Default ON: try immediate start on load; if browser autoplay policy suspends AudioContext,
  // silently resume on the first valid user activation (pointerdown / touchstart / keydown) without any banner.
  function initAutoAudio() {
    syncIcon();
    const ac = ensureCtx();
    if (!ac) return;
    if (ac.state === 'running') {
      if (enabled) setPadTarget(true);
    } else {
      ac.resume().then(() => {
        if (ac.state === 'running') {
          removeResumeListeners();
          if (enabled) setPadTarget(true);
        }
      }).catch(() => {});
      resumeListenersAttached = true;
      GESTURE_EVENTS.forEach((evt) => {
        window.addEventListener(evt, handleFirstGestureResume, { capture: true, passive: true });
      });
    }
  }
  initAutoAudio();

  function unlockAndEnable() {
    const ac = ensureCtx();
    if (!enabled) {
      enabled = true;
      syncIcon();
    }
    if (!ac) return;
    if (ac.state === 'running') {
      removeResumeListeners();
      setPadTarget(true);
    } else if (ac.state === 'suspended') {
      ac.resume().then(() => {
        removeResumeListeners();
        if (enabled) setPadTarget(true);
      }).catch(() => {});
    }
  }

  function toggle() {
    const ac = ensureCtx();
    enabled = !enabled;
    syncIcon();
    if (!enabled) {
      cancelQuantizedQueue();
      setPadTarget(false);
    } else if (ac) {
      if (ac.state === 'suspended') {
        ac.resume().then(() => {
          removeResumeListeners();
          if (enabled) {
            setPadTarget(true);
            playFoley('reveal');
          }
        }).catch(() => {});
      } else {
        setPadTarget(true);
        playFoley('reveal');
      }
    }
    return enabled;
  }

  function isEnabled() {
    return enabled;
  }

  function getRunningCtx() {
    if (!enabled) return null;
    const ac = ensureCtx();
    // Critical guard: NEVER schedule oscillators on a suspended AudioContext (prevents t=0 chord crash!)
    if (!ac || !masterBus || ac.state !== 'running') return null;
    return ac;
  }

  // Velvet Jazz-7th Rhodes/Nylon Chord Swell underneath Time Machine downbeats
  function playChordSwell(chordName, ac, now, panX = 0, intensity = 1.0, softAttack = false) {
    const voicing = CHORD_VOICINGS[chordName];
    if (!voicing) return;
    const atk = softAttack ? 0.095 : 0.036;
    const decayDur = softAttack ? 2.85 : 2.15;
    voicing.forEach((midi, idx) => {
      const start = now + idx * (softAttack ? 0.038 : 0.026);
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
      filt.frequency.setValueAtTime(softAttack ? 1280 : 1450, start);
      filt.frequency.exponentialRampToValueAtTime(460, start + decayDur * 0.78);

      const peak = (idx === 0 ? 0.038 : 0.025) * intensity;
      g.gain.setValueAtTime(0.0008, start);
      g.gain.linearRampToValueAtTime(peak, start + atk);
      g.gain.exponentialRampToValueAtTime(0.0006, start + decayDur);

      const bGain = ac.createGain();
      bGain.gain.value = idx === 0 ? 0.45 : 0.0;

      osc.connect(filt);
      body.connect(bGain).connect(filt);
      filt.connect(g);
      connectWithPan(g, ac, clamp(panX * 0.35 + (idx - 1.5) * 0.14, -0.7, 0.7), true, false);

      osc.start(start);
      body.start(start);
      osc.stop(start + decayDur + 0.12);
      body.stop(start + decayDur + 0.12);
    });
  }

  // Dreamy Rhodes Electric Piano + Celesta Bell lead note with gentle warm tape drift
  function synthTimeMachineLead(midi, ac, now, panX = 0, isChorus = false, isClimax = false) {
    const freq = midiToHz(midi);

    const fund = ac.createOscillator();
    const tine = ac.createOscillator();
    const sparkle = ac.createOscillator();

    fund.type = 'sine';
    tine.type = 'triangle';
    sparkle.type = 'sine';

    fund.frequency.setValueAtTime(freq, now);
    tine.frequency.setValueAtTime(freq * 2.0, now);
    sparkle.frequency.setValueAtTime(freq * 3.0, now);

    // Subtle, unhurried nostalgic analog tape drift (1.3Hz instead of warbly fast vibrato)
    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.frequency.value = 1.3;
    lfoGain.gain.value = freq * 0.0012;
    lfo.connect(lfoGain).connect(fund.frequency);

    const fundGain = ac.createGain();
    const tineGain = ac.createGain();
    const spGain = ac.createGain();
    const voiceBus = ac.createGain();

    const amp = isClimax ? 0.112 : (isChorus ? 0.092 : 0.080);
    const tail = isClimax ? 2.5 : 1.5;

    fundGain.gain.setValueAtTime(0.0008, now);
    fundGain.gain.linearRampToValueAtTime(amp, now + 0.014);
    fundGain.gain.exponentialRampToValueAtTime(0.0008, now + tail);

    tineGain.gain.setValueAtTime(0.0006, now);
    tineGain.gain.linearRampToValueAtTime(amp * 0.34, now + 0.008);
    tineGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.34);

    spGain.gain.setValueAtTime(0.0004, now);
    spGain.gain.linearRampToValueAtTime(amp * (isChorus ? 0.13 : 0.075), now + 0.006);
    spGain.gain.exponentialRampToValueAtTime(0.0004, now + 0.20);

    const toneFilter = ac.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.setValueAtTime(isChorus ? 4400 : 3200, now);
    toneFilter.frequency.exponentialRampToValueAtTime(1180, now + tail);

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

    if (isClimax) {
      const hi = ac.createOscillator();
      const hiG = ac.createGain();
      hi.type = 'sine';
      hi.frequency.setValueAtTime(freq * 2, now + 0.06);
      hiG.gain.setValueAtTime(0.0005, now + 0.06);
      hiG.gain.linearRampToValueAtTime(0.045, now + 0.18);
      hiG.gain.exponentialRampToValueAtTime(0.0006, now + 2.7);
      hi.connect(hiG);
      connectWithPan(hiG, ac, 0, true, true);
      hi.start(now + 0.06);
      hi.stop(now + 2.8);
    }
  }

  /**
   * Ethereal atmospheric descent shimmer & cloud-rush swell bridging Earth orbit -> MochiTree reveal
   */
  function playOrbitalDiveSwell() {
    const ac = getRunningCtx();
    if (!ac) return;
    const now = ac.currentTime;
    try {
      // Soft filtered twilight air breeze swelling into sanctuary breakthrough (~1.4s)
      const dur = 1.55;
      const bufLen = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0;
      for (let i = 0; i < bufLen; i++) {
        b0 = b0 * 0.94 + (Math.random() * 2 - 1) * 0.06;
        data[i] = b0 * 2.2;
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(240, now);
      bp.frequency.exponentialRampToValueAtTime(980, now + 0.95);
      bp.frequency.exponentialRampToValueAtTime(360, now + dur);
      bp.Q.value = 1.1;

      const g = ac.createGain();
      g.gain.setValueAtTime(0.0008, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.85);
      g.gain.exponentialRampToValueAtTime(0.0006, now + dur);
      src.connect(bp).connect(g);
      connectWithPan(g, ac, 0, true, false);
      src.start(now);

      // Gentle rising D♭–A♭–F harmonic halo
      [277.18, 415.30, 698.46].forEach((freq, i) => {
        const osc = ac.createOscillator();
        const og = ac.createGain();
        osc.type = 'sine';
        const t0 = now + i * 0.14;
        osc.frequency.setValueAtTime(freq, t0);
        og.gain.setValueAtTime(0.0005, t0);
        og.gain.linearRampToValueAtTime(0.022, t0 + 0.55);
        og.gain.exponentialRampToValueAtTime(0.0005, t0 + 1.45);
        osc.connect(og);
        connectWithPan(og, ac, (i - 1) * 0.28, true, true);
        osc.start(t0);
        osc.stop(t0 + 1.5);
      });
    } catch (_) {}
  }

  /**
   * Advances ONE note of《Time Machine》(mj apanay ft. aren park).
   */
  function playTimeMachineStep(panX = 0, { fromAuto = false } = {}) {
    const nowMs = performance.now();
    if (!fromAuto && lastNoteTimeMs > 0 && (nowMs - lastNoteTimeMs) > 7500 && songCursor > 0) {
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

    const ac = getRunningCtx();
    if (!ac) return noteInfo;
    const now = ac.currentTime;

    try {
      synthTimeMachineLead(step.m, ac, now, panX, noteInfo.chorus, noteInfo.climax);
      if (step.c) {
        playChordSwell(step.c, ac, now, panX, noteInfo.climax ? 1.35 : 1.0, fromAuto);
      }
    } catch (_) {}

    return noteInfo;
  }

  function resetTimeMachine() {
    songCursor = 0;
    activeChordName = 'G♭maj7';
  }

  function playTimeWarp(entering = true) {
    if (onAudioPulse) onAudioPulse(1.15);
    const ac = getRunningCtx();
    if (!ac) return;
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

        g.gain.setValueAtTime(0.0005, t0);
        g.gain.exponentialRampToValueAtTime(0.042, t0 + 0.28);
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
    const ac = getRunningCtx();
    if (!ac) return;
    const now = ac.currentTime;

    try {
      if (kind === 'click') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(277.18, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.048);
        gain.gain.setValueAtTime(0.06, now);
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
        gain.gain.linearRampToValueAtTime(0.052, now + 0.06);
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
        gain.gain.setValueAtTime(0.064, now);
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
        gain.gain.setValueAtTime(0.088, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.connect(gain);
        connectWithPan(gain, ac, panX, true, false);
        osc.start(now);
        osc.stop(now + 0.27);
      } else if (kind === 'celesta') {
        const idx = clamp(Math.floor(pitchNorm * DB_MAJOR_MIDI.length), 0, DB_MAJOR_MIDI.length - 1);
        synthTimeMachineLead(DB_MAJOR_MIDI[idx], ac, now, panX, false, false);
      } else if (kind === 'meteor') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1661.22, now);
        osc.frequency.exponentialRampToValueAtTime(698.46, now + 0.44);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.034, now + 0.04);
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
        nGain.gain.setValueAtTime(0.095, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.40);
        nSrc.connect(lp).connect(nGain);
        connectWithPan(nGain, ac, panX, true, false);
        nSrc.start(now);

        [554.37, 698.46, 830.61, 1046.50, 1244.51].forEach((freq, i) => {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + i * 0.035);
          g.gain.setValueAtTime(0.036, now + i * 0.035);
          g.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.035 + 0.65);
          osc.connect(g);
          connectWithPan(g, ac, panX + (i - 2) * 0.14, true, true);
          osc.start(now + i * 0.035);
          osc.stop(now + i * 0.035 + 0.68);
        });
      } else if (kind === 'reveal') {
        [554.37, 698.46, 830.61, 1046.50].forEach((freq, i) => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + i * 0.048);
          gain.gain.setValueAtTime(0.044, now + i * 0.048);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.048 + 0.58);
          osc.connect(gain);
          connectWithPan(gain, ac, (i - 1.5) * 0.2, true, true);
          osc.start(now + i * 0.048);
          osc.stop(now + i * 0.048 + 0.62);
        });
      }
    } catch (_) {}
  }

  // Steady-Tempo Quantized Brush Engine (preserves phrase-ending breaths up to 820ms!)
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
    const maxBeat = noteInfo.climax ? 960 : 820;
    const beatMs = clamp(Math.round((noteInfo.nextDelayMs || 420) * 1.08), 340, maxBeat);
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

  return {
    unlockAndEnable,
    toggle,
    isEnabled,
    playOrbitalDiveSwell,
    playTimeMachineStep,
    requestQuantizedTimeMachineStep,
    cancelQuantizedQueue,
    resetTimeMachine,
    playTimeWarp,
    playFoley
  };
}
