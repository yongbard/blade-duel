// 동작마다 칼이 닿는 순간 (동작 길이에 대한 비율). 공격 동작은 이 순간이 전투 규칙의 hitAt 에 오도록 빠르기를 맞춘다
// 값은 2026-12-07 칼끝이 상대 쪽(+z)으로 가장 먼저 크게 뻗는 장면을 재서 정했다 (?anim= 확인 화면)
export const ANIM_HIT: Record<string, number> = {
  Sword_Attack: 0.3,
  Sword_Regular_A: 0.55,
  Sword_Regular_B: 0.475,
  Sword_Regular_C: 0.1,
  Sword_Heavy_Combo: 0.6,   // 여러 번 휘두르는 동작: 가장 크게 뻗는 마지막 베기
  Sword_Dash: 0.2,
};

/** 막기 자세로 멈출 장면 (Sword_Block 길이에 대한 비율) */
export const GUARD_HOLD = 0.35;

/** 무너진 자세: LayToIdle 의 칼을 짚고 무릎 꿇은 장면 (0.5 에서 들어가 0.65 에서 멈춤) */
export const BROKEN_FROM = 0.5, BROKEN_HOLD = 0.65;

/** 일격 연출 (실제 시간, 초): 숨 고르기 lead 뒤 느린 화면 slow 배로 Sword_Attack 을 FINISHER_TIME 에 휘두른다.
 *  칼이 닿는 순간(impact)에 맞춰 화면 멈춤·궤적·소리를 내고 적이 쓰러지기 시작한다 */
export const FINISH = { lead: 0.08, slow: 0.3, after: 0.6 };
export const finishImpact = (swing: number) => FINISH.lead + (swing * ANIM_HIT.Sword_Attack) / FINISH.slow;
