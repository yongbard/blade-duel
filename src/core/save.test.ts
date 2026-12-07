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
  expect(loadSave(memory())).toEqual({ best: 0, xp: 0 });
});

test('최고 기록은 더 클 때만 바뀌고 수련치는 쌓인다', () => {
  const s = memory();
  recordRun({ streak: 5, xp: 60 }, s);
  recordRun({ streak: 3, xp: 30 }, s);
  expect(loadSave(s)).toEqual({ best: 5, xp: 90 });
});

test('저장소가 예외를 던져도 기본값으로 돈다', () => {
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } } as unknown as Storage;
  expect(loadSave(broken)).toEqual({ best: 0, xp: 0 });
  expect(recordRun({ streak: 4, xp: 40 }, broken)).toEqual({ best: 4, xp: 40 });
});

test('저장소가 없어도 돈다', () => {
  expect(loadSave(null)).toEqual({ best: 0, xp: 0 });
});

test('깨진 저장값은 기본값으로', () => {
  const s = memory();
  s.setItem('blade-duel-save', '{not json');
  expect(loadSave(s)).toEqual({ best: 0, xp: 0 });
});
