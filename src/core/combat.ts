// 결투 규칙: 판정·자세·일격. 화면과 떨어진 순수 함수, 시간은 전투 시계(초)
import { BASE_MODS, PARRY_CAP, type PlayerMods } from './mods';
export type Side = 'player' | 'enemy';
export type Pose = 'idle' | 'windup' | 'recover' | 'guard' | 'dodge' | 'hitstun' | 'broken' | 'dead';
export interface AttackDef { anim: string; windup: number; recover: number; damage: number; posture: number; danger: boolean; feint?: number }
export interface FighterDef { maxHp: number; maxPosture: number; lives: number }
export interface Fighter {
  def: FighterDef; hp: number; posture: number; lives: number;
  pose: Pose; poseAt: number;            // 지금 자세가 시작된 전투 시각
  until: number;                         // 지금 자세가 끝나는 시각 (끝이 없으면 Infinity)
  attack: AttackDef | null; hitAt: number; // 진행 중인 공격과 닿는 시각
  guardHeld: boolean; guardPressAt: number; parryOk: boolean;
  lastPostureGain: number; dodgeReadyAt: number; combo: number; queued: boolean;
}
export interface Duel {
  t: number; player: Fighter; enemy: Fighter;
  mods: PlayerMods;                                       // 트리에서 온 플레이어 값
  parryAt: number; riposte: boolean; flow: number;        // 되받기(튕겨낸 시각·아직 안 씀), 흐르는 칼(이은 튕겨내기 수)
}
export type DuelEvent =
  | { kind: 'telegraph'; side: Side; attack: AttackDef; hitAt: number }
  | { kind: 'swing'; side: Side; attack: AttackDef; combo: number }
  | { kind: 'parry'; side: Side }                 // side = 튕겨낸 쪽
  | { kind: 'block'; side: Side }
  | { kind: 'hit'; side: Side; damage: number }   // side = 맞은 쪽
  | { kind: 'evade'; side: Side; perfect: boolean }
  | { kind: 'broken'; side: Side }
  | { kind: 'recovered'; side: Side }
  | { kind: 'finisher'; side: Side; livesLeft: number } // side = 당한 쪽
  | { kind: 'dead'; side: Side };
export interface Input { kind: 'attack' | 'guardDown' | 'guardUp' | 'dodge'; at: number } // at = 전투 시각

const playerAttack = (anim: string): AttackDef => ({ anim, windup: 0.18, recover: 0.25, damage: 8, posture: 6, danger: false });
export const RULES = {
  parryWindow: 0.15, spamGap: 0.25, dodgeTime: 0.4, dodgeIFrames: 0.25, dodgeCooldown: 0.6, perfectDodge: 0.12,
  hitstun: 0.3, brokenEnemy: 2.0, brokenPlayer: 1.0, regenDelay: 1.0, regenRate: 25,
  parryToAttacker: 1.0, parryToDefender: 0.25, blockToDefender: 1.0, hitToDefender: 0.5,
  playerAttacks: [playerAttack('Sword_Regular_A'), playerAttack('Sword_Regular_B'), playerAttack('Sword_Regular_C')],
} as const;

const EPS = 1e-9;
export const FINISHER_TIME = 0.6;   // 일격 동작 동안 플레이어는 다른 것을 못 한다
const OPENING = 0.6;         // perfect 피하기 뒤 적의 빈틈

function fighter(def: FighterDef): Fighter {
  return {
    def, hp: def.maxHp, posture: 0, lives: def.lives, pose: 'idle', poseAt: 0, until: Infinity,
    attack: null, hitAt: Infinity, guardHeld: false, guardPressAt: -Infinity, parryOk: false,
    lastPostureGain: -Infinity, dodgeReadyAt: 0, combo: 0, queued: false,
  };
}

export function createDuel(player: FighterDef, enemy: FighterDef, mods: PlayerMods = BASE_MODS): Duel {
  return { t: 0, player: fighter(player), enemy: fighter(enemy), mods, parryAt: -Infinity, riposte: false, flow: 0 };
}

const RIPOSTE_TIME = 1.0, RIPOSTE_MUL = 3, FLOW_STEP = 0.2, FLOW_MAX = 5;

function setPose(f: Fighter, pose: Pose, t: number, until = Infinity) {
  f.pose = pose; f.poseAt = t; f.until = until;
}

/** 공격·피하기·휘청이 끝나 쉬는 자세로: 막기를 누르고 있으면 막기 */
function rest(f: Fighter, t: number) {
  f.attack = null; f.hitAt = Infinity; f.combo = 0; f.queued = false;
  setPose(f, f.guardHeld ? 'guard' : 'idle', t);
}

function gainPosture(f: Fighter, amount: number, t: number) {
  f.posture = Math.min(f.def.maxPosture, f.posture + amount);
  f.lastPostureGain = t;
}

