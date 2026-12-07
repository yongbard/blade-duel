// 적 정의. 숫자는 시작값이고 손맛을 보며 고친다 (windup = 예고부터 닿기까지, 초)
import type { AttackDef, FighterDef } from './combat';

export interface EnemyDef extends FighterDef {
  id: 'bandit' | 'swordswoman' | 'blackguard' | 'general'; name: string; model: string; weapon: 'long' | 'great';
  guardChance: number; gap: [number, number];
  patterns: { weight: number; chain: AttackDef[] }[];
  boss: boolean;
}

const hit = (anim: string, windup: number, damage: number, posture: number, o: Partial<AttackDef> = {}): AttackDef =>
  ({ anim, windup, recover: 0.4, damage, posture, danger: false, ...o });

export const PLAYER: FighterDef = { maxHp: 100, maxPosture: 100, lives: 1 };

export const ENEMIES: Record<EnemyDef['id'], EnemyDef> = {
  bandit: {
    id: 'bandit', name: '산적', model: 'bandit', weapon: 'great', maxHp: 60, maxPosture: 60, lives: 1,
    guardChance: 0.2, gap: [0.9, 1.6], boss: false,
    patterns: [
      { weight: 2, chain: [hit('Sword_Attack', 0.75, 18, 20, { recover: 0.5 })] },
      { weight: 2, chain: [hit('Sword_Regular_A', 0.6, 12, 15), hit('Sword_Regular_B', 0.45, 12, 15)] },
      { weight: 1, chain: [hit('Sword_Heavy_Combo', 0.9, 22, 25, { danger: true, recover: 0.6 })] },
    ],
  },
  swordswoman: {
    id: 'swordswoman', name: '여검사', model: 'swordswoman', weapon: 'long', maxHp: 50, maxPosture: 55, lives: 1,
    guardChance: 0.4, gap: [0.6, 1.1], boss: false,
    patterns: [
      { weight: 3, chain: [hit('Sword_Regular_A', 0.45, 8, 12, { recover: 0.3 }), hit('Sword_Regular_B', 0.3, 8, 12, { recover: 0.3 }), hit('Sword_Regular_C', 0.3, 8, 12)] },
      { weight: 1, chain: [hit('Sword_Dash', 0.55, 15, 20, { danger: true })] },
      { weight: 2, chain: [hit('Sword_Regular_A', 0.45, 8, 12, { recover: 0.3 }), hit('Sword_Regular_B', 0.3, 8, 12, { recover: 0.3 }), hit('Sword_Attack', 0.4, 12, 18, { feint: 0.35 })] },
    ],
  },
  blackguard: {
    id: 'blackguard', name: '검은 무사', model: 'blackguard', weapon: 'long', maxHp: 80, maxPosture: 80, lives: 1,
    guardChance: 0.5, gap: [0.8, 1.4], boss: false,
    patterns: [
      { weight: 2, chain: [hit('Sword_Attack', 0.7, 20, 28, { feint: 0.4, recover: 0.5 })] },
      { weight: 2, chain: [hit('Sword_Regular_A', 0.5, 10, 14, { recover: 0.3 }), hit('Sword_Regular_B', 0.35, 10, 14, { recover: 0.3 }), hit('Sword_Regular_C', 0.35, 10, 14, { recover: 0.3 }), hit('Sword_Attack', 0.5, 14, 20)] },
      { weight: 1, chain: [hit('Sword_Dash', 0.8, 25, 30, { danger: true, recover: 0.6 })] },
    ],
  },
  general: {
    id: 'general', name: '장군', model: 'general', weapon: 'great', maxHp: 160, maxPosture: 120, lives: 2,
    guardChance: 0.45, gap: [0.7, 1.3], boss: true,
    patterns: [
      { weight: 2, chain: [hit('Sword_Attack', 0.7, 24, 30, { feint: 0.4, recover: 0.5 })] },
      { weight: 2, chain: [hit('Sword_Regular_A', 0.5, 14, 18, { recover: 0.3 }), hit('Sword_Regular_B', 0.35, 14, 18, { recover: 0.3 }), hit('Sword_Regular_C', 0.35, 14, 18)] },
      { weight: 1, chain: [hit('Sword_Heavy_Combo', 0.9, 30, 35, { danger: true, recover: 0.6 })] },
      { weight: 1, chain: [hit('Sword_Regular_A', 0.6, 14, 18, { recover: 0.3 }), hit('Sword_Dash', 0.5, 28, 32, { danger: true, recover: 0.6 })] },
    ],
  },
};

export const NORMALS: EnemyDef[] = [ENEMIES.bandit, ENEMIES.swordswoman, ENEMIES.blackguard];
