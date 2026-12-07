import { expect, test } from 'vitest';
import { type DuelEvent, type FighterDef, type Input, createDuel, step } from './combat';
import { type EnemyDef, ENEMIES } from './enemies';
import { createBrain, think } from './ai';

const TOUGH: FighterDef = { maxHp: 1e6, maxPosture: 1e6, lives: 1 };   // 오래 돌려도 안 죽는 플레이어
const ALLOWED = ['Sword_Attack', 'Sword_Regular_A', 'Sword_Regular_B', 'Sword_Regular_C', 'Sword_Heavy_Combo', 'Sword_Dash'];

type Timed = DuelEvent & { at: number };
function fight(def: EnemyDef, until: number, opts: { seed?: number; speed?: number; inputs?: Input[] } = {}) {
  const d = createDuel(TOUGH, def), b = createBrain(opts.seed ?? 1), out: Timed[] = [];
  const inputs = opts.inputs ?? [];
  while (d.t < until - 1e-9) {
    const dt = Math.min(1 / 120, until - d.t);
    for (const e of think(b, d, def, opts.speed ?? 1)) out.push({ ...e, at: d.t });
    for (const e of step(d, dt, inputs.filter(i => i.at > d.t && i.at <= d.t + dt))) out.push({ ...e, at: d.t });
  }
  return { d, out };
}
const telegraphs = (out: Timed[]) => out.filter(e => e.kind === 'telegraph') as (Timed & { kind: 'telegraph' })[];

const chainOf = (o: Partial<EnemyDef> = {}): EnemyDef => ({
  ...ENEMIES.bandit, guardChance: 0, gap: [1, 1],
  patterns: [{ weight: 1, chain: [
    { anim: 'Sword_Regular_A', windup: 0.45, recover: 0.3, damage: 8, posture: 12, danger: false },
    { anim: 'Sword_Regular_B', windup: 0.3, recover: 0.3, damage: 8, posture: 12, danger: false },
    { anim: 'Sword_Regular_C', windup: 0.3, recover: 0.3, damage: 8, posture: 12, danger: false },
  ] }],
  ...o,
});

test('같은 시드면 같은 공격 순서', () => {
  const a = telegraphs(fight(ENEMIES.bandit, 60, { seed: 3 }).out).map(e => e.attack.anim);
  const b = telegraphs(fight(ENEMIES.bandit, 60, { seed: 3 }).out).map(e => e.attack.anim);
  expect(a.length).toBeGreaterThan(10);
  expect(a).toEqual(b);
});

test('연타는 틈 없이 이어진다', () => {
  const [t1, t2, t3] = telegraphs(fight(chainOf(), 4).out);
  expect(Math.abs(t2.at - t1.hitAt)).toBeLessThanOrEqual(1 / 120 + 1e-9);
  expect(Math.abs(t3.at - t2.hitAt)).toBeLessThanOrEqual(1 / 120 + 1e-9);
});

test('speed 1.5 면 windup 이 1/1.5', () => {
  const [t1] = telegraphs(fight(chainOf(), 3, { speed: 1.5 }).out);
  expect(t1.hitAt - t1.at).toBeCloseTo(0.45 / 1.5);
});

test('멈칫 공격은 windup + feint 뒤에 닿는다', () => {
  const def = chainOf({ patterns: [{ weight: 1, chain: [{ anim: 'Sword_Attack', windup: 0.7, recover: 0.4, damage: 20, posture: 28, danger: false, feint: 0.4 }] }] });
  const [t1] = telegraphs(fight(def, 3).out);
  expect(t1.hitAt - t1.at).toBeCloseTo(1.1);
});

test('적은 자기 공격 준비 중에는 막지 않는다', () => {
  const def = chainOf({ guardChance: 1 });
  const first = telegraphs(fight(def, 3).out)[0];
  // 적이 공격을 준비하는 동안 플레이어가 공격 → 그대로 맞는다
  const { out } = fight(def, first.hitAt, { inputs: [{ kind: 'attack', at: first.at + 0.05 }] });
  expect(out.some(e => e.kind === 'hit' && e.side === 'enemy')).toBe(true);
  expect(out.some(e => e.kind === 'block' && e.side === 'enemy')).toBe(false);
});

test('쉬는 적은 guardChance 1 이면 플레이어 공격을 막는다', () => {
  const def = chainOf({ guardChance: 1, gap: [5, 5] });
  const { out } = fight(def, 0.6, { inputs: [{ kind: 'attack', at: 0.1 }] });
  expect(out.some(e => e.kind === 'block' && e.side === 'enemy')).toBe(true);
});

test('perfect 피하기로 빈틈이 생기면 연타를 이어가지 않는다', () => {
  const def = chainOf();
  const [t1] = telegraphs(fight(def, 3).out);
  const { out } = fight(def, t1.hitAt + 0.5, { inputs: [{ kind: 'dodge', at: t1.hitAt - 0.05 }] });
  expect(out.some(e => e.kind === 'evade' && e.perfect)).toBe(true);
  expect(telegraphs(out).length).toBe(1);
});

test('모든 적의 동작 이름은 있는 동작 안에 있다', () => {
  for (const e of Object.values(ENEMIES)) for (const p of e.patterns) for (const a of p.chain) expect(ALLOWED).toContain(a.anim);
});

test('장군은 목숨 2 인 보스', () => {
  expect(ENEMIES.general.lives).toBe(2);
  expect(ENEMIES.general.boss).toBe(true);
});