/** 자세가 차거나(적은 체력 0 도) 무너진다. 체력 0 으로 무너진 적은 시간이 지나도 안 풀린다 */
function checkBreak(d: Duel, side: Side, ev: DuelEvent[]) {
  const f = d[side], t = d.t;
  if (f.pose === 'broken' || f.pose === 'dead') return;
  if (side === 'player' && f.hp <= 0) {
    f.attack = null; f.hitAt = Infinity;
    setPose(f, 'dead', t);
    ev.push({ kind: 'dead', side });
    return;
  }
  const byHp = side === 'enemy' && f.hp <= 0;
  if (!byHp && f.posture < f.def.maxPosture) return;
  f.attack = null; f.hitAt = Infinity; f.combo = 0; f.queued = false;
  setPose(f, 'broken', t, byHp ? Infinity : t + (side === 'enemy' ? RULES.brokenEnemy : RULES.brokenPlayer));
  ev.push({ kind: 'broken', side });
}

/** 자세 회복: 마지막으로 오른 지 regenDelay 뒤부터, 체력이 적을수록 천천히 */
function regen(f: Fighter, from: number, to: number, mul = 1) {
  if (f.pose === 'broken' || f.pose === 'dead' || f.posture <= 0) return;
  const start = Math.max(from, f.lastPostureGain + RULES.regenDelay);
  if (to <= start) return;
  const rate = RULES.regenRate * mul * (0.3 + 0.7 * f.hp / f.def.maxHp);
  f.posture = Math.max(0, f.posture - rate * (to - start));
}

function advance(d: Duel, to: number) {
  if (to <= d.t) return;
  regen(d.player, d.t, to, d.mods.regenRate);
  regen(d.enemy, d.t, to);
  d.t = to;
}

/** 무너진 적에게 공격: 바로 일격. 목숨이 남으면 체력·자세를 처음으로 */
function finisher(d: Duel, ev: DuelEvent[]) {
  const e = d.enemy, p = d.player, t = d.t;
  e.lives -= 1;
  ev.push({ kind: 'finisher', side: 'enemy', livesLeft: e.lives });
  p.attack = null; p.hitAt = Infinity; p.combo = 0; p.queued = false;
  d.riposte = false;   // 일격도 튕겨낸 뒤 첫 공격이다
  setPose(p, 'recover', t, t + FINISHER_TIME);
  p.hp = Math.min(p.def.maxHp, p.hp + p.def.maxHp * d.mods.finisherHeal);
  if (e.lives <= 0) {
    setPose(e, 'dead', t);
    ev.push({ kind: 'dead', side: 'enemy' });
    return;
  }
  e.hp = e.def.maxHp; e.posture = 0; e.lastPostureGain = t;
  rest(e, t);
}

function startAttack(f: Fighter, a: AttackDef, t: number, windup = a.windup + (a.feint ?? 0)) {
  f.attack = a; f.hitAt = t + windup;
  setPose(f, 'windup', t, f.hitAt);
}

function startPlayerAttack(d: Duel, combo: number, ev: DuelEvent[]) {
  const p = d.player, a = RULES.playerAttacks[combo - 1];
  p.combo = combo; p.queued = false;
  startAttack(p, a, d.t);
  ev.push({ kind: 'swing', side: 'player', attack: a, combo });
}

export function startEnemyAttack(d: Duel, a: AttackDef): DuelEvent[] {
  startAttack(d.enemy, a, d.t);
  return [{ kind: 'telegraph', side: 'enemy', attack: a, hitAt: d.enemy.hitAt }];
}

export function setEnemyGuard(d: Duel, on: boolean) {
  const e = d.enemy;
  e.guardHeld = on;
  if (on && e.pose === 'idle') setPose(e, 'guard', d.t);
  if (!on && e.pose === 'guard') setPose(e, 'idle', d.t);
}

const canAct = (f: Fighter) => f.pose === 'idle' || f.pose === 'guard' || f.pose === 'recover';

function onInput(d: Duel, i: Input, ev: DuelEvent[]) {
  const p = d.player, t = d.t;
  switch (i.kind) {
    case 'guardDown':
      p.guardHeld = true;   // 손가락은 누르고 있다. 받을 수 없는 자세면 튕겨내기 기록만 안 한다
      if (!canAct(p)) return;
      p.parryOk = t - p.guardPressAt >= RULES.spamGap - EPS;
      p.guardPressAt = t;
      if (p.pose !== 'guard') rest(p, t);   // 공격 후딜은 막기로 끊는다
      return;
    case 'guardUp':
      p.guardHeld = false;
      if (p.pose === 'guard') setPose(p, 'idle', t);
      return;
    case 'attack':
      if (d.enemy.pose === 'broken' && (canAct(p) || p.pose === 'windup')) { finisher(d, ev); return; }
      if (p.pose === 'idle' || p.pose === 'guard') startPlayerAttack(d, 1, ev);
      else if ((p.pose === 'windup' || p.pose === 'recover') && p.combo < RULES.playerAttacks.length) p.queued = true;
      return;
    case 'dodge':
      if (!canAct(p) || t < p.dodgeReadyAt - EPS) return;
      p.attack = null; p.hitAt = Infinity; p.combo = 0; p.queued = false;
      setPose(p, 'dodge', t, t + RULES.dodgeTime);
      p.dodgeReadyAt = t + d.mods.dodgeCooldown;
      return;
  }
}

