/* global THREE */
import { clamp, lerp } from '../utils.js';

/**
 * MochiTree 3D Starlight Harp Constellations +
 * Exact-Centered Active Touch/Click Halo Ring & Expanding Light Ripples +
 * Sky-Style 3D Starlight Guide Beacon & Directional Light-Arrow +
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
  const touchRipples = [];

  const hudEl = document.getElementById('timeMachineHud');
  const lyricEl = document.getElementById('tmLyricLine');
  const noteLabelEl = document.getElementById('tmNoteLabel');
  const chordLabelEl = document.getElementById('tmChordLabel');
  const resonanceFillEl = document.getElementById('tmResonanceFill');

  let hudHideTimer = null;
  let lastMochiAnchor = null;
  const SEGMENTS = 22;
  const GLYPHS = ['♪', '♫', '✦', '✧'];

  const tmpWp = new THREE.Vector3();
  const tmpToCam = new THREE.Vector3();
  const tmpCamDirXZ = new THREE.Vector2();
  const tmpCamForward = new THREE.Vector3();
  const tmpToItem = new THREE.Vector3();
  const tmpLocalA = new THREE.Vector3();
  const tmpLocalB = new THREE.Vector3();

  /**
   * Computes the EXACT visual body center of a Nailong in treeGroup-local space
   * using its scaled hitMesh world position + gentle camera-facing forward bias
   * so rings & harp strings always sit dead-center on the clicked Nailong!
   */
  function getMochiCenterLocal(item, outVec, forwardBias = 0.18) {
    if (!item || !item.rig || !item.rig.hitMesh) {
      return outVec.set(0, 0, 0);
    }
    item.anchor.updateMatrixWorld(true);
    item.rig.hitMesh.getWorldPosition(tmpWp);
    if (forwardBias !== 0) {
      tmpToCam.subVectors(camera.position, tmpWp);
      const len = tmpToCam.length();
      if (len > 0.001) {
        tmpWp.addScaledVector(tmpToCam, (forwardBias * (item.curScale || 1.0)) / len);
      }
    }
    outVec.copy(tmpWp);
    treeGroup.worldToLocal(outVec);
    return outVec;
  }

  // =========================================================================
  // 1. Active Touch / Click / Hover Halo Ring (Exact-Centered on Touched Nailong)
  // =========================================================================
  let touchFocusMochi = null;
  let touchFocusAlpha = 0;
  let touchFocusHold = 0;
  let touchFocusPhase = 0;
  let touchHoverActive = false;

  const touchRingGroup = new THREE.Group();
  touchRingGroup.visible = false;
  touchRingGroup.renderOrder = 22;
  treeGroup.add(touchRingGroup);

  const touchMainRingGeo = new THREE.RingGeometry(0.35, 0.395, 48);
  const touchMainRingMat = new THREE.MeshBasicMaterial({
    color: 0xfff0b3,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide
  });
  const touchMainRing = new THREE.Mesh(touchMainRingGeo, touchMainRingMat);
  touchRingGroup.add(touchMainRing);

  const touchInnerRingGeo = new THREE.RingGeometry(0.28, 0.302, 44);
  const touchInnerRingMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide
  });
  const touchInnerRing = new THREE.Mesh(touchInnerRingGeo, touchInnerRingMat);
  touchRingGroup.add(touchInnerRing);

  const touchGlowSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.warmGlowTex,
    color: 0xffe896,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false
  }));
  touchGlowSprite.scale.set(1.08, 1.08, 1);
  touchRingGroup.add(touchGlowSprite);

  const rippleRingGeo = new THREE.RingGeometry(0.32, 0.355, 44);

  function spawnTouchRipple(item, { strong = false } = {}) {
    if (!item) return;
    const mat = new THREE.MeshBasicMaterial({
      color: strong ? 0xfff6cf : 0xffe696,
      transparent: true,
      opacity: strong ? 0.95 : 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(rippleRingGeo, mat);
    mesh.renderOrder = 23;
    getMochiCenterLocal(item, mesh.position, 0.20);
    mesh.lookAt(camera.position);
    treeGroup.add(mesh);

    touchRipples.push({
      mesh,
      mat,
      item,
      age: 0,
      life: strong ? 0.92 : 0.68,
      startScale: 0.85,
      endScale: strong ? 2.15 : 1.72
    });

    while (touchRipples.length > 14) {
      const old = touchRipples.shift();
      treeGroup.remove(old.mesh);
      old.mat.dispose();
    }
  }

  function focusTouchMochi(item, { burst = false, hold = 1.9, hover = false } = {}) {
    if (!item) {
      touchHoverActive = false;
      return;
    }
    touchFocusMochi = item;
    touchFocusHold = Math.max(touchFocusHold, hold);
    touchHoverActive = hover;
    touchFocusAlpha = Math.max(touchFocusAlpha, burst ? 1.0 : 0.85);
    if (burst) {
      spawnTouchRipple(item, { strong: true });
    }
  }

  function clearHoverTouch() {
    touchHoverActive = false;
  }

  // =========================================================================
  // 2. Sky-Style 3D Starlight Guide Beacon (Subtle Next-Note Whisper Halo)
  // =========================================================================
  let guideTargetMochi = null;
  let guidePrevMochi = null;
  let guidePhase = 0;

  const guideBeaconGroup = new THREE.Group();
  guideBeaconGroup.visible = false;
  guideBeaconGroup.renderOrder = 19;
  treeGroup.add(guideBeaconGroup);

  const guideOuterMat = new THREE.MeshBasicMaterial({
    color: 0xffe484,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide
  });
  const guideOuterRing = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.39, 40), guideOuterMat);
  guideBeaconGroup.add(guideOuterRing);

  const guideInnerMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide
  });
  const guideInnerRing = new THREE.Mesh(new THREE.RingGeometry(0.27, 0.288, 36), guideInnerMat);
  guideBeaconGroup.add(guideInnerRing);

  const guideCoreGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.warmGlowTex,
    color: 0xffe896,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  guideCoreGlow.scale.set(1.12, 1.12, 1);
  guideBeaconGroup.add(guideCoreGlow);

  // Curved 3D Directional Starlight Guide Arc flowing from Prev Nailong -> Next Target Nailong
  const GUIDE_ARC_SEGS = 28;
  const guideArcPos = new Float32Array((GUIDE_ARC_SEGS + 1) * 3);
  const guideArcGeo = new THREE.BufferGeometry();
  guideArcGeo.setAttribute('position', new THREE.BufferAttribute(guideArcPos, 3));
  const guideArcMat = new THREE.LineBasicMaterial({
    color: 0xffe484,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const guideArcLine = new THREE.Line(guideArcGeo, guideArcMat);
  guideArcLine.frustumCulled = false;
  guideArcLine.visible = false;
  treeGroup.add(guideArcLine);

  // Gliding Comet Bead travelling along the guide arc
  const guideCometSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.warmGlowTex,
    color: 0xfff8d6,
    transparent: true,
    opacity: 0.90,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  guideCometSprite.scale.set(0.42, 0.42, 1);
  guideCometSprite.visible = false;
  treeGroup.add(guideCometSprite);

  function isFrontVisible(item) {
    tmpWp.copy(item.anchor.position).applyMatrix4(treeGroup.matrixWorld);
    if (state.sitPovActive) {
      camera.getWorldDirection(tmpCamForward);
      tmpToItem.subVectors(tmpWp, camera.position).normalize();
      return tmpToItem.dot(tmpCamForward) > 0.42;
    }
    tmpCamDirXZ.set(camera.position.x, camera.position.z).normalize();
    const radial = Math.hypot(tmpWp.x, tmpWp.z);
    if (radial < 0.45) return true;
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

    let best = frontPool[0];
    let bestScore = -1e9;
    const fromPos = fromMochi.curPos;
    for (const m of frontPool) {
      const dist = m.curPos.distanceTo(fromPos);
      const distScore = 1.0 - Math.abs(dist - 1.65) * 0.65;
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
  // 3. Lyric HUD + Vibrating 3D Harp Strings + Floating Note Glyphs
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
    hudEl.setAttribute('aria-hidden', 'false');
    if (hudHideTimer) clearTimeout(hudHideTimer);
    hudHideTimer = setTimeout(() => {
      if (!state.autoConcert) {
        hudEl.classList.remove('visible');
        hudEl.setAttribute('aria-hidden', 'true');
      }
    }, 5600);
  }

  function onTimeMachineNotePlayed(mochiItem, noteInfo, { isGuidedHit = false } = {}) {
    showLyricHud(noteInfo);

    // Bloom luminous ring right onto the exact Nailong that played the note!
    focusTouchMochi(mochiItem, { burst: true, hold: 1.85, hover: touchHoverActive });

    const wp = new THREE.Vector3();
    mochiItem.rig.hitMesh.getWorldPosition(wp);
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
      getMochiCenterLocal(lastMochiAnchor, tmpLocalA, 0.06);
      getMochiCenterLocal(mochiItem, tmpLocalB, 0.06);

      if (tmpLocalA.distanceTo(tmpLocalB) < 7.8) {
        const mid = tmpLocalA.clone().add(tmpLocalB).multiplyScalar(0.5);
        const outward = new THREE.Vector3(mid.x, 0, mid.z);
        if (outward.lengthSq() > 0.001) outward.normalize().multiplyScalar(0.48);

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
        line.frustumCulled = false;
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
    guidePrevMochi = null;
  }

  function pushCursorPoint(x, y) {
    cursorTrail.push({ x, y, age: 0 });
    if (cursorTrail.length > 26) cursorTrail.shift();
  }

  function update(dt, mochiItems) {
    const lm = state.lightModeBlend;
    guidePhase += dt;
    touchFocusPhase += dt;

    if (resonanceFillEl) {
      resonanceFillEl.style.width = `${Math.round(clamp(state.resonance, 0, 1) * 100)}%`;
    }

    // 1. Update Active Touch/Click/Hover Ring (dead-center on the Nailong you touched!)
    if (touchFocusMochi && !state.introActive) {
      if (!touchHoverActive) {
        touchFocusHold = Math.max(0, touchFocusHold - dt);
        if (touchFocusHold <= 0) {
          touchFocusAlpha = Math.max(0, touchFocusAlpha - dt * 1.6);
        }
      } else {
        touchFocusAlpha = lerp(touchFocusAlpha, 0.95, Math.min(1, dt * 14));
      }

      if (touchFocusAlpha > 0.015) {
        touchRingGroup.visible = true;
        getMochiCenterLocal(touchFocusMochi, touchRingGroup.position, 0.18);
        touchRingGroup.lookAt(camera.position);

        const baseScale = touchFocusMochi.curScale || 1.0;
        const pulse = 1.0 + Math.sin(touchFocusPhase * 4.4) * 0.07;
        touchRingGroup.scale.setScalar(baseScale * pulse);

        const palTint = foliageUniforms.uPal3.value;
        touchMainRingMat.color.copy(palTint).lerp(new THREE.Color(0xfff4c4), 0.55);
        touchMainRingMat.opacity = touchFocusAlpha * (lm > 0.5 ? 0.68 : 0.94);
        touchInnerRingMat.opacity = touchFocusAlpha * (lm > 0.5 ? 0.55 : 0.80);
        touchGlowSprite.material.opacity = touchFocusAlpha * (lm > 0.5 ? 0.22 : 0.48);
      } else {
        touchRingGroup.visible = false;
        touchFocusMochi = null;
      }
    } else {
      touchRingGroup.visible = false;
    }

    // Update expanding luminous click/tap ripples centered on their exact Nailongs
    for (let i = touchRipples.length - 1; i >= 0; i--) {
      const r = touchRipples[i];
      r.age += dt;
      if (r.age >= r.life) {
        treeGroup.remove(r.mesh);
        r.mat.dispose();
        touchRipples.splice(i, 1);
        continue;
      }
      const t = r.age / r.life;
      const easeOut = 1.0 - Math.pow(1.0 - t, 2.4);
      getMochiCenterLocal(r.item, r.mesh.position, 0.20);
      r.mesh.lookAt(camera.position);
      const sc = (r.item.curScale || 1.0) * lerp(r.startScale, r.endScale, easeOut);
      r.mesh.scale.setScalar(sc);
      r.mat.opacity = Math.pow(1.0 - t, 1.5) * (lm > 0.5 ? 0.62 : 0.92);
    }

    // 2. Update Subtle Sky-Style 3D Starlight Guide Beacon & Curved Light Arrow
    const showGuide = state.guideMode && !state.autoConcert && !state.introActive;
    if (showGuide && mochiItems && mochiItems.length) {
      if (!guideTargetMochi || !isFrontVisible(guideTargetMochi)) {
        pickNextGuideTarget(mochiItems, null);
      }

      for (let i = 0; i < mochiItems.length; i++) {
        const m = mochiItems[i];
        const targetVal = (m === guideTargetMochi) ? (0.55 + 0.30 * Math.sin(guidePhase * 3.8)) : 0.0;
        m.rig.shaderMat.uniforms.uGuideGlow.value = lerp(m.rig.shaderMat.uniforms.uGuideGlow.value, targetVal, Math.min(1, dt * 8));
      }

      if (guideTargetMochi) {
        const sameAsTouch = Boolean(touchRingGroup.visible && touchFocusMochi === guideTargetMochi);
        guideBeaconGroup.visible = !sameAsTouch;
        if (guideBeaconGroup.visible) {
          getMochiCenterLocal(guideTargetMochi, guideBeaconGroup.position, 0.15);
          guideBeaconGroup.lookAt(camera.position);

          const gScale = guideTargetMochi.curScale || 1.0;
          const breath = 1.0 + Math.sin(guidePhase * 3.6) * 0.11;
          const rippleCycle = (guidePhase * 0.85) % 1.0;
          guideBeaconGroup.scale.setScalar(gScale);
          guideOuterRing.scale.setScalar(0.92 + rippleCycle * 0.48);
          guideOuterMat.opacity = (1.0 - rippleCycle) * (lm > 0.5 ? 0.36 : 0.56);
          guideInnerRing.scale.setScalar(breath);
          guideInnerMat.opacity = (0.32 + 0.22 * Math.sin(guidePhase * 3.6)) * (lm > 0.5 ? 0.36 : 0.55);
          guideCoreGlow.scale.setScalar(1.05 + Math.sin(guidePhase * 3.4) * 0.15);
          guideCoreGlow.material.opacity = (lm > 0.5 ? 0.16 : 0.36);
        }

        if (guidePrevMochi && guidePrevMochi !== guideTargetMochi && isFrontVisible(guidePrevMochi)) {
          guideArcLine.visible = true;
          guideCometSprite.visible = true;
          getMochiCenterLocal(guidePrevMochi, tmpLocalA, 0.12);
          getMochiCenterLocal(guideTargetMochi, tmpLocalB, 0.12);
          const mx = (tmpLocalA.x + tmpLocalB.x) * 0.5;
          const my = (tmpLocalA.y + tmpLocalB.y) * 0.5 + 0.34;
          const mz = (tmpLocalA.z + tmpLocalB.z) * 0.5;
          const rad = Math.hypot(mx, mz) || 1;
          const ox = mx + (mx / rad) * 0.48;
          const oz = mz + (mz / rad) * 0.48;

          for (let k = 0; k <= GUIDE_ARC_SEGS; k++) {
            const t = k / GUIDE_ARC_SEGS;
            const it = 1 - t;
            guideArcPos[k * 3]     = it * it * tmpLocalA.x + 2 * it * t * ox + t * t * tmpLocalB.x;
            guideArcPos[k * 3 + 1] = it * it * tmpLocalA.y + 2 * it * t * my + t * t * tmpLocalB.y;
            guideArcPos[k * 3 + 2] = it * it * tmpLocalA.z + 2 * it * t * oz + t * t * tmpLocalB.z;
          }
          guideArcGeo.attributes.position.needsUpdate = true;
          guideArcMat.opacity = (0.26 + 0.18 * Math.sin(guidePhase * 3.8)) * (lm > 0.5 ? 0.55 : 0.88);

          const ct = (guidePhase * 1.12) % 1.0;
          const cit = 1 - ct;
          guideCometSprite.position.set(
            cit * cit * tmpLocalA.x + 2 * cit * ct * ox + ct * ct * tmpLocalB.x,
            cit * cit * tmpLocalA.y + 2 * cit * ct * my + ct * ct * tmpLocalB.y,
            cit * cit * tmpLocalA.z + 2 * cit * ct * oz + ct * ct * tmpLocalB.z
          );
          guideCometSprite.material.opacity = Math.sin(ct * Math.PI) * 0.88;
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

    // 3. Update 3D Plucked Starlight Harp Strings (center-to-center exact!)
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

      getMochiCenterLocal(s.fromItem, tmpLocalA, 0.06);
      getMochiCenterLocal(s.toItem, tmpLocalB, 0.06);
      const mx = (tmpLocalA.x + tmpLocalB.x) * 0.5 + s.midOffset.x;
      const my = (tmpLocalA.y + tmpLocalB.y) * 0.5 + s.midOffset.y;
      const mz = (tmpLocalA.z + tmpLocalB.z) * 0.5 + s.midOffset.z;

      const damp = Math.exp(-s.age * 3.4);
      const vib = Math.sin(s.age * s.freq) * s.amp * damp;
      const arr = s.geo.attributes.position.array;

      for (let k = 0; k <= SEGMENTS; k++) {
        const t = k / SEGMENTS;
        const it = 1 - t;
        arr[k * 3]     = it * it * tmpLocalA.x + 2 * it * t * mx + t * t * tmpLocalB.x;
        arr[k * 3 + 1] = it * it * tmpLocalA.y + 2 * it * t * my + t * t * tmpLocalB.y + Math.sin(t * Math.PI) * vib;
        arr[k * 3 + 2] = it * it * tmpLocalA.z + 2 * it * t * mz + t * t * tmpLocalB.z;
      }
      s.geo.attributes.position.needsUpdate = true;
      const fade = Math.pow(1 - s.age / s.life, 1.4);
      s.mat.opacity = fade * (lm > 0.5 ? 0.52 : 0.92);
    }

    // 4. Render 2D Overlay: Cursor Stardust Ribbon + Sparkles + Floating Musical Notes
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
    focusTouchMochi,
    clearHoverTouch,
    showLyricHud,
    isFrontVisible,
    pickNextGuideTarget,
    getGuideTarget,
    resetChain,
    pushCursorPoint,
    update
  };
}
