/* global THREE */
import { clamp } from '../utils.js';

/**
 * Inception-Style Moonlit Windowsill Outro Reveal:
 * Pulls back smoothly to reveal the entire MochiTree Snow Globe resting on a
 * handcrafted dark-walnut windowsill, with an antique brass music-box base,
 * window frame silhouette, distant city bokeh lights, and Earth floating in
 * the midnight sky outside!
 */
export function createWindowSill({ scene, textures }) {
  const sillGroup = new THREE.Group();
  sillGroup.visible = false;
  scene.add(sillGroup);

  const walnutMat = new THREE.MeshStandardMaterial({
    color: 0x16100e,
    roughness: 0.72,
    metalness: 0.14,
    transparent: true,
    opacity: 0
  });

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x0b0e17,
    roughness: 0.85,
    metalness: 0.08,
    transparent: true,
    opacity: 0
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xdcb45c,
    emissive: 0x5c3c0e,
    emissiveIntensity: 0.25,
    metalness: 0.86,
    roughness: 0.26,
    transparent: true,
    opacity: 0
  });

  // 1. Antique Turned Music-Box Base cradling the Crystal Snow Globe
  const baseProfile = [
    new THREE.Vector2(4.65, -1.68),
    new THREE.Vector2(4.52, -1.30),
    new THREE.Vector2(4.12, -1.12),
    new THREE.Vector2(4.24, -0.78),
    new THREE.Vector2(3.96, -0.35),
    new THREE.Vector2(4.12, -0.05)
  ];
  const musicBoxBase = new THREE.Mesh(new THREE.LatheGeometry(baseProfile, 48), walnutMat);
  sillGroup.add(musicBoxBase);

  const brassCollarTop = new THREE.Mesh(new THREE.TorusGeometry(4.10, 0.045, 10, 56), brassMat);
  brassCollarTop.rotation.x = Math.PI * 0.5;
  brassCollarTop.position.y = -0.06;
  sillGroup.add(brassCollarTop);

  const brassCollarBot = new THREE.Mesh(new THREE.TorusGeometry(4.55, 0.055, 10, 56), brassMat);
  brassCollarBot.rotation.x = Math.PI * 0.5;
  brassCollarBot.position.y = -1.48;
  sillGroup.add(brassCollarBot);

  // Brass music-box plaque on the front of the base
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.52, 0.08), brassMat);
  plaque.position.set(0, -0.82, 4.18);
  sillGroup.add(plaque);

  // Antique winding key sticking subtly out the right side of the snow-globe base
  const keyStem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.85, 10), brassMat);
  keyStem.rotation.z = Math.PI * 0.5;
  keyStem.position.set(4.55, -0.82, 0);
  sillGroup.add(keyStem);

  const keyBow = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.042, 8, 20), brassMat);
  keyBow.position.set(5.05, -0.82, 0);
  sillGroup.add(keyBow);

  // 2. Wide Moonlit Wooden Windowsill Slab
  const sillBoard = new THREE.Mesh(new THREE.BoxGeometry(36, 0.65, 11.5), walnutMat);
  sillBoard.position.set(0, -2.0, -0.5);
  sillGroup.add(sillBoard);

  // Subtle moonlight highlight lip along the sill edge
  const sillLip = new THREE.Mesh(
    new THREE.BoxGeometry(36, 0.05, 0.14),
    new THREE.MeshBasicMaterial({ color: 0x3b527a, transparent: true, opacity: 0 })
  );
  sillLip.position.set(0, -1.67, 5.22);
  sillGroup.add(sillLip);

  // 3. Dark Bedroom Window Frame Silhouette behind the Snow Globe (frames Earth outside!)
  const winZ = -6.8;
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 24, 0.8), frameMat);
  postL.position.set(-14.2, 8.8, winZ);
  sillGroup.add(postL);

  const postR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 24, 0.8), frameMat);
  postR.position.set(14.2, 8.8, winZ);
  sillGroup.add(postR);

  const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.32, 24, 0.45), frameMat);
  mullionV.position.set(-4.6, 8.8, winZ);
  sillGroup.add(mullionV);

  const mullionH = new THREE.Mesh(new THREE.BoxGeometry(29.2, 0.34, 0.45), frameMat);
  mullionH.position.set(0, 11.8, winZ);
  sillGroup.add(mullionH);

  const topHeader = new THREE.Mesh(new THREE.BoxGeometry(34, 2.6, 1.0), frameMat);
  topHeader.position.set(0, 19.6, winZ);
  sillGroup.add(topHeader);

  // 4. Distant City-Night Warm Bokeh Horizon outside the window
  const CITY_COUNT = 75;
  const cityGeo = new THREE.BufferGeometry();
  const cityPos = new Float32Array(CITY_COUNT * 3);
  const cityCol = new Float32Array(CITY_COUNT * 3);
  const cityColors = [
    new THREE.Color('#ffd47e'),
    new THREE.Color('#ffaa64'),
    new THREE.Color('#b8d6ff'),
    new THREE.Color('#ffe8b0')
  ];
  for (let i = 0; i < CITY_COUNT; i++) {
    cityPos[i * 3] = (Math.random() - 0.5) * 42;
    cityPos[i * 3 + 1] = -1.0 + Math.random() * 4.4;
    cityPos[i * 3 + 2] = -24.0 - Math.random() * 8.0;
    const c = cityColors[i % cityColors.length];
    cityCol[i * 3] = c.r;
    cityCol[i * 3 + 1] = c.g;
    cityCol[i * 3 + 2] = c.b;
  }
  cityGeo.setAttribute('position', new THREE.BufferAttribute(cityPos, 3));
  cityGeo.setAttribute('color', new THREE.BufferAttribute(cityCol, 3));
  const cityMat = new THREE.PointsMaterial({
    size: 0.72,
    map: textures.warmGlowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const cityLights = new THREE.Points(cityGeo, cityMat);
  sillGroup.add(cityLights);

  function update(outroBlend, elapsed) {
    const b = clamp(outroBlend, 0, 1);
    sillGroup.visible = b > 0.01;
    if (!sillGroup.visible) return;

    walnutMat.opacity = b;
    frameMat.opacity = b * 0.96;
    brassMat.opacity = b;
    sillLip.material.opacity = b * 0.35;
    cityMat.opacity = b * (0.48 + 0.10 * Math.sin(elapsed * 1.4));

    // Gentle rotation of the antique winding key while music plays
    keyBow.rotation.x = elapsed * 0.55;
  }

  return {
    sillGroup,
    update
  };
}
