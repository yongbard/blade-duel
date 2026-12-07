// 적 AI: 쉬다가 패턴을 골라 연타를 틈 없이 잇고, 플레이어가 공격하면 확률로 막는다
import { type AttackDef, type Duel, type DuelEvent, setEnemyGuard, startEnemyAttack } from './combat';
import type { EnemyDef } from './enemies';
import { makeRng } from './rng';

export interface Brain {
  rng: () => number; nextAt: number; chain: AttackDef[]; idx: number;
  guardDecidedFor: number;   // 막을지 정한 플레이어 공격 (그 공격의 시작 시각)
  lastRecoverAt: number;     // 다음 연타를 이은 후딜 (그 후딜의 시작 시각)
}

const FIRST_ATTACK = 1.0;   // 결투 시작 뒤 첫 공격까지

export function createBrain(seed: number): Brain {
  return { rng: makeRng(seed), nextAt: FIRST_ATTACK, chain: [], idx: 0, guardDecidedFor: NaN, lastRecoverAt: NaN };
}

const scaled = (a: AttackDef, speed: number): AttackDef =>
  ({ ...a, windup: a.windup / speed, recover: a.recover / speed, feint: a.feint && a.feint / speed });

function gap(b: Brain, def: EnemyDef, speed: number) {
  const [lo, hi] = def.gap;
  return (lo + (hi - lo) * b.rng()) / speed;
}

function pick(b: Brain, def: EnemyDef): AttackDef[] {
  const total = def.patterns.reduce((s, p) => s + p.weight, 0);
  let r = b.rng() * total;
  for (const p of def.patterns) if ((r -= p.weight) < 0) return p.chain;
  return def.patterns[def.patterns.length - 1].chain;
}

/** step 전에 매번 부른다 */
export function think(b: Brain, d: Duel, def: EnemyDef, speed: number): DuelEvent[] {
  const e = d.enemy, p = d.player;
  if (e.pose === 'dead') return [];
  if (e.pose === 'broken') { b.chain = []; b.nextAt = d.t + gap(b, def, speed); return []; }

  // 플레이어가 새 공격을 시작하면 막을지 정한다 (자기 공격 준비 중이면 안 막는다)
  if (p.pose === 'windup' && p.poseAt !== b.guardDecidedFor) {
    b.guardDecidedFor = p.poseAt;
    setEnemyGuard(d, e.pose !== 'windup' && b.rng() < def.guardChance);
  }

  // 후딜에 들어가면 다음 연타를 바로 잇는다. perfect 피하기로 후딜이 길어졌으면(빈틈) 끊는다
  if (e.pose === 'recover' && e.poseAt !== b.lastRecoverAt && b.chain.length) {
    b.lastRecoverAt = e.poseAt;
    if (e.until - e.poseAt > e.attack!.recover + 1e-6) { b.chain = []; b.nextAt = e.until + gap(b, def, speed); return []; }
    if (b.idx < b.chain.length) return startEnemyAttack(d, scaled(b.chain[b.idx++], speed));
  }

  if (e.pose !== 'idle' && e.pose !== 'guard') return [];
  if (b.chain.length) { b.chain = []; b.nextAt = d.t + gap(b, def, speed); }   // 연타가 막 끝났다
  if (d.t < b.nextAt) return [];
  b.chain = pick(b, def); b.idx = 1;
  setEnemyGuard(d, false);
  return startEnemyAttack(d, scaled(b.chain[0], speed));
}
