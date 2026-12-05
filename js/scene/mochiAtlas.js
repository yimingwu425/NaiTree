/* global THREE */
import { clamp } from '../utils.js';
import {
  CELL_W,
  CELL_H,
  SCALE_RIG,
  MAX_EYE_OFFSET,
  TURN_EYE_TABLE,
  GLAZE_TINTS,
  TURN_SPRITE_URLS,
  NOZZLE_SPRITE_URL
} from '../config.js';

function loadImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(img);
    img.src = url;
  });
}

export function createMochiAtlas() {
  const atlasCanvas = document.createElement('canvas');
  atlasCanvas.width = CELL_W * 3;
  atlasCanvas.height = CELL_H * 3;
  const atlasCtx = atlasCanvas.getContext('2d');

  const cellScratch = document.createElement('canvas');
  cellScratch.width = CELL_W;
  cellScratch.height = CELL_H;
  const cellCtx = cellScratch.getContext('2d');

  const mochiAtlasTex = new THREE.CanvasTexture(atlasCanvas);
  mochiAtlasTex.flipY = false;
  mochiAtlasTex.encoding = THREE.sRGBEncoding;
  mochiAtlasTex.minFilter = THREE.LinearFilter;
  mochiAtlasTex.magFilter = THREE.LinearFilter;

  const hoodImg = new Image();
  hoodImg.decoding = 'async';
  const hoodTex = new THREE.Texture(hoodImg);
  hoodTex.encoding = THREE.sRGBEncoding;
  hoodImg.onload = () => {
    hoodTex.needsUpdate = true;
  };
  hoodImg.src = NOZZLE_SPRITE_URL;

  const turnImgs = new Array(9).fill(null);
  let ready = false;
  let lastAtlasSig = '';

  function update(lookDx, lookDy, blinkAmt, mood, glazeKey, force = false) {
    if (!ready) return;

    const sig = `${lookDx.toFixed(3)}|${lookDy.toFixed(3)}|${blinkAmt.toFixed(3)}|${mood}|${glazeKey}`;
    if (!force && sig === lastAtlasSig) return;
    lastAtlasSig = sig;

    atlasCtx.clearRect(0, 0, atlasCanvas.width, atlasCanvas.height);

    const tint = GLAZE_TINTS[glazeKey] || null;
    const lidColor = tint ? tint.lid : '#fce95f';
    const zenClose = mood === 'zen' ? 0.56 : 0.0;
    const lidClose = clamp(Math.max(blinkAmt, zenClose), 0, 1);
    const oy = clamp(lookDy * MAX_EYE_OFFSET * 0.78, -MAX_EYE_OFFSET * 0.78, MAX_EYE_OFFSET * 0.78);

    for (let f = 0; f < 9; f++) {
      const baseImg = turnImgs[f];
      if (!baseImg || !baseImg.naturalWidth) continue;

      cellCtx.clearRect(0, 0, CELL_W, CELL_H);
      cellCtx.drawImage(baseImg, 0, 0, CELL_W, CELL_H);

      if (tint) {
        cellCtx.save();
        cellCtx.globalCompositeOperation = 'source-atop';
        cellCtx.fillStyle = tint.color;
        cellCtx.globalAlpha = tint.alpha;
        cellCtx.fillRect(0, 0, CELL_W, CELL_H);
        cellCtx.restore();
      }

      const eyeMeta = TURN_EYE_TABLE[f];
      [eyeMeta.re, eyeMeta.le].forEach((e) => {
        const ex = e[0] * SCALE_RIG;
        const ey = e[1] * SCALE_RIG;
        const erx = e[2] * SCALE_RIG;
        const ery = e[3] * SCALE_RIG;
        const evis = e[4];
        if (evis <= 0.04 || erx <= 0.25) return;

        const foreshorten = erx / (14.2 * SCALE_RIG);
        const ox = clamp(lookDx * MAX_EYE_OFFSET * foreshorten, -erx * 0.62, erx * 0.62);

        cellCtx.save();
        cellCtx.globalAlpha = clamp(evis * 1.25, 0, 1);
        cellCtx.fillStyle = '#0a0d0e';
        cellCtx.beginPath();
        cellCtx.ellipse(ex + ox, ey + oy, erx, ery, 0, 0, Math.PI * 2);
        cellCtx.fill();

        if (lidClose > 0.02) {
          cellCtx.beginPath();
          cellCtx.ellipse(ex, ey, Math.max(4, erx * 1.85), 13.5, 0, 0, Math.PI * 2);
          cellCtx.clip();
          cellCtx.fillStyle = lidColor;
          cellCtx.fillRect(ex - 16, ey - 15, 32, lidClose * 28);
        }
        cellCtx.restore();
      });

      if (mood === 'happy' && f >= 6) {
        const smileVis = (f - 5.5) / 2.5;
        const shiftX = (8 - f) * 12;
        const widthScale = 0.55 + 0.45 * smileVis;
        const mx = 227 + shiftX;
        const halfM = 18 * widthScale;
        cellCtx.save();
        cellCtx.globalAlpha = clamp(smileVis, 0, 1);
        cellCtx.fillStyle = '#6e2c22';
        cellCtx.beginPath();
        cellCtx.moveTo(mx - halfM, 89);
        cellCtx.quadraticCurveTo(mx, 91, mx + halfM, 89);
        cellCtx.quadraticCurveTo(mx, 103, mx - halfM, 89);
        cellCtx.fill();
        cellCtx.restore();
      }

      const col = f % 3;
      const row = Math.floor(f / 3);
      atlasCtx.drawImage(cellScratch, col * CELL_W, row * CELL_H);
    }

    mochiAtlasTex.needsUpdate = true;
  }

  const readyPromise = Promise.all(TURN_SPRITE_URLS.map(loadImage)).then((imgs) => {
    for (let i = 0; i < 9; i++) turnImgs[i] = imgs[i];
    ready = true;
    update(0, 0, 0, 'smirk', 'classic', true);
  });

  return { mochiAtlasTex, hoodTex, update, readyPromise };
}
