// 한 판: 적을 차례로 상대하고, 10명마다 장군. 이길 때마다 체력 30% 회복
import { type EnemyDef, ENEMIES, NORMALS, PLAYER } from './enemies';
import { makeRng } from './rng';

export interface Run { streak: number; finishers: number; playerHp: number; maxHp: number; rng: () => number; last: EnemyDef['id'] | null }

export function startRun(seed: number, maxHp = PLAYER.maxHp): Run {
  return { streak: 0, finishers: 0, playerHp: maxHp, maxHp, rng: makeRng(seed), last: null };
}

export function nextEnemy(r: Run): { def: EnemyDef; speed: number; hpScale: number } {
  let def = ENEMIES.general;
  if ((r.streak + 1) % 10 !== 0) {
    const pool = NORMALS.filter(e => e.id !== r.last);   // 같은 적이 연달아 나오지 않게
    def = pool[Math.floor(r.rng() * pool.length)];
  }
  r.last = def.id;
  return { def, speed: Math.min(1.5, 1 + 0.04 * r.streak), hpScale: 1 + 0.05 * r.streak };
}

export function winFight(r: Run, hpLeft: number, finishers: number) {
  r.streak += 1;
  r.finishers += finishers;
  r.playerHp = Math.min(r.maxHp, hpLeft + r.maxHp * 0.3);
}

export function runResult(r: Run) {
  return { streak: r.streak, finishers: r.finishers, xp: r.streak * 10 + r.finishers * 2 };
}
