/* global THREE */
import { pulseAura } from '../utils.js';
import { CARD_TEMPLATES } from '../config.js?v=13';
import { createLettersService } from '../api/lettersService.js?v=6';

const SEAL_SVG_PATHS = {
  star: '<path d="M12 2.5l2.2 6.3 6.3 2.2-6.3 2.2-2.2 6.3-2.2-6.3-6.3-2.2 6.3-2.2z"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
  clover: '<circle cx="12" cy="7.8" r="3"/><circle cx="12" cy="16.2" r="3"/><circle cx="7.8" cy="12" r="3"/><circle cx="16.2" cy="12" r="3"/>',
  heart: '<path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.4-7 10-7 10z"/>'
};

function formatDateStamp(isoStr) {
  try {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}.${m}.${day}`;
  } catch (_) {
    return '';
  }
}

export function setupModals({
  state,
  sound,
  effects,
  mochiSystem,
  letterConstellation,
  wakeUI,
  cancelIntroIfActive
}) {
  const {
    greetingCards3D,
    create3DHangingGreetingCard,
    remove3DHangingGreetingCard
  } = mochiSystem;

  const lettersService = createLettersService();

  const letterModal = document.getElementById('letterModal');
  const letterSheet = document.getElementById('letterSheet');
  const letterSealMedallion = document.getElementById('letterSealMedallion');
  const letterSealSvg = document.getElementById('letterSealSvg');
  const letterTabWrite = document.getElementById('letterTabWrite');
  const letterTabRead = document.getElementById('letterTabRead');
  const letterWritePanel = document.getElementById('letterWritePanel');
  const letterReadPanel = document.getElementById('letterReadPanel');

  const cardToInput = document.getElementById('cardToInput');
  const cardBodyInput = document.getElementById('cardBodyInput');
  const cardFromInput = document.getElementById('cardFromInput');
  const cardCharCount = document.getElementById('cardCharCount');
  const cardSubmitBtn = document.getElementById('cardSubmitBtn');
  const letterFormStatus = document.getElementById('letterFormStatus');
  const letterStorageHint = document.getElementById('letterStorageHint');

  const viewerToText = document.getElementById('viewerToText');
  const viewerDateText = document.getElementById('viewerDateText');
  const viewerBodyText = document.getElementById('viewerBodyText');
  const viewerFromText = document.getElementById('viewerFromText');
  const viewerIndexText = document.getElementById('viewerIndexText');
  const viewerLikeBtn = document.getElementById('viewerLikeBtn');
  const viewerLikeCount = document.getElementById('viewerLikeCount');
  const viewerDeleteBtn = document.getElementById('viewerDeleteBtn');

  letterModal.inert = true;

  if (letterStorageHint) {
    letterStorageHint.textContent = lettersService.isRemoteEnabled()
      ? '已连接云端星匣'
      : '本地保存 · 已预留云端接口';
  }

  let draftPaper = 'custard';
  let draftSeal = 'star';
  let activeMode = 'write';
  let inspireIdx = 0;
  let lastFocusedEl = null;
  let isSubmitting = false;
  const likedIds = new Set();

  function setSealEmblem(sealName, animate = false) {
    const safeSeal = SEAL_SVG_PATHS[sealName] ? sealName : 'star';
    if (letterSealSvg) letterSealSvg.innerHTML = SEAL_SVG_PATHS[safeSeal];
    if (letterSealMedallion) {
      letterSealMedallion.setAttribute('data-seal', safeSeal);
      if (animate) {
        letterSealMedallion.classList.remove('stamp-pop');
        void letterSealMedallion.offsetWidth;
        letterSealMedallion.classList.add('stamp-pop');
        setTimeout(() => letterSealMedallion.classList.remove('stamp-pop'), 260);
      }
    }
  }

  function setModalOpen(open) {
    letterModal.classList.toggle('open', open);
    letterModal.inert = !open;
    if (!open && lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      try { lastFocusedEl.focus(); } catch (_) {}
      lastFocusedEl = null;
    }
  }

  function setLetterMode(mode) {
    activeMode = mode === 'read' ? 'read' : 'write';
    const isWrite = activeMode === 'write';
    letterTabWrite.classList.toggle('active', isWrite);
    letterTabWrite.setAttribute('aria-selected', String(isWrite));
    letterTabRead.classList.toggle('active', !isWrite);
    letterTabRead.setAttribute('aria-selected', String(!isWrite));
    letterWritePanel.classList.toggle('active', isWrite);
    letterReadPanel.classList.toggle('active', !isWrite);

    if (isWrite) {
      letterSheet.setAttribute('data-paper', draftPaper);
      setSealEmblem(draftSeal, false);
    } else {
      renderCurrentLetter();
    }
  }

  function renderCurrentLetter() {
    if (!greetingCards3D.length) {
      viewerToText.textContent = '枝头暂空';
      viewerDateText.textContent = '';
      viewerBodyText.textContent = '写下第一封火漆信，把它挂上今夜的奶龙树吧。';
      viewerFromText.textContent = '';
      viewerIndexText.textContent = '0/0';
      viewerLikeCount.textContent = '0';
      viewerLikeBtn.classList.remove('liked');
      viewerDeleteBtn.hidden = true;
      return;
    }

    const safe = ((state.activeReadingCardIdx % greetingCards3D.length) + greetingCards3D.length) % greetingCards3D.length;
    state.activeReadingCardIdx = safe;
    const d = greetingCards3D[safe].data;

    letterSheet.setAttribute('data-paper', d.paper || 'custard');
    setSealEmblem(d.seal || 'star', false);

    viewerToText.textContent = d.to || '致你';
    viewerDateText.textContent = formatDateStamp(d.createdAt);
    viewerBodyText.textContent = d.body || '';
    viewerFromText.textContent = `— ${d.from || '远方'}`;
    viewerIndexText.textContent = `${safe + 1}/${greetingCards3D.length}`;
    viewerLikeCount.textContent = String(d.likes || 0);
    viewerLikeBtn.classList.toggle('liked', likedIds.has(d.id));
    viewerDeleteBtn.hidden = !d.isLocalOwned;
  }

  function openCardViewer(idx) {
    if (!greetingCards3D.length) {
      openLetterComposer();
      return;
    }
    const safe = ((idx % greetingCards3D.length) + greetingCards3D.length) % greetingCards3D.length;
    state.activeReadingCardIdx = safe;
    if (!letterModal.classList.contains('open')) {
      lastFocusedEl = document.activeElement;
    }
    setModalOpen(true);
    setLetterMode('read');
    sound.playFoley('celesta', 0.65);
  }

  function openLetterComposer() {
    if (!letterModal.classList.contains('open')) {
      lastFocusedEl = document.activeElement;
    }
    if (letterFormStatus) letterFormStatus.textContent = '';
    setModalOpen(true);
    setLetterMode('write');
    setTimeout(() => cardBodyInput.focus(), 70);
  }

  // Hydrate all 3D letters + night-sky constellation stars on startup
  lettersService.listLetters().then((letters) => {
    letters.forEach((letter) => {
      const entry = create3DHangingGreetingCard(letter);
      if (letterConstellation) {
        letterConstellation.addLetterStar(letter, entry.index, { animateAscent: false });
      }
    });
    // Also check URL hash shared letter (#card=...)
    try {
      if (window.location.hash.startsWith('#card=')) {
        const parsed = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(window.location.hash.slice(6))))));
        if (parsed && parsed.body) {
          const sharedLetter = {
            id: parsed.id || `shared-${Date.now()}`,
            to: parsed.to || '致你',
            body: parsed.body,
            from: parsed.from || '远方',
            paper: parsed.paper || 'custard',
            seal: parsed.seal || 'star',
            likes: parsed.likes || 0,
            createdAt: parsed.createdAt || new Date().toISOString()
          };
          const added = create3DHangingGreetingCard(sharedLetter);
          if (letterConstellation) {
            letterConstellation.addLetterStar(sharedLetter, added.index, { animateAscent: false });
          }
          setTimeout(() => openCardViewer(added.index), 600);
        }
      }
    } catch (_) {}
  });

  document.getElementById('topAddCardBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    wakeUI();
    sound.unlockAndEnable();
    openLetterComposer();
  });

  document.getElementById('letterCloseBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    setModalOpen(false);
  });

  letterModal.addEventListener('click', (e) => {
    if (e.target === letterModal) setModalOpen(false);
  });

  letterTabWrite.addEventListener('click', (e) => {
    e.stopPropagation();
    sound.playFoley('click');
    setLetterMode('write');
  });

  letterTabRead.addEventListener('click', (e) => {
    e.stopPropagation();
    sound.playFoley('click');
    if (greetingCards3D.length && state.activeReadingCardIdx >= greetingCards3D.length) {
      state.activeReadingCardIdx = greetingCards3D.length - 1;
    }
    setLetterMode('read');
  });

  document.querySelectorAll('.paper-dot').forEach((dot) => {
    dot.addEventListener('click', (e) => {
      e.stopPropagation();
      draftPaper = dot.dataset.paperPick || 'custard';
      letterSheet.setAttribute('data-paper', draftPaper);
      document.querySelectorAll('.paper-dot').forEach((d) => {
        const act = d === dot;
        d.classList.toggle('active', act);
        d.setAttribute('aria-pressed', String(act));
      });
      sound.playFoley('click');
    });
  });

  document.querySelectorAll('.seal-pick-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      draftSeal = btn.dataset.sealPick || 'star';
      setSealEmblem(draftSeal, true);
      document.querySelectorAll('.seal-pick-btn').forEach((b) => {
        const act = b === btn;
        b.classList.toggle('active', act);
        b.setAttribute('aria-pressed', String(act));
      });
      sound.playFoley('click');
    });
  });

  function updateCharCount() {
    if (cardCharCount) {
      cardCharCount.textContent = `${cardBodyInput.value.length} / 160`;
    }
  }
  cardBodyInput.addEventListener('input', updateCharCount);

  document.getElementById('cardInspireBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    const tpl = CARD_TEMPLATES[inspireIdx % CARD_TEMPLATES.length];
    inspireIdx += 1;
    cardToInput.value = tpl.to;
    cardBodyInput.value = tpl.body;
    cardFromInput.value = tpl.from;
    if (tpl.seal) {
      draftSeal = tpl.seal;
      setSealEmblem(draftSeal, true);
      document.querySelectorAll('.seal-pick-btn').forEach((b) => {
        const act = b.dataset.sealPick === draftSeal;
        b.classList.toggle('active', act);
        b.setAttribute('aria-pressed', String(act));
      });
    }
    updateCharCount();
    sound.playFoley('click');
  });

  letterWritePanel.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (cancelIntroIfActive) cancelIntroIfActive();

    const bodyText = cardBodyInput.value.trim();
    if (!bodyText) {
      if (letterFormStatus) letterFormStatus.textContent = '先写下一句想说的话吧';
      cardBodyInput.focus();
      return;
    }

    isSubmitting = true;
    cardSubmitBtn.disabled = true;
    cardSubmitBtn.textContent = '正在钤印...';
    if (letterFormStatus) letterFormStatus.textContent = '';

    try {
      const created = await lettersService.createLetter({
        to: cardToInput.value.trim() || '致你',
        body: bodyText,
        from: cardFromInput.value.trim() || '远方',
        paper: draftPaper,
        seal: draftSeal
      });

      const entry = create3DHangingGreetingCard(created);
      if (letterConstellation) {
        letterConstellation.addLetterStar(created, entry.index, { animateAscent: true });
      }
      cardToInput.value = '';
      cardBodyInput.value = '';
      cardFromInput.value = '';
      updateCharCount();
      setSealEmblem(draftSeal, true);

      const wp = new THREE.Vector3();
      entry.anchor.getWorldPosition(wp);
      effects.spawnStardustBurst(wp, 22, true);
      sound.playFoley('reveal');
      pulseAura();

      // Close modal smoothly so the user watches their Wax-Seal Letter rise as a lantern into the sky constellation!
      state.activeReadingCardIdx = entry.index;
      setModalOpen(false);
      const toast = document.getElementById('spatialToast');
      if (toast) {
        toast.textContent = '✦ 火漆信已化作天灯升入星座';
        toast.classList.add('visible', 'has-text');
        setTimeout(() => {
          toast.classList.remove('visible', 'has-text');
          toast.textContent = '';
        }, 3200);
      }
    } catch (err) {
      if (letterFormStatus) {
        letterFormStatus.textContent = '封存失败，请稍后重试';
      }
      console.error('[Letters] Create failed:', err);
    } finally {
      isSubmitting = false;
      cardSubmitBtn.disabled = false;
      cardSubmitBtn.textContent = '钤印化灯升空';
    }
  });

  document.getElementById('viewerPrevBtn').addEventListener('click', () => {
    if (!greetingCards3D.length) return;
    state.activeReadingCardIdx = (state.activeReadingCardIdx - 1 + greetingCards3D.length) % greetingCards3D.length;
    renderCurrentLetter();
    sound.playFoley('click');
  });

  document.getElementById('viewerNextBtn').addEventListener('click', () => {
    if (!greetingCards3D.length) return;
    state.activeReadingCardIdx = (state.activeReadingCardIdx + 1) % greetingCards3D.length;
    renderCurrentLetter();
    sound.playFoley('click');
  });

  viewerLikeBtn.addEventListener('click', async () => {
    const entry = greetingCards3D[state.activeReadingCardIdx];
    if (!entry || likedIds.has(entry.data.id)) return;
    likedIds.add(entry.data.id);
    entry.data.likes = (entry.data.likes || 0) + 1;
    renderCurrentLetter();
    sound.playFoley('celesta', 0.78);
    pulseAura();
    try {
      const updated = await lettersService.likeLetter(entry.data.id);
      if (updated !== null) {
        entry.data.likes = updated;
        renderCurrentLetter();
      }
    } catch (_) {}
  });

  viewerDeleteBtn.addEventListener('click', async () => {
    const entry = greetingCards3D[state.activeReadingCardIdx];
    if (!entry || !entry.data.isLocalOwned) return;
    try {
      await lettersService.deleteLetter(entry.data.id);
      remove3DHangingGreetingCard(entry.data.id);
      if (letterConstellation) letterConstellation.removeLetterStar(entry.data.id);
      state.activeReadingCardIdx = Math.max(0, state.activeReadingCardIdx - 1);
      renderCurrentLetter();
      sound.playFoley('click');
    } catch (_) {}
  });

  document.getElementById('viewerShareBtn').addEventListener('click', async () => {
    const entry = greetingCards3D[state.activeReadingCardIdx];
    if (!entry) return;
    const payload = {
      to: entry.data.to,
      body: entry.data.body,
      from: entry.data.from,
      paper: entry.data.paper,
      seal: entry.data.seal,
      createdAt: entry.data.createdAt
    };
    const encoded = encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(payload)))));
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
    sound.playFoley('celesta', 0.85);
    pulseAura();
  });

  async function launchBreathWritingStar(points3D) {
    try {
      const created = await lettersService.createLetter({
        to: '致星夜里的奶树',
        body: '在冬夜的雪景球玻璃上呵气写下的字迹，已化作一缕星光飞入夜空星座。',
        from: '玻璃窗前',
        paper: 'velvet',
        seal: 'star'
      });
      const entry = create3DHangingGreetingCard(created);
      if (letterConstellation && typeof letterConstellation.addBreathStar === 'function') {
        letterConstellation.addBreathStar(points3D, created, entry.index);
      } else if (letterConstellation) {
        letterConstellation.addLetterStar(created, entry.index, { animateAscent: true });
      }
      state.activeReadingCardIdx = entry.index;
      sound.playFoley('reveal');
      pulseAura();
      return entry;
    } catch (_) {
      return null;
    }
  }

  function closeAllModals() {
    if (letterModal.classList.contains('open')) {
      setModalOpen(false);
    }
  }

  return { openCardViewer, openLetterComposer, launchBreathWritingStar, closeAllModals };
}
