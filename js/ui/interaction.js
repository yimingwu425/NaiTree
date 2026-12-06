/* global THREE */
import { clamp } from '../utils.js';

export function setupInteraction({
  container,
  camera,
  worldPivot,
  treeGroup,
  state,
  sound,
  tree,
  environment,
  effects,
  mochiSystem,
  constellations,
  letterConstellation,
  controls,
  modals,
  cancelIntroIfActive
}) {
  const { starGroup, starHitMesh, snowGlobeMesh } = tree;
  const { triggerIceRipple, spawnShootingStar } = environment;
  const {
    mochiItems,
    mochiHitMeshes,
    treeOccluderMesh,
    partySeats,
    partyCupHits,
    photoHitMeshes,
    greetingCardHits,
    tetherLine,
    syncNavigationUI,
    setSpatialMode,
    triggerMochiDominoWave,
    propagateNeighborShockwave,
    lightUpMochi,
    pokeMochi,
    triggerTimeMachineClimax
  } = mochiSystem;

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const dragPlane = new THREE.Plane();
  const dragHitWorld = new THREE.Vector3();
  const forcePlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const forceHit = new THREE.Vector3();
  const tmpHitWorld = new THREE.Vector3();

  let lastHoveredMochi = null;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let lastWakeMoveMs = 0;
  let lastShakeSoundMs = 0;
  let introCanceledOnDown = false;
  let isTouchBrushing = false;
  let isBreathWiping = false;
  let lastBreathSparkMs = 0;
  let deviceMotionReady = false;

  // Mobile DeviceMotion Snow-Globe Shake Detector
  function handleDeviceMotion(e) {
    if (state.introActive) return;
    const acc = e.accelerationIncludingGravity || e.acceleration;
    if (!acc) return;
    const mag = Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0);
    if (mag > 17.5) {
      const impulse = clamp((mag - 16.5) / 14.0, 0.25, 1.0);
      state.globeShakeEnergy = clamp((state.globeShakeEnergy || 0) + impulse * 0.45, 0, 1.45);
      const now = performance.now();
      if (now - lastShakeSoundMs > 420) {
        lastShakeSoundMs = now;
        sound.playFoley('shake', impulse);
      }
    }
  }
  if (typeof window !== 'undefined' && 'DeviceMotionEvent' in window) {
    window.addEventListener('devicemotion', handleDeviceMotion, { passive: true });
  }

  function tryRequestMotionPermission() {
    if (deviceMotionReady) return;
    deviceMotionReady = true;
    try {
      if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        DeviceMotionEvent.requestPermission().catch(() => {});
      }
    } catch (_) {}
  }

  function updateNDC(clientX, clientY) {
    pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
    pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
    state.pointerNormX = pointerNDC.x;
    state.pointerNormY = pointerNDC.y;

    const speed = Math.hypot(clientX - lastPointerX, clientY - lastPointerY);
    state.pointerSpeed = state.pointerSpeed * 0.72 + speed * 0.28;
    lastPointerX = clientX;
    lastPointerY = clientY;
  }

  function tryWipeGlassFrost(isNewStroke = false) {
    if (!snowGlobeMesh || !tree.wipeFrostAtHit) return false;
    snowGlobeMesh.updateMatrixWorld(true);
    const hits = raycaster.intersectObject(snowGlobeMesh, false);
    if (!hits.length || !hits[0].uv) return false;
    const h = hits[0];
    tree.wipeFrostAtHit(h.uv, h.point, { radiusPx: 14, isNewStroke });
    const now = performance.now();
    if (now - lastBreathSparkMs > 75) {
      lastBreathSparkMs = now;
      effects.spawnStardustBurst(h.point.clone(), 2, false);
    }
    return true;
  }

  function findFrontMochiHit() {
    if (!worldPivot.visible) return null;
    const hits = raycaster.intersectObjects(mochiHitMeshes, false);
    if (!hits.length) return null;

    let maxAllowedDist = Infinity;
    if (state.spatialMode === 'tree' && !state.gatherActive) {
      const occHits = raycaster.intersectObject(treeOccluderMesh, false);
      if (occHits.length > 0) {
        maxAllowedDist = occHits[0].distance + 0.14;
      }
    }

    const camXZLen = Math.hypot(camera.position.x, camera.position.z);
    const camDirX = camXZLen > 0.001 ? camera.position.x / camXZLen : 0;
    const camDirZ = camXZLen > 0.001 ? camera.position.z / camXZLen : 1;

    for (let i = 0; i < hits.length; i++) {
      const h = hits[i];
      if (h.distance > maxAllowedDist) continue;
      const item = h.object.userData.mochiItem;
      if (!item) continue;

      if (state.spatialMode === 'tree' && !state.gatherActive && !state.sitPovActive) {
        item.anchor.getWorldPosition(tmpHitWorld);
        const radXZ = Math.hypot(tmpHitWorld.x, tmpHitWorld.z);
        if (radXZ > 0.35) {
          const facing = (tmpHitWorld.x * camDirX + tmpHitWorld.z * camDirZ) / radXZ;
          if (facing < -0.05) continue;
        }
      }
      return item;
    }
    return null;
  }

  function getVisiblePhotoHits() {
    if (!worldPivot.visible) return [];
    const vis = photoHitMeshes.filter((m) => m.parent && m.parent.visible);
    return vis.length ? raycaster.intersectObjects(vis, false) : [];
  }

  function getVisibleCardHits() {
    if (!worldPivot.visible) return [];
    const vis = greetingCardHits.filter((m) => m.parent && m.parent.visible);
    return vis.length ? raycaster.intersectObjects(vis, false) : [];
  }

  function getConstellationStarHits() {
    if (!letterConstellation || !letterConstellation.group.visible) return [];
    const vis = letterConstellation.starHitMeshes.filter((m) => m.visible);
    return vis.length ? raycaster.intersectObjects(vis, false) : [];
  }

  function handleQuantizedNoteFired(m, noteInfo) {
    const isGuidedHit = Boolean(state.guideMode && constellations.getGuideTarget() === m);

    // Organic squash & rebound + warm golden flash + permanent inner lamp ignition!
    m.squishVel -= (isGuidedHit ? 4.2 : 3.2) * (0.55 + state.bounciness * 0.65);
    m.velZ += (Math.random() - 0.5) * 3.0;
    m.hopVel = Math.max(m.hopVel, isGuidedHit ? 1.65 : 1.15);
    m.hoverGlow = 1.0;
    if (lightUpMochi) lightUpMochi(m);

    state.resonance = clamp(state.resonance + (isGuidedHit ? 0.11 : (noteInfo.chorus ? 0.085 : 0.06)), 0, 1);
    state.comboCount += 1;
    state.lastBrushMs = performance.now();

    constellations.onTimeMachineNotePlayed(m, noteInfo, { isGuidedHit });

    if (state.guideMode) {
      constellations.pickNextGuideTarget(mochiItems, m);
    }

    // Every single plucked note drops a synchronized luminous ripple onto the Mirror Lake beneath that Nailong!
    const wp = new THREE.Vector3();
    m.anchor.getWorldPosition(wp);
    triggerIceRipple(clamp(wp.x * 0.72, -6, 6), clamp(wp.z * 0.72, -6, 6));
    effects.spawnStardustBurst(
      wp.clone().add(new THREE.Vector3(0, -0.25, 0)),
      isGuidedHit ? 14 : (noteInfo.chorus ? 9 : 6),
      isGuidedHit && Math.random() > 0.65
    );

    // "I wish I could go back in time" climax -> tree fully illuminated + cross mirror lake!
    if (noteInfo.climax) {
      triggerTimeMachineClimax();
      controls.setTimeWarp(!state.mirrorWorldActive);
    }
  }

  container.addEventListener('pointerdown', (e) => {
    try { container.focus({ preventScroll: true }); } catch (_) {}
    controls.wakeUI();
    tryRequestMotionPermission();
    if (state.cinemaTour) controls.setCinemaTour(false);
    const wasAudioSuspended = sound.isEnabled() && !sound.isAudioRunning();
    sound.unlockAndEnable();
    controls.setAtelierOpen(false);

    if (state.introActive) {
      // If browser autoplay policy had muted sound, let this first tap wake the music without cutting the cosmic opening!
      if (wasAudioSuspended) {
        introCanceledOnDown = true;
        return;
      }
      introCanceledOnDown = true;
      if (cancelIntroIfActive) cancelIntroIfActive();
      updateNDC(e.clientX, e.clientY);
      state.lastDragX = e.clientX;
      state.lastDragY = e.clientY;
      state.movedDist = 0;
      state.isDraggingScene = true;
      container.classList.add('dragging');
      return;
    }
    introCanceledOnDown = false;

    updateNDC(e.clientX, e.clientY);
    state.lastDragX = e.clientX;
    state.lastDragY = e.clientY;
    state.movedDist = 0;

    raycaster.setFromCamera(pointerNDC, camera);

    // Breath-Fog Glass Writing: wipe frost directly on the 3D crystal snow globe!
    if ((state.breathWriteActive || e.shiftKey) && worldPivot.visible && !state.sitPovActive) {
      if (tryWipeGlassFrost(true)) {
        isBreathWiping = true;
        return;
      }
    }

    const picked = (!state.sitPovActive && !state.breathWriteActive) ? findFrontMochiHit() : null;
    if (picked) {
      // On touchscreens, touching a Nailong starts silky harp-style finger brushing across the tree!
      if (e.pointerType === 'touch') {
        isTouchBrushing = true;
        lastHoveredMochi = picked;
        constellations.focusTouchMochi(picked, { burst: true, hold: 2.2, hover: true });
        picked.squishVel -= 2.8;
        picked.hoverGlow = 1.0;
        if (!state.autoConcert) {
          const pan = clamp(pointerNDC.x * 0.8, -0.8, 0.8);
          sound.requestQuantizedTimeMachineStep(picked, pan, handleQuantizedNoteFired);
        }
        return;
      }

      state.draggedMochi = picked;
      picked.isDragged = true;
      const wp = new THREE.Vector3();
      picked.rig.hitMesh.getWorldPosition(wp);
      const camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);
      dragPlane.setFromNormalAndCoplanarPoint(camDir.negate(), wp);
      picked.dragLocalTarget.copy(picked.curPos);
      picked.squishVel -= 3.2;
      constellations.focusTouchMochi(picked, { burst: true, hold: 2.2, hover: true });
      sound.playFoley('extrude');
      container.classList.add('dragging');
      return;
    }

    state.isDraggingScene = true;
    container.classList.add('dragging');
  });

  window.addEventListener('pointermove', (e) => {
    const nowMs = performance.now();
    if (nowMs - lastWakeMoveMs > 280) {
      lastWakeMoveMs = nowMs;
      controls.wakeUI();
    }

    updateNDC(e.clientX, e.clientY);
    constellations.pushCursorPoint(e.clientX, e.clientY);

    raycaster.setFromCamera(pointerNDC, camera);
    if (raycaster.ray.intersectPlane(forcePlane, forceHit)) {
      state.pointerWorld3D.lerp(forceHit, 0.35);
    }

    if (isBreathWiping) {
      tryWipeGlassFrost(false);
      return;
    }

    if (isTouchBrushing) {
      const brushed = findFrontMochiHit();
      if (brushed) {
        constellations.focusTouchMochi(brushed, { burst: false, hold: 1.6, hover: true });
        if (!state.autoConcert && brushed !== lastHoveredMochi) {
          lastHoveredMochi = brushed;
          brushed.squishVel -= 2.0;
          brushed.hoverGlow = 1.0;
          const pan = clamp(pointerNDC.x * 0.8, -0.8, 0.8);
          sound.requestQuantizedTimeMachineStep(brushed, pan, handleQuantizedNoteFired);
        }
      }
      return;
    }

    if (state.draggedMochi) {
      const dx = e.clientX - state.lastDragX;
      const dy = e.clientY - state.lastDragY;
      state.movedDist += Math.hypot(dx, dy);
      state.lastDragX = e.clientX;
      state.lastDragY = e.clientY;

      if (raycaster.ray.intersectPlane(dragPlane, dragHitWorld)) {
        const localPt = treeGroup.worldToLocal(dragHitWorld.clone());
        localPt.y = clamp(localPt.y, 0.55, 8.6);
        state.draggedMochi.dragLocalTarget.copy(localPt);
      }
      return;
    }

    if (state.isDraggingScene) {
      const dx = e.clientX - state.lastDragX;
      const dy = e.clientY - state.lastDragY;
      const dragDelta = Math.hypot(dx, dy);
      state.movedDist += dragDelta;
      state.lastDragX = e.clientX;
      state.lastDragY = e.clientY;

      // Vigorous rapid dragging shakes the Snow Globe and stirs the snowstorm inside!
      if (dragDelta > 24 && !state.sitPovActive) {
        const shakeKick = clamp((dragDelta - 22) / 55, 0.08, 0.42);
        state.globeShakeEnergy = clamp((state.globeShakeEnergy || 0) + shakeKick, 0, 1.45);
        if (nowMs - lastShakeSoundMs > 460) {
          lastShakeSoundMs = nowMs;
          sound.playFoley('shake', clamp(shakeKick * 2.2, 0.35, 1.0));
        }
      }

      if (state.sitPovActive) {
        state.sitLookYaw = clamp(state.sitLookYaw - dx * 0.0045, -1.35, 1.35);
        state.sitLookPitch = clamp(state.sitLookPitch - dy * 0.0038, -0.15, 0.88);
      } else {
        state.yaw += dx * 0.0065;
        state.yawVel = dx * 0.0022;
        state.targetPitchOffset = clamp(state.targetPitchOffset + dy * 0.004, -0.45, 0.65);
      }
      return;
    }

    if (state.introActive || !worldPivot.visible || state.breathWriteActive) {
      container.classList.remove('hovering-interactive');
      constellations.clearHoverTouch();
      if (letterConstellation) letterConstellation.setHoveredIndex(-1);
      lastHoveredMochi = null;
      return;
    }

    const frontMochi = findFrontMochiHit();
    let otherHover = false;
    let hoveredStarIdx = -1;
    if (!frontMochi) {
      const starHits = getConstellationStarHits();
      if (starHits.length > 0) {
        hoveredStarIdx = starHits[0].object.userData.letterConstellationIdx;
        otherHover = true;
      } else {
        otherHover =
          raycaster.intersectObject(starHitMesh, false).length > 0 ||
          getVisibleCardHits().length > 0 ||
          getVisiblePhotoHits().length > 0;
      }
    }
    if (letterConstellation) letterConstellation.setHoveredIndex(hoveredStarIdx);
    container.classList.toggle('hovering-interactive', Boolean(frontMochi) || otherHover);

    if (frontMochi) {
      constellations.focusTouchMochi(frontMochi, { burst: false, hold: 1.3, hover: true });
      if (!state.autoConcert && frontMochi !== lastHoveredMochi) {
        lastHoveredMochi = frontMochi;
        frontMochi.squishVel -= 1.5;
        frontMochi.hoverGlow = Math.max(frontMochi.hoverGlow, 0.72);

        const pan = clamp(pointerNDC.x * 0.8, -0.8, 0.8);
        sound.requestQuantizedTimeMachineStep(frontMochi, pan, handleQuantizedNoteFired);
      }
    } else {
      constellations.clearHoverTouch();
      lastHoveredMochi = null;
    }
  });

  window.addEventListener('pointerup', (e) => {
    container.classList.remove('dragging');

    if (isBreathWiping) {
      isBreathWiping = false;
      if (tree.endFrostStroke) tree.endFrostStroke();
      return;
    }

    if (isTouchBrushing) {
      isTouchBrushing = false;
      constellations.clearHoverTouch();
      lastHoveredMochi = null;
      return;
    }

    if (state.draggedMochi) {
      const m = state.draggedMochi;
      m.isDragged = false;
      state.draggedMochi = null;
      tetherLine.visible = false;
      constellations.clearHoverTouch();

      if (state.movedDist < 7) {
        pokeMochi(m, { playNote: state.autoConcert });
        constellations.focusTouchMochi(m, { burst: true, hold: 2.3, hover: false });
        if (!state.autoConcert && !m.isGolden) {
          const pan = clamp(pointerNDC.x * 0.8, -0.8, 0.8);
          const noteInfo = sound.playTimeMachineStep(pan);
          handleQuantizedNoteFired(m, noteInfo);
        }
      } else {
        m.squishVel -= 5.4 * (0.6 + state.bounciness * 0.75);
        m.velZ += 3.6;
        m.hoverGlow = 1.0;
        constellations.focusTouchMochi(m, { burst: true, hold: 1.8, hover: false });
        const pan = clamp(pointerNDC.x * 0.8, -0.8, 0.8);
        sound.playFoley('bounce', m.hNorm, pan);
        const wp = new THREE.Vector3();
        m.rig.hitMesh.getWorldPosition(wp);
        effects.spawnStardustBurst(wp, 14, false);
        propagateNeighborShockwave(m, 1.15);
      }
      return;
    }

    if (state.isDraggingScene) {
      state.isDraggingScene = false;
      const wasIntroSkip = introCanceledOnDown;
      introCanceledOnDown = false;
      if (!wasIntroSkip && state.movedDist < 6 && worldPivot.visible) {
        updateNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNDC, camera);

        // Clicking any star in the Wax-Seal Letter Constellation opens that letter!
        const cStarHits = getConstellationStarHits();
        if (cStarHits.length > 0) {
          modals.openCardViewer(cStarHits[0].object.userData.letterConstellationIdx);
          return;
        }

        if (raycaster.intersectObject(starHitMesh, false).length > 0) {
          // Supernova Starlight Finale: domino wave + fireworks + cascading meteor shower + golden snow swirl!
          triggerMochiDominoWave();
          effects.launchFireworkVolley(4);
          controls.shakeSnowGlobe(1.0);
          state.resonance = 1.0;
          state.auroraBoost = 1.0;
          for (let ms = 0; ms < 4; ms++) {
            setTimeout(() => spawnShootingStar(), ms * 220);
          }
          const wp = new THREE.Vector3();
          starGroup.getWorldPosition(wp);
          effects.spawnStardustBurst(wp, 38, true);
          controls.showWhisperToast('✦ 满星绽放 · 奶树星夜共振', 2800);
          return;
        }

        const cardHits = getVisibleCardHits();
        if (cardHits.length > 0) {
          modals.openCardViewer(cardHits[0].object.userData.greetingCardIdx);
          return;
        }

        if (state.gatherActive) {
          const cupHits = raycaster.intersectObjects(partyCupHits, false);
          if (cupHits.length > 0) {
            const sIdx = cupHits[0].object.userData.partySeatIdx;
            const seat = partySeats[sIdx];
            if (seat) {
              seat.occupied = !seat.occupied;
              if (mochiItems[sIdx]) {
                mochiItems[sIdx].hopVel = 2.8;
                mochiItems[sIdx].squishVel = -3.8;
              }
              sound.playFoley('celesta', sIdx / 12);
              syncNavigationUI();
            }
            return;
          }
        }

        const pHits = getVisiblePhotoHits();
        if (pHits.length > 0) {
          const pc = pHits[0].object.userData.photoCard;
          state.focusedPhotoCard = state.focusedPhotoCard === pc ? null : pc;
          sound.playFoley('celesta', 0.5);
          return;
        }
        if (state.focusedPhotoCard) {
          state.focusedPhotoCard = null;
          return;
        }

        const nowMs = performance.now();
        const isDoubleTap = (nowMs - state.lastClickTime) < 340;
        state.lastClickTime = nowMs;

        const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const lakePt = new THREE.Vector3();
        if (!isDoubleTap && raycaster.ray.intersectPlane(groundPlane, lakePt) && lakePt.length() < 16) {
          triggerIceRipple(lakePt.x, lakePt.z);
          effects.spawnStardustBurst(new THREE.Vector3(lakePt.x, 0.2, lakePt.z), 8, false);
          sound.playFoley('celesta', 0.3, clamp(lakePt.x / 10, -0.8, 0.8));
        } else if (isDoubleTap) {
          const fwX = clamp(pointerNDC.x * 7.2, -7.5, 7.5);
          const fwY = clamp(5.8 + pointerNDC.y * 3.8, 4.8, 10.6);
          effects.launchFirework(fwX, fwY, -4.5);
          spawnShootingStar();
        } else if (pointerNDC.y > 0.15) {
          spawnShootingStar();
          sound.playFoley('meteor', 0.8, clamp(pointerNDC.x * 0.8, -0.8, 0.8));
        }
      }
    }
  });

  window.addEventListener('pointercancel', () => {
    container.classList.remove('dragging');
    isTouchBrushing = false;
    if (isBreathWiping) {
      isBreathWiping = false;
      if (tree.endFrostStroke) tree.endFrostStroke();
    }
    if (state.draggedMochi) {
      state.draggedMochi.isDragged = false;
      state.draggedMochi = null;
      tetherLine.visible = false;
    }
    state.isDraggingScene = false;
    constellations.clearHoverTouch();
    if (letterConstellation) letterConstellation.setHoveredIndex(-1);
    lastHoveredMochi = null;
  });

  container.addEventListener('wheel', (e) => {
    e.preventDefault();
    controls.wakeUI();
    if (cancelIntroIfActive) cancelIntroIfActive();
    if (state.cinemaTour) controls.setCinemaTour(false);
    if (state.outroActive && e.deltaY < 0) {
      controls.setOutroReveal(false, true);
    }
    // Zoom seamlessly from outside the Snow Globe (21.5) right THROUGH the crystal glass to inside (3.6)!
    state.lensDists[state.lensIdx] = clamp(state.lensDists[state.lensIdx] + e.deltaY * 0.005, 3.6, 21.5);
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    controls.wakeUI();
    const tag = (e.target && e.target.tagName) || '';
    const inputType = (e.target && e.target.type) || '';
    if (tag === 'TEXTAREA' || (tag === 'INPUT' && !['checkbox', 'radio', 'range', 'button'].includes(inputType))) return;
    const k = e.key.toLowerCase();
    if (e.code === 'Escape') {
      controls.setAtelierOpen(false);
      if (state.breathWriteActive && controls.setBreathWriteMode) controls.setBreathWriteMode(false, true);
      modals.closeAllModals();
      controls.hideHudTip();
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (cancelIntroIfActive) cancelIntroIfActive();
      controls.runAnimatedLeverDispense();
    } else if (e.key === '1') { if (cancelIntroIfActive) cancelIntroIfActive(); setSpatialMode('tree'); }
    else if (e.key === '2') { if (cancelIntroIfActive) cancelIntroIfActive(); setSpatialMode('heart'); }
    else if (e.key === '3') { if (cancelIntroIfActive) cancelIntroIfActive(); setSpatialMode('scatter'); }
    else if (e.key === '4') { if (cancelIntroIfActive) cancelIntroIfActive(); setSpatialMode('nebula'); }
    else if (e.key === '5') { if (cancelIntroIfActive) cancelIntroIfActive(); setSpatialMode('vortex'); }
    else if (e.key === '6') { if (cancelIntroIfActive) cancelIntroIfActive(); setSpatialMode('helix'); }
    else if (k === 'b') { if (cancelIntroIfActive) cancelIntroIfActive(); if (controls.setBreathWriteMode) controls.setBreathWriteMode(!state.breathWriteActive); }
    else if (k === 'g') controls.setGuideMode(!state.guideMode);
    else if (k === 'o') controls.replayCinemaOpening();
    else if (k === 'c') { if (cancelIntroIfActive) cancelIntroIfActive(); controls.setCinemaTour(!state.cinemaTour); }
    else if (k === 'p') { if (cancelIntroIfActive) cancelIntroIfActive(); controls.capturePostcard(); }
    else if (k === 't') { if (cancelIntroIfActive) cancelIntroIfActive(); controls.setTimeWarp(!state.timeWarpActive); }
    else if (k === 'e') { if (cancelIntroIfActive) cancelIntroIfActive(); controls.setOutroReveal(!state.outroActive); }
    else if (k === 's') { if (cancelIntroIfActive) cancelIntroIfActive(); controls.shakeSnowGlobe(1.1); }
    else if (k === 'w') { if (cancelIntroIfActive) cancelIntroIfActive(); triggerMochiDominoWave(); }
    else if (k === 'f') { if (cancelIntroIfActive) cancelIntroIfActive(); effects.launchFireworkVolley(3); }
    else if (k === 'm') { spawnShootingStar(); sound.playFoley('meteor', 0.75); }
  });
}
