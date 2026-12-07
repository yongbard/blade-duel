// 로컬 기록: 최고 연승, 쌓인 수련치, 찍은 트리 노드. 저장소를 못 쓰면(사생활 보호 모드 등) 기록 없이 계속한다
import { allocate, TREE } from './tree';

export interface SaveData { best: number; xp: number; alloc: string[] }

const KEY = 'blade-duel-save';
const known = new Set(TREE.map(n => n.id));

function defaultStorage(): Storage | null {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

/** 트리를 고친 뒤에도 안전하게: 없는 id 는 버리고, 순서대로 다시 찍어 보아 안 되면(끊김·점수 모자람) 전부 되돌린다 */
function validAlloc(raw: unknown, xp: number): string[] {
  const ids = Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string' && known.has(x)) : [];
  let alloc: string[] = [];
  for (const id of ids) {
    const next = allocate(alloc, id, xp);
    if (!next) return [];
    alloc = next;
  }
  return alloc;
}

export function loadSave(storage: Storage | null = defaultStorage()): SaveData {
  try {
    const v = JSON.parse(storage?.getItem(KEY) ?? 'null');
    const xp = Number(v?.xp) || 0;
    return { best: Number(v?.best) || 0, xp, alloc: validAlloc(v?.alloc, xp) };
  } catch {
    return { best: 0, xp: 0, alloc: [] };
  }
}

function write(s: SaveData, storage: Storage | null) {
  try { storage?.setItem(KEY, JSON.stringify(s)); } catch { /* 기록만 못 남긴다 */ }
  return s;
}

export function recordRun(res: { streak: number; xp: number }, storage: Storage | null = defaultStorage()): SaveData {
  const s = loadSave(storage);
  return write({ ...s, best: Math.max(s.best, res.streak), xp: s.xp + res.xp }, storage);
}

export function setAlloc(alloc: string[], storage: Storage | null = defaultStorage()): SaveData {
  return write({ ...loadSave(storage), alloc }, storage);
}
