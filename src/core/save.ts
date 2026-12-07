// 로컬 기록: 최고 연승과 쌓인 수련치. 저장소를 못 쓰면(사생활 보호 모드 등) 기록 없이 계속한다
export interface SaveData { best: number; xp: number }

const KEY = 'blade-duel-save';
const EMPTY: SaveData = { best: 0, xp: 0 };

function defaultStorage(): Storage | null {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

export function loadSave(storage: Storage | null = defaultStorage()): SaveData {
  try {
    const v = JSON.parse(storage?.getItem(KEY) ?? 'null');
    return { best: Number(v?.best) || 0, xp: Number(v?.xp) || 0 };
  } catch {
    return { ...EMPTY };
  }
}

export function recordRun(res: { streak: number; xp: number }, storage: Storage | null = defaultStorage()): SaveData {
  const s = loadSave(storage);
  const next = { best: Math.max(s.best, res.streak), xp: s.xp + res.xp };
  try { storage?.setItem(KEY, JSON.stringify(next)); } catch { /* 기록만 못 남긴다 */ }
  return next;
}
