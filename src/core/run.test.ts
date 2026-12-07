import { expect, test } from 'vitest';
import { nextEnemy, runResult, startRun, winFight } from './run';
import { PLAYER } from './enemies';

test('10번째 적은 장군', () => {
  const r = startRun(1);
  r.streak = 9;
  expect(nextEnemy(r).def.id).toBe('general');
  r.streak = 19;
  expect(nextEnemy(r).def.id).toBe('general');
  r.streak = 4;
  expect(nextEnemy(r).def.boss).toBe(false);
});

test('같은 일반 적이 연달아 나오지 않는다', () => {
  const r = startRun(5);
  let prev = '';
  for (let i = 0; i < 9; i++) {
    const id = nextEnemy(r).def.id;
    expect(id).not.toBe(prev);
    prev = id;
    winFight(r, 100, 0);
  }
});

test('speed 는 1 + 0.04 × 연승, 1.5 를 넘지 않는다', () => {
  const r = startRun(1);
  r.streak = 5;
  expect(nextEnemy(r).speed).toBeCloseTo(1.2);
  r.streak = 40;
  expect(nextEnemy(r).speed).toBe(1.5);
});

test('hpScale 은 1 + 0.05 × 연승', () => {
  const r = startRun(1);
  r.streak = 4;
  expect(nextEnemy(r).hpScale).toBeCloseTo(1.2);
});

test('이기면 체력 30% 회복, 최대를 넘지 않는다', () => {
  const r = startRun(1);
  winFight(r, 40, 1);
  expect(r.playerHp).toBe(70);
  winFight(r, 90, 0);
  expect(r.playerHp).toBe(PLAYER.maxHp);
  expect(r.streak).toBe(2);
});

test('수련치 = 연승 × 10 + 일격 × 2', () => {
  const r = startRun(1);
  winFight(r, 100, 2);
  winFight(r, 100, 1);
  expect(runResult(r)).toEqual({ streak: 2, finishers: 3, xp: 26 });
});

test('최대 체력이 다른 판(피의 값)은 시작 체력과 회복이 그 값 기준', () => {
  const r = startRun(1, 80);
  expect(r.playerHp).toBe(80);
  winFight(r, 50, 0);
  expect(r.playerHp).toBe(74);
  winFight(r, 79, 0);
  expect(r.playerHp).toBe(80);
});
