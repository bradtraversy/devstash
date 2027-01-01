import { expect, it } from 'vitest';
import { setCollapsed } from './disclosure';

it('opening a linked item after collapse all keeps the others closed', () => {
  const all = new Set(['one', 'two']);
  const next = setCollapsed(all, 'two', false);
  expect([...next]).toEqual(['one']);
  expect(setCollapsed(next, 'two', false)).toBe(next);
  expect(setCollapsed(next, 'two', true)).toEqual(all);
  expect([...all]).toEqual(['one', 'two']);
});
