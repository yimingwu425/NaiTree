/* global THREE */
import { clamp } from '../utils.js';
import { CAMERA_LENSES } from '../config.js';

export function setupInteraction({
  container,
  camera,
  treeGroup,
  state,
  sound,
  tree,
  environment,
  effects,
  mochiSystem,
  constellations,
  controls,
  modals
}) {
  const { starGroup, starHitMesh } = tree;
  const { triggerIceRipple, spawnShootingStar } = environment;
  const {
    mochiItems,
    mochiHitMeshes,
    partySeats,
    partyCupHits,
    photoHitMeshes,
    greetingCardHits,
    tetherLine,
    syncNavigationUI,
    setSpatialMode,
    triggerMochiDominoWave,
    propagateNeighborShockwave,
    pokeMochi,
    triggerTimeMachineClimax
  } = mochiSystem;

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const dragPlane = new THREE.Plane();
  const dragHitWorld = new THREE.Vector3();
  const forcePlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const forceHit = new THREE.Vector3();

  let lastHoveredMochi = null;
  let lastPointerX = 0;
  let lastPointerY = 0;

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

  container.addEventListener('pointerdown', (e) => {
    controls.wakeUI();
    sound.unlockAndEnable();
    controls.setAtelierOpen(false);

    updateNDC(e.clientX, e.clientY);
    state.lastDragX = e.clientX;
    state.lastDragY = e.clientY;
    state.movedDist = 0;

    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObjects(mochiHitMeshes, false);
    if (hits.length > 0 && !state.sitPovActive) {
      const picked = hits[0].object.userData.mochiItem;
      if (picked) {
        state.draggedMochi = picked;
        picked.isDragged = true;
        const wp = new THREE.Vector3();
        picked.anchor.getWorldPosition(wp);
        const camDir = new THREE.Vector3();
        camera.getWorldDirection(camDir);
        dragPlane.setFromNormalAndCoplanarPoint(camDir.negate(), wp);
        picked.dragLocalTarget.copy(picked.curPos);
        picked.squishVel -= 3.2;
        sound.playFoley('extrude');
        container.classList.add('dragging');
        return;
      }
    }

    state.isDraggingScene = true;
    container.classList.add('dragging');
  });

  window.addEventListener('pointermove', (e) => {
    updateNDC(e.clientX, e.clientY);
    constellations.pushCursorPoint(e.clientX, e.clientY);

    raycaster.setFromCamera(pointerNDC, camera);
    // Project pointer onto mid-tree plane so snow/stardust swirls organically around the cursor!
    if (raycaster.ray.intersectPlane(forcePlane, forceHit)) {
      state.pointerWorld3D.lerp(forceHit, 0.35);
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
      state.movedDist += Math.hypot(dx, dy);
      state.lastDragX = e.clientX;
      state.lastDragY = e.clientY;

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

    const hoverHits = raycaster.intersectObjects([starHitMesh, ...mochiHitMeshes, ...greetingCardHits, ...photoHitMeshes], false);
    container.classList.toggle('hovering-interactive', hoverHits.length > 0);

    if (hoverHits.length > 0 && hoverHits[0].object.userData.mochiItem) {
      const m = hoverHits[0].object.userData.mochiItem;
      const nowMs = performance.now();
      if (m !== lastHoveredMochi && (nowMs - state.lastBrushMs) >= 80) {
        lastHoveredMochi = m;
        m.squishVel -= 2.5 * (0.5 + state.bounciness * 0.65);
        m.velZ += (Math.random() - 0.5) * 2.8;
        m.hoverGlow = 1.0;

        // Brush across Nailongs -> Play sequential note of《Time Machine》!
        const pan = clamp(pointerNDC.x * 0.8, -0.8, 0.8);
        const noteInfo = sound.playTimeMachineStep(pan);

        // Build Harmonic Resonance (wakes up 3D Chronos Astrolabe Rings & Aurora!)
        state.resonance = clamp(state.resonance + (noteInfo.chorus ? 0.085 : 0.06), 0, 1);
        state.comboCount += 1;
        state.lastBrushMs = nowMs;

        // Weave vibrating 3D Starlight Harp Constellation String + Floating Note + Lyric HUD!
        constellations.onTimeMachineNotePlayed(m, noteInfo);

        // Send a delicate concentric frequency ripple across the mirror lake on chord hits!
        if (noteInfo.hasChordHit || noteInfo.chorus) {
          const wp = new THREE.Vector3();
          m.anchor.getWorldPosition(wp);
          triggerIceRipple(clamp(wp.x * 0.7, -6, 6), clamp(wp.z * 0.7, -6, 6));
          effects.spawnStardustBurst(wp.clone().add(new THREE.Vector3(0, -0.25, 0)), noteInfo.chorus ? 8 : 5, false);
        }

        // Climax finale ("I wish I could go back in time") -> Automatic Time Warp Spectacle!
        if (noteInfo.climax) {
          triggerTimeMachineClimax();
          sound.playTimeWarp(true);
        }
      }
    } else {
      lastHoveredMochi = null;
    }
  });

  window.addEventListener('pointerup', (e) => {
    container.classList.remove('dragging');

    if (state.draggedMochi) {
      const m = state.draggedMochi;
      m.isDragged = false;
      state.draggedMochi = null;
      tetherLine.visible = false;

      if (state.movedDist < 7) {
        pokeMochi(m);
      } else {
        m.squishVel -= 5.4 * (0.6 + state.bounciness * 0.75);
        m.velZ += 3.6;
        m.hoverGlow = 1.0;
        const pan = clamp(pointerNDC.x * 0.8, -0.8, 0.8);
        sound.playFoley('bounce', m.hNorm, pan);
        const wp = new THREE.Vector3();
        m.anchor.getWorldPosition(wp);
        effects.spawnStardustBurst(wp, 14, false);
        propagateNeighborShockwave(m, 1.15);
      }
      return;
    }

    if (state.isDraggingScene) {
      state.isDraggingScene = false;
      if (state.movedDist < 6) {
        updateNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNDC, camera);

        if (raycaster.intersectObject(starHitMesh, false).length > 0) {
          triggerMochiDominoWave();
          effects.launchFireworkVolley(3);
          const wp = new THREE.Vector3();
          starGroup.getWorldPosition(wp);
          effects.spawnStardustBurst(wp, 36, false);
          return;
        }

        const cardHits = raycaster.intersectObjects(greetingCardHits, false);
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

        const pHits = raycaster.intersectObjects(photoHitMeshes, false);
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

  container.addEventListener('wheel', (e) => {
    e.preventDefault();
    controls.wakeUI();
    CAMERA_LENSES[state.lensIdx].dist = clamp(CAMERA_LENSES[state.lensIdx].dist + e.deltaY * 0.005, 5.0, 16.5);
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const k = e.key.toLowerCase();
    if (e.code === 'Escape') {
      controls.setAtelierOpen(false);
      modals.closeAllModals();
      controls.hideHudTip();
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      controls.runAnimatedLeverDispense();
    } else if (e.key === '1') setSpatialMode('tree');
    else if (e.key === '2') setSpatialMode('heart');
    else if (e.key === '3') setSpatialMode('scatter');
    else if (e.key === '4') setSpatialMode('nebula');
    else if (e.key === '5') setSpatialMode('vortex');
    else if (e.key === '6') setSpatialMode('helix');
    else if (k === 't') controls.setTimeWarp(!state.timeWarpActive);
    else if (k === 'w') triggerMochiDominoWave();
    else if (k === 'f') effects.launchFireworkVolley(4);
    else if (k === 'm') { spawnShootingStar(); sound.playFoley('meteor', 0.75); }
    else if (k === 'c') controls.toggleCinemaTour();
    else if (k === 'h') controls.setPureZen(!state.pureZen);
  });
}
