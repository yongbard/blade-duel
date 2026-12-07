// 시간 관리: 화면 한 프레임(실제 시간)을 전투 시간 조각(1/120초)으로 바꾼다. 화면과 떨어져 있어 시험할 수 있다
// - 한 프레임은 0.1초까지만 (탭을 숨겼다 돌아와도 그사이 맞지 않게)
// - scale: 느린 화면, pausedUntil: 화면 멈춤이 끝나는 실제 시각(초)
// - 누름은 누른 실제 시각을 전투 시각으로 바꿔 그 조각에 넣는다 (30fps 로 떨어져도 판정이 같게)
import type { Input } from '../core/combat';

export const SUBSTEP = 1 / 120;
export const MAX_FRAME = 0.1;
export interface Clock { t: number; scale: number; pausedUntil: number }
export interface Pending { kind: Input['kind']; real: number }

export function advance(c: Clock, realDt: number, pending: Pending[], frameReal: number): { steps: { dt: number; inputs: Input[] }[] } {
  const start = frameReal - Math.min(realDt, MAX_FRAME);
  const live = Math.max(start, Math.min(frameReal, c.pausedUntil));   // 멈춤이 끝난 실제 시각 (이 프레임 안)
  const t0 = c.t, total = (frameReal - live) * c.scale;
  const inputs: Input[] = pending
    .map(p => ({ kind: p.kind, at: t0 + Math.max(0, p.real - live) * c.scale }))
    .sort((a, b) => a.at - b.at);
  const steps: { dt: number; inputs: Input[] }[] = [];
  if (total <= 0) {
    if (inputs.length) steps.push({ dt: 0, inputs: inputs.map(i => ({ ...i, at: t0 })) });
    return { steps };
  }
  const n = Math.max(1, Math.round(total / SUBSTEP));
  for (let i = 0; i < n; i++) {
    const a = t0 + (total * i) / n, b = t0 + (total * (i + 1)) / n;
    // 마지막 조각은 끝을 열어 둔다 (소수 오차로 빠지지 않게)
    steps.push({ dt: b - a, inputs: inputs.filter(x => (i === 0 ? x.at >= a : x.at > a) && (i === n - 1 || x.at <= b)) });
  }
  c.t = t0 + total;
  return { steps };
}

/** 화면이 숨으면(전화, 앱 전환) 쌓인 누름은 버리고 막기는 놓은 것으로 한다. 손을 뗀 신호(pointercancel, keyup)가 안 올 수 있어서 */
export function releaseOnHide(real: number): Pending[] {
  return [{ kind: 'guardUp', real }];
}
