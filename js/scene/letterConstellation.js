/* global THREE */
import { clamp, smoothstep } from '../utils.js';

/**
 * Wax-Seal Letter -> Ascending Sky Lantern -> Interactive Night-Sky Constellation:
 *  - Hydrated letters sit as clickable gleaming stars across the dark upper sky,
 *    connected by delicate gossamer constellation lines.
 *  - Sealing a new letter launches a warm 3D lantern that drifts into the heavens
 *    and blooms into the newest star in the constellation.
 */
export function createLetterConstellation({ scene, dreamscape, textures, effects }) {
  const group = new THREE.Group();
  scene.add(group);

  const stars = []; // { id, index, data, pos, sprite, ring, hitMesh, ready }
  const starHitMeshes = [];
  const ascendingLanterns = [];

  const hitGeo = new THREE.SphereGeometry(0.62, 8, 8);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const ringGeo = new THREE.RingGeometry(0.24, 0.285, 28);

  const lineGeo = new THREE.BufferGeometry();
  const lineMat = new THREE.LineBasicMaterial({
    color: 0xd8e6ff,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const constellationLine = new THREE.Line(lineGeo, lineMat);
  constellationLine.frustumCulled = false;
  group.add(constellationLine);

  const launchLanternMat = new THREE.MeshBasicMaterial({
    color: 0xffcf78,
    transparent: true,
    opacity: 0.95
  });

  function computeStarSkyPosition(idx) {
    // Graceful high-sky arc framing the upper midnight sky (avoiding top star directly at x=0)
    const arcOffsets = [
      [-5.6, 8.6, -10.5],
      [-3.1, 9.8, -11.2],
      [ 3.4, 9.6, -11.0],
      [ 5.9, 8.4, -10.2],
      [-7.4, 7.6, -11.6],
      [ 7.5, 7.8, -11.5],
      [-1.7, 10.6, -12.0],
      [ 1.9, 10.5, -12.0]
    ];
    if (idx < arcOffsets.length) {
      const p = arcOffsets[idx];
      return new THREE.Vector3(p[0], p[1], p[2]);
    }
    const extra = idx - arcOffsets.length;
    const side = extra % 2 === 0 ? -1 : 1;
    const x = side * (2.6 + ((extra * 2.1) % 6.2));
    const y = 8.2 + ((extra * 0.95) % 2.8);
    const z = -10.8 - (extra % 4) * 0.8;
    return new THREE.Vector3(x, y, z);
  }

  function rebuildConstellationLines() {
    const readyStars = stars.filter((s) => s.ready);
    if (readyStars.length < 2) {
      constellationLine.visible = false;
      return;
    }
    // Sort left-to-right by x so the constellation traces a poetic sky arc
    const sorted = [...readyStars].sort((a, b) => a.pos.x - b.pos.x);
    const pts = new Float32Array(sorted.length * 3);
    for (let i = 0; i < sorted.length; i++) {
      pts[i * 3]     = sorted[i].pos.x;
      pts[i * 3 + 1] = sorted[i].pos.y;
      pts[i * 3 + 2] = sorted[i].pos.z;
    }
    lineGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    lineGeo.computeBoundingSphere();
    constellationLine.visible = true;
  }

  function addLetterStar(data, index, { animateAscent = false } = {}) {
    const pos = computeStarSkyPosition(index);

    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: textures.warmGlowTex,
      color: data.paper === 'blush' ? 0xffcfe0 : (data.paper === 'mint' ? 0xc8ffea : 0xfff0be),
      transparent: true,
      opacity: animateAscent ? 0.0 : 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    sprite.position.copy(pos);
    sprite.scale.set(0.88, 0.88, 1);
    sprite.visible = !animateAscent;
    group.add(sprite);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffe8a4,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.copy(pos);
    ring.visible = !animateAscent;
    group.add(ring);

    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.copy(pos);
    hitMesh.userData.letterConstellationIdx = index;
    hitMesh.visible = !animateAscent;
    group.add(hitMesh);
    starHitMeshes.push(hitMesh);

    const entry = {
      id: data.id,
      index,
      data,
      pos,
      sprite,
      ring,
      ringMat,
      hitMesh,
      ready: !animateAscent,
      phase: Math.random() * Math.PI * 2,
      hovered: false
    };
    stars.push(entry);

    if (animateAscent) {
      // Spawn a glowing 3D lantern that rises from beside the tree and turns into this star!
      const holder = new THREE.Group();
      const startPos = new THREE.Vector3((Math.random() - 0.5) * 2.2, 3.0, 2.2);
      holder.position.copy(startPos);
      holder.scale.setScalar(0.85);

      const body = new THREE.Mesh(dreamscape.lanternBodyGeo, launchLanternMat.clone());
      holder.add(body);
      const collar = new THREE.Mesh(dreamscape.lanternCollarGeo, dreamscape.lanternCollarMat);
      collar.position.y = -0.268;
      holder.add(collar);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: textures.warmGlowTex,
        color: 0xffd278,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      halo.scale.set(2.2, 2.2, 1);
      holder.add(halo);
      group.add(holder);

      ascendingLanterns.push({
        holder,
        bodyMat: body.material,
        halo,
        startPos,
        targetEntry: entry,
        age: 0,
        duration: 3.6,
        swaySeed: Math.random() * Math.PI * 2
      });
    } else {
      rebuildConstellationLines();
    }

    return entry;
  }

  const breathSwarms = [];

  function addBreathStar(points3D, data, index) {
    const entry = addLetterStar(data, index, { animateAscent: false });
    // Temporarily hide the new star until the frost motes arrive & coalesce!
    entry.ready = false;
    entry.sprite.visible = false;
    entry.ring.visible = false;
    entry.hitMesh.visible = false;
    rebuildConstellationLines();

    const sampleCount = Math.min(44, Math.max(18, points3D.length));
    const motes = [];
    for (let i = 0; i < sampleCount; i++) {
      const src = points3D.length
        ? points3D[Math.floor((i / sampleCount) * points3D.length)]
        : new THREE.Vector3((Math.random() - 0.5) * 3.0, 3.2 + Math.random() * 1.5, 4.8);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: textures.warmGlowTex,
        color: i % 3 === 0 ? 0xfff6d6 : 0xffdb80,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      sp.position.copy(src);
      const sc = 0.24 + Math.random() * 0.22;
      sp.scale.set(sc, sc, 1);
      group.add(sp);
      motes.push({
        sprite: sp,
        start: src.clone(),
        delay: (i / sampleCount) * 0.42,
        swirlPhase: Math.random() * Math.PI * 2,
        swirlAmp: 0.45 + Math.random() * 0.75,
        baseScale: sc
      });
    }

    breathSwarms.push({
      motes,
      targetEntry: entry,
      age: 0,
      duration: 2.95
    });
    return entry;
  }

  function removeLetterStar(id) {
    const idx = stars.findIndex((s) => s.id === id);
    if (idx < 0) return;
    const [removed] = stars.splice(idx, 1);
    group.remove(removed.sprite, removed.ring, removed.hitMesh);
    removed.sprite.material.dispose();
    removed.ringMat.dispose();
    const hp = starHitMeshes.indexOf(removed.hitMesh);
    if (hp >= 0) starHitMeshes.splice(hp, 1);
    stars.forEach((s, i) => {
      s.index = i;
      s.hitMesh.userData.letterConstellationIdx = i;
    });
    rebuildConstellationLines();
  }

  function setHoveredIndex(idx) {
    for (let i = 0; i < stars.length; i++) {
      stars[i].hovered = (stars[i].index === idx);
    }
  }

  function update(dt, elapsed, camera, spaceDarkness = 0) {
    const vis = clamp(1.0 - spaceDarkness * 1.4, 0, 1);
    group.visible = vis > 0.01;
    if (!group.visible) return;

    lineMat.opacity = 0.28 * vis;

    // Animate ascending wax-seal lanterns turning into stars
    for (let i = ascendingLanterns.length - 1; i >= 0; i--) {
      const al = ascendingLanterns[i];
      al.age += dt;
      const t = clamp(al.age / al.duration, 0, 1);
      const ease = smoothstep(0, 1, t);

      const x = al.startPos.x + (al.targetEntry.pos.x - al.startPos.x) * ease + Math.sin(t * Math.PI * 2 + al.swaySeed) * 0.55 * (1 - t);
      const y = al.startPos.y + (al.targetEntry.pos.y - al.startPos.y) * Math.pow(ease, 0.85);
      const z = al.startPos.z + (al.targetEntry.pos.z - al.startPos.z) * ease;
      al.holder.position.set(x, y, z);
      al.holder.rotation.z = Math.sin(elapsed * 2.2 + al.swaySeed) * 0.12;

      const shrink = 1.0 - smoothstep(0.72, 1.0, t) * 0.82;
      al.holder.scale.setScalar(0.88 * shrink);
      al.bodyMat.opacity = (1.0 - smoothstep(0.78, 1.0, t)) * 0.95;
      al.halo.material.opacity = (0.85 + 0.15 * Math.sin(elapsed * 6.0)) * (1.0 - smoothstep(0.88, 1.0, t));

      if (t >= 1.0) {
        group.remove(al.holder);
        al.bodyMat.dispose();
        al.halo.material.dispose();
        ascendingLanterns.splice(i, 1);

        const s = al.targetEntry;
        s.ready = true;
        s.sprite.visible = true;
        s.ring.visible = true;
        s.hitMesh.visible = true;
        rebuildConstellationLines();
        if (effects) effects.spawnStardustBurst(s.pos.clone(), 22, true);
      }
    }

    // Animate breath-fog handwriting motes lifting off the crystal sphere & coalescing into a star!
    for (let i = breathSwarms.length - 1; i >= 0; i--) {
      const sw = breathSwarms[i];
      sw.age += dt;
      const dest = sw.targetEntry.pos;
      let allDone = true;
      for (let m = 0; m < sw.motes.length; m++) {
        const mt = sw.motes[m];
        const localT = clamp((sw.age - mt.delay) / (sw.duration - mt.delay), 0, 1);
        if (localT < 1.0) allDone = false;
        const ease = smoothstep(0, 1, localT);
        const arc = Math.sin(localT * Math.PI);
        const sx = mt.start.x + (dest.x - mt.start.x) * ease + Math.cos(localT * 5.0 + mt.swirlPhase) * mt.swirlAmp * arc;
        const sy = mt.start.y + (dest.y - mt.start.y) * Math.pow(ease, 0.82) + arc * 1.15;
        const sz = mt.start.z + (dest.z - mt.start.z) * ease + Math.sin(localT * 5.0 + mt.swirlPhase) * mt.swirlAmp * arc;
        mt.sprite.position.set(sx, sy, sz);
        const sc = mt.baseScale * (1.0 + arc * 0.65) * (1.0 - smoothstep(0.82, 1.0, localT) * 0.7);
        mt.sprite.scale.set(sc, sc, 1);
        mt.sprite.material.opacity = clamp((0.85 + 0.15 * Math.sin(elapsed * 8.0 + mt.swirlPhase)) * (1.0 - smoothstep(0.88, 1.0, localT)), 0, 1);
      }
      if (allDone) {
        for (let m = 0; m < sw.motes.length; m++) {
          group.remove(sw.motes[m].sprite);
          sw.motes[m].sprite.material.dispose();
        }
        breathSwarms.splice(i, 1);
        const s = sw.targetEntry;
        s.ready = true;
        s.sprite.visible = true;
        s.ring.visible = true;
        s.hitMesh.visible = true;
        rebuildConstellationLines();
        if (effects) effects.spawnStardustBurst(s.pos.clone(), 28, true);
      }
    }

    // Gentle starlight twinkle + hover ring
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      if (!s.ready) continue;
      const tw = 0.78 + 0.22 * Math.sin(elapsed * 2.4 + s.phase);
      const hoverBoost = s.hovered ? 1.45 : 1.0;
      s.sprite.scale.setScalar(0.86 * tw * hoverBoost);
      s.sprite.material.opacity = clamp((0.82 + 0.18 * tw) * vis, 0, 1);

      s.ring.lookAt(camera.position);
      const targetRingOp = s.hovered ? 0.85 : 0.18;
      s.ringMat.opacity += (targetRingOp * vis - s.ringMat.opacity) * Math.min(1, dt * 8);
      s.ring.scale.setScalar(s.hovered ? 1.32 : 0.92 + 0.08 * tw);
    }
  }

  return {
    group,
    stars,
    starHitMeshes,
    addLetterStar,
    addBreathStar,
    removeLetterStar,
    setHoveredIndex,
    update
  };
}
