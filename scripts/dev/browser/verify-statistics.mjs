/**
 * **R278 — «الإحصائيات»**, through the real screens.
 *
 * 1. An anonymous visitor (on a phone's browser) arrives by the poster's QR
 *    code (`/?src=qr`) on the landing page, goes
 *    to «الجدول الزمني» by its link, then «المحتوى التعليمي» «حسب المستوى»,
 *    types a search, and leaves.
 * 2. The Super Admin opens «الإحصائيات» for today: the visit, its pages, the
 *    link clicked, components shown and never clicked, the search — all there;
 *    «ما لم يُضغط عليه قطّ» narrows the components to the unclicked ones.
 * 3. «زياراتي»: «استبعاد زياراتي من الإحصائيات» marks the account and the
 *    device; browsing afterwards moves no count; «إعادة احتساب زياراتي» undoes it.
 * 4. No page-wide horizontal scroll at 390 and 1366 px.
 *
 * `SHOTS=<dir>` writes screenshots at 1366 and 390 px.
 */
import { writeFileSync } from 'node:fs';

import { connect, newPage, results } from './cdp.mjs';

const BASE = process.env.APP_BASE ?? 'http://localhost';
const PORT = process.env.PORT ?? '9258';
const SHOTS = process.env.SHOTS ?? '';
const { check, finish } = results();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TERM = `بحث تجريبي ${'أبتثجحخدذرزسشصضطظعغفقكلمنهوي'.split('').sort(() => Math.random() - 0.5).slice(0, 4).join('')}`;

async function tab(existing = false) {
  const page = existing ? await connect(PORT) : await newPage(PORT);
  page.size = (width) =>
    page.send('Emulation.setDeviceMetricsOverride', { width, height: width < 600 ? 844 : 900, deviceScaleFactor: 1, mobile: width < 600 });
  page.waitFor = async (predicate, tries = 60) => {
    for (let i = 0; i < tries; i += 1) {
      if (await page.evaluate(`(() => Boolean(${predicate}))()`).catch(() => false)) return true;
      await wait(400);
    }
    return false;
  };
  page.go = async (path, ready) => {
    await page.send('Page.navigate', { url: `${BASE}${path}` });
    await page.waitFor(`document.querySelector(${JSON.stringify(ready)})`, 80);
    await wait(2200); // the components shown are collected 1.5 s after a page opens
  };
  await page.size(1366);
  return page;
}

// 1 — an anonymous visit.
const visitor = await tab(true);
await visitor.send('Network.clearBrowserCookies');
// A person's browser: headless Chrome names itself «HeadlessChrome», which the
// statistics rightly drop as a robot.
await visitor.send('Network.setUserAgentOverride', {
  userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
});
// Arriving as the association's poster sends people: `?src=qr`.
await visitor.go('/?src=qr', 'main');
const clicked = await visitor.evaluate(`(() => {
  const link = [...document.querySelectorAll('a[href="/calendar"]')].find((a) => a.getClientRects().length > 0);
  if (!link) return null;
  const label = link.innerText.trim();
  link.click();
  return label;
})()`);
check('the landing page links to «الجدول الزمني», and the visitor follows it', clicked !== null, String(clicked));
await visitor.waitFor(`location.pathname === '/calendar'`, 40);
await wait(2500);
await visitor.go('/resources?view=levels', 'input[type="search"]');
const typed = await visitor.evaluate(`(() => {
  const input = [...document.querySelectorAll('input[type="search"]')].find((i) => i.getClientRects().length > 0);
  if (!input) return false;
  input.focus();
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, ${JSON.stringify(TERM)});
  input.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
})()`);
check('the library offers a search box, and a term is typed', typed);
await wait(2500);
// Leaving: the page reports what it still holds as it is hidden.
await visitor.send('Page.navigate', { url: 'about:blank' });
await wait(1500);

// 2 — the Super Admin reads it.
const admin = await tab();
await admin.send('Network.clearBrowserCookies');
await admin.send('Network.setCookie', { name: 'bodour_refresh', value: process.env.ADMIN_COOKIE, domain: 'localhost', path: '/api/v1/auth', httpOnly: true });
await admin.send('Page.navigate', { url: `${BASE}/admin/statistics` });
check('«الإحصائيات» opens with its numbers', await admin.waitFor(`document.querySelector('[data-statistics]')`, 80));
const report = await admin.evaluate(`(() => {
  const section = (id) => document.getElementById('stats-' + id)?.closest('section');
  const rows = (id) => [...(section(id)?.querySelectorAll('tbody tr') ?? [])].map((tr) => tr.innerText.replace(/\\s+/g, ' '));
  const tile = (label) => [...document.querySelectorAll('.stats__tile')].find((d) => d.querySelector('dt')?.textContent.trim() === label)?.querySelector('dd')?.textContent.trim();
  return {
    visits: Number((tile('الزيارات') ?? '0').replace(/,/g, '')),
    pages: rows('pages'),
    components: rows('components'),
    searches: rows('searches'),
    sections: [...document.querySelectorAll('.stats__section h2')].map((h) => h.textContent.trim()),
    sources: [...(section('sources')?.querySelectorAll('.stats__bar-name') ?? [])].map((n) => n.textContent.trim()),
  };
})()`);
check('today counts at least one visit', report.visits >= 1, String(report.visits));
check('the pages opened are listed by their Arabic names',
  ['الصفحة الرئيسية', 'الجدول الزمني', 'المحتوى التعليمي'].every((name) => report.pages.some((r) => r.includes(name))),
  JSON.stringify(report.pages.slice(0, 6)));
