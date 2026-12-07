import { expect, test } from 'vitest';
import { BASE_MODS, modsFor, playerDef } from './mods';
import { TREE } from './tree';

const id = (name: string) => TREE.find(n => n.name === name)!.id;
const ids = (name: string, k: number) => TREE.filter(n => n.name === name).slice(0, k).map(n => n.id);

test('아무것도 안 찍으면 기본값', () => {
  expect(modsFor([])).toEqual(BASE_MODS);
  expect(playerDef(BASE_MODS)).toEqual({ maxHp: 100, maxPosture: 100, lives: 1 });
});

test('찍은 노드 값을 더한다', () => {
  const m = modsFor([...ids('눈썰미', 3), id('칼 읽기')]);
  expect(m.parryWindow).toBeCloseTo(0.15 + 0.03 + 0.02);
  expect(m.parryPosture).toBeCloseTo(1.1);
  expect(modsFor(ids('단련', 2)).maxHp).toBe(12);
});

test('튕겨내기 창은 0.22 를 넘지 않는다', () => {
  const all = TREE.filter(n => n.stats?.parryWindow).map(n => n.id);
  expect(modsFor([...all, ...all, ...all]).parryWindow).toBeLessThanOrEqual(0.22);
});

test('핵심 노드: 버팀은 막기 자세 절반·창 −0.03, 피의 값은 일격 회복 25%·최대 체력 −20%', () => {
  const u = modsFor([TREE.find(n => n.keystone === 'unyielding')!.id]);
  expect(u.blockPosture).toBeCloseTo(0.5);
  expect(u.parryWindow).toBeCloseTo(0.12);
  expect(u.keystones).toEqual(['unyielding']);
  const b = modsFor([TREE.find(n => n.keystone === 'bloodPrice')!.id]);
  expect(b.finisherHeal).toBeCloseTo(0.25);
  expect(playerDef(b).maxHp).toBe(80);
});

test('트리에 없는 id 는 무시한다', () => {
  expect(modsFor(['nope'])).toEqual(BASE_MODS);
});
