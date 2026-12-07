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

// ── 과제 3: 자세 무너짐·일격·목숨·자세 회복 ──

/** 적 자세를 거의 채운 뒤 튕겨내서 무너뜨린다 (t=0.6) */
function breakEnemy(def: FighterDef = E) {
  const d = createDuel(P, def);
  d.enemy.posture = def.maxPosture - 10; d.enemy.lastPostureGain = 0.5;   // 방금 쌓인 자세 (회복 전)
  startEnemyAttack(d, atk());
  const ev = sim(d, 0.65, [{ kind: 'guardDown', at: 0.5 }]);
  return { d, ev };
}

test('자세가 차면 적은 2초 휘청이고, 풀리면 자세가 절반', () => {
  const { d, ev } = breakEnemy();
  expect(kinds(ev, 'enemy')).toContain('broken');
  expect(d.enemy.pose).toBe('broken');
  sim(d, 2.55);
  expect(d.enemy.pose).toBe('broken');
  const ev2 = sim(d, 2.7);
  expect(kinds(ev2, 'enemy')).toContain('recovered');
  expect(d.enemy.posture).toBeCloseTo(30);
});

test('휘청 중 공격은 일격', () => {
  const { d } = breakEnemy();
  const ev = sim(d, 1.0, [{ kind: 'guardUp', at: 0.7 }, { kind: 'attack', at: 0.8 }]);
  expect(ev).toContainEqual({ kind: 'finisher', side: 'enemy', livesLeft: 0 });
  expect(kinds(ev, 'enemy')).toContain('dead');
  expect(d.enemy.pose).toBe('dead');
});

test('목숨 2 인 적은 첫 일격 뒤 체력·자세가 처음으로 돌아온다', () => {
  const boss: FighterDef = { maxHp: 160, maxPosture: 120, lives: 2 };
  const { d } = breakEnemy(boss);
  d.enemy.hp = 40;
  const ev = sim(d, 1.0, [{ kind: 'attack', at: 0.8 }]);
  expect(ev).toContainEqual({ kind: 'finisher', side: 'enemy', livesLeft: 1 });
  expect(kinds(ev, 'enemy')).not.toContain('dead');
  expect(d.enemy.hp).toBe(160);
  expect(d.enemy.posture).toBe(0);
  expect(d.enemy.pose).toBe('idle');
});

test('체력 0 으로 무너진 적은 시간이 지나도 휘청 그대로', () => {
  const d = createDuel(P, E);
  d.enemy.hp = 8;
  const ev = sim(d, 0.5, [{ kind: 'attack', at: 0.01 }]);
  expect(kinds(ev, 'enemy')).toContain('broken');
  sim(d, 6);
  expect(d.enemy.pose).toBe('broken');
});

test('내 자세가 차면 1초 동안 공격·막기를 못 한다', () => {
  const { d } = enemySwing();
  d.player.posture = 90; d.player.lastPostureGain = 0.5;
  const ev = sim(d, 0.65, [{ kind: 'guardDown', at: 0.1 }]);
  expect(kinds(ev, 'player')).toContain('broken');
  const ev2 = sim(d, 1.5, [{ kind: 'guardUp', at: 0.7 }, { kind: 'attack', at: 0.8 }, { kind: 'guardDown', at: 1.0 }]);
  expect(kinds(ev2, 'player')).not.toContain('swing');
  expect(d.player.pose).toBe('broken');
  const ev3 = sim(d, 1.7);
  expect(kinds(ev3, 'player')).toContain('recovered');
  expect(d.player.posture).toBeCloseTo(50);
});

test('자세는 마지막으로 오른 지 1초 뒤부터 준다', () => {
  const { d } = enemySwing();
  sim(d, 0.65, [{ kind: 'guardDown', at: 0.3 }]);   // 막기 → 내 자세 20, 시각 0.6
  sim(d, 1.55);
  expect(d.player.posture).toBeCloseTo(20);
  sim(d, 2.1);   // 1.6 부터 0.5초 × 25 × (0.3 + 0.7 × 1)
  expect(d.player.posture).toBeCloseTo(20 - 12.5);
});

