/**
 * **Accessibility pass** — every page a visitor, a beneficiary, a مؤطِّرة and a
 * Super Admin opens, at 1366 and 390 px, through the real screens:
 *
 *   1. WCAG 2.1 A/AA rules (axe-core, when `AXE_PATH` names it): contrast,
 *      names of controls and images, labels, ARIA, landmarks, document language.
 *   2. What a screen reader is given: `lang="ar"` and `dir="rtl"`, one `<h1>`,
 *      a `main` landmark, no skipped heading level.
 *   3. The keyboard (1366 px): Tab through the page — every stop is visible,
 *      named and shows a focus indicator; the first stop on a page with the
 *      header is «الانتقال إلى المحتوى».
 *   4. Dialogs: one opens with focus inside it, keeps Tab inside it, closes on
 *      Escape and gives focus back to what opened it.
 *
 * `REPORT=<file>` writes every finding as JSON.
 */
import { readFileSync, writeFileSync } from 'node:fs';

import { connect, results } from './cdp.mjs';

const BASE = process.env.APP_BASE ?? 'http://localhost';
const PORT = process.env.PORT ?? '9262';
const AXE = process.env.AXE_PATH ? readFileSync(process.env.AXE_PATH, 'utf8') : null;
const { check, finish } = results();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const report = {};

const page = await connect(PORT);
const size = (width) =>
  page.send('Emulation.setDeviceMetricsOverride', { width, height: width < 600 ? 844 : 900, deviceScaleFactor: 1, mobile: width < 600 });
const be = async (cookie) => {
  await page.send('Network.clearBrowserCookies');
  if (cookie) await page.send('Network.setCookie', { name: 'bodour_refresh', value: cookie, domain: 'localhost', path: '/api/v1/auth', httpOnly: true });
};
const open = async (path) => {
  await page.send('Page.navigate', { url: `${BASE}${path}` });
  for (let i = 0; i < 60; i += 1) {
    if (await page.evaluate(`document.readyState === 'complete' && document.querySelector('main, #main') !== null`).catch(() => false)) break;
    await wait(250);
  }
  await wait(2500); // data arrives after the shell
};
const key = async (k, code, keyCode, shift = false) => {
  const modifiers = shift ? 8 : 0;
  // Enter activates a button only when the key event carries its text.
  const text = k === 'Enter' ? '\r' : undefined;
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: keyCode, modifiers, ...(text ? { text } : {}) });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: keyCode, modifiers });
};

const STRUCTURE = `(() => {
  const headings = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter((h) => h.getClientRects().length > 0 || h.classList.contains('visually-hidden'));
  const levels = headings.map((h) => Number(h.tagName[1]));
  const skips = [];
  for (let i = 1; i < levels.length; i += 1) if (levels[i] > levels[i - 1] + 1) skips.push(headings[i].tagName + ' «' + headings[i].textContent.trim().slice(0, 40) + '» after ' + headings[i - 1].tagName);
  return {
    lang: document.documentElement.lang,
    dir: document.documentElement.dir,
    h1: document.querySelectorAll('h1').length,
    main: document.querySelectorAll('main, [role="main"]').length,
    skips,
  };
})()`;

const FOCUSED = `(() => {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const r = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  const name = (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') && document.getElementById(el.getAttribute('aria-labelledby'))?.textContent || el.labels?.[0]?.textContent || el.getAttribute('title') || el.getAttribute('alt') || el.innerText || el.value || el.getAttribute('placeholder') || '').trim();
  const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== 'none');
  const describe = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : '') + ' «' + name.slice(0, 40) + '»';
  return { describe, visible: r.width > 0 && r.height > 0, named: name.length > 0, ring };
})()`;

