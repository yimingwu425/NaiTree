/* global THREE */
import { clamp } from '../utils.js';

/**
 * Time Machine 3D Starlight Harp Constellations + Floating Musical Notes +
 * Lyric Whisper HUD + Dual-Layer Cursor Stardust Ribbon
 */
export function createConstellationSystem({ treeGroup, camera, state, overlayCanvas, foliageUniforms }) {
  const overlayCtx = overlayCanvas.getContext('2d');
  const activeStrings = [];
  const floatingNotes = [];
  const cursorTrail = [];
  const cursorSparkles = [];

  const hudEl = document.getElementById('timeMachineHud');
  const lyricEl = document.getElementById('tmLyricLine');
  const noteLabelEl = document.getElementById('tmNoteLabel');
  const chordLabelEl = document.getElementById('tmChordLabel');
  const resonanceFillEl = document.getElementById('tmResonanceFill');

  let hudHideTimer = null;
  let lastMochiAnchor = null;
  const SEGMENTS = 22;
  const GLYPHS = ['♪', '♫', '✦', '✧'];

  function showLyricHud(noteInfo) {
    if (!hudEl) return;
    if (lyricEl && lyricEl.textContent !== noteInfo.lyric) {
      lyricEl.style.opacity = '0.35';
      lyricEl.textContent = noteInfo.lyric;
      requestAnimationFrame(() => {
        lyricEl.style.opacity = '1';
      });
    }
    if (noteLabelEl) noteLabelEl.textContent = noteInfo.noteName;
    if (chordLabelEl) chordLabelEl.textContent = noteInfo.chord;
    if (resonanceFillEl) {
      resonanceFillEl.style.width = `${Math.round(clamp(state.resonance, 0, 1) * 100)}%`;
    }
    hudEl.classList.add('visible');
    if (hudHideTimer) clearTimeout(hudHideTimer);
    hudHideTimer = setTimeout(() => {
      if (!state.autoConcert) hudEl.classList.remove('visible');
    }, 5200);
  }

  /**
   * Weaves a glowing, vibrating 3D Bezier harp string between the previous
   * touched Nailong and the newly touched Nailong, and launches a 2D note glint!
   */
  function onTimeMachineNotePlayed(mochiItem, noteInfo) {
    showLyricHud(noteInfo);

    // 1. Spawn a floating translucent musical glyph at the Nailong's projected screen coords
    const wp = new THREE.Vector3();
    mochiItem.anchor.getWorldPosition(wp);
    wp.y -= 0.22;
    const proj = wp.clone().project(camera);
    if (proj.z < 1.0) {
      const sx = (proj.x * 0.5 + 0.5) * window.innerWidth;
      const sy = (-proj.y * 0.5 + 0.5) * window.innerHeight;
      floatingNotes.push({
        x: sx,
        y: sy,
        vx: (Math.random() - 0.5) * 32,
        vy: -(48 + Math.random() * 26),
        glyph: noteInfo.climax ? '✦' : GLYPHS[noteInfo.index % GLYPHS.length],
        noteName: noteInfo.noteName,
        isChorus: noteInfo.chorus,
        isClimax: noteInfo.climax,
        age: 0,
        life: noteInfo.climax ? 2.1 : 1.35
      });
    }

    // 2. Connect previous Nailong -> current Nailong with a vibrating 3D starlight harp string!
    if (lastMochiAnchor && lastMochiAnchor !== mochiItem) {
      const p0 = lastMochiAnchor.curPos.clone();
      const p1 = mochiItem.curPos.clone();
      p0.y -= 0.30;
      p1.y -= 0.30;

      if (p0.distanceTo(p1) < 7.5) {
        const mid = p0.clone().add(p1).multiplyScalar(0.5);
        // Arch gently outward from the tree spine for sculptural silhouette
        const outward = new THREE.Vector3(mid.x, 0, mid.z);
        if (outward.lengthSq() > 0.001) outward.normalize().multiplyScalar(0.45);
        mid.add(outward);
        mid.y += 0.24;

        const positions = new Float32Array((SEGMENTS + 1) * 3);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const stringColor = noteInfo.climax
          ? new THREE.Color('#fff4b8')
          : (noteInfo.chorus
            ? foliageUniforms.uPal4.value.clone().lerp(new THREE.Color('#ffffff'), 0.45)
            : foliageUniforms.uPal3.value.clone().lerp(new THREE.Color('#fff8dc'), 0.4));

        const mat = new THREE.LineBasicMaterial({
          color: stringColor,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const line = new THREE.Line(geo, mat);
        treeGroup.add(line);

        activeStrings.push({
          line,
          geo,
          mat,
          fromItem: lastMochiAnchor,
          toItem: mochiItem,
          midOffset: outward.setY(0.24),
          age: 0,
          life: noteInfo.climax ? 3.8 : 2.35,
          freq: 22 + (noteInfo.midi - 68) * 1.6,
          amp: noteInfo.chorus ? 0.14 : 0.095
        });

        // Cap active strings for silky 60fps
        while (activeStrings.length > 26) {
          const old = activeStrings.shift();
          treeGroup.remove(old.line);
          old.geo.dispose();
          old.mat.dispose();
        }
      }
    }

    lastMochiAnchor = mochiItem;
  }

  function resetChain() {
    lastMochiAnchor = null;
  }

  function pushCursorPoint(x, y) {
    cursorTrail.push({ x, y, age: 0 });
    if (cursorTrail.length > 26) cursorTrail.shift();
  }

  function update(dt) {
    const lm = state.lightModeBlend;

    // Update resonance bar smoothly as it decays
    if (resonanceFillEl) {
      resonanceFillEl.style.width = `${Math.round(clamp(state.resonance, 0, 1) * 100)}%`;
    }

    // 1. Update 3D Plucked Starlight Harp Strings
    for (let i = activeStrings.length - 1; i >= 0; i--) {
      const s = activeStrings[i];
      s.age += dt;
      if (s.age >= s.life) {
        treeGroup.remove(s.line);
        s.geo.dispose();
        s.mat.dispose();
        activeStrings.splice(i, 1);
        continue;
      }

      const p0 = s.fromItem.curPos;
      const p1 = s.toItem.curPos;
      const mx = (p0.x + p1.x) * 0.5 + s.midOffset.x;
      const my = (p0.y + p1.y) * 0.5 - 0.30 + s.midOffset.y;
      const mz = (p0.z + p1.z) * 0.5 + s.midOffset.z;

      const damp = Math.exp(-s.age * 3.4);
      const vib = Math.sin(s.age * s.freq) * s.amp * damp;
      const arr = s.geo.attributes.position.array;

      for (let k = 0; k <= SEGMENTS; k++) {
        const t = k / SEGMENTS;
        const it = 1 - t;
        // Quadratic Bezier + standing-wave harp vibration
        const bx = it * it * p0.x + 2 * it * t * mx + t * t * p1.x;
        const by = it * it * (p0.y - 0.30) + 2 * it * t * my + t * t * (p1.y - 0.30) + Math.sin(t * Math.PI) * vib;
        const bz = it * it * p0.z + 2 * it * t * mz + t * t * p1.z;
        arr[k * 3]     = bx;
        arr[k * 3 + 1] = by;
        arr[k * 3 + 2] = bz;
      }
      s.geo.attributes.position.needsUpdate = true;
      const fade = Math.pow(1 - s.age / s.life, 1.4);
      s.mat.opacity = fade * (lm > 0.5 ? 0.52 : 0.92);
    }

    // 2. Render 2D Overlay: Cursor Stardust Ribbon + Sparkles + Floating Musical Notes
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

    for (let i = cursorTrail.length - 1; i >= 0; i--) {
      cursorTrail[i].age += dt;
      if (cursorTrail[i].age > 0.40) cursorTrail.splice(i, 1);
    }

    if (cursorTrail.length > 2) {
      const trCol = foliageUniforms.uPal3.value;
      const trR = Math.round(trCol.r * 255);
      const trG = Math.round(trCol.g * 255);
      const trB = Math.round(trCol.b * 255);
      const tip = cursorTrail[cursorTrail.length - 1];
      const prev = cursorTrail[cursorTrail.length - 2];
      if (Math.hypot(tip.x - prev.x, tip.y - prev.y) > 4 && cursorSparkles.length < 52) {
        cursorSparkles.push({
          x: tip.x + (Math.random() - 0.5) * 10,
          y: tip.y + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 28,
          vy: (state.timeWarpBlend > 0.4 ? -18 : 14) + (Math.random() - 0.5) * 20,
          size: 1.5 + Math.random() * 2.5,
          age: 0,
          life: 0.45 + Math.random() * 0.35
        });
      }
      for (let i = 1; i < cursorTrail.length; i++) {
        const p0 = cursorTrail[i - 1];
        const p1 = cursorTrail[i];
        const lifeFrac = 1 - p1.age / 0.40;
        overlayCtx.lineCap = 'round';
        overlayCtx.strokeStyle = lm > 0.5
          ? `rgba(59, 112, 254, ${(lifeFrac * 0.15).toFixed(3)})`
          : `rgba(${trR}, ${trG}, ${trB}, ${(lifeFrac * 0.28).toFixed(3)})`;
        overlayCtx.lineWidth = lifeFrac * (9.0 + state.resonance * 4.5) * dpr;
        overlayCtx.beginPath();
        overlayCtx.moveTo(p0.x * dpr, p0.y * dpr);
        overlayCtx.lineTo(p1.x * dpr, p1.y * dpr);
        overlayCtx.stroke();

        overlayCtx.strokeStyle = lm > 0.5
          ? `rgba(30, 64, 175, ${(lifeFrac * 0.34).toFixed(3)})`
          : `rgba(255, 252, 240, ${(lifeFrac * 0.62).toFixed(3)})`;
        overlayCtx.lineWidth = lifeFrac * 2.2 * dpr;
        overlayCtx.beginPath();
        overlayCtx.moveTo(p0.x * dpr, p0.y * dpr);
        overlayCtx.lineTo(p1.x * dpr, p1.y * dpr);
        overlayCtx.stroke();
      }
    }

    for (let i = cursorSparkles.length - 1; i >= 0; i--) {
      const sp = cursorSparkles[i];
      sp.age += dt;
      if (sp.age >= sp.life) {
        cursorSparkles.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      const a = (1 - sp.age / sp.life) * (lm > 0.5 ? 0.55 : 0.88);
      const sx = sp.x * dpr;
      const sy = sp.y * dpr;
      const sr = sp.size * dpr * (1 - (sp.age / sp.life) * 0.4);
      overlayCtx.fillStyle = lm > 0.5
        ? `rgba(59, 112, 254, ${a.toFixed(3)})`
        : `rgba(255, 246, 214, ${a.toFixed(3)})`;
      overlayCtx.beginPath();
      overlayCtx.moveTo(sx, sy - sr * 1.8);
      overlayCtx.lineTo(sx + sr * 0.5, sy - sr * 0.5);
      overlayCtx.lineTo(sx + sr * 1.8, sy);
      overlayCtx.lineTo(sx + sr * 0.5, sy + sr * 0.5);
      overlayCtx.lineTo(sx, sy + sr * 1.8);
      overlayCtx.lineTo(sx - sr * 0.5, sy + sr * 0.5);
      overlayCtx.lineTo(sx - sr * 1.8, sy);
      overlayCtx.lineTo(sx - sr * 0.5, sy - sr * 0.5);
      overlayCtx.closePath();
      overlayCtx.fill();
    }

    // Floating Musical Note Glyphs rising from played Nailongs
    overlayCtx.textAlign = 'center';
    overlayCtx.textBaseline = 'middle';
    for (let i = floatingNotes.length - 1; i >= 0; i--) {
      const fn = floatingNotes[i];
      fn.age += dt;
      if (fn.age >= fn.life) {
        floatingNotes.splice(i, 1);
        continue;
      }
      fn.x += fn.vx * dt + Math.sin(fn.age * 5.0) * 14 * dt;
      fn.y += fn.vy * dt;
      const t = fn.age / fn.life;
      const alpha = Math.sin(Math.min(1, t * 4.5) * Math.PI * 0.5) * Math.pow(1 - t, 1.35);
      const fontSize = (fn.isClimax ? 22 : (fn.isChorus ? 17 : 14)) * dpr;
      overlayCtx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
      overlayCtx.fillStyle = lm > 0.5
        ? `rgba(37, 99, 235, ${(alpha * 0.85).toFixed(3)})`
        : (fn.isChorus || fn.isClimax
          ? `rgba(255, 232, 152, ${(alpha * 0.96).toFixed(3)})`
          : `rgba(232, 240, 255, ${(alpha * 0.88).toFixed(3)})`);
      overlayCtx.fillText(fn.glyph, fn.x * dpr, fn.y * dpr);
    }
  }

  return {
    onTimeMachineNotePlayed,
    resetChain,
    pushCursorPoint,
    update
  };
}