check('the link followed is counted as clicked',
  report.components.some((r) => r.includes('رابط') && r.includes(String(clicked)) && !/\\s0\\s+[0-9]+\\s0%/.test(r)),
  JSON.stringify(report.components.filter((r) => r.includes(String(clicked)))));
check('components shown and never clicked are listed too', report.components.some((r) => /0%$/.test(r.trim())), String(report.components.length));
check('the poster\'s scan is counted as «رمز QR»', report.sources.includes('رمز QR'), JSON.stringify(report.sources));
check('the search typed is listed', report.searches.some((r) => r.includes(TERM)), JSON.stringify(report.searches.slice(0, 5)));
check('every section is there',
  ['نظرة عامة', 'الزيارات يومًا بيوم', 'أوقات الاستعمال', 'الصفحات', 'عمليات البحث', 'من أين', 'الأجهزة', 'مصادر الزيارات', 'المستخدمون، بالمجاميع', 'ما أُنجز في المنصة'].every((h) => report.sections.some((s) => s.startsWith(h))),
  JSON.stringify(report.sections));

const before = report.components.length;
await admin.evaluate(`(() => {
  const box = [...document.querySelectorAll('label.field--choice')].find((l) => l.textContent.includes('ما لم يُضغط عليه'))?.querySelector('input');
  box?.click();
})()`);
await wait(600);
const after = await admin.evaluate(`[...document.getElementById('stats-components').closest('section').querySelectorAll('tbody tr')].map((tr) => tr.innerText.replace(/\\s+/g, ' '))`);
// Columns end «… ظهر · ضُغط عليه · عدد الضغطات · نسبة الضغط»: none clicked reads «0 0 0%».
check('«ما لم يُضغط عليه قطّ» keeps only components with no click',
  // (50 rows a page: the check is that every row left reads unclicked.)
  before > 0 && after.length > 0 && after.every((r) => /\s0\s0\s0%$/.test(r.trim())),
  `${before} → ${after.length}`);

// 2b — «زياراتي»: the reader keeps their own visits out, and browsing moves nothing.
const pageViews = () => admin.evaluate(`Number(([...document.querySelectorAll('.stats__tile')].find((d) => d.querySelector('dt')?.textContent.trim() === 'الصفحات المفتوحة')?.querySelector('dd')?.textContent.trim() ?? 'NaN').replace(/,/g, ''))`);
const press = (label) => admin.evaluate(`(() => { const b = [...document.querySelectorAll('[data-my-visits] button')].find((x) => x.textContent.trim() === ${JSON.stringify(label)}); b?.click(); return Boolean(b); })()`);
check('«زياراتي» offers «استبعاد زياراتي من الإحصائيات»', await press('استبعاد زياراتي من الإحصائيات'));
check('…which excludes the account and this device',
  (await admin.waitFor(`document.querySelector('[data-my-visits="excluded"]')`, 30)) &&
    (await admin.evaluate(`localStorage.getItem('bodour.statistics.excluded') === '1'`)));
await admin.send('Page.navigate', { url: `${BASE}/admin/statistics` });
await admin.waitFor(`document.querySelector('[data-statistics]')`, 80);
await wait(1500);
const before2 = await pageViews();
for (const path of ['/calendar', '/resources', '/admin/statistics']) {
  await admin.send('Page.navigate', { url: `${BASE}${path}` });
  await wait(2500);
}
await admin.waitFor(`document.querySelector('[data-statistics]')`, 80);
await wait(1500);
const after2 = await pageViews();
check('browsing after it moves no count', Number.isFinite(before2) && after2 === before2, `${before2} → ${after2}`);
check('«إعادة احتساب زياراتي» undoes it', (await press('إعادة احتساب زياراتي')) &&
  (await admin.waitFor(`document.querySelector('[data-my-visits="counted"]')`, 30)) &&
  (await admin.evaluate(`localStorage.getItem('bodour.statistics.excluded') === null`)));

for (const width of [1366, 390]) {
  await admin.size(width);
  await wait(800);
  check(`no page-wide horizontal scroll at ${width} px`,
    await admin.evaluate(`document.documentElement.scrollWidth <= window.innerWidth + 1`),
    String(await admin.evaluate(`document.documentElement.scrollWidth`)));
  if (SHOTS) {
    const { data } = await admin.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    writeFileSync(`${SHOTS}/r278-statistics-${width}.png`, Buffer.from(data, 'base64'));
  }
}

process.exit(finish());
