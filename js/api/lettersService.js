/**
 * Backend-Ready Wax-Seal Letters Service (火漆信数据服务层)
 *
 * REST API Contract (when window.MOCHI_API_BASE is configured, e.g. "https://api.example.com"):
 *   GET    {base}/api/letters          -> { letters: Letter[] } | Letter[]
 *   POST   {base}/api/letters          -> { letter: Letter }   | Letter
 *          body: { to, body, from, paper, seal }
 *   POST   {base}/api/letters/:id/like -> { likes: number }
 *   DELETE {base}/api/letters/:id      -> { ok: true }
 *
 * Letter Schema:
 *   {
 *     id: string,
 *     to: string,          // max 28 chars
 *     body: string,        // max 160 chars
 *     from: string,        // max 24 chars
 *     paper: 'custard' | 'blush' | 'mint' | 'velvet',
 *     seal: 'star' | 'moon' | 'clover' | 'heart',
 *     likes: number,
 *     createdAt: string,   // ISO 8601
 *     isLocalOwned?: boolean
 *   }
 *
 * When MOCHI_API_BASE is unset, automatically runs against localStorage
 * with identical async Promises so frontend UI requires zero changes on backend hookup.
 */

const STORAGE_KEY = 'mochi_tree_letters_v3';
const LEGACY_KEY = 'mochi_tree_cards_v2';

export const DEFAULT_SEED_LETTERS = [
  {
    id: 'seed-1',
    to: '致星夜里的你',
    body: 'Staring at stars, watching the moon — 愿所有温柔的心愿，最终都会乘着晚风回到你身边。',
    from: '远方旅人',
    paper: 'velvet',
    seal: 'moon',
    likes: 12,
    createdAt: '2026-12-01T21:30:00.000Z',
    isSeed: true
  },
  {
    id: 'seed-2',
    to: '致此刻',
    body: '枝头落满微光，水晶穹顶映着湖面灯火，愿你今夜好梦如宫崎骏的夏夜。',
    from: '镜湖守灯人',
    paper: 'custard',
    seal: 'star',
    likes: 9,
    createdAt: '2026-12-02T22:10:00.000Z',
    isSeed: true
  },
  {
    id: 'seed-3',
    to: '致好友',
    body: 'In other words, give me all of you — 愿你接下来的每一日都从容、轻盈而明亮。',
    from: '安好',
    paper: 'mint',
    seal: 'clover',
    likes: 7,
    createdAt: '2026-12-03T20:45:00.000Z',
    isSeed: true
  }
];

function normalizeLetter(raw, fallbackIdx = 0) {
  return {
    id: String(raw.id || `local-${Date.now()}-${fallbackIdx}`),
    to: String(raw.to || '致你').trim().slice(0, 28),
    body: String(raw.body || '').trim().slice(0, 160),
    from: String(raw.from || '远方').trim().slice(0, 24),
    paper: ['custard', 'blush', 'mint', 'velvet'].includes(raw.paper) ? raw.paper : 'custard',
    seal: ['star', 'moon', 'clover', 'heart'].includes(raw.seal) ? raw.seal : 'star',
    likes: Number.isFinite(Number(raw.likes)) ? Math.max(0, Math.floor(Number(raw.likes))) : 0,
    createdAt: raw.createdAt || new Date().toISOString(),
    isSeed: Boolean(raw.isSeed),
    isLocalOwned: Boolean(raw.isLocalOwned || raw.userCreated)
  };
}

function readLocalLetters() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((item, i) => normalizeLetter(item, i));
    }
    // Migrate legacy v2 user cards smoothly if present
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const arr = JSON.parse(legacy);
      if (Array.isArray(arr) && arr.length) {
        const migrated = arr.slice(0, 20).map((item, i) => normalizeLetter({ ...item, isLocalOwned: true }, i));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        return migrated;
      }
    }
  } catch (_) {}
  return [];
}

function writeLocalLetters(letters) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(letters.slice(0, 40)));
  } catch (_) {}
}

export function createLettersService({ apiBaseUrl = '' } = {}) {
  const base = (apiBaseUrl || (typeof window !== 'undefined' && window.MOCHI_API_BASE) || '').replace(/\/+$/, '');
  const useRemote = Boolean(base);

  async function requestJson(path, options = {}) {
    const res = await fetch(`${base}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    if (!res.ok) {
      const msg = await res.text().catch(() => '');
      throw new Error(msg || `HTTP ${res.status}`);
    }
    return res.json();
  }

  async function listLetters() {
    if (useRemote) {
      try {
        const data = await requestJson('/api/letters', { method: 'GET' });
        const arr = Array.isArray(data) ? data : (Array.isArray(data.letters) ? data.letters : []);
        if (arr.length) return arr.map((item, i) => normalizeLetter(item, i));
      } catch (err) {
        console.warn('[LettersService] Remote list failed, falling back to local:', err);
      }
    }
    const local = readLocalLetters();
    return [...DEFAULT_SEED_LETTERS.map((s) => ({ ...s })), ...local];
  }

  async function createLetter(payload) {
    const draft = normalizeLetter({
      to: payload.to || '致你',
      body: payload.body || '愿今夜星光温柔相伴。',
      from: payload.from || '远方',
      paper: payload.paper || 'custard',
      seal: payload.seal || 'star',
      likes: 0,
      createdAt: new Date().toISOString(),
      isLocalOwned: true
    });

    if (useRemote) {
      const data = await requestJson('/api/letters', {
        method: 'POST',
        body: JSON.stringify({
          to: draft.to,
          body: draft.body,
          from: draft.from,
          paper: draft.paper,
          seal: draft.seal
        })
      });
      const created = normalizeLetter(data.letter || data);
      created.isLocalOwned = true;
      return created;
    }

    const local = readLocalLetters();
    local.push(draft);
    writeLocalLetters(local);
    return draft;
  }

  async function likeLetter(id) {
    if (useRemote) {
      const data = await requestJson(`/api/letters/${encodeURIComponent(id)}/like`, { method: 'POST' });
      return Number.isFinite(Number(data.likes)) ? Number(data.likes) : null;
    }
    const local = readLocalLetters();
    const target = local.find((l) => l.id === id);
    if (target) {
      target.likes = (target.likes || 0) + 1;
      writeLocalLetters(local);
      return target.likes;
    }
    return null;
  }

  async function deleteLetter(id) {
    if (useRemote) {
      await requestJson(`/api/letters/${encodeURIComponent(id)}`, { method: 'DELETE' });
      return true;
    }
    const local = readLocalLetters().filter((l) => l.id !== id);
    writeLocalLetters(local);
    return true;
  }

  return {
    isRemoteEnabled: () => useRemote,
    listLetters,
    createLetter,
    likeLetter,
    deleteLetter
  };
}