test('체력이 절반이면 자세 회복이 0.65배', () => {
  const { d } = enemySwing();
  sim(d, 0.65, [{ kind: 'guardDown', at: 0.3 }]);
  d.player.hp = 50;
  sim(d, 2.1);
  expect(d.player.posture).toBeCloseTo(20 - 0.5 * 25 * 0.65);
});

test('플레이어 체력 0 → dead', () => {
  const { d } = enemySwing();
  d.player.hp = 5;
  const ev = sim(d, 0.7);
  expect(kinds(ev, 'player')).toContain('dead');
  expect(d.player.pose).toBe('dead');
});

test('perfect 피하기 뒤 0.6초는 빈틈: 적 후딜이 길어지고 막지 않는다', () => {
  const { d } = enemySwing();
  sim(d, 0.65, [{ kind: 'dodge', at: 0.5 }]);
  expect(d.enemy.until).toBeCloseTo(0.6 + 0.4 + 0.6);
  setEnemyGuard(d, true);
  sim(d, 1.2, [{ kind: 'attack', at: 0.95 }]);
  expect(d.enemy.hp).toBe(52);
});

test('이미 무너진 적이 연타로 체력 0 이 되면 시간이 지나도 일어나지 않는다', () => {
  const d = createDuel(P, E);
  d.enemy.posture = 57; d.enemy.lastPostureGain = 0; d.enemy.hp = 16;
  // 첫 베기(0.19)에 자세가 차서 무너지고, 미리 눌러 둔 둘째 베기가 무너진 적의 체력을 0 으로
  sim(d, 1.0, [{ kind: 'attack', at: 0.01 }, { kind: 'attack', at: 0.1 }]);
  expect(d.enemy.hp).toBe(0);
  const ev = sim(d, 4.0);
  expect(kinds(ev, 'enemy')).not.toContain('recovered');
  expect(d.enemy.pose).toBe('broken');
});

// ── 2단계: 트리 효과 ──
import { BASE_MODS, type PlayerMods } from './mods';
const mods = (o: Partial<PlayerMods>): PlayerMods => ({ ...BASE_MODS, ...o });
function swingWith(m: PlayerMods, o: Partial<AttackDef> = {}) {
  const d = createDuel(P, E, m);
  startEnemyAttack(d, atk(o));
  return d;
}

test('튕겨내기 창 0.20 이면 0.19초 전 누름도 튕겨내기', () => {
  const d = swingWith(mods({ parryWindow: 0.2 }));
  expect(kinds(sim(d, 0.7, [{ kind: 'guardDown', at: 0.41 }]))).toContain('parry');
});

test('튕겨내기 창은 전투에서도 0.22 로 자른다', () => {
  const d = swingWith(mods({ parryWindow: 0.5 }));
  expect(kinds(sim(d, 0.7, [{ kind: 'guardDown', at: 0.36 }]))).not.toContain('parry');
});

test('피하기 무적 0.35 면 0.33초 전 피하기도 성공', () => {
  const d = swingWith(mods({ dodgeIFrames: 0.35 }));
  expect(kinds(sim(d, 0.7, [{ kind: 'dodge', at: 0.27 }]))).toContain('evade');
});

test('되받기: 튕겨낸 뒤 1초 안 첫 공격은 적 자세를 3배로', () => {
  const d = swingWith(mods({ keystones: ['riposte'] }));
  sim(d, 0.65, [{ kind: 'guardDown', at: 0.5 }, { kind: 'guardUp', at: 0.55 }]);
  expect(d.enemy.posture).toBeCloseTo(20);
  d.enemy.pose = 'idle'; d.enemy.until = Infinity;   // 적이 쉬는 자세에서 막게
  setEnemyGuard(d, true);
  sim(d, 1.0, [{ kind: 'attack', at: 0.7 }]);
  expect(d.enemy.posture).toBeCloseTo(20 + 6 * 3);
});

