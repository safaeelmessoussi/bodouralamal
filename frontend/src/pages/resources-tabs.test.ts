import { describe, expect, it } from 'vitest';

import SOURCE from './resources.tsx?raw';

/**
 * The Owner, 2026-12-17: «تفسير» → a Surah → «محتوى عام» read
 * `/resources?surah=19&view=categories` — the previous tab's selection rode
 * along into a page that is not about it. A tab switch now builds its address
 * from the path alone, then names only its own view.
 */
describe('a library tab starts from a clean address', () => {
  it('drops the previous tab’s parameters and keeps only `view`', () => {
    const tabs = SOURCE.slice(SOURCE.indexOf('function ModeTabs'), SOURCE.indexOf('function ModeTabs') + 2500);
    expect(tabs).toContain('new URL(window.location.pathname, window.location.origin)');
    expect(tabs).not.toContain('new URL(window.location.href)');
  });
});
