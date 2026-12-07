import { expect, test } from 'vitest';
import { type Clock, advance, MAX_FRAME, releaseOnHide, SUBSTEP } from './loop';

const clock = (o: Partial<Clock> = {}): Clock => ({ t: 0, scale: 1, pausedUntil: 0, ...o });
const total = (steps: { dt: number }[]) => steps.reduce((s, x) => s + x.dt, 0);

test('큰 dt 는 0.1초로 자른다 (탭을 숨겼다 돌아와도 그사이 맞지 않게)', () => {
  const c = clock();
  const { steps } = advance(c, 5, [], 100);
  expect(total(steps)).toBeCloseTo(MAX_FRAME);
  expect(c.t).toBeCloseTo(MAX_FRAME);
});

test('조각은 1/120초', () => {
  const { steps } = advance(clock(), 1 / 30, [], 10);
  expect(steps.length).toBe(4);
  steps.forEach(s => expect(s.dt).toBeCloseTo(SUBSTEP));
});

test('누른 시각대로 조각에 들어간다 (30fps 한 프레임 안에서)', () => {
  const c = clock({ t: 5 });
  const { steps } = advance(c, 1 / 30, [{ kind: 'guardDown', real: 10 - 1 / 30 + 0.005 }, { kind: 'attack', real: 10 - 0.001 }], 10);
  expect(steps[0].inputs).toEqual([{ kind: 'guardDown', at: expect.closeTo(5.005) }]);
  expect(steps[3].inputs).toEqual([{ kind: 'attack', at: expect.closeTo(5 + 1 / 30 - 0.001) }]);
  expect(steps[1].inputs).toEqual([]);
});

test('프레임보다 앞서 누른 것은 프레임 시작에 넣는다', () => {
  const { steps } = advance(clock(), 1 / 60, [{ kind: 'dodge', real: 3 }], 10);
  expect(steps[0].inputs).toEqual([{ kind: 'dodge', at: 0 }]);
});

test('화면 멈춤 중에는 전투 시간이 안 가고, 누름은 멈춘 시각에 처리한다', () => {
  const c = clock({ t: 2, pausedUntil: 11 });
  const { steps } = advance(c, 1 / 60, [{ kind: 'guardDown', real: 10 - 0.005 }], 10);
  expect(total(steps)).toBe(0);
  expect(c.t).toBe(2);
  expect(steps.flatMap(s => s.inputs)).toEqual([{ kind: 'guardDown', at: 2 }]);
});

test('멈춤이 프레임 중간에 끝나면 그 뒤만 간다', () => {
  const c = clock({ pausedUntil: 10 - 0.01 });
  advance(c, 0.02, [], 10);
  expect(c.t).toBeCloseTo(0.01);
});

test('느린 화면 0.3 이면 전투 시간이 0.3배', () => {
  const c = clock({ scale: 0.3 });
  advance(c, 0.1, [], 10);
  expect(c.t).toBeCloseTo(0.03);
});

test('화면이 숨으면 쌓인 누름은 버리고 막기는 놓은 것으로 한다', () => {
  expect(releaseOnHide(2)).toEqual([{ kind: 'guardUp', real: 2 }]);
});
