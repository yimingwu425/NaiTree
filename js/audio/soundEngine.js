import { clamp, midiToHz, midiToName } from '../utils.js';
import { CHORD_VOICINGS, SONG_LIBRARY } from './timeMachineScore.js?v=7';

export function createSoundEngine({ onAudioPulse, onHarmonicShift } = {}) {
  let ctx = null;
  let masterBus = null;
  let globeFilter = null;
  let globeInsideLevel = 0.0;
  let reverbNode = null;
  let reverbSend = null;
  let delayLeft = null;
  let delayRight = null;
  let delaySend = null;
  let padGain = null;
  const padOscs = [];

  let enabled = true;
  let currentSongId = 'time-machine';
  let currentSong = SONG_LIBRARY[currentSongId];
  let songCursor = 0;
  let activeChordName = currentSong.defaultChord;
  let lastNoteTimeMs = 0;
  let resumeListenersAttached = false;
  let hasNotifiedUnlocked = false;
  const unlockCallbacks = [];

  // Lush concert-hall IR with 22ms pre-delay & gentle high-frequency air damping
  function buildImpulseResponse(ac, duration = 3.2, decay = 2.5) {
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
        const lpCoeff = 0.56 + u * 0.34;
        lp = lp * lpCoeff + white * (1 - lpCoeff);
        data[i] = lp * env * 0.58;
      }
    }
    return impulse;
  }

  let iosSilentAudio = null;
  let iosChannelUnlocked = false;
  const isTouchDevice = typeof window !== 'undefined' && (
    ('ontouchstart' in window) ||
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
  );

  // Tiny valid 0.1s silent PCM WAV data URI to wake iOS CoreAudio Media Playback channel
  // (lets Web Audio sound play on iPhone even when the physical Ring/Silent switch is ON!)
  const SILENT_WAV_DATA_URI =
    'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

  function enableMobilePlaybackChannel() {
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession && navigator.audioSession.type !== 'playback') {
        navigator.audioSession.type = 'playback';
      }
    } catch (_) {}

    if (iosChannelUnlocked) return;
    try {
      if (!iosSilentAudio) {
        iosSilentAudio = document.createElement('audio');
        iosSilentAudio.setAttribute('playsinline', '');
        iosSilentAudio.setAttribute('webkit-playsinline', '');
        iosSilentAudio.setAttribute('x-webkit-airplay', 'deny');
        iosSilentAudio.preload = 'auto';
        iosSilentAudio.loop = false;
        iosSilentAudio.volume = 0.01;
        iosSilentAudio.src = SILENT_WAV_DATA_URI;
      }
      const p = iosSilentAudio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          iosChannelUnlocked = true;
        }).catch(() => {});
      } else {
        iosChannelUnlocked = true;
      }
    } catch (_) {}
  }

  function kickWebAudioHardware(ac) {
    try {
      const buf = ac.createBuffer(1, 1, ac.sampleRate || 22050);
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.connect(ac.destination);
      if (typeof src.start === 'function') src.start(0);
    } catch (_) {}
  }

  function syncAudioBlockedClass() {
    const blocked = enabled && (!ctx || ctx.state !== 'running');
    document.body.classList.toggle('audio-blocked', blocked);
  }

  function notifyUnlocked() {
    syncAudioBlockedClass();
    if (ctx && ctx.state === 'running' && enabled) {
      setPadTarget(true);
      if (!hasNotifiedUnlocked) {
        hasNotifiedUnlocked = true;
        unlockCallbacks.forEach((cb) => {
          try { cb(); } catch (_) {}
        });
      }
    }
  }

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      ctx.addEventListener('statechange', () => {
        if (ctx.state === 'running') {
          if (!isTouchDevice || iosChannelUnlocked) removeResumeListeners();
          notifyUnlocked();
        } else {
          syncAudioBlockedClass();
          if (enabled) attachResumeListeners();
        }
      });

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 16;
      comp.ratio.value = 3.2;
      comp.attack.value = 0.006;
      comp.release.value = 0.22;
      comp.connect(ctx.destination);

      globeFilter = ctx.createBiquadFilter();
      globeFilter.type = 'lowpass';
      globeFilter.frequency.value = 1650;
      globeFilter.Q.value = 0.78;
      globeFilter.connect(comp);

      masterBus = ctx.createGain();
      masterBus.gain.value = isTouchDevice ? 1.32 : 1.05;
      masterBus.connect(globeFilter);

      // Concert-hall Convolution Reverb
      reverbNode = ctx.createConvolver();
      reverbNode.buffer = buildImpulseResponse(ctx, 3.2, 2.5);
      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.52;
      reverbNode.connect(wetGain);
      wetGain.connect(masterBus);

      reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.72;
      reverbSend.connect(reverbNode);

      // Dreamy Lo-Fi Dotted-Eighth Stereo Shimmer Delay
      delaySend = ctx.createGain();
      delaySend.gain.value = 0.24;
      delayLeft = ctx.createDelay(1.0);
      delayRight = ctx.createDelay(1.0);
      delayLeft.delayTime.value = 0.34;
      delayRight.delayTime.value = 0.51;

      const dFilter = ctx.createBiquadFilter();
      dFilter.type = 'lowpass';
      dFilter.frequency.value = 2100;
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

      // Lush Open Consonant D♭5/add9 Nocturnal Pad (Db3, Ab3, Db4, F4)
      padGain = ctx.createGain();
      padGain.gain.value = 0.0;
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 460;
      padFilter.Q.value = 0.65;
      padGain.connect(padFilter);
      padFilter.connect(masterBus);
      padFilter.connect(reverbSend);

      currentSong.padFreqs.forEach((hz, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = hz;
        osc.detune.value = (idx - 1.5) * 3.6;
        const g = ctx.createGain();
        g.gain.value = idx < 2 ? 0.30 : 0.14;
        osc.connect(g);
        g.connect(padGain);
        osc.start();
        padOscs.push(osc);
      });
    }
    return ctx;
  }

  function retunePadToSong() {
    if (!ctx || !padOscs.length) return;
    const now = ctx.currentTime;
    currentSong.padFreqs.forEach((hz, idx) => {
      if (padOscs[idx]) {
        padOscs[idx].frequency.setTargetAtTime(hz, now, 0.72);
      }
    });
  }

  function setSong(songId) {
    const next = SONG_LIBRARY[songId];
    if (!next) return currentSong;
    currentSongId = next.id;
    currentSong = next;
    songCursor = 0;
    activeChordName = currentSong.defaultChord;
    lastNoteTimeMs = 0;
    cancelQuantizedQueue();
    retunePadToSong();
    return currentSong;
  }

  function getCurrentSong() {
    return currentSong;
  }

  function setPadTarget(on) {
    if (!ctx || !padGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    padGain.gain.cancelScheduledValues(now);
    padGain.gain.setTargetAtTime(on ? 0.048 : 0.0, now, 1.1);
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
    syncAudioBlockedClass();
  }

  const GESTURE_EVENTS = ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'];

  function attachResumeListeners() {
    if (resumeListenersAttached) return;
    resumeListenersAttached = true;
    GESTURE_EVENTS.forEach((evt) => {
      window.addEventListener(evt, handleFirstGestureResume, { capture: true, passive: true });
    });
  }

  function removeResumeListeners() {
    if (!resumeListenersAttached) return;
    resumeListenersAttached = false;
    GESTURE_EVENTS.forEach((evt) => {
      window.removeEventListener(evt, handleFirstGestureResume, true);
    });
  }

  function handleFirstGestureResume() {
    if (!enabled) return;
    enableMobilePlaybackChannel();
    const a = ensureCtx();
    if (!a) return;
    kickWebAudioHardware(a);
    if (a.state === 'running') {
      if (!isTouchDevice || iosChannelUnlocked) removeResumeListeners();
      notifyUnlocked();
      return;
    }
    if (a.state !== 'running') {
      a.resume().then(() => {
        if (a.state === 'running') {
          if (!isTouchDevice || iosChannelUnlocked) removeResumeListeners();
          notifyUnlocked();
        }
      }).catch(() => {});
    }
  }

  // Default ON: attempt immediate autoplay on load; on mobile/iOS/WeChat, unlock both
  // the CoreAudio media-playback channel & Web Audio hardware on the very first touch/click!
  function initAutoAudio() {
    const ac = ensureCtx();
    syncIcon();
    if (!ac) return;
    if (isTouchDevice) attachResumeListeners();
    if (ac.state === 'running') {
      notifyUnlocked();
    } else {
      ac.resume().then(() => {
        if (ac.state === 'running') {
          if (!isTouchDevice || iosChannelUnlocked) removeResumeListeners();
          notifyUnlocked();
        } else {
          syncAudioBlockedClass();
        }
      }).catch(() => {
        syncAudioBlockedClass();
      });
      attachResumeListeners();
    }

    // Recover gracefully when iOS Safari puts AudioContext into 'interrupted' after app switch / screen lock
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && enabled) {
        if (!ctx || ctx.state !== 'running') {
          attachResumeListeners();
          if (ctx) {
            ctx.resume().then(() => {
              if (ctx.state === 'running') notifyUnlocked();
            }).catch(() => {});
          }
          syncAudioBlockedClass();
        }
      }
    });

    // WeChat built-in browser auto-unlock hook
    document.addEventListener('WeixinJSBridgeReady', () => {
      if (!enabled) return;
      enableMobilePlaybackChannel();
      unlockAndEnable();
    }, false);
  }
  initAutoAudio();

  function onAudioUnlocked(cb) {
    if (typeof cb !== 'function') return;
    if (hasNotifiedUnlocked && ctx && ctx.state === 'running' && enabled) {
      cb();
    } else {
      unlockCallbacks.push(cb);
    }
  }

  function isAudioRunning() {
    return Boolean(enabled && ctx && ctx.state === 'running');
  }

  function unlockAndEnable() {
    if (!enabled) return;
    enableMobilePlaybackChannel();
    const ac = ensureCtx();
    if (!ac) return;
    kickWebAudioHardware(ac);
    if (ac.state === 'running') {
      if (!isTouchDevice || iosChannelUnlocked) removeResumeListeners();
      notifyUnlocked();
    } else {
      ac.resume().then(() => {
        if (ac.state === 'running') {
          if (!isTouchDevice || iosChannelUnlocked) removeResumeListeners();
          notifyUnlocked();
        }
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
      enableMobilePlaybackChannel();
      kickWebAudioHardware(ac);
      if (ac.state !== 'running') {
        ac.resume().then(() => {
          if (!isTouchDevice || iosChannelUnlocked) removeResumeListeners();
          if (enabled) {
            notifyUnlocked();
            playFoley('reveal');
          }
        }).catch(() => {});
      } else {
        notifyUnlocked();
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
    if (!ac || !masterBus || ac.state !== 'running') return null;
    return ac;
  }

  // Velvet Jazz-7th Rhodes/Nylon Chord Swell underneath Time Machine downbeats
  function playChordSwell(chordName, ac, now, panX = 0, intensity = 1.0, softAttack = false) {
    const voicing = CHORD_VOICINGS[chordName];
    if (!voicing) return;
    const atk = softAttack ? 0.090 : 0.032;
    const decayDur = softAttack ? 3.1 : 2.35;
    voicing.forEach((midi, idx) => {
      const start = now + idx * (softAttack ? 0.038 : 0.025);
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
      filt.frequency.setValueAtTime(softAttack ? 1480 : 1650, start);
      filt.frequency.exponentialRampToValueAtTime(520, start + decayDur * 0.78);

      const peak = (idx === 0 ? 0.088 : 0.060) * intensity;
      g.gain.setValueAtTime(0.0008, start);
      g.gain.linearRampToValueAtTime(peak, start + atk);
      g.gain.exponentialRampToValueAtTime(0.0006, start + decayDur);

      const bGain = ac.createGain();
      bGain.gain.value = idx === 0 ? 0.50 : 0.0;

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

  // Sample-accurate rhythmic accompaniment pulse during Auto Concert:
  // Gives every song its authentic groove (sleigh-bell bounce, 6/8 & 12/8 waltz sway,
  // 80s pulsing synth-bass, lo-fi Rhodes pocket, or broken felt-piano arpeggios)!
  function playGroovePulse(chordName, stepDurSec, beatSec, groove, ac, now, panX = 0, isChorus = false) {
    const voicing = CHORD_VOICINGS[chordName];
    if (!voicing || !voicing.length) return;

    // Schedule delicate rhythmic sub-pulses across sustained melody notes (> 0.65 beat)
    const pulseStep = groove === 'waltz' ? beatSec : (groove === 'festive' || groove === 'synthpop' ? beatSec * 0.5 : beatSec * 0.5);
    if (pulseStep < 0.14 || stepDurSec < pulseStep * 1.15) return;

    const maxPulses = Math.min(6, Math.floor((stepDurSec - 0.04) / pulseStep));
    for (let k = 1; k <= maxPulses; k++) {
      const t = now + k * pulseStep;

      if (groove === 'festive' && k % 2 === 1) {
        // Delicate crystalline sleigh-bell shimmer on backbeats (Mariah Carey bounce!)
        const bellNotes = [voicing[2] + 24, voicing[3] + 24];
        bellNotes.forEach((bm, bi) => {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(midiToHz(bm) * (1 + bi * 0.004), t);
          g.gain.setValueAtTime(0.0004, t);
          g.gain.linearRampToValueAtTime(isChorus ? 0.018 : 0.012, t + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0003, t + 0.19);
          osc.connect(g);
          connectWithPan(g, ac, clamp(panX * 0.25 + (bi === 0 ? -0.35 : 0.35), -0.65, 0.65), true, false);
          osc.start(t);
          osc.stop(t + 0.22);
        });
      }

      // Soft left-hand bass / broken-chord accompaniment note locked to the groove
      const isStrongPulse = (groove === 'waltz') ? (k % 3 === 0) : (k % 2 === 0);
      const midi = isStrongPulse
        ? voicing[0]
        : voicing[1 + ((k - 1) % Math.max(1, voicing.length - 1))];
      const osc = ac.createOscillator();
      const filt = ac.createBiquadFilter();
      const g = ac.createGain();

      osc.type = (groove === 'synthpop' && isStrongPulse) ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(midiToHz(midi), t);

      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(isStrongPulse ? 880 : 1420, t);
      filt.frequency.exponentialRampToValueAtTime(420, t + Math.min(0.85, pulseStep * 1.4));

      const baseAmp = isChorus ? 0.044 : 0.034;
      const peak = baseAmp * (isStrongPulse ? 1.15 : 0.78);
      const dur = clamp(pulseStep * (groove === 'synthpop' ? 0.95 : 1.35), 0.22, 0.95);
      g.gain.setValueAtTime(0.0004, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0004, t + dur);

      osc.connect(filt).connect(g);
      connectWithPan(g, ac, clamp(panX * 0.22 + (isStrongPulse ? -0.18 : 0.18), -0.55, 0.55), true, false);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    }
  }

  // Lead voice: switches character gracefully between dreamy Rhodes ('rhodes'),
  // warm Felt Piano ('piano'), and crystalline Snow-Globe Celesta ('celesta'),
  // with duration-aware rhythmic articulation so 8th notes dance & holds sing!
  function synthTimeMachineLead(
    midi,
    ac,
    now,
    panX = 0,
    isChorus = false,
    isClimax = false,
    stepDurSec = 0.45,
    isAccent = true
  ) {
    const freq = midiToHz(midi);
    const isPiano = currentSong.timbre === 'piano';
    const isCelesta = currentSong.timbre === 'celesta';

    const fund = ac.createOscillator();
    const tine = ac.createOscillator();
    const sparkle = ac.createOscillator();

    fund.type = isPiano ? 'triangle' : 'sine';
    tine.type = isPiano ? 'sine' : (isCelesta ? 'sine' : 'triangle');
    sparkle.type = 'sine';

    fund.frequency.setValueAtTime(freq, now);
    tine.frequency.setValueAtTime(freq * 2.0, now);
    sparkle.frequency.setValueAtTime(freq * (isCelesta ? 4.005 : (isPiano ? 3.01 : 3.0)), now);

    const lfo = ac.createOscillator();
    const lfoGain = ac.createGain();
    lfo.frequency.value = isCelesta ? 0.45 : (isPiano ? 0.65 : 1.3);
    lfoGain.gain.value = freq * (isCelesta ? 0.00035 : (isPiano ? 0.00055 : 0.0012));
    lfo.connect(lfoGain).connect(fund.frequency);

    const fundGain = ac.createGain();
    const tineGain = ac.createGain();
    const spGain = ac.createGain();
    const voiceBus = ac.createGain();

    const dynamicScale = isClimax ? 1.12 : (isAccent ? 1.04 : 0.86);
    const amp = (isClimax ? 0.23 : (isChorus ? 0.205 : 0.185)) * dynamicScale;
    const baseTail = isClimax ? 2.85 : (isCelesta ? 2.25 : (isPiano ? 2.05 : 1.65));
    const tail = isClimax
      ? baseTail
      : clamp(stepDurSec * (isCelesta ? 2.6 : 2.35), 0.58, baseTail);

    fundGain.gain.setValueAtTime(0.0008, now);
    fundGain.gain.linearRampToValueAtTime(amp, now + (isCelesta ? 0.004 : (isPiano ? 0.008 : 0.012)));
    fundGain.gain.exponentialRampToValueAtTime(0.0008, now + tail);

    tineGain.gain.setValueAtTime(0.0006, now);
    tineGain.gain.linearRampToValueAtTime(amp * (isCelesta ? 0.44 : (isPiano ? 0.56 : 0.36)), now + 0.005);
    tineGain.gain.exponentialRampToValueAtTime(0.0005, now + Math.min(tail * 0.65, isCelesta ? 1.05 : (isPiano ? 0.78 : 0.36)));

    spGain.gain.setValueAtTime(0.0004, now);
    spGain.gain.linearRampToValueAtTime(amp * (isCelesta ? (isChorus ? 0.28 : 0.20) : (isPiano ? 0.20 : (isChorus ? 0.14 : 0.085))), now + 0.004);
    spGain.gain.exponentialRampToValueAtTime(0.0004, now + Math.min(tail * 0.45, isCelesta ? 0.54 : (isPiano ? 0.34 : 0.22)));

    const toneFilter = ac.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.setValueAtTime(
      isCelesta ? (isChorus ? 6400 : 5200) : (isPiano ? (isChorus ? 4200 : 3400) : (isChorus ? 4600 : 3500)),
      now
    );
    toneFilter.frequency.exponentialRampToValueAtTime(isCelesta ? 1850 : 1250, now + tail);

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
      hiG.gain.linearRampToValueAtTime(0.075, now + 0.18);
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
      const dur = 1.6;
      const bufLen = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0;
      for (let i = 0; i < bufLen; i++) {
        b0 = b0 * 0.94 + (Math.random() * 2 - 1) * 0.06;
        data[i] = b0 * 2.4;
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(240, now);
      bp.frequency.exponentialRampToValueAtTime(1020, now + 0.95);
      bp.frequency.exponentialRampToValueAtTime(360, now + dur);
      bp.Q.value = 1.1;

      const g = ac.createGain();
      g.gain.setValueAtTime(0.0008, now);
      g.gain.linearRampToValueAtTime(0.095, now + 0.85);
      g.gain.exponentialRampToValueAtTime(0.0006, now + dur);
      src.connect(bp).connect(g);
      connectWithPan(g, ac, 0, true, false);
      src.start(now);

      const arp = currentSong.arpeggioMidi;
      [midiToHz(arp[0]), midiToHz(arp[2]), midiToHz(arp[4])].forEach((freq, i) => {
        const osc = ac.createOscillator();
        const og = ac.createGain();
        osc.type = 'sine';
        const t0 = now + i * 0.14;
        osc.frequency.setValueAtTime(freq, t0);
        og.gain.setValueAtTime(0.0005, t0);
        og.gain.linearRampToValueAtTime(0.044, t0 + 0.55);
        og.gain.exponentialRampToValueAtTime(0.0005, t0 + 1.5);
        osc.connect(og);
        connectWithPan(og, ac, (i - 1) * 0.28, true, true);
        osc.start(t0);
        osc.stop(t0 + 1.55);
      });
    } catch (_) {}
  }

  /**
   * Advances ONE note of the active song (《Time Machine》or Ed Sheeran's《In Other Words》).
   * If AudioContext is suspended during auto-play, preserves songCursor & returns audible:false.
   */
  function playTimeMachineStep(panX = 0, { fromAuto = false } = {}) {
    const ac = getRunningCtx();
    const score = currentSong.score;
    const idx = songCursor % score.length;
    const step = score[idx];

    if (fromAuto && !ac) {
      return {
        songId: currentSong.id,
        songTitle: currentSong.title,
        index: idx,
        total: score.length,
        midi: step.m,
        noteName: midiToName(step.m),
        chord: step.c || activeChordName,
        hasChordHit: Boolean(step.c),
        lyric: step.l,
        chorus: Boolean(step.chorus),
        climax: Boolean(step.climax),
        nextDelayMs: step.ms,
        audible: false
      };
    }

    const nowMs = performance.now();
    if (!fromAuto && lastNoteTimeMs > 0 && (nowMs - lastNoteTimeMs) > 60000 && songCursor > 0) {
      songCursor = 0;
    }
    lastNoteTimeMs = nowMs;

    const playIdx = songCursor % score.length;
    const playStep = score[playIdx];
    songCursor = (songCursor + 1) % score.length;

    if (playStep.c) activeChordName = playStep.c;

    const noteInfo = {
      songId: currentSong.id,
      songTitle: currentSong.title,
      index: playIdx,
      total: score.length,
      midi: playStep.m,
      noteName: midiToName(playStep.m),
      chord: activeChordName,
      hasChordHit: Boolean(playStep.c),
      lyric: playStep.l,
      chorus: Boolean(playStep.chorus),
      climax: Boolean(playStep.climax),
      isSongEnd: playIdx === score.length - 1,
      nextDelayMs: playStep.ms,
      audible: Boolean(ac)
    };

    if (onAudioPulse) {
      onAudioPulse(playStep.climax ? 1.35 : (playStep.c ? 0.72 : 0.48));
    }
    if (onHarmonicShift) {
      onHarmonicShift(
        playStep.climax ? 0.42 : (playStep.c ? (playStep.chorus ? 0.28 : 0.19) : 0.032),
        activeChordName
      );
    }

    if (!ac) return noteInfo;
    const now = ac.currentTime;

    try {
      const stepDurSec = (playStep.ms || 420) / 1000;
      const beatSec = 60 / (playStep.bpm || currentSong.bpm || 96);
      const isAccent = Boolean(playStep.c || playStep.climax || (playStep.b || 1) >= 1.5);
      synthTimeMachineLead(playStep.m, ac, now, panX, noteInfo.chorus, noteInfo.climax, stepDurSec, isAccent);
      if (playStep.c) {
        playChordSwell(playStep.c, ac, now, panX, noteInfo.climax ? 1.35 : 1.0, fromAuto);
      }
      if (fromAuto && activeChordName) {
        playGroovePulse(
          activeChordName,
          stepDurSec,
          beatSec,
          currentSong.groove || 'ballad',
          ac,
          now,
          panX,
          noteInfo.chorus
        );
      }
    } catch (_) {}

    return noteInfo;
  }

  function resetTimeMachine() {
    songCursor = 0;
    activeChordName = currentSong.defaultChord;
  }

  function playTimeWarp(entering = true) {
    if (onAudioPulse) onAudioPulse(1.15);
    if (onHarmonicShift) onHarmonicShift(0.32);
    const ac = getRunningCtx();
    if (!ac) return;
    const now = ac.currentTime;

    try {
      const base = currentSong.arpeggioMidi;
      const notes = entering ? base : [...base].reverse();
      notes.forEach((m, i) => {
        const t0 = now + i * 0.055;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sine';
        const f = midiToHz(m);
        osc.frequency.setValueAtTime(entering ? f * 0.96 : f * 1.04, t0);
        osc.frequency.exponentialRampToValueAtTime(f, t0 + 0.36);

        g.gain.setValueAtTime(0.0005, t0);
        g.gain.exponentialRampToValueAtTime(0.072, t0 + 0.28);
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
    const scale = currentSong.scaleMidi;

    try {
      if (kind === 'click') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(277.18, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.048);
        gain.gain.setValueAtTime(0.09, now);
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
        gain.gain.linearRampToValueAtTime(0.085, now + 0.06);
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
        gain.gain.setValueAtTime(0.10, now);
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
        gain.gain.setValueAtTime(0.13, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.connect(gain);
        connectWithPan(gain, ac, panX, true, false);
        osc.start(now);
        osc.stop(now + 0.27);
      } else if (kind === 'celesta') {
        const idx = clamp(Math.floor(pitchNorm * scale.length), 0, scale.length - 1);
        synthTimeMachineLead(scale[idx], ac, now, panX, false, false);
      } else if (kind === 'meteor') {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1661.22, now);
        osc.frequency.exponentialRampToValueAtTime(698.46, now + 0.44);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.055, now + 0.04);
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
        nGain.gain.setValueAtTime(0.14, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.40);
        nSrc.connect(lp).connect(nGain);
        connectWithPan(nGain, ac, panX, true, false);
        nSrc.start(now);

        const arp = currentSong.arpeggioMidi;
        [arp[0] + 12, arp[1] + 12, arp[2] + 12, arp[3] + 12, arp[4] + 12].forEach((m, i) => {
          const freq = midiToHz(m);
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + i * 0.035);
          g.gain.setValueAtTime(0.06, now + i * 0.035);
          g.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.035 + 0.65);
          osc.connect(g);
          connectWithPan(g, ac, panX + (i - 2) * 0.14, true, true);
          osc.start(now + i * 0.035);
          osc.stop(now + i * 0.035 + 0.68);
        });
      } else if (kind === 'reveal') {
        const arp = currentSong.arpeggioMidi;
        [arp[0] + 12, arp[1] + 12, arp[2] + 12, arp[3] + 12].forEach((m, i) => {
          const freq = midiToHz(m);
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + i * 0.048);
          gain.gain.setValueAtTime(0.072, now + i * 0.048);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.048 + 0.58);
          osc.connect(gain);
          connectWithPan(gain, ac, (i - 1.5) * 0.2, true, true);
          osc.start(now + i * 0.048);
          osc.stop(now + i * 0.048 + 0.62);
        });
      } else if (kind === 'shake') {
        // Crystalline snow-globe glass swirl shimmer
        const shimmerNotes = [85, 89, 92, 97];
        shimmerNotes.forEach((m, i) => {
          const freq = midiToHz(m) * (0.98 + Math.random() * 0.04);
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = 'sine';
          const t0 = now + i * 0.032;
          osc.frequency.setValueAtTime(freq, t0);
          g.gain.setValueAtTime(0.0005, t0);
          g.gain.linearRampToValueAtTime(0.022 * clamp(pitchNorm, 0.35, 1.0), t0 + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.38);
          osc.connect(g);
          connectWithPan(g, ac, (Math.random() - 0.5) * 1.1, true, true);
          osc.start(t0);
          osc.stop(t0 + 0.42);
        });
      } else if (kind === 'golden') {
        // Secret Golden Nailong discovery celesta cascade
        const goldenNotes = [73, 77, 80, 85, 89, 92];
        goldenNotes.forEach((m, i) => {
          const freq = midiToHz(m);
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = 'triangle';
          const t0 = now + i * 0.068;
          osc.frequency.setValueAtTime(freq, t0);
          g.gain.setValueAtTime(0.0008, t0);
          g.gain.linearRampToValueAtTime(0.088, t0 + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0006, t0 + 1.15);
          osc.connect(g);
          connectWithPan(g, ac, (i - 2.5) * 0.24, true, true);
          osc.start(t0);
          osc.stop(t0 + 1.2);
        });
      }
    } catch (_) {}
  }

  function setGlobeImmersion(insideFactor) {
    const f = clamp(insideFactor, 0, 1);
    if (Math.abs(f - globeInsideLevel) < 0.01 && globeFilter) return;
    globeInsideLevel = f;
    if (!ctx || !globeFilter || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    // Exponential perceptual sweep: 1450 Hz muffled music-box glass outside -> 18500 Hz crystal open inside!
    const targetFreq = 1450 * Math.pow(18500 / 1450, f);
    const targetQ = 0.85 - f * 0.35;
    globeFilter.frequency.setTargetAtTime(targetFreq, now, 0.18);
    globeFilter.Q.setTargetAtTime(targetQ, now, 0.18);
  }

  // Steady-Tempo Quantized Brush Engine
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
    const maxBeat = noteInfo.climax ? 960 : 780;
    const beatMs = clamp(Math.round((noteInfo.nextDelayMs || 380) * 0.92), 150, maxBeat);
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
    onAudioUnlocked,
    isAudioRunning,
    toggle,
    isEnabled,
    setSong,
    getCurrentSong,
    setGlobeImmersion,
    playOrbitalDiveSwell,
    playTimeMachineStep,
    requestQuantizedTimeMachineStep,
    cancelQuantizedQueue,
    resetTimeMachine,
    playTimeWarp,
    playFoley
  };
}
