import { expect, it } from 'vitest';
import { blockAnchor, sharedLink } from './links';

it('copies only the page path, leaving out save requests, queries and previous fragments', () => {
  const page = new URL('https://devstash.io/s/lesson01?save=1#install');
  expect(sharedLink(page)).toBe('https://devstash.io/s/lesson01');
});

it('links to the same item after a collection is reordered', () => {
  const page = new URL('https://devstash.io/sam/kit#b2');
  const blocks = ['first', 'second'];
  const before = sharedLink(page, blockAnchor(blocks[1]));
  expect(before).toBe('https://devstash.io/sam/kit#item-second');
  expect(sharedLink(page, blockAnchor(blocks.reverse()[0]))).toBe(before);
});
