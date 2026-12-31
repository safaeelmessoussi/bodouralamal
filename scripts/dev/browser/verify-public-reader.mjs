/** Invoked only by the disposable content integration fixture. Fresh Chrome,
 * real built SPA/API/Nginx/MinIO; never reads .env or changes business data. */
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { connect, results } from './cdp.mjs';
import { inspectMonthGrid } from './calendar-geometry.mjs';

if (!process.env.BODOUR_INTEGRATION_API_IMAGE?.startsWith('bodour-integration-api:bodour-ci-integration-')) throw new Error('disposable stack required');
const base = process.env.PUBLIC_BASE_URL;
const fixture = JSON.parse(process.env.READER_FIXTURE);
const work = await mkdtemp(join(tmpdir(), 'bodour-public-reader-'));
const browserBin = process.env.BODOUR_BROWSER_BIN;
if (!browserBin) throw new Error('BODOUR_BROWSER_BIN is required');
const chrome = spawn(browserBin, ['--headless=new', '--disable-gpu', '--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--remote-debugging-port=0', "--remote-allow-origins=*", `--user-data-dir=${work}`, 'about:blank'], { stdio: 'ignore' });
const { check, finish } = results();
let browser;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
try {
  let port;
  for (let n = 0; n < 60 && !port; n++) {
    port = await readFile(join(work, 'DevToolsActivePort'), 'utf8').then((s) => s.split('\n')[0]).catch(() => null);
    if (!port) await pause(250);
  }
  if (!port) throw new Error('Chrome did not start within 15 seconds');
  browser = await connect(port);
  const { send, evaluate } = browser;
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__readerErrors = [];
    window.__readerCalls = [];
    window.addEventListener('error', (e) => { if (e.message) window.__readerErrors.push(e.message); });
    window.addEventListener('unhandledrejection', (e) => window.__readerErrors.push(String(e.reason)));
    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input, init = {}) => {
      const response = await originalFetch(input, init);
      const headers = new Headers(init.headers || {});
      if (headers.has('authorization')) window.__readerToken = headers.get('authorization');
      const call = {
        url: typeof input === 'string' ? input : input.url,
        status: response.status,
        authorized: headers.has('authorization'),
      };
      if (call.url.includes('/download-url') && response.ok) {
        call.resultUrl = await response.clone().json().then((body) => body.url).catch(() => null);
      }
      if (call.url.includes('/calendar?') && response.ok) {
        const body = await response.clone().json();
        call.ids = body.data.map(o => o.id);
        call.prefill = body.prefilled_filters;
      }
      window.__readerCalls.push(call);
      return response;
    };
  ` });
  async function waitFor(expression) {
    for (let n = 0; n < 60; n++) {
      if (await evaluate(expression).catch(() => false)) return true;
      await pause(150);
    }
    return false;
  }
  async function open(path, ready = 'main') {
    await send('Page.navigate', { url: `${base}${path}` });
    if (!await waitFor(`document.readyState === 'complete' && !!document.querySelector(${JSON.stringify(ready)})`)) throw new Error(`page not ready: ${path}`);
  }
  async function width(value) {
    await send('Emulation.setDeviceMetricsOverride', { width: value, height: 900, deviceScaleFactor: 1, mobile: false });
  }
  const overflow = () => evaluate('document.documentElement.scrollWidth <= innerWidth + 1');
  // Its measurements travel with a failure, so CI says WHAT did not fit.
  // The dialog rises into place (`dialog-in`): measured mid-rise it sat 12 px low
  // and «did not fit» by a pixel (CI, R252). Measure once every finite animation is done (a skeleton's shimmer never ends).
  const dialogBox = () => evaluate(`Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))).then(() => {
    const d = document.querySelector('dialog[open]'); if (!d) return null;
    const r = d.getBoundingClientRect(), b = d.querySelector('.dialog__close').getBoundingClientRect();
    const box = { left: r.left, right: r.right, top: r.top, bottom: r.bottom, vw: innerWidth, vh: innerHeight, close: b.width, closeLeft: b.left, closeRight: b.right };
    box.fits = r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1 && b.width >= 32 && b.left >= r.left && b.right <= r.right;
    return JSON.stringify(box);
  })`);
  const dialogFits = async () => JSON.parse((await dialogBox()) ?? '{"fits":false}').fits;
  // R255 — an item's link names the item alone; it opens where it is read.
  const shelf = (id) => `/resources?content=${id}`;
  await send('Network.clearBrowserCookies');
  await width(390);
  // R196 — the bare page opens «تفسير»; the Level shelves are «محتوى المستويات».
  await open('/resources');
  check('fresh anonymous library opens on «تفسير»', await waitFor(`document.querySelector('.content-modes [aria-selected="true"]')?.textContent.includes('تفسير')`));
  // R207 — «نظرة شاملة» is public: an anonymous visitor has its tab and its timeline.
  await open('/resources?view=history');
  check('anonymous «الخط الزمني» opens its timeline', await waitFor(`document.querySelector('.content-modes [aria-selected="true"]')?.textContent.includes('الخط الزمني') && document.querySelectorAll('.humanity__station').length > 0 && document.querySelectorAll('.humanity__era').length === 4`));
  await open('/resources?view=levels');
  // R174 §3 — the library shows everything at once: the fixture Level is a
  // SHELF heading with its items beneath it, not a card that links away.
  check('fresh anonymous public library has real fixture level', await waitFor(`!!document.querySelector('#shelf-${fixture.levelId}') && document.querySelectorAll('#shelf-${fixture.levelId} ~ .content-year .content-card, section[aria-labelledby="shelf-${fixture.levelId}"] .content-card').length > 0`));
  check('the library filters read «الكل»', await evaluate(`[...document.querySelectorAll('.cal-toolbar select option[value=""]')].every((o) => o.textContent.trim() === 'الكل')`));
  // R247 — «تفسير»: the years newest first, and the pages of what is heard.
  const sp = fixture.surahPage;
  const yearToggles = "[...document.querySelectorAll('#surah-listen .surah-library__yearToggle')]";
  for (const w of [390, 1366]) {
    await width(w);
    await open(`/resources?surah=${sp.surah}`);
    // Every section arrives closed (R240): open the recordings.
    const opened = await waitFor(`(() => { const b = document.querySelector('#surah-listen-title button'); if (!b) return false; if (b.getAttribute('aria-expanded') !== 'true') b.click(); return true; })()`);
    check(`${w}: «تسجيلات الدروس» shows a heading per year`, opened && await waitFor(`${yearToggles}.length === ${sp.years.length}`));
    check(`${w}: the years newest first`, await evaluate(`${yearToggles}.every((b, i) => b.textContent.includes(${JSON.stringify(sp.years)}[i]))`));
    check(`${w}: two years, each closed`, await evaluate(`${yearToggles}.every((b) => b.getAttribute('aria-expanded') === 'false')`));
    await evaluate(`${yearToggles}.find((b) => b.textContent.includes(${JSON.stringify(sp.lessonYear)})).click()`);
    check(`${w}: the session's pages stand above its recording`, await waitFor(`(() => { const s = document.querySelector('#surah-listen .surah-slides--session'); return !!s && !!s.nextElementSibling?.classList.contains('surah-track'); })()`));
    await evaluate(`document.querySelector('#surah-listen .surah-slides--session .surah-slides__toggle').click()`);
    check(`${w}: a session page decodes`, await waitFor(`document.querySelector('#surah-listen .surah-slides--session .surah-slides__page img')?.naturalWidth > 0`));
    await evaluate(`document.querySelector('#surah-listen .surah-track .surah-slides__toggle').click()`);
    check(`${w}: the recording's own page decodes`, await waitFor(`document.querySelector('#surah-listen .surah-track .surah-slides__page img')?.naturalWidth > 0`));
    // R260 — no icon, «1/2» in the heading; the page turns on itself, nothing below it.
    const viewer = "document.querySelector('#surah-listen .surah-track .surah-slides__viewer')";
    const pages = JSON.parse(await evaluate(`JSON.stringify((() => { const v = ${viewer}; const stage = v.querySelector('.surah-slides__stage'); const page = v.querySelector('.surah-slides__page').getBoundingClientRect(); const arrows = [...stage.querySelectorAll('.surah-slides__arrow')].map((a) => a.getBoundingClientRect()); return { count: v.querySelector('.surah-slides__count')?.textContent.trim(), icon: !!v.querySelector('.surah-slides__toggle svg'), arrows: arrows.length, onPage: arrows.every((a) => a.bottom <= page.bottom + 1 && a.top >= page.top), below: Math.round(stage.getBoundingClientRect().bottom - page.bottom) }; })())`));
    check(`${w}: the pages read «1/2», with no icon, the arrows on the page and nothing below it`, pages.count === '1/2' && !pages.icon && pages.arrows === 2 && pages.onPage && pages.below <= 1, JSON.stringify(pages));
    await evaluate(`(() => { const s = ${viewer}.querySelector('.surah-slides__stage'); const r = s.getBoundingClientRect(); const y = r.top + r.height / 2; s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + 40, clientY: y })); s.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: r.left + 160, clientY: y })); })()`);
    check(`${w}: a sideways swipe turns to the next page`, await waitFor(`${viewer}.querySelector('.surah-slides__count')?.textContent.trim() === '2/2'`));
    // R260 — «+10» beside «−10», and the bar along the whole card.
    const bar = JSON.parse(await evaluate(`JSON.stringify((() => { const track = document.querySelector('#surah-listen .surah-track'); const b = track.querySelector('.surah-track__seek'); const skips = track.querySelectorAll('.surah-player__button--skip').length; return { skips, bar: b ? Math.round(b.getBoundingClientRect().width) : 0, card: Math.round(track.clientWidth) }; })())`));
    check(`${w}: «−10» and «+10», and the bar across the card`, bar.skips === 2 && bar.bar >= bar.card * 0.85, JSON.stringify(bar));
    // R261 — the bar right under the title, above the buttons and the pages; the pages' line is a quiet link, no «+».
    const order = JSON.parse(await evaluate(`JSON.stringify((() => { const track = document.querySelector('#surah-listen .surah-track'); const top = (s) => track.querySelector(s)?.getBoundingClientRect().top ?? -1; const toggle = track.querySelector('.surah-slides__toggle'); const look = getComputedStyle(toggle); return { title: top('.surah-track__title'), bar: top('.surah-track__seek'), play: top('.surah-player__button--play'), pages: top('.surah-slides__toggle'), plus: !!toggle.querySelector('.surah-library__chevron'), weight: Number(look.fontWeight), underline: look.textDecorationLine.includes('underline') }; })())`));
    check(`${w}: the bar under the title and above the play button and the pages; the pages' line a quiet underlined link with no «+»`, order.title < order.bar && order.bar < order.play && order.play < order.pages && !order.plus && order.weight < 600 && order.underline, JSON.stringify(order));
    // R265 — the download button says «تحميل»; the page's arrows wear the soft brand green.
    const look = JSON.parse(await evaluate(`JSON.stringify((() => { const track = document.querySelector('#surah-listen .surah-track'); const arrow = track.querySelector('.surah-slides__arrow'); const soft = getComputedStyle(document.documentElement).getPropertyValue('--color-primary-soft').trim(); return { label: track.querySelector('.surah-player__button--download')?.innerText.trim() ?? null, arrowBg: arrow ? getComputedStyle(arrow).backgroundColor : null, soft }; })())`));
    check(`${w}: the download button reads «تحميل», the arrows are not white`, look.label === 'تحميل' && !!look.arrowBg && !/rgba?\(255, 255, 255/.test(look.arrowBg), JSON.stringify(look));
    // R262 — the time heard over the bar's start (its right), the length over its end; none left in the buttons' row.
    const times = JSON.parse(await evaluate(`JSON.stringify((() => { const track = document.querySelector('#surah-listen .surah-track'); const bar = track.querySelector('.surah-track__seek').getBoundingClientRect(); const [heard, length] = [...track.querySelectorAll('.surah-track__times .surah-player__time')].map((x) => x.getBoundingClientRect()); return { heard: heard ? { right: Math.round(bar.right - heard.right), above: heard.bottom <= bar.top + bar.height / 2 } : null, length: length ? { left: Math.round(length.left - bar.left), above: length.bottom <= bar.top + bar.height / 2 } : null, inRow: track.querySelectorAll('.surah-player .surah-player__time').length }; })())`));
    check(`${w}: «0:00» over the bar's start and the length over its end, not in the buttons' row`, !!times.heard && !!times.length && times.heard.above && times.length.above && Math.abs(times.heard.right) <= 4 && Math.abs(times.length.left) <= 4 && times.inRow === 0, JSON.stringify(times));
    check(`${w}: a page is on no shelf`, await evaluate(`![...document.querySelectorAll('.surah-tile__title')].some((t) => ${JSON.stringify(sp.pageTitles)}.includes(t.textContent.trim()))`));
    check(`${w}: Surah page has no document overflow`, await overflow());
    check(`${w}: Surah page has no runtime errors`, await evaluate('window.__readerErrors.length === 0'));
  }
  await width(390);
  // R248 — a recording's page is shown beside its recording only: not on a Level's shelf.
  await open('/resources?view=levels');
  const shelfTitles = `[...document.querySelectorAll('.content-card')].map((c) => c.textContent)`;
  check('«محتوى المستويات» lists the session image', await waitFor(`${shelfTitles}.some((t) => t.includes(${JSON.stringify(sp.pageTitles[0])}))`));
  check("«محتوى المستويات» leaves out a recording's page", await evaluate(`!${shelfTitles}.some((t) => t.includes(${JSON.stringify(sp.pageTitles[1])}))`));
  // R250 — a recording about a Surah is read in «تفسير», not on a Level's shelf.
  check('«محتوى المستويات» leaves out a recording about a Surah', await evaluate(`!${shelfTitles}.some((t) => t.includes(${JSON.stringify(sp.lessonTitle)}))`));
  check('«محتوى المستويات» fits a phone with four views', await evaluate("document.querySelectorAll('.content-modes [role=tab]').length === 4") && await overflow());
  for (const [kind, id] of Object.entries(fixture.items)) {
    await open(shelf(id));
    check(`${kind}: preview opens anonymously`, await waitFor("!!document.querySelector('dialog[open] .preview__actions button')"));
    // R255 — a recording about a Surah opens over that Surah's page, marked there.
    check(`${kind}: anonymous application mint succeeds`, await evaluate(`window.__readerCalls.some(c => c.url.includes('/content/${id}/download-url') && c.status === 200 && !c.authorized)`));
    const media = kind === 'image' ? 'img.preview__image' : kind === 'pdf' ? 'iframe.preview__pdf' : kind;
    check(`${kind}: underlying file through real edge`, await evaluate(`(async () => {
      const e = document.querySelector(${JSON.stringify(media)});
      const call = [...window.__readerCalls].reverse().find(c => c.url.includes('/content/${id}/download-url'));
      const url = e ? (e.src || e.querySelector('source')?.src) : call?.resultUrl;
      if (!url) return false;
      const res = await fetch(url);
      const data = new Uint8Array(await res.arrayBuffer());
      return res.status === 200 && data.length > 100 && res.headers.get('content-type')?.includes(${JSON.stringify(kind === 'pdf' ? 'application/pdf' : kind === 'document' ? 'application/msword' : kind + '/')});
    })()`));
    if (kind === 'document') check('document: download-only state is explicit', await evaluate("!!document.querySelector('.preview__stage .preview__placeholder') && !document.querySelector('.preview__stage iframe, .preview__stage img, .preview__stage audio, .preview__stage video')"));
    if (kind === 'image') check('image decodes', await waitFor("document.querySelector('.preview__image')?.naturalWidth > 0"));
    if (kind === 'audio' || kind === 'video') {
      check(`${kind}: actual playback advances`, await evaluate(`(async () => { const e = document.querySelector('${kind}'); e.muted = true; await e.play(); await new Promise(r => setTimeout(r, 400)); return !e.error && e.currentTime > 0; })()`));
    }
    const box = await dialogBox();
    const fits = JSON.parse(box ?? '{"fits":false}').fits;
    check(`${kind}: phone dialog fits`, fits, fits ? '' : (box ?? 'no dialog'));
    check(`${kind}: no runtime errors`, await evaluate('window.__readerErrors.length === 0'));
  }
  // R256 — «محتوى عام»: by Subject, like «تفسير» by Surah — recordings first, files
  // below, no filters; and «محتوى المستويات» holds none of it.
  const gen = fixture.general;
  await open('/resources?view=categories');
  const pickedGeneral = await waitFor(`(() => { const b = [...document.querySelectorAll('.subject-library .surah-library__surah')].find((x) => x.textContent.includes(${JSON.stringify(gen.subject)})); if (!b) return false; b.click(); return true; })()`);
  await waitFor(`document.querySelector('#subject-library-title')?.textContent.trim() === ${JSON.stringify(gen.subject)}`);
  const general = JSON.parse(await evaluate(`JSON.stringify({
    tab: document.querySelector('.content-modes [aria-selected="true"]')?.textContent.trim() ?? null,
    title: document.querySelector('#subject-library-title')?.textContent.trim() ?? null,
    firstTrack: document.querySelector('.subject-library .surah-track .surah-track__title')?.textContent.trim() ?? null,
    cards: [...document.querySelectorAll('.subject-library .content-card__title')].map((x) => x.textContent.trim()),
    trackBeforeCards: (() => { const t = document.querySelector('.subject-library .surah-track'); const c = document.querySelector('.subject-library .content-card'); return !!t && !!c && !!(t.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING); })(),
    download: !!document.querySelector('.subject-library .surah-track .surah-player__button--download'),
    filters: document.querySelectorAll('main .cal-toolbar, main .datatable__toolbar').length,
  })`));
  check('«محتوى عام» lists the seasonal course and opens its page', pickedGeneral && (general.tab ?? '').includes('محتوى عام') && general.title === gen.subject, JSON.stringify(general));
  check('«محتوى عام»: its recording first, its file below, no filters', general.firstTrack === gen.lectureTitle && general.cards.includes(gen.notesTitle) && general.trackBeforeCards && general.filters === 0, JSON.stringify(general));
  check('a recording downloads from its own row', general.download);
  // R258 — a visible m4a row reads its index ahead: nothing waits on the first press.
  check('a visible m4a recording loads its index before it is pressed', await waitFor(`(() => { const row = [...document.querySelectorAll('.subject-library .surah-track')].find((r) => r.querySelector('.surah-track__title')?.textContent.trim() === ${JSON.stringify(gen.secondTitle)}); const a = row?.querySelector('audio'); return !!a && a.preload === 'metadata' && a.readyState >= 1; })()`));
  check('«محتوى عام» fits a phone', await overflow());
  // R257 — the Subject's name has the row (the Surah list's number column squeezed it to a word a line).
  for (const w of [1366, 390]) {
    await width(w);
    await open('/resources?view=categories');
    await waitFor("document.querySelectorAll('.subject-library .surah-library__name').length > 0");
    const name = JSON.parse(await evaluate(`JSON.stringify((() => {
      const n = [...document.querySelectorAll('.subject-library .surah-library__name')].find((x) => x.textContent.includes(${JSON.stringify('دورة موسمية')}));
      if (!n) return null;
      const r = n.getBoundingClientRect(); const button = n.parentElement.getBoundingClientRect();
      const count = n.parentElement.querySelector('.surah-library__count')?.getBoundingClientRect().width ?? 0;
      return { width: Math.round(r.width), button: Math.round(button.width), count: Math.round(count) };
    })())`));
    // The fixture's name carries a long test tag and may wrap; what matters is that it has the row.
    check(`${w}: a Subject's name has its row in the list`, name !== null && name.width >= (name.button - name.count) * 0.7, JSON.stringify(name));
  }
  await width(390);
  await open('/resources?view=levels');
  await waitFor("document.querySelectorAll('.content-card').length > 0");
  check('«محتوى المستويات» holds nothing general', await evaluate(`![...document.querySelectorAll('.content-card')].some((c) => c.textContent.includes(${JSON.stringify(gen.notesTitle)}))`));

  // R255 — a link opens the item where it is read: a recording about a Surah
  // (or one of its pages) over that Surah's page, the track marked; an item
  // about no Surah over «محتوى المستويات».
  const landing = () => evaluate(`JSON.stringify({ surah: new URLSearchParams(location.search).get('surah'), tab: document.querySelector('.content-modes [aria-selected="true"]')?.textContent.trim() ?? null, focused: document.querySelector('.surah-track.is-focused .surah-track__title')?.textContent.trim() ?? null, dialog: !!document.querySelector('dialog[open] .preview__actions button') })`).then(JSON.parse);
  for (const [label, id] of [['a Surah recording', sp.lesson], ["a recording's page", sp.page]]) {
    await open(shelf(id));
    await waitFor("!!document.querySelector('dialog[open] .preview__actions button')");
    const at = await landing();
    check(`${label}: its link opens its Surah's page, the recording marked, its session's date in its title`, at.surah === String(sp.surah) && (at.tab ?? '').includes('تفسير') && at.focused === sp.lessonShown && at.dialog, JSON.stringify(at));
  }
  // R280 — «مشاركة»: `?item=` shows the recording on its Surah's page — the
  // section and its (closed by default) year open, in view, marked for a few
  // seconds, no preview over it — and its title does not repeat its description.
  await open(`/resources?surah=${sp.surah}&item=${sp.earlier}`);
  check('a shared link marks its recording', await waitFor(`!!document.querySelector('.surah-track.is-focused[data-content-id="${sp.earlier}"]')`));
  // Measured once the page has settled (`revealItem` keeps it centred for 1.5 s).
  await pause(1700);
  const shared = JSON.parse(await evaluate(`JSON.stringify((() => {
    const row = document.querySelector('[data-content-id="${sp.earlier}"]');
    const r = row.getBoundingClientRect();
    return { dialog: !!document.querySelector('dialog[open]'), title: row.querySelector('.surah-track__title')?.textContent.trim(), description: row.querySelector('.surah-track__description')?.textContent.trim(), inView: r.top >= 0 && r.bottom <= innerHeight, item: new URLSearchParams(location.search).get('item') };
  })())`));
  check('a shared link opens no preview, the recording in view', !shared.dialog && shared.inView && shared.item === sp.earlier, JSON.stringify(shared));
  check('a title ending with its description shows it once', shared.title === sp.earlierShown && shared.description === 'earlier', JSON.stringify(shared));
  await pause(4000);
  check('the mark is gone after a few seconds', await evaluate(`!document.querySelector('.is-focused')`));
  await evaluate(`navigator.clipboard.writeText = (text) => { window.__copied = text; return Promise.resolve(); }`);
  await evaluate(`document.querySelector('[data-content-id="${sp.earlier}"] .surah-player__button--share').click()`);
  check('«مشاركة» copies the link to the recording', await waitFor(`window.__copied === ${JSON.stringify(`${base}/resources?surah=${sp.surah}&item=${sp.earlier}`)}`));
  check('«مشاركة» says the link is copied', await waitFor(`document.querySelector('[data-content-id="${sp.earlier}"] .surah-player__button--share')?.textContent.includes('تم نسخ الرابط')`));
  check('a recording row with «مشاركة» fits a phone', await overflow());
  await open(shelf(fixture.items.audio));
  await waitFor("!!document.querySelector('dialog[open] .preview__actions button')");
  const plain = await landing();
  check('an item about no Surah opens over «محتوى المستويات»', plain.surah === null && (plain.tab ?? '').includes('محتوى المستويات') && plain.dialog, JSON.stringify(plain));
  await open(shelf(fixture.items.image));
  check('public content does not expose a hidden Session', await waitFor(`document.querySelectorAll('.preview__sessions a').length === 1`) && await evaluate(`!document.querySelector('a[href*="${fixture.privateSessionId}"]')`));
  await evaluate("document.querySelector('.preview__sessions a').click()");
  check('content link opens canonical occurrence dialog', await waitFor(`location.pathname === '/calendar' && !!document.querySelector('dialog[open] .details')`));
  await send('Page.reload');
  check('calendar link survives refresh', await waitFor("!!document.querySelector('dialog[open] .details')"));
  check('canonical dialog includes subject, staff, audience and materials', await waitFor("!!document.querySelector('dialog[open] .details__list a')") && await evaluate(`(() => {
    const text = document.querySelector('dialog[open]')?.textContent ?? '';
    return [${JSON.stringify(fixture.expected.subject)}, ${JSON.stringify(fixture.expected.audience)}, ${JSON.stringify(fixture.expected.instructor)}].every(value => text.includes(value));
  })()`));
  check('materials link names the content', await evaluate(`document.querySelector('dialog[open] .details__list a')?.getAttribute('href') === ${JSON.stringify(shelf(fixture.items.image))}`));
  for (const w of [320, 360, 375, 390, 412, 430, 768, 1280]) {
    await width(w);
    check(`${w}: canonical dialog is open`, await waitFor("!!document.querySelector('dialog[open] .details')"));
    check(`${w}: complete dialog fits`, await dialogFits());
    check(`${w}: calendar no document overflow`, await overflow());
    const geometry = await evaluate(`(${inspectMonthGrid.toString()})()`);
    for (const property of ['visible', 'sevenColumns', 'rtl', 'datesFit', 'datesReadable', 'populated', 'eventsFit']) {
      check(`${w}: month grid ${property}`, geometry[property]);
    }
    if (w < 768) check(`${w}: occurrence targets remain tappable`, geometry.tappable);
  }
  check('calendar has no runtime errors', await evaluate('window.__readerErrors.length === 0'));
  await width(320);
  await evaluate("document.querySelector('dialog[open] .dialog__close')?.click()");
  check('canonical dialog closes', await waitFor("!document.querySelector('dialog[open]')"));
  // R177 §4 — no toggle: the filters are on screen at every width, two to a
  // row on a phone, each at its 44 px floor, and nothing overflows.
  check('phone filters are on screen without a toggle', await evaluate("!document.querySelector('.cal-filter-toggle') && getComputedStyle(document.querySelector('.cal-header__filters')).display !== 'none'"));
  check('phone filters sit two to a row within the document', await evaluate(`(() => {
    const row = document.querySelector('.cal-header__filters'); if (!row) return false;
    const fields = [...row.children]; if (fields.length < 2) return false;
    const [a, b] = fields.map(f => f.getBoundingClientRect());
    return Math.abs(a.top - b.top) < 2 && fields.every(f => f.querySelector('.dropdown-trigger, select:not(.dropdown-native), button')?.getBoundingClientRect().height >= 44);
  })()`) && await overflow());
  // E4 — the toggle clicks that used to sit here gave the close a moment to
  // settle; without them the next click raced the dialog's close once on the
  // runner. Settle explicitly rather than by accident.
  await pause(300);
  const occurrenceSelector = '.cal-grid .event-chip--interactive';
  const occurrenceReady = await waitFor(`!!document.querySelector(${JSON.stringify(occurrenceSelector)})`);
  check('calendar occurrence control is available', occurrenceReady);
  if (occurrenceReady) await evaluate(`document.querySelector(${JSON.stringify(occurrenceSelector)}).click()`);
  check('clicking a calendar occurrence opens the canonical dialog', occurrenceReady && await waitFor("!!document.querySelector('dialog[open] .details')"));
  for (const id of [fixture.privateSessionId, '00000000-0000-4000-8000-000000000000']) {
    await open(`/calendar?occurrence=session:${id}&date=${fixture.date}`);
    check('hidden/missing occurrence is safely unavailable', await waitFor("document.querySelector('dialog[open]')?.textContent.includes('هذا الموعد غير متاح')"));
  }
  await open(`/calendar/sessions/${fixture.sessionId}`);
  check('old detail route no longer renders a Session page', !await evaluate("!!document.querySelector('.details')") && await evaluate("document.body.textContent.includes('غير موجودة')"));
  await open('/resources');
  check('private content denied anonymously', await evaluate(`fetch('/api/v1/content/${fixture.restrictedId}/download-url').then(r => r.status === 404)`));
  const calendarPath = `/calendar?occurrence=session:${fixture.sessionId}&date=${fixture.date}`;
  async function calendarState(role) {
    await open(calendarPath);
    const signedIn = role !== 'anonymous';
    check(`${role}: calendar request at the real session tier`, await waitFor(`window.__readerCalls.some(c => c.url.includes('/calendar?') && c.authorized === ${signedIn} && c.status === 200)`));
    // Wait for the post-refresh render and any erroneous profile-driven second
    // request. Inspect BOTH its response and the grid, not just the first 200.
    await pause(500);
    const last = await evaluate(`window.__readerCalls.filter(c => c.url.includes('/calendar?') && c.authorized === ${signedIn}).at(-1)`);
    check(`${role}: public occurrences retained`, fixture.calendar.publicIds.every(id => last?.ids.includes(id)));
    check(`${role}: profile never changes chosen filters`, await evaluate("!new URLSearchParams(location.search).has('branch_id') && !new URLSearchParams(location.search).has('level_id')"));
    check(`${role}: scoped private occurrence`, last?.ids.includes(fixture.calendar.privateId) === signedIn);
    check(`${role}: outside-branch private tier`, last?.ids.includes(fixture.calendar.outsideId) === ['admin', 'student'].includes(role));
    check(`${role}: hidden occurrence refused`, !last?.ids.includes(fixture.calendar.hiddenId));
    if (role === 'admin') check('multi-role profile fixture supplies the empty-level suggestion', Boolean(last?.prefill?.level_id));
    await evaluate("document.querySelector('dialog[open] .dialog__close')?.click()");
    check(`${role}: populated grid after session settles`, await waitFor("document.querySelectorAll('.cal-grid .event-chip').length >= 2") && await overflow());
  }
  await calendarState('anonymous');
  for (const [role, cookie] of Object.entries(fixture.cookies)) {
    await send('Network.clearBrowserCookies');
    await send('Network.setCookie', { name: 'bodour_refresh', value: cookie, url: base, path: '/api/v1/auth', httpOnly: true });
    await open(shelf(fixture.restrictedId));
    check(
      `${role}: authenticated library request completed`,
      await waitFor("window.__readerCalls.some(c => c.url.includes('/api/v1/library?') && c.status === 200 && c.authorized)"),
    );
    const authorized = role !== 'student';
    check(
      `${role}: application session applies private authorization`,
      authorized
        ? await waitFor("!!document.querySelector('dialog[open] .preview__actions button')")
        : await evaluate("!document.querySelector('dialog[open]')"),
    );
    if (authorized) {
      check(`${role}: private mint used authenticated authority`, await evaluate(`window.__readerCalls.some(c => c.url.includes('/content/${fixture.restrictedId}/download-url') && c.status === 200 && c.authorized)`));
      check(`${role}: authorized private bytes pass the edge`, await evaluate(`(async () => {
        const source = document.querySelector('dialog[open] iframe, dialog[open] img, dialog[open] audio source, dialog[open] video source');
        const url = source?.src; if (!url) return false;
        const res = await fetch(url); return res.status === 200 && (await res.arrayBuffer()).byteLength > 100;
      })()`));
    }
    if (!authorized) check('student: forged private mint remains denied', await evaluate(`fetch('/api/v1/content/${fixture.restrictedId}/download-url', {headers:{Authorization:window.__readerToken}}).then(r=>r.status===404)`));
    if (role === 'admin') {
      // R258 — an administrator sets the order of a Subject's recordings.
      const gen = fixture.general;
      await open('/resources?view=categories');
      await waitFor(`(() => { const b = [...document.querySelectorAll('.subject-library .surah-library__surah')].find((x) => x.textContent.includes(${JSON.stringify('دورة موسمية')})); if (!b) return false; b.click(); return true; })()`);
      const offered = await waitFor("[...document.querySelectorAll('.subject-library button')].some((b) => b.textContent.trim() === 'ترتيب التسجيلات')");
      check('admin: «ترتيب التسجيلات» is offered on a Subject with several recordings', offered);
      await evaluate("[...document.querySelectorAll('.subject-library button')].find((b) => b.textContent.trim() === 'ترتيب التسجيلات').click()");
      await waitFor("document.querySelectorAll('dialog[open] .admin-table__grip-btn').length === 2");
      await evaluate("document.querySelectorAll('dialog[open] .admin-table__grip-btn')[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }))");
      const saved = await waitFor("window.__readerCalls.some((c) => c.url.includes('/api/v1/content/order') && c.status === 200)");
      check('admin: moving a recording up saves the order', saved);
      await open('/resources?view=categories');
      await waitFor(`(() => { const b = [...document.querySelectorAll('.subject-library .surah-library__surah')].find((x) => x.textContent.includes(${JSON.stringify('دورة موسمية')})); if (!b) return false; b.click(); return true; })()`);
      check('admin: the recordings keep that order after a reload', await waitFor(`document.querySelector('.subject-library .surah-track .surah-track__title')?.textContent.trim() === ${JSON.stringify(gen.secondTitle)}`));
    }
    await calendarState(role);
    // Exercise the actual logout endpoint and browser navigation; never reuse
    // the original cookie after rotation. This affects disposable users only.
    await evaluate("fetch('/api/v1/auth/logout', {method:'POST', headers:{'X-Requested-With':'XMLHttpRequest'}, credentials:'same-origin'})");
    await calendarState('anonymous');
  }
  await send('Network.clearBrowserCookies');
  await open('/resources');
  check('anonymous state is restored after role checks', await waitFor("window.__readerCalls.some(c => c.url.includes('/api/v1/library?') && c.status === 200 && !c.authorized)"));
  process.exitCode = finish();
} finally {
  browser?.close();
  chrome.kill('SIGTERM');
  const exited = await Promise.race([
    new Promise((resolve) => chrome.once('exit', () => resolve(true))),
    pause(3000).then(() => false),
  ]);
  if (!exited) {
    chrome.kill('SIGKILL');
    await new Promise((resolve) => chrome.once('exit', resolve));
  }
  // Only this process's mkdtemp-owned browser profile, never a user's profile.
  await rm(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}
