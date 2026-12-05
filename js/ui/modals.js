/* global THREE */
import { pulseAura } from '../utils.js';
import { HAUTE_PALETTES, CARD_TEMPLATES } from '../config.js';

export function setupModals({
  scene,
  camera,
  renderer,
  postFX,
  clock,
  state,
  sound,
  effects,
  mochiSystem,
  wakeUI,
  cancelIntroIfActive
}) {
  const {
    photoCards,
    greetingCards3D,
    mochiItems,
    create3DHangingGreetingCard,
    saveUserCards,
    setSpatialMode
  } = mochiSystem;

  // Photo Upload (disposes previous GPU CanvasTexture cleanly!)
  const photoInput = document.getElementById('photoFileInput');
  let nextUploadSlot = 0;

  document.getElementById('photoUploadBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    if (cancelIntroIfActive) cancelIntroIfActive();
    sound.unlockAndEnable();
    photoInput.click();
  });

  photoInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    files.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const cvs = document.createElement('canvas');
          cvs.width = 512;
          cvs.height = 512;
          const c = cvs.getContext('2d');
          const side = Math.min(img.width, img.height);
          c.drawImage(img, (img.width - side) * 0.5, (img.height - side) * 0.5, side, side, 0, 0, 512, 512);
          const tex = new THREE.CanvasTexture(cvs);
          tex.encoding = THREE.sRGBEncoding;
          const card = photoCards[nextUploadSlot % photoCards.length];
          nextUploadSlot += 1;
          if (card.photoMat.map) card.photoMat.map.dispose();
          card.photoMat.map = tex;
          card.photoMat.needsUpdate = true;
          card.hasUserPhoto = true;
          card.root.visible = true;
          if (idx === 0) {
            setSpatialMode('nebula');
            state.focusedPhotoCard = card;
          }
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
    photoInput.value = '';
  });

  // Stationery Note Modals (with inert keyboard protection & focus restoration)
  const cardStudioModal = document.getElementById('cardStudioModal');
  const cardStudioForm = document.getElementById('cardStudioForm');
  const cardToInput = document.getElementById('cardToInput');
  const cardBodyInput = document.getElementById('cardBodyInput');
  const cardFromInput = document.getElementById('cardFromInput');
  const cardViewerModal = document.getElementById('cardViewerModal');
  const cardViewerSheet = document.getElementById('cardViewerSheet');
  const postcardModal = document.getElementById('postcardModal');
  const postcardImg = document.getElementById('postcardPreviewImg');

  cardStudioModal.inert = true;
  cardViewerModal.inert = true;
  postcardModal.inert = true;

  let draftPaper = 'custard';
  let inspireIdx = 0;
  let lastFocusedEl = null;

  function setModalOpen(modalEl, open) {
    modalEl.classList.toggle('open', open);
    modalEl.inert = !open;
  }

  function restoreFocus() {
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      try { lastFocusedEl.focus(); } catch (_) {}
    }
    lastFocusedEl = null;
  }

  document.getElementById('topAddCardBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    sound.unlockAndEnable();
    lastFocusedEl = document.activeElement;
    setModalOpen(cardViewerModal, false);
    setModalOpen(cardStudioModal, true);
    setTimeout(() => cardBodyInput.focus(), 70);
  });

  document.getElementById('cardStudioCloseBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    setModalOpen(cardStudioModal, false);
    restoreFocus();
  });

  cardStudioModal.addEventListener('click', (e) => {
    if (e.target === cardStudioModal) {
      setModalOpen(cardStudioModal, false);
      restoreFocus();
    }
  });

  document.querySelectorAll('.paper-dot').forEach((dot) => {
    dot.addEventListener('click', (e) => {
      e.stopPropagation();
      draftPaper = dot.dataset.paperPick || 'custard';
      cardStudioForm.setAttribute('data-paper', draftPaper);
      document.querySelectorAll('.paper-dot').forEach((d) => {
        const act = d === dot;
        d.classList.toggle('active', act);
        d.setAttribute('aria-pressed', String(act));
      });
    });
  });

  document.getElementById('cardInspireBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    const tpl = CARD_TEMPLATES[inspireIdx % CARD_TEMPLATES.length];
    inspireIdx += 1;
    cardToInput.value = tpl.to;
    cardBodyInput.value = tpl.body;
    cardFromInput.value = tpl.from;
    sound.playFoley('click');
  });

  cardStudioForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (cancelIntroIfActive) cancelIntroIfActive();
    const entry = create3DHangingGreetingCard({
      to: cardToInput.value.trim() || '致你',
      body: cardBodyInput.value.trim() || '愿今夜星光温柔相伴。',
      from: cardFromInput.value.trim() || '远方',
      paper: draftPaper,
      userCreated: true
    });
    saveUserCards();
    cardToInput.value = '';
    cardBodyInput.value = '';
    cardFromInput.value = '';
    setModalOpen(cardStudioModal, false);
    restoreFocus();

    const wp = new THREE.Vector3();
    entry.anchor.getWorldPosition(wp);
    effects.spawnStardustBurst(wp, 22, true);
    sound.playFoley('reveal');
    pulseAura();
  });

  function openCardViewer(idx) {
    if (!greetingCards3D.length) return;
    const safe = ((idx % greetingCards3D.length) + greetingCards3D.length) % greetingCards3D.length;
    state.activeReadingCardIdx = safe;
    const d = greetingCards3D[safe].data;
    cardViewerSheet.setAttribute('data-paper', d.paper || 'custard');
    document.getElementById('viewerToText').textContent = d.to;
    document.getElementById('viewerBodyText').textContent = d.body;
    document.getElementById('viewerFromText').textContent = `— ${d.from}`;
    document.getElementById('viewerIndexText').textContent = `${safe + 1}/${greetingCards3D.length}`;
    if (!cardViewerModal.classList.contains('open')) {
      lastFocusedEl = document.activeElement;
    }
    setModalOpen(cardStudioModal, false);
    setModalOpen(cardViewerModal, true);
    sound.playFoley('celesta', 0.65);
  }

  document.getElementById('topReadCardsBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    sound.unlockAndEnable();
    openCardViewer(greetingCards3D.length - 1);
  });

  document.getElementById('viewerPrevBtn').addEventListener('click', () => openCardViewer(state.activeReadingCardIdx - 1));
  document.getElementById('viewerNextBtn').addEventListener('click', () => openCardViewer(state.activeReadingCardIdx + 1));
  document.getElementById('viewerCloseBtn').addEventListener('click', () => {
    setModalOpen(cardViewerModal, false);
    restoreFocus();
  });
  cardViewerModal.addEventListener('click', (e) => {
    if (e.target === cardViewerModal) {
      setModalOpen(cardViewerModal, false);
      restoreFocus();
    }
  });

  document.getElementById('viewerShareBtn').addEventListener('click', async () => {
    const entry = greetingCards3D[state.activeReadingCardIdx];
    if (!entry) return;
    const encoded = encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(entry.data)))));
    const shareUrl = `${window.location.href.split('#')[0]}#card=${encoded}`;
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        copied = true;
      }
    } catch (_) {}
    if (!copied) {
      const ta = document.createElement('textarea');
      ta.value = shareUrl;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (_) {}
      document.body.removeChild(ta);
    }
    pulseAura();
  });

  try {
    if (window.location.hash.startsWith('#card=')) {
      const parsed = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(window.location.hash.slice(6))))));
      if (parsed && parsed.body) {
        const added = create3DHangingGreetingCard(parsed);
        setTimeout(() => openCardViewer(added.index), 500);
      }
    }
  } catch (_) {}

  // Collector Artwork Poster Modal
  let latestPosterDataUrl = '';

  document.getElementById('postcardBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    if (cancelIntroIfActive) cancelIntroIfActive();
    sound.unlockAndEnable();
    sound.playFoley('reveal');
    pulseAura();

    postFX.render(
      scene,
      camera,
      clock.elapsedTime,
      0.18 + state.shimmerIntensity * 0.18,
      state.bloomEnabled,
      state.lightModeBlend,
      state.timeWarpBlend,
      0.0
    );
    const srcCanvas = renderer.domElement;
    const W = 960;
    const H = 1200;
    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    const ctx = out.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, W * 0.35, H);
    bg.addColorStop(0, '#f7f9fe');
    bg.addColorStop(0.55, '#f1f5fc');
    bg.addColorStop(1, '#f5f7fb');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    const ix = 48, iy = 48, iw = W - 96, ih = H - 208, ir = 22;
    ctx.beginPath();
    ctx.moveTo(ix + ir, iy);
    ctx.arcTo(ix + iw, iy, ix + iw, iy + ih, ir);
    ctx.arcTo(ix + iw, iy + ih, ix, iy + ih, ir);
    ctx.arcTo(ix, iy + ih, ix, iy, ir);
    ctx.arcTo(ix, iy, ix + iw, iy, ir);
    ctx.closePath();
    ctx.clip();

    const scale = Math.max(iw / srcCanvas.width, ih / srcCanvas.height);
    const dw = srcCanvas.width * scale;
    const dh = srcCanvas.height * scale;
    ctx.drawImage(srcCanvas, ix + (iw - dw) * 0.5, iy + (ih - dh) * 0.5, dw, dh);
    ctx.restore();

    const activePal = HAUTE_PALETTES[state.auroraIdx] || HAUTE_PALETTES[0];
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 20px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('MochiTree · Time Machine', ix + 4, H - 94);

    ctx.fillStyle = '#525f73';
    ctx.font = '500 13px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(`${activePal.name}  ·  #${String(mochiItems.length).padStart(3, '0')}`, ix + 4, H - 68);

    const swatches = activePal.swatches || ['#0B5D42', '#18A873', '#FFDF7D', '#E63958', '#FFF6EA'];
    const swatchStartX = W - ix - 8 - (swatches.length - 1) * 30;
    swatches.forEach((hex, idx) => {
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.arc(swatchStartX + idx * 30, H - 84, 9, 0, Math.PI * 2);
      ctx.fill();
    });

    latestPosterDataUrl = out.toDataURL('image/png');
    postcardImg.src = latestPosterDataUrl;
    lastFocusedEl = document.activeElement;
    setModalOpen(postcardModal, true);
    if (typeof window.confetti === 'function') {
      window.confetti({ particleCount: 42, spread: 58, origin: { y: 0.65 } });
    }
  });

  document.getElementById('postcardDownloadBtn').addEventListener('click', () => {
    if (!latestPosterDataUrl) return;
    const a = document.createElement('a');
    a.href = latestPosterDataUrl;
    a.download = `mochitree-${state.glazeEdition}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    pulseAura();
  });

  document.getElementById('postcardCloseBtn').addEventListener('click', () => {
    setModalOpen(postcardModal, false);
    restoreFocus();
  });

  postcardModal.addEventListener('click', (e) => {
    if (e.target === postcardModal) {
      setModalOpen(postcardModal, false);
      restoreFocus();
    }
  });

  function closeAllModals() {
    const anyOpen = cardStudioModal.classList.contains('open') ||
      cardViewerModal.classList.contains('open') ||
      postcardModal.classList.contains('open');
    setModalOpen(cardStudioModal, false);
    setModalOpen(cardViewerModal, false);
    setModalOpen(postcardModal, false);
    if (anyOpen) restoreFocus();
  }

  return { openCardViewer, closeAllModals };
}
