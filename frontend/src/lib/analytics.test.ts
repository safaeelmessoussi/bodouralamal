import { describe, expect, it } from 'vitest';

import SOURCE from './analytics.ts?raw';
import { componentKey, pathTemplate } from './analytics.js';

/** A stand-in element: what `componentKey` reads, and nothing else. */
function fake(
  tag: string,
  attrs: Record<string, string> = {},
  opts: { text?: string; inRow?: boolean; classes?: string[]; labelText?: string; type?: string } = {},
): Element {
  return {
    tagName: tag.toUpperCase(),
    getAttribute: (name: string) => attrs[name] ?? null,
    closest: (selector: string) => (opts.inRow && selector.includes('tbody') ? ({} as Element) : null),
    classList: { contains: (c: string) => (opts.classes ?? []).includes(c) },
    innerText: opts.text ?? '',
    textContent: opts.text ?? '',
    type: opts.type,
    labels: opts.labelText ? [{ textContent: opts.labelText }] : [],
  } as unknown as Element;
}

describe('R278 — a page is reported by its template', () => {
  it('ids and numbers never leave the browser', () => {
    expect(pathTemplate('/admin/schedules/5db114f1-4404-4bd5-be67-03ee55bf0558/sessions')).toBe('/admin/schedules/:id/sessions');
    expect(pathTemplate('/resources/surah/20')).toBe('/resources/surah/:n');
    expect(pathTemplate('/')).toBe('/');
    expect(pathTemplate('/admin/')).toBe('/admin');
  });
});

describe('R278 — a component is named by its kind and its label, never by a person', () => {
  it('buttons, links, tabs and fields', () => {
    expect(componentKey(fake('button', {}, { text: 'حفظ' }))).toBe('button:حفظ');
    expect(componentKey(fake('a', { href: '/calendar' }, { text: 'الجدول الزمني' }))).toBe('link:الجدول الزمني');
    expect(componentKey(fake('button', { role: 'tab' }, { text: 'الأسبوع' }))).toBe('tab:الأسبوع');
    expect(componentKey(fake('button', { 'aria-label': 'إغلاق' }, { text: '×' }))).toBe('button:إغلاق');
    expect(componentKey(fake('select', {}, { labelText: 'المستوى' }))).toBe('select:المستوى');
    expect(componentKey(fake('input', { placeholder: 'بحث' }, { type: 'search' }))).toBe('search:بحث');
    expect(componentKey(fake('input', {}, { type: 'checkbox', labelText: 'ما لم يُضغط عليه' }))).toBe('checkbox:ما لم يُضغط عليه');
  });

  it('numbers become #, so «14 نونبر» and «15 نونبر» are one component', () => {
    expect(componentKey(fake('button', {}, { text: '14 نونبر' }))).toBe('button:# نونبر');
    expect(componentKey(fake('button', {}, { text: '\u0661\u0664 نونبر' }))).toBe('button:# نونبر');
  });

  it('inside a table row a link is «a row link» — its text may be a name; row actions keep theirs', () => {
    expect(componentKey(fake('a', { href: '/x' }, { text: 'فاطمة الزهراء', inRow: true }))).toBe('link:(صف)');
    expect(componentKey(fake('button', {}, { text: 'تعديل', inRow: true, classes: ['row-action'] }))).toBe('button:تعديل');
  });

  it('a dropdown is one component whatever is chosen in it', () => {
    expect(componentKey(fake('button', { 'aria-haspopup': 'listbox' }, { text: 'المادة: تفسير القرآن' }))).toBe('button:المادة');
    expect(componentKey(fake('button', { 'aria-haspopup': 'listbox' }, { text: 'الفرع: الكل' }))).toBe('button:الفرع');
  });

  it('an explicit name wins', () => {
    expect(componentKey(fake('button', { 'data-analytics': 'install' }, { text: '⬇' }))).toBe('install');
  });
});

describe('R278 — the statistics never get in the way', () => {
  it('sends with keepalive, swallows every failure, and keeps no cookie', () => {
    expect(SOURCE).toContain('keepalive: true');
    expect(SOURCE).toContain('.catch(() => undefined)');
    expect(SOURCE).not.toMatch(/document\.cookie/);
    // The one exception: «this device is not counted», which must outlive the tab.
    expect(SOURCE.match(/localStorage\.(getItem|setItem|removeItem)\(([A-Z_]+)/g)).toEqual([
      'localStorage.getItem(EXCLUDED_KEY',
      'localStorage.setItem(EXCLUDED_KEY',
      'localStorage.removeItem(EXCLUDED_KEY',
    ]);
  });

  it('an excluded device sends nothing', () => {
    expect(SOURCE).toContain('if (!started || excludedNow) return;');
    expect(SOURCE).toContain('if (!started || excludedNow ||');
  });

  it('reads where the visit arrived from when the page loads, before a page can rewrite its address', () => {
    const start = SOURCE.slice(SOURCE.indexOf('export function startAnalytics'));
    expect(start.indexOf("get('src')")).toBeGreaterThan(-1);
    expect(start.indexOf("get('src')")).toBeLessThan(start.indexOf('view();'));
  });
});