/** 적 공격이 플레이어에게 닿는 순간 */
function enemyHits(d: Duel, a: AttackDef, ev: DuelEvent[]) {
  const p = d.player, e = d.enemy, t = d.t;
  if (p.pose === 'dodge' && t - p.poseAt <= d.mods.dodgeIFrames + EPS) {
    const perfect = t - p.poseAt <= RULES.perfectDodge + EPS;
    if (perfect) e.until += OPENING;
    ev.push({ kind: 'evade', side: 'player', perfect });
    return;
  }
  const guarding = canAct(p);
  if (!a.danger && guarding && p.parryOk && p.guardPressAt >= t - Math.min(PARRY_CAP, d.mods.parryWindow) - EPS) {
    const flow = d.mods.keystones.includes('flow') ? 1 + FLOW_STEP * d.flow : 1;
    gainPosture(e, a.posture * RULES.parryToAttacker * d.mods.parryPosture * flow, t);
    d.flow = Math.min(FLOW_MAX, d.flow + 1);
    d.parryAt = t; d.riposte = d.mods.keystones.includes('riposte');
    gainPosture(p, a.posture * RULES.parryToDefender, t);
    ev.push({ kind: 'parry', side: 'player' });
    return;
  }
  if (!a.danger && p.pose === 'guard') {
    gainPosture(p, a.posture * RULES.blockToDefender * d.mods.blockPosture, t);
    ev.push({ kind: 'block', side: 'player' });
    return;
  }
  p.hp = Math.max(0, p.hp - a.damage);
  gainPosture(p, a.posture * RULES.hitToDefender, t);
  d.flow = 0;
  ev.push({ kind: 'hit', side: 'player', damage: a.damage });
  p.attack = null; p.hitAt = Infinity; p.combo = 0; p.queued = false;
  d.riposte = false;   // 일격도 튕겨낸 뒤 첫 공격이다
  setPose(p, 'hitstun', t, t + RULES.hitstun);
}

/** 플레이어 공격이 적에게 닿는 순간 */
function playerHits(d: Duel, a: AttackDef, ev: DuelEvent[]) {
  const e = d.enemy, t = d.t;
  let posture = a.posture * d.mods.attackPosture;
  if (d.riposte && t - d.parryAt <= RIPOSTE_TIME + EPS) posture *= RIPOSTE_MUL;   // 되받기: 튕겨낸 뒤 첫 공격
  d.riposte = false;
  if (e.guardHeld && (e.pose === 'idle' || e.pose === 'guard')) {
    gainPosture(e, posture * RULES.blockToDefender, t);
    ev.push({ kind: 'block', side: 'enemy' });
    return;
  }
  const damage = a.damage * d.mods.damage;   // 반올림하지 않는다: 작은 +% 노드도 효과가 있게
  e.hp = Math.max(0, e.hp - damage);
  gainPosture(e, posture * RULES.hitToDefender, t);
  ev.push({ kind: 'hit', side: 'enemy', damage });
}

/** 자세가 끝나는 시각에 할 일 */
function onTimer(d: Duel, side: Side, ev: DuelEvent[]) {
  const f = d[side], t = d.t;
  switch (f.pose) {
    case 'windup': {
      const a = f.attack!;
      setPose(f, 'recover', t, t + a.recover);
      if (side === 'enemy') enemyHits(d, a, ev); else playerHits(d, a, ev);
      checkBreak(d, 'enemy', ev);
      checkBreak(d, 'player', ev);
      return;
    }
    case 'recover':
      if (side === 'player' && f.queued) startPlayerAttack(d, f.combo + 1, ev);
      else rest(f, t);
      return;
    case 'broken':
      if (side === 'enemy' && f.hp <= 0) { f.until = Infinity; return; }   // 무너진 뒤 체력 0 이 됐으면 일격을 기다린다
      f.posture = f.def.maxPosture * 0.5; f.lastPostureGain = t;
      ev.push({ kind: 'recovered', side });
      rest(f, t);
      return;
    default:
      rest(f, t);
  }
}

export function step(d: Duel, dt: number, inputs: Input[]): DuelEvent[] {
  const end = d.t + dt, ev: DuelEvent[] = [];
  const queue = [...inputs].sort((a, b) => a.at - b.at);
  let qi = 0;
  for (;;) {
    const tIn = qi < queue.length ? Math.max(queue[qi].at, d.t) : Infinity;
    const tE = d.enemy.until, tP = d.player.until;
    const next = Math.min(tIn, tE, tP);
    if (next > end + EPS) break;
    advance(d, next);
    // 같은 시각이면 누름을 먼저 (닿는 순간에 누른 것도 튕겨내기)
    if (tIn <= Math.min(tE, tP)) onInput(d, queue[qi++], ev);
    else if (tE <= tP) onTimer(d, 'enemy', ev);
    else onTimer(d, 'player', ev);
  }
  advance(d, end);
  d.t = end;
  return ev;
}
