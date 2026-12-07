import { expect, test } from 'vitest';
import { loadSave, recordRun } from './save';

function memory(): Storage {
  const m = new Map<string, string>();
  return {
    getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: k => void m.delete(k),
    clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; },
  };
}

test('처음엔 기본값', () => {
  expect(loadSave(memory())).toEqual({ best: 0, xp: 0, alloc: [] });
});

test('최고 기록은 더 클 때만 바뀌고 수련치는 쌓인다', () => {
  const s = memory();
  recordRun({ streak: 5, xp: 60 }, s);
  recordRun({ streak: 3, xp: 30 }, s);
  expect(loadSave(s)).toEqual({ best: 5, xp: 90, alloc: [] });
});

test('저장소가 예외를 던져도 기본값으로 돈다', () => {
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } } as unknown as Storage;
  expect(loadSave(broken)).toEqual({ best: 0, xp: 0, alloc: [] });
  expect(recordRun({ streak: 4, xp: 40 }, broken)).toEqual({ best: 4, xp: 40, alloc: [] });
});

test('저장소가 없어도 돈다', () => {
  expect(loadSave(null)).toEqual({ best: 0, xp: 0, alloc: [] });
});

test('깨진 저장값은 기본값으로', () => {
  const s = memory();
  s.setItem('blade-duel-save', '{not json');
  expect(loadSave(s)).toEqual({ best: 0, xp: 0, alloc: [] });
});

// ── 2단계: 찍은 노드 ──
import { setAlloc } from './save';
import { START, TREE } from './tree';
const first = TREE.find(n => n.id === START)!.links[0];
const second = TREE.find(n => n.id === first)!.links.find(l => l !== START)!;

test('1단계 저장값(best·xp 만)을 읽으면 alloc 은 빈 목록', () => {
  const s = memory();
  s.setItem('blade-duel-save', JSON.stringify({ best: 7, xp: 300 }));
  expect(loadSave(s)).toEqual({ best: 7, xp: 300, alloc: [] });
});

test('찍은 목록을 저장하고 best·xp 는 그대로', () => {
  const s = memory();
  recordRun({ streak: 6, xp: 200 }, s);
  setAlloc([first, second], s);
  expect(loadSave(s)).toEqual({ best: 6, xp: 200, alloc: [first, second] });
});

test('트리에 없는 id 는 읽을 때 버린다', () => {
  const s = memory();
  s.setItem('blade-duel-save', JSON.stringify({ best: 1, xp: 300, alloc: [first, 'gone'] }));
  expect(loadSave(s).alloc).toEqual([first]);
});

test('점수보다 많이 찍혀 있거나 끊긴 목록이면 전부 되돌린다', () => {
  const s = memory();
  s.setItem('blade-duel-save', JSON.stringify({ best: 1, xp: 40, alloc: [first, second] }));   // 점수 1
  expect(loadSave(s).alloc).toEqual([]);
  s.setItem('blade-duel-save', JSON.stringify({ best: 1, xp: 1000, alloc: [second] }));        // 시작점과 안 이어짐
  expect(loadSave(s).alloc).toEqual([]);
});