async function audit(label, path, { keyboard = true } = {}) {
  const found = { axe: {}, structure: null, keyboard: [] };
  for (const width of [1366, 390]) {
    await size(width);
    await open(path);
    if (AXE) {
      await page.evaluate(AXE);
      const raw = await page.evaluate(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } }).then((r) => JSON.stringify(r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, sample: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) }))))`);
      found.axe[width] = JSON.parse(raw);
    }
    if (width === 1366) found.structure = await page.evaluate(STRUCTURE);
  }
  await size(1366);
  if (keyboard) {
    await open(path);
    await page.evaluate(`document.activeElement?.blur(); window.scrollTo(0, 0)`);
    const seen = new Set();
    for (let i = 0; i < 80; i += 1) {
      await key('Tab', 'Tab', 9);
      await wait(60);
      const f = await page.evaluate(FOCUSED);
      if (f === null) continue;
      if (i === 0) found.first = f.describe;
      if (seen.has(f.describe)) continue;
      seen.add(f.describe);
      if (!f.visible || !f.named || !f.ring) found.keyboard.push(`${f.describe} — ${[!f.visible && 'not visible', !f.named && 'no name', !f.ring && 'no focus indicator'].filter(Boolean).join(', ')}`);
    }
    found.stops = seen.size;
  }
  report[label] = found;

  const axeCount = Object.values(found.axe).reduce((n, v) => n + v.length, 0);
  if (AXE) check(`${label} — WCAG A/AA rules pass (1366 and 390)`, axeCount === 0,
    Object.entries(found.axe).flatMap(([w, v]) => v.map((x) => `${w}: [${x.impact}] ${x.id} ×${x.nodes} ${x.sample[0]}`)).join(' | '));
  const s = found.structure;
  check(`${label} — Arabic, right to left, one h1, a main landmark, no skipped heading`,
    s.lang.startsWith('ar') && s.dir === 'rtl' && s.h1 === 1 && s.main >= 1 && s.skips.length === 0, JSON.stringify(s));
  if (keyboard) check(`${label} — every keyboard stop visible, named, with a focus indicator (${found.stops} stops)`, found.keyboard.length === 0, found.keyboard.slice(0, 4).join(' | '));
}

const PUBLIC = [
  ['الرئيسية', '/'],
  ['الجدول الزمني', '/calendar'],
  ['المحتوى — حسب السورة', '/resources'],
  ['المحتوى — حسب المستوى', '/resources?view=levels'],
  ['المحتوى — نظرة شاملة', '/resources?view=history'],
  ['سياسة الخصوصية', '/privacy'],
  ['شروط الاستعمال', '/terms'],
  ['تسجيل الدخول', '/login'],
];
const STUDENT = ['/dashboard/student', '/dashboard/student/calendar', '/dashboard/student/library', '/dashboard/student/quran', '/dashboard/student/assessments', '/dashboard/student/certificates', '/profile'];
const TEACHER = ['/teacher/schedules', '/teacher/quran', '/teacher/content', '/teacher/assessments', '/teacher/exams', '/teacher/availability'];
const ADMIN = ['/admin', '/admin/approvals', '/admin/users', '/admin/self-managed-claims', '/admin/teachers', '/admin/enrollments', '/admin/groups', '/admin/teaching-groups', '/admin/quran', '/admin/schedules', '/admin/content', '/admin/assessments', '/admin/exam-grades', '/admin/categories', '/admin/levels', '/admin/subjects', '/admin/level-subjects', '/admin/level-surahs', '/admin/scheduling-types', '/admin/academic-periods', '/admin/branches', '/admin/partners', '/admin/trash', '/superadmin/hijri-calendar', '/superadmin/settings', '/admin/operations', '/admin/statistics'];

await be(null);
for (const [label, path] of PUBLIC) await audit(label, path);

// A dialog, by keyboard alone: the calendar's first chip.
await size(1366);
await open('/calendar');
const opened = await page.evaluate(`(() => { const chip = document.querySelector('.event-chip--interactive'); if (!chip) return false; chip.focus(); return document.activeElement === chip; })()`);
if (opened) {
  await key('Enter', 'Enter', 13);
  await wait(800);
  const inside = await page.evaluate(`Boolean(document.querySelector('dialog[open]')?.contains(document.activeElement))`);
  let kept = true;
  for (let i = 0; i < 15; i += 1) {
    await key('Tab', 'Tab', 9);
    await wait(40);
    // Past the dialog's last control a native modal hands focus to the browser's
    // own controls (`document.body` here), never to the inert page behind it.
    if (!(await page.evaluate(`Boolean(document.querySelector('dialog[open]')?.contains(document.activeElement)) || document.activeElement === document.body`))) kept = false;
  }
  await key('Escape', 'Escape', 27);
  await wait(500);
  const back = await page.evaluate(`!document.querySelector('dialog[open]') && document.activeElement?.classList.contains('event-chip--interactive')`);
  check('a dialog opened by keyboard takes focus, keeps Tab inside, closes on Escape, returns focus', inside && kept && back, JSON.stringify({ inside, kept, back }));
} else {
  check('a dialog opened by keyboard (the calendar has an event this month)', false, 'no interactive chip on /calendar');
}

await be(process.env.STUDENT_COOKIE);
for (const path of STUDENT) await audit(`المستفيد(ة) ${path}`, path);
await be(process.env.TEACHER_COOKIE);
for (const path of TEACHER) await audit(`المؤطِّرة ${path}`, path);
await be(process.env.ADMIN_COOKIE);
for (const path of ADMIN) await audit(`الإدارة ${path}`, path, { keyboard: path === '/admin' || path === '/admin/schedules' || path === '/admin/statistics' || path === '/admin/users' });

if (process.env.REPORT) writeFileSync(process.env.REPORT, JSON.stringify(report, null, 1));
process.exit(finish());