test('흐르는 칼: 세 번째 연속 튕겨내기는 자세 피해 1.4배, 맞으면 처음으로', () => {
  const d = createDuel(P, { ...E, maxPosture: 1000 }, mods({ keystones: ['flow'] }));
  const gains: number[] = [];
  for (let i = 0; i < 3; i++) {
    const before = d.enemy.posture, t0 = d.t;
    d.enemy.pose = 'idle'; d.enemy.until = Infinity;
    startEnemyAttack(d, atk());
    sim(d, t0 + 0.65, [{ kind: 'guardDown', at: t0 + 0.5 }, { kind: 'guardUp', at: t0 + 0.55 }]);
    gains.push(d.enemy.posture - before);
  }
  expect(gains.map(g => +g.toFixed(2))).toEqual([20, 24, 28]);
  const t0 = d.t;
  d.enemy.pose = 'idle'; d.enemy.until = Infinity;
  startEnemyAttack(d, atk());
  sim(d, t0 + 0.65);   // 맞음
  d.enemy.pose = 'idle'; d.enemy.until = Infinity;
  const before = d.enemy.posture, t1 = d.t;
  d.enemy.lastPostureGain = t1;   // 재는 동안 자세 회복이 끼지 않게
  startEnemyAttack(d, atk());
  sim(d, t1 + 0.65, [{ kind: 'guardDown', at: t1 + 0.5 }]);
  expect(d.enemy.posture - before).toBeCloseTo(20, 0);
});

test('막기 자세 배수 0.5 면 그냥 막기로 오르는 내 자세가 절반', () => {
  const d = swingWith(mods({ blockPosture: 0.5 }));
  sim(d, 0.7, [{ kind: 'guardDown', at: 0.3 }]);
  expect(d.player.posture).toBeCloseTo(10);
});

test('일격 회복 0.25 면 일격 때 최대 체력 25% 회복', () => {
  const d = createDuel(P, E, mods({ finisherHeal: 0.25 }));
  d.player.hp = 50;
  d.enemy.posture = 59; d.enemy.lastPostureGain = 0;
  startEnemyAttack(d, atk());
  sim(d, 0.65, [{ kind: 'guardDown', at: 0.5 }]);
  sim(d, 0.9, [{ kind: 'attack', at: 0.8 }]);
  expect(d.player.hp).toBe(75);
});

test('공격 피해·자세 배수', () => {
  const d = createDuel(P, E, mods({ damage: 1.5, attackPosture: 2 }));
  sim(d, 0.5, [{ kind: 'attack', at: 0.01 }]);
  expect(d.enemy.hp).toBe(60 - 12);
  expect(d.enemy.posture).toBeCloseTo(6 * 2 * 0.5);
});

test('공격 피해 +6% 노드 하나도 실제로 피해를 늘린다 (반올림에 묻히지 않게)', () => {
  const d = createDuel(P, E, mods({ damage: 1.06 }));
  sim(d, 0.5, [{ kind: 'attack', at: 0.01 }]);
  expect(d.enemy.hp).toBeCloseTo(60 - 8 * 1.06);
});

test('되받기: 일격이 튕겨낸 보너스를 써 버려 보스 다음 목숨으로 넘어가지 않는다', () => {
  const boss: FighterDef = { maxHp: 160, maxPosture: 60, lives: 2 };
  const d = createDuel(P, boss, mods({ keystones: ['riposte'] }));
  d.enemy.posture = 50; d.enemy.lastPostureGain = 0.5;
  startEnemyAttack(d, atk());
  sim(d, 0.65, [{ kind: 'guardDown', at: 0.5 }, { kind: 'guardUp', at: 0.55 }]);
  expect(d.enemy.pose).toBe('broken');
  sim(d, 0.75, [{ kind: 'attack', at: 0.7 }]);   // 일격 → 둘째 목숨
  expect(d.riposte).toBe(false);
});
