// 트리에서 찍은 노드 → 플레이어 전투 값. 기본값(BASE_MODS)은 1단계 고정값과 같다
import { type Keystone, type Stat, TREE } from './tree';
import type { FighterDef } from './combat';

export interface PlayerMods {
  maxHp: number; maxPosture: number;            // 더하는 값
  damage: number; attackPosture: number;        // 배수
  parryWindow: number;                          // 초
  parryPosture: number; blockPosture: number;   // 배수
  dodgeIFrames: number; dodgeCooldown: number;  // 초
  regenRate: number;                            // 배수
  finisherHeal: number;                         // 일격 때 회복 (최대 체력 비율)
  keystones: Keystone[];
}

export const PARRY_CAP = 0.22;   // 연타 벌칙 간격(0.25) 보다 좁게
export const BASE_MODS: PlayerMods = {
  maxHp: 0, maxPosture: 0, damage: 1, attackPosture: 1, parryWindow: 0.15, parryPosture: 1, blockPosture: 1,
  dodgeIFrames: 0.25, dodgeCooldown: 0.6, regenRate: 1, finisherHeal: 0, keystones: [],
};

const byId = new Map(TREE.map(n => [n.id, n]));

export function modsFor(alloc: string[]): PlayerMods {
  const m: PlayerMods = { ...BASE_MODS, keystones: [] };
  for (const id of alloc) {
    const n = byId.get(id);
    if (!n) continue;
    for (const [k, v] of Object.entries(n.stats ?? {}) as [Stat, number][]) m[k] += v;
    if (n.keystone) m.keystones.push(n.keystone);
  }
  if (m.keystones.includes('unyielding')) { m.blockPosture *= 0.5; m.parryWindow -= 0.03; }
  if (m.keystones.includes('bloodPrice')) m.finisherHeal += 0.25;
  m.parryWindow = Math.min(PARRY_CAP, m.parryWindow);
  m.blockPosture = Math.max(0.2, m.blockPosture);
  m.dodgeCooldown = Math.max(0.3, m.dodgeCooldown);
  return m;
}

/** 플레이어 몸: 기본 체력·자세 100 에 트리 값을 더한다. 피의 값은 최대 체력 −20% */
export function playerDef(m: PlayerMods): FighterDef {
  const hp = 100 + m.maxHp;
  return { maxHp: Math.round(m.keystones.includes('bloodPrice') ? hp * 0.8 : hp), maxPosture: 100 + m.maxPosture, lives: 1 };
}
