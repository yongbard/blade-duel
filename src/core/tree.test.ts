import { expect, test } from 'vitest';
import * as tree from './tree';
import { allocate, canAllocate, levelFor, points, START, TREE } from './tree';

const byId = new Map(TREE.map(n => [n.id, n]));
const firstStep = () => byId.get(START)!.links[0];

test('경지 곡선: 경지 1 은 40, 2 는 100, 3 은 180', () => {
  expect(levelFor(39).level).toBe(0);
  expect(levelFor(40).level).toBe(1);
  expect(levelFor(99).level).toBe(1);
  expect(levelFor(100).level).toBe(2);
  expect(levelFor(180).level).toBe(3);
  expect(levelFor(110)).toEqual({ level: 2, into: 10, need: 80 });
  expect(points(180)).toBe(3);
});

test('시작점 이웃만 찍을 수 있다', () => {
  expect(canAllocate([], firstStep())).toBe(true);
  const far = TREE.find(n => n.kind === 'keystone')!.id;
  expect(canAllocate([], far)).toBe(false);
  expect(canAllocate([], START)).toBe(false);
});

test('점수가 없으면 못 찍는다', () => {
  expect(allocate([], firstStep(), 0)).toBeNull();
  expect(allocate([], firstStep(), 40)).toEqual([firstStep()]);
});

test('이미 찍은 것은 다시 못 찍는다', () => {
  expect(allocate([firstStep()], firstStep(), 1000)).toBeNull();
});

test('찍은 노드의 이웃으로 이어 찍는다', () => {
  const a = firstStep();
  const b = byId.get(a)!.links.find(l => l !== START)!;
  expect(canAllocate([], b)).toBe(false);
  expect(canAllocate([a], b)).toBe(true);
});

test('모든 링크는 양쪽에 있다', () => {
  for (const n of TREE) for (const l of n.links) expect(byId.get(l)?.links, `${n.id} → ${l}`).toContain(n.id);
});

test('모든 노드가 시작점에서 이어진다', () => {
  const seen = new Set([START]), todo = [START];
  while (todo.length) for (const l of byId.get(todo.pop()!)!.links) if (!seen.has(l)) { seen.add(l); todo.push(l); }
  expect(seen.size).toBe(TREE.length);
});

test('노드 수 35 ~ 45, 핵심 4, 주요 6, 시작 1', () => {
  expect(TREE.length).toBeGreaterThanOrEqual(35);
  expect(TREE.length).toBeLessThanOrEqual(45);
  const count = (k: string) => TREE.filter(n => n.kind === k).length;
  expect([count('start'), count('notable'), count('keystone')]).toEqual([1, 6, 4]);
  expect(new Set(TREE.filter(n => n.keystone).map(n => n.keystone))).toEqual(new Set(['riposte', 'flow', 'unyielding', 'bloodPrice']));
});

test('모든 노드에 설명이 있고 작은·주요 노드는 효과 숫자가 있다', () => {
  for (const n of TREE) {
    expect(n.text.length).toBeGreaterThan(0);
    if (n.kind === 'small' || n.kind === 'notable') expect(Object.keys(n.stats ?? {}).length).toBeGreaterThan(0);
  }
});

test('하나씩 빼는 함수는 없다 (다시 찍기는 전부)', () => {
  expect(Object.keys(tree)).not.toContain('deallocate');
  expect(Object.keys(tree)).not.toContain('remove');
});
