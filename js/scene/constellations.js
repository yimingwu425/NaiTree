/* global THREE */
import { clamp, lerp } from '../utils.js';

/**
 * Time Machine 3D Starlight Harp Constellations +
 * Sky-style 3D Starlight Guide Beacon & Directional Light-Arrow +
 * Performance Recording & Shareable Replay Link Engine +
 * Floating Musical Notes, Lyric HUD & Dual-Layer Cursor Ribbon
 */
export function createConstellationSystem({
  treeGroup,
  camera,
  state,
  overlayCanvas,
  foliageUniforms,
  textures
}) {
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

  // =========================================================================
  // 1. Sky-Style 3D Starlight Guide Beacon (Breathing Halo + Curved Light Arrow)
  // =========================================================================
  let guideTargetMochi = null;
  let guidePrevMochi = null;
  let guidePhase = 0;

  const guideBeaconGroup = new THREE.Group();
  guideBeaconGroup.visible = false;
  treeGroup.add(guideBeaconGroup);

  const guideOuterMat = new THREE.MeshBasicMaterial({
    color: 0xffe484,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const guideOuterRing = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.43, 40), guideOuterMat);
  guideBeaconGroup.add(guideOuterRing);

  const guideInnerMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const guideInnerRing = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.305, 36), guideInnerMat);
  guideBeaconGroup.add(guideInnerRing);

  const guideCoreGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.warmGlowTex,
    color: 0xffe896,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  guideCoreGlow.scale.set(1.25, 1.25, 1);
  guideBeaconGroup.add(guideCoreGlow);

  // Curved 3D Directional Starlight Guide Arc flowing from Prev Nailong -> Next Target Nailong
  const GUIDE_ARC_SEGS = 28;
  const guideArcPos = new Float32Array((GUIDE_ARC_SEGS + 1) * 3);
  const guideArcGeo = new THREE.BufferGeometry();
  guideArcGeo.setAttribute('position', new THREE.BufferAttribute(guideArcPos, 3));
  const guideArcMat = new THREE.LineBasicMaterial({
    color: 0xffe484,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const guideArcLine = new THREE.Line(guideArcGeo, guideArcMat);
  guideArcLine.visible = false;
  treeGroup.add(guideArcLine);

  // Gliding Comet Arrowhead travelling repeatedly along the guide arc!
  const guideCometSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.warmGlowTex,
    color: 0xfff8d6,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  guideCometSprite.scale.set(0.46, 0.46, 1);
  guideCometSprite.visible = false;
  treeGroup.add(guideCometSprite);

  const tmpWp = new THREE.Vector3();
  const tmpCamDirXZ = new THREE.Vector2();

  function isFrontVisible(item) {
    tmpWp.copy(item.anchor.position).applyMatrix4(treeGroup.matrixWorld);
    tmpCamDirXZ.set(camera.position.x, camera.position.z).normalize();
    const radial = Math.hypot(tmpWp.x, tmpWp.z);
    if (radial < 0.45) return true;
    // Dot > 0.22 keeps the guided Nailongs comfortably on the front face facing the user!
    const facing = (tmpWp.x * tmpCamDirXZ.x + tmpWp.z * tmpCamDirXZ.y) / radial;
    return facing > 0.22;
  }

  function pickNextGuideTarget(mochiItems, fromMochi = null) {
    const frontPool = mochiItems.filter((m) => m !== fromMochi && isFrontVisible(m));
    if (!frontPool.length) {
      guideTargetMochi = mochiItems[0] || null;
      return guideTargetMochi;
    }

    if (!fromMochi) {
      // Pick a prominent center-front mid-height Nailong as the inviting first note!
      let best = frontPool[0];
      let bestScore = -1e9;
      for (const m of frontPool) {
        tmpWp.copy(m.anchor.position).applyMatrix4(treeGroup.matrixWorld);
        const hScore = 1.0 - Math.abs(m.hNorm - 0.36) * 2.2;
        const centerScore = 1.0 - Math.abs(tmpWp.x) * 0.25;
        const sc = hScore + centerScore;
        if (sc > bestScore) {
          bestScore = sc;
          best = m;
        }
      }
      guidePrevMochi = null;
      guideTargetMochi = best;
      return best;
    }

    // Choose a comfortable neighbor 1.05..2.55 units away in a graceful harp-sweep curve
    let best = frontPool[0];
    let bestScore = -1e9;
    const fromPos = fromMochi.curPos;
    for (const m of frontPool) {
      const dist = m.curPos.distanceTo(fromPos);
      // Sweet spot distance: close enough for an intuitive swipe, far enough to feel spatial!
      const distScore = 1.0 - Math.abs(dist - 1.65) * 0.65;
      // Gentle bias to sweep diagonally across the tree
      const heightBias = (fromMochi.hNorm > 0.72) ? (fromMochi.hNorm - m.hNorm) * 0.8 : (m.hNorm - fromMochi.hNorm) * 0.35;
      const sc = distScore + heightBias + Math.random() * 0.22;
      if (sc > bestScore) {
        bestScore = sc;
        best = m;
      }
    }
    guidePrevMochi = fromMochi;
    guideTargetMochi = best;
    return best;
  }

  function getGuideTarget() {
    return guideTargetMochi;
  }

  // =========================================================================
  // 2. Lyric HUD + Vibrating 3D Harp Strings + Floating Note Glyphs
  // =========================================================================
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
      if (!state.autoConcert && !state.isRecording && !state.isReplaying) {
        hudEl.classList.remove('visible');
      }
    }, 5600);
  }

  function onTimeMachineNotePlayed(mochiItem, noteInfo, { isGuidedHit = false } = {}) {
    showLyricHud(noteInfo);

    // Record event if Performance Recording is active!
    if (state.isRecording && state.recordedEvents.length < 160) {
      const now = performance.now();
      if (state.recordedEvents.length === 0) state.recordStartMs = now;
      state.recordedEvents.push({
        i: mochiItem.index,
        t: Math.round(now - state.recordStartMs),
        n: noteInfo.index
      });
    }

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
        vy: -(50 + Math.random() * 26),
        glyph: (noteInfo.climax || isGuidedHit) ? '✦' : GLYPHS[noteInfo.index % GLYPHS.length],
        isChorus: noteInfo.chorus || isGuidedHit,
        isClimax: noteInfo.climax,
        age: 0,
        life: noteInfo.climax ? 2.1 : 1.4
      });
    }

    if (lastMochiAnchor && lastMochiAnchor !== mochiItem) {
      const p0 = lastMochiAnchor.curPos.clone();
      const p1 = mochiItem.curPos.clone();
      p0.y -= 0.30;
      p1.y -= 0.30;

      if (p0.distanceTo(p1) < 7.8) {
        const mid = p0.clone().add(p1).multiplyScalar(0.5);
        const outward = new THREE.Vector3(mid.x, 0, mid.z);
        if (outward.lengthSq() > 0.001) outward.normalize().multiplyScalar(0.48);
        mid.add(outward);
        mid.y += 0.24;

        const positions = new Float32Array((SEGMENTS + 1) * 3);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const stringColor = (noteInfo.climax || isGuidedHit)
          ? new THREE.Color('#fff2a6')
          : (noteInfo.chorus
            ? foliageUniforms.uPal4.value.clone().lerp(new THREE.Color('#ffffff'), 0.45)
            : foliageUniforms.uPal3.value.clone().lerp(new THREE.Color('#fff8dc'), 0.4));

        const mat = new THREE.LineBasicMaterial({
          color: stringColor,
          transparent: true,
          opacity: 0.94,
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
          life: noteInfo.climax ? 3.8 : 2.5,
          freq: 22 + (noteInfo.midi - 68) * 1.6,
          amp: (noteInfo.chorus || isGuidedHit) ? 0.15 : 0.10
        });

        while (activeStrings.length > 28) {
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

  // Compact Shareable Replay Encoder/Decoder (#replay=i.t.n,i.t.n,...)
  function encodeReplayEvents(events) {
    if (!events || !events.length) return '';
    return events.map((e) => `${e.i}.${e.t}.${e.n}`).join(',');
  }

  function decodeReplayHash(hashStr) {
    if (!hashStr || !hashStr.startsWith('#replay=')) return null;
    try {
      const raw = decodeURIComponent(hashStr.slice(8));
      const events = raw.split(',').map((chunk) => {
        const parts = chunk.split('.');
        if (parts.length < 3) return null;
        const i = parseInt(parts[0], 10);
        const t = parseInt(parts[1], 10);
        const n = parseInt(parts[2], 10);
        if (Number.isNaN(i) || Number.isNaN(t) || Number.isNaN(n)) return null;
        return { i, t: clamp(t, 0, 120000), n };
      }).filter(Boolean);
      return events.length ? events.slice(0, 160) : null;
    } catch (_) {
      return null;
    }
  }

  function update(dt, mochiItems) {
    const lm = state.lightModeBlend;
    guidePhase += dt;

    if (resonanceFillEl) {
      resonanceFillEl.style.width = `${Math.round(clamp(state.resonance, 0, 1) * 100)}%`;
    }

    // 1. Update Sky-Style 3D Starlight Guide Beacon & Curved Light Arrow
    const showGuide = state.guideMode && !state.autoConcert && !state.isReplaying && !state.introActive;
    if (showGuide && mochiItems && mochiItems.length) {
      // Ensure target stays on the front camera-facing hemisphere as user rotates!
      if (!guideTargetMochi || !isFrontVisible(guideTargetMochi)) {
        pickNextGuideTarget(mochiItems, null);
      }

      // Apply glowing lantern uniform exclusively to the target Nailong
      for (let i = 0; i < mochiItems.length; i++) {
        const m = mochiItems[i];
        const targetVal = (m === guideTargetMochi) ? (0.65 + 0.35 * Math.sin(guidePhase * 4.2)) : 0.0;
        m.rig.shaderMat.uniforms.uGuideGlow.value = lerp(m.rig.shaderMat.uniforms.uGuideGlow.value, targetVal, Math.min(1, dt * 8));
      }

      if (guideTargetMochi) {
        guideBeaconGroup.visible = true;
        guideBeaconGroup.position.set(
          guideTargetMochi.curPos.x,
          guideTargetMochi.curPos.y - 0.34 + guideTargetMochi.hopOffset,
          guideTargetMochi.curPos.z
        );
        // Face camera cleanly
        guideBeaconGroup.lookAt(camera.position);

        const breath = 1.0 + Math.sin(guidePhase * 4.0) * 0.14;
        const rippleCycle = (guidePhase * 0.95) % 1.0;
        guideOuterRing.scale.setScalar(0.95 + rippleCycle * 0.55);
        guideOuterMat.opacity = (1.0 - rippleCycle) * (lm > 0.5 ? 0.65 : 0.92);
        guideInnerRing.scale.setScalar(breath);
        guideInnerMat.opacity = (0.55 + 0.35 * Math.sin(guidePhase * 4.0)) * (lm > 0.5 ? 0.55 : 0.85);
        guideCoreGlow.scale.setScalar(1.15 + Math.sin(guidePhase * 3.6) * 0.2);
        guideCoreGlow.material.opacity = (lm > 0.5 ? 0.25 : 0.52);

        // Draw flowing 3D curved light-arrow from previous Nailong -> next target Nailong!
        if (guidePrevMochi && guidePrevMochi !== guideTargetMochi && isFrontVisible(guidePrevMochi)) {
          guideArcLine.visible = true;
          guideCometSprite.visible = true;
          const p0 = guidePrevMochi.curPos;
          const p1 = guideTargetMochi.curPos;
          const mx = (p0.x + p1.x) * 0.5;
          const my = (p0.y + p1.y) * 0.5 - 0.32 + 0.38;
          const mz = (p0.z + p1.z) * 0.5;
          const rad = Math.hypot(mx, mz) || 1;
          const ox = mx + (mx / rad) * 0.52;
          const oz = mz + (mz / rad) * 0.52;

          for (let k = 0; k <= GUIDE_ARC_SEGS; k++) {
            const t = k / GUIDE_ARC_SEGS;
            const it = 1 - t;
            guideArcPos[k * 3]     = it * it * p0.x + 2 * it * t * ox + t * t * p1.x;
            guideArcPos[k * 3 + 1] = it * it * (p0.y - 0.32) + 2 * it * t * my + t * t * (p1.y - 0.32);
            guideArcPos[k * 3 + 2] = it * it * p0.z + 2 * it * t * oz + t * t * p1.z;
          }
          guideArcGeo.attributes.position.needsUpdate = true;
          guideArcMat.opacity = (0.32 + 0.22 * Math.sin(guidePhase * 3.8)) * (lm > 0.5 ? 0.65 : 1.0);

          // Gliding luminous comet bead travelling along the arc to show swipe direction!
          const ct = (guidePhase * 1.15) % 1.0;
          const cit = 1 - ct;
          guideCometSprite.position.set(
            cit * cit * p0.x + 2 * cit * ct * ox + ct * ct * p1.x,
            cit * cit * (p0.y - 0.32) + 2 * cit * ct * my + ct * ct * (p1.y - 0.32),
            cit * cit * p0.z + 2 * cit * ct * oz + ct * ct * p1.z
          );
          guideCometSprite.material.opacity = Math.sin(ct * Math.PI) * 0.95;
        } else {
          guideArcLine.visible = false;
          guideCometSprite.visible = false;
        }
      }
    } else {
      guideBeaconGroup.visible = false;
      guideArcLine.visible = false;
      guideCometSprite.visible = false;
      if (mochiItems) {
        for (let i = 0; i < mochiItems.length; i++) {
          const uG = mochiItems[i].rig.shaderMat.uniforms.uGuideGlow;
          if (uG.value > 0.002) uG.value = lerp(uG.value, 0, Math.min(1, dt * 8));
        }
      }
    }

    // 2. Update 3D Plucked Starlight Harp Strings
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
        arr[k * 3]     = it * it * p0.x + 2 * it * t * mx + t * t * p1.x;
        arr[k * 3 + 1] = it * it * (p0.y - 0.30) + 2 * it * t * my + t * t * (p1.y - 0.30) + Math.sin(t * Math.PI) * vib;
        arr[k * 3 + 2] = it * it * p0.z + 2 * it * t * mz + t * t * p1.z;
      }
      s.geo.attributes.position.needsUpdate = true;
      const fade = Math.pow(1 - s.age / s.life, 1.4);
      s.mat.opacity = fade * (lm > 0.5 ? 0.52 : 0.92);
    }

    // 3. Render 2D Overlay: Cursor Stardust Ribbon + Sparkles + Floating Musical Notes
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
    pickNextGuideTarget,
    getGuideTarget,
    resetChain,
    pushCursorPoint,
    encodeReplayEvents,
    decodeReplayHash,
    update
  };
}
