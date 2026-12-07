import { expect, test } from 'vitest';
import { type AttackDef, type Duel, type DuelEvent, type FighterDef, type Input, createDuel, setEnemyGuard, startEnemyAttack, step } from './combat';

const P: FighterDef = { maxHp: 100, maxPosture: 100, lives: 1 };
const E: FighterDef = { maxHp: 60, maxPosture: 60, lives: 1 };
const atk = (o: Partial<AttackDef> = {}): AttackDef => ({ anim: 'Sword_Attack', windup: 0.6, recover: 0.4, damage: 10, posture: 20, danger: false, ...o });

/** until 까지 1/120초씩 돌린다. 누름은 at 이 든 조각에 넣는다 */
function sim(d: Duel, until: number, inputs: Input[] = []): DuelEvent[] {
  const ev: DuelEvent[] = [];
  while (d.t < until - 1e-9) {
    const dt = Math.min(1 / 120, until - d.t);
    ev.push(...step(d, dt, inputs.filter(i => i.at > d.t && i.at <= d.t + dt)));
  }
  return ev;
}
const kinds = (ev: DuelEvent[], side?: string) => ev.filter(e => !side || ('side' in e && e.side === side)).map(e => e.kind);

/** 적 공격 하나를 t=0 에 시작 (닿는 시각 0.6) */
function enemySwing(o: Partial<AttackDef> = {}) {
  const d = createDuel(P, E);
  const ev = startEnemyAttack(d, atk(o));
  return { d, ev };
}

test('0.15초 안에 누르면 튕겨내기', () => {
  const { d } = enemySwing();
  const ev = sim(d, 0.7, [{ kind: 'guardDown', at: 0.45 }]);
  expect(kinds(ev)).toContain('parry');
  expect(d.enemy.posture).toBeCloseTo(20 * 1.0);
  expect(d.player.posture).toBeCloseTo(20 * 0.25);
  expect(d.player.hp).toBe(100);
});

test('0.16초 전에 누르고 계속 누르면 그냥 막기', () => {
  const { d } = enemySwing();
  const ev = sim(d, 0.7, [{ kind: 'guardDown', at: 0.44 }]);
  expect(kinds(ev)).toContain('block');
  expect(kinds(ev)).not.toContain('parry');
  expect(d.player.hp).toBe(100);
  expect(d.player.posture).toBeCloseTo(20);
});

test('연타 벌칙: 0.25초 안에 다시 누르면 튕겨내기가 안 된다', () => {
  const { d } = enemySwing();
  const ev = sim(d, 0.7, [
    { kind: 'guardDown', at: 0.3 }, { kind: 'guardUp', at: 0.35 },
    { kind: 'guardDown', at: 0.5 },
  ]);
  expect(kinds(ev)).toContain('block');
  expect(kinds(ev)).not.toContain('parry');
});

test('위험 공격은 막아도 맞는다', () => {
  const { d } = enemySwing({ danger: true });
  const ev = sim(d, 0.7, [{ kind: 'guardDown', at: 0.55 }]);
  expect(kinds(ev, 'player')).toContain('hit');
  expect(d.player.hp).toBe(90);
});

test('telegraph 사건은 닿는 시각을 알려 준다', () => {
  const { ev } = enemySwing({ feint: 0.3 });
  expect(ev).toEqual([expect.objectContaining({ kind: 'telegraph', side: 'enemy', hitAt: expect.closeTo(0.9) })]);
});

test('피하기 무적: 0.2초 전 피하면 피하고, 0.3초 전이면 맞는다', () => {
  let { d } = enemySwing();
  expect(kinds(sim(d, 0.7, [{ kind: 'dodge', at: 0.4 }]))).toContain('evade');
  ({ d } = enemySwing());
  expect(kinds(sim(d, 0.7, [{ kind: 'dodge', at: 0.3 }]), 'player')).toContain('hit');
});

test('닿기 직전 피하기는 perfect', () => {
  const { d } = enemySwing();
  const ev = sim(d, 0.7, [{ kind: 'dodge', at: 0.5 }]);
  expect(ev).toContainEqual({ kind: 'evade', side: 'player', perfect: true });
});

test('피하기는 0.6초가 지나야 다시 쓴다', () => {
  const d = createDuel(P, E);
  sim(d, 0.55, [{ kind: 'dodge', at: 0.05 }]);
  expect(d.player.pose).toBe('idle');
  sim(d, 0.6, [{ kind: 'dodge', at: 0.56 }]);
  expect(d.player.pose).toBe('idle');
  sim(d, 0.7, [{ kind: 'dodge', at: 0.66 }]);
  expect(d.player.pose).toBe('dodge');
});

test('막기를 누른 채 공격하면 공격이 나가고, 끝나면 다시 막기 자세', () => {
  const d = createDuel(P, E);
  const ev = sim(d, 1.0, [{ kind: 'guardDown', at: 0.05 }, { kind: 'attack', at: 0.1 }]);
  expect(kinds(ev, 'player')).toContain('swing');
  expect(d.player.pose).toBe('guard');
});

test('공격 예약은 3번까지 이어진다', () => {
  const d = createDuel(P, E);
  const presses = [0, 0.2, 0.4, 0.6, 0.8, 1.0].map(at => ({ kind: 'attack' as const, at: at + 0.01 }));
  const ev = sim(d, 2.0, presses);
  const swings = ev.filter(e => e.kind === 'swing');
  expect(swings.map(s => s.kind === 'swing' && s.combo)).toEqual([1, 2, 3]);
});

test('플레이어 공격을 막은 적은 체력 그대로, 자세가 오른다', () => {
  const d = createDuel(P, E);
  setEnemyGuard(d, true);
  const ev = sim(d, 0.5, [{ kind: 'attack', at: 0.01 }]);
  expect(kinds(ev, 'enemy')).toContain('block');
  expect(d.enemy.hp).toBe(60);
  expect(d.enemy.posture).toBeCloseTo(6);
});

test('막지 않은 적은 체력이 깎인다', () => {
  const d = createDuel(P, E);
  sim(d, 0.5, [{ kind: 'attack', at: 0.01 }]);
  expect(d.enemy.hp).toBe(52);
});

test('내 공격 준비 중에 맞으면 내 공격은 취소된다', () => {
  const { d } = enemySwing();
  const ev = sim(d, 1.0, [{ kind: 'attack', at: 0.5 }]);
  expect(kinds(ev, 'player')).toContain('hit');
  expect(d.enemy.hp).toBe(60);
  expect(d.player.pose).not.toBe('windup');
});
