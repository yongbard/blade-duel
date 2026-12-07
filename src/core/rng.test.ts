import { expect, test } from 'vitest';
import { makeRng } from './rng';

test('같은 시드는 같은 수열', () => {
  const a = makeRng(7), b = makeRng(7);
  expect([a(), a(), a()]).toEqual([b(), b(), b()]);
});

test('0 이상 1 미만', () => {
  const r = makeRng(1);
  for (let i = 0; i < 1000; i++) {
    const v = r();
    expect(v).toBeGreaterThanOrEqual(0);
    expect(v).toBeLessThan(1);
  }
});
