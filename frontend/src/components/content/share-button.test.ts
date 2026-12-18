import { describe, expect, it } from 'vitest';

import { itemLink } from './share-button.js';

/** R280 — «مشاركة»: the address that shows one item on its page. */
describe('itemLink', () => {
  it('names the Surah and the item', () => {
    expect(itemLink('abc', 5)).toBe('/resources?surah=5&item=abc');
  });
  it('names the item alone when it is about no Surah', () => {
    expect(itemLink('abc', null)).toBe('/resources?item=abc');
  });
});
