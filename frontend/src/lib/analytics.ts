/**
 * **SRS Revision 278 — «الإحصائيات»: what this page reports about its own
 * visit** (the Owner, 2026-12-17: «as much details as possible … and clicks,
 * on any components of any page, to see if there is something never clicked
 * on»).
 *
 * Reported: each page opened (by its TEMPLATE — `/admin/schedules/:id` — never
 * an address naming a person or a file), how long it stayed visible and how
 * far it was scrolled, every component clicked, every component SHOWN (so a
 * component nobody clicks can be told from one nobody sees), what is typed in a
 * search box, each recording played, each file opened or downloaded.
 *
 * Not reported: who. A visit is a random id kept in this tab's
 * `sessionStorage` — no cookie, nothing that outlives the tab; a signed-in
 * visitor's token is sent so the server can count the visit by ROLE, and the
 * server stores the role, not the person (the Owner chose totals only).
 *
 * The statistics never get in the way: batches leave every ten seconds and
 * when the page is hidden, with `keepalive`, and every failure is silent.
 */

const ENDPOINT = '/api/v1/analytics/events';
const VISIT_KEY = 'bodour.visit';
const LANDED_KEY = 'bodour.visit.landed';
const SHOWN_KEY = 'bodour.visit.shown';
const FLUSH_MS = 10_000;
/**
 * R278 — «this device is not counted» (the Owner: «i don't want my usage to be
 * included in the report»). The one thing kept in `localStorage`, because it
 * must outlive the tab; set from «الإحصائيات», and it covers what a device
 * does before anyone signs in on it.
 */
const EXCLUDED_KEY = 'bodour.statistics.excluded';
const MAX_BATCH = 50;

type Kind = 'page_view' | 'page_leave' | 'click' | 'search' | 'play' | 'open' | 'download';

interface UsageEvent {
  kind: Kind;
  path: string;
  query?: string;
  target?: string;
  duration_ms?: number;
  scroll_pct?: number;
  ago_ms?: number;
  at: number;
}

let started = false;
let token: string | null = null;
const queue: UsageEvent[] = [];
const pendingShown = new Map<string, Set<string>>();
let sentShown = new Set<string>();
let currentPath = '';
let visibleSince = 0;
let visibleMs = 0;
let maxScroll = 0;
/**
 * Where this page was ARRIVED at, read when it loads: a page may rewrite its
 * own address before the first batch leaves (the calendar's filters do), and
 * the poster's `src=qr` would go with it.
 */
let arrival: { path: string; referrer: string | null; src: string | null } | null = null;

/** The session's current access token, so a visit is counted by its role. */
export function setAnalyticsToken(value: string | null): void {
  token = value;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A page's address as a template: ids become `:id`, numbers `:n`. */
export function pathTemplate(pathname: string): string {
  const segments = pathname.split('/').map((segment, i) => {
    if (i === 0 || segment === '') return segment;
    let decoded = segment;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      return ':x';
    }
    if (UUID.test(decoded)) return ':id';
    if (/^\d+$/.test(decoded)) return ':n';
    if (decoded.length > 40) return ':x';
    return decoded;
  });
  const joined = segments.join('/').replace(/\/+$/, '');
  return joined === '' ? '/' : joined;
}

function storage(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function randomId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  const hex = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

let memoryVisit: string | null = null;
function visitId(): string {
  const store = storage();
  const existing = store?.getItem(VISIT_KEY) ?? memoryVisit;
  if (existing && UUID.test(existing)) return existing;
  const fresh = randomId();
  memoryVisit = fresh;
  try {
    store?.setItem(VISIT_KEY, fresh);
  } catch {
    // private mode: the visit lives as long as this page
  }
  return fresh;
}

/* ── naming a component ───────────────────────────────────────────────── */

const INTERACTIVE =
  'a[href], button, [role="button"], [role="tab"], [role="menuitem"], [role="switch"], [role="link"], summary, select, input:not([type="hidden"]), textarea';

const clean = (text: string): string =>
  text
    .replace(/[\u0660-\u0669\u06F0-\u06F9\d]+/g, '#')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);

function labelOf(el: Element): string {
  const aria = el.getAttribute('aria-label') ?? el.getAttribute('title');
  if (aria) return clean(aria);
  const tag = el.tagName.toLowerCase();
  if (tag === 'input' || tag === 'select' || tag === 'textarea') {
    const field = el as HTMLInputElement;
    const labelled = field.labels?.[0]?.textContent ?? el.getAttribute('placeholder') ?? el.getAttribute('name') ?? '';
    return clean(labelled);
  }
  return clean((el as HTMLElement).innerText ?? el.textContent ?? '');
}

/**
 * A component's name in the totals: an explicit `data-analytics`, else its
 * kind and its visible label. Inside a table's rows, where a label can be a
 * person's name, a row's link counts as «row link» and only the row's own
 * actions (the same few words on every row) keep their label.
 */
export function componentKey(el: Element): string | null {
  const explicit = el.getAttribute('data-analytics');
  if (explicit) return clean(explicit);
  const tag = el.tagName.toLowerCase();
  const role = el.getAttribute('role');
  const type = tag === 'input' ? ((el as HTMLInputElement).type || 'text') : '';
  const kind =
    tag === 'a' || role === 'link'
      ? 'link'
      : role === 'tab'
        ? 'tab'
        : role === 'menuitem'
          ? 'menu'
          : role === 'switch'
            ? 'switch'
            : tag === 'select'
              ? 'select'
              : tag === 'summary'
                ? 'disclosure'
                : tag === 'textarea'
                  ? 'text'
                  : tag === 'input'
                    ? type === 'checkbox' || type === 'radio'
                      ? type
                      : type === 'search'
                        ? 'search'
                        : type === 'submit' || type === 'button'
                          ? 'button'
                          : 'input'
                    : 'button';
  const inRow = el.closest('tbody, [role="row"]') !== null && !el.classList.contains('row-action');
  if (inRow && (kind === 'link' || kind === 'button')) return `${kind}:(صف)`;
  let label = labelOf(el);
  // A dropdown's button reads «المادة: تفسير القرآن» — its name and its current
  // choice. Counted by its name, so one filter is one component, whatever is
  // chosen (and the date picker's button likewise).
  if (el.getAttribute('aria-haspopup') !== null && label.includes(':')) label = label.slice(0, label.indexOf(':')).trim();
  if (label === '' && kind === 'link' && tag === 'a') {
    try {
      const url = new URL((el as HTMLAnchorElement).href, window.location.href);
      label = url.origin === window.location.origin ? pathTemplate(url.pathname) : url.hostname;
    } catch {
      label = '';
    }
  }
  if (label === '') {
    const cls = (el.getAttribute('class') ?? '').split(/\s+/)[0] ?? '';
    label = cls ? `.${cls}` : '?';
  }
  return `${kind}:${label}`.slice(0, 120);
}

function isShown(el: Element): boolean {
  if (el.closest('[hidden], [aria-hidden="true"], dialog:not([open])')) return false;
  return el.getClientRects().length > 0;
}

/* ── the queue ────────────────────────────────────────────────────────── */

function push(event: Omit<UsageEvent, 'at' | 'path'> & { path?: string }): void {
  if (!started || excludedNow) return;
  queue.push({ ...event, path: event.path ?? currentPath, at: Date.now() });
  if (queue.length >= MAX_BATCH) flush();
}

/** Something a component did that no click shows: a file opened, a download. */
export function trackUsage(kind: 'open' | 'download' | 'play', contentId: string): void {
  push({ kind, target: contentId });
}

function flush(): void {
  if (!started || excludedNow || (queue.length === 0 && pendingShown.size === 0)) return;
  const events = queue.splice(0, MAX_BATCH);
  const shown = [...pendingShown.entries()].slice(0, 10).map(([path, targets]) => ({ path, targets: [...targets].slice(0, 300) }));
  pendingShown.clear();
  const store = storage();
  const landed = store?.getItem(LANDED_KEY) === visitId();
  const now = Date.now();
  const body = {
    visit_id: visitId(),
    ...(landed
      ? {}
      : {
          landing: arrival ?? {
            path: window.location.pathname,
            referrer: document.referrer || null,
            src: null,
          },
        }),
    events: events.map(({ at, ...e }) => ({ ...e, ago_ms: Math.min(Math.max(now - at, 0), 600_000) })),
    shown,
  };
  try {
    store?.setItem(LANDED_KEY, visitId());
    store?.setItem(SHOWN_KEY, JSON.stringify([...sentShown].slice(-3000)));
  } catch {
    // best effort
  }
  void fetch(ENDPOINT, {
    method: 'POST',
    keepalive: true,
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  }).catch(() => undefined);
  if (queue.length > 0) flush();
}

/* ── what the page reports ────────────────────────────────────────────── */

const QUERY_KEYS = ['surah_id', 'subject_id', 'view', 'tab', 'kind', 'level_id', 'category_id', 'src'];

function pageQuery(): string | undefined {
  const params = new URLSearchParams(window.location.search);
  const kept = QUERY_KEYS.filter((k) => params.get(k)).map((k) => `${k}=${params.get(k)}`);
  return kept.length > 0 ? kept.join('&') : undefined;
}

function scrollPct(): number {
  const doc = document.documentElement;
  const max = doc.scrollHeight - window.innerHeight;
  return max <= 0 ? 100 : Math.round((Math.min(window.scrollY, max) / max) * 100);
}

function collectShown(): void {
  for (const el of document.querySelectorAll(INTERACTIVE)) {
    if (!isShown(el)) continue;
    const key = componentKey(el);
    if (key === null) continue;
    const id = `${currentPath}\u0000${key}`;
    if (sentShown.has(id)) continue;
    sentShown.add(id);
    const set = pendingShown.get(currentPath) ?? new Set<string>();
    set.add(key);
    pendingShown.set(currentPath, set);
  }
}

/** Closes the visible stretch of the current page: time and depth so far. */
function leave(): void {
  if (currentPath === '') return;
  if (visibleSince > 0) visibleMs += Date.now() - visibleSince;
  visibleSince = document.visibilityState === 'visible' ? Date.now() : 0;
  if (visibleMs > 0) push({ kind: 'page_leave', duration_ms: Math.round(visibleMs), scroll_pct: maxScroll });
  visibleMs = 0;
}

function view(): void {
  const path = pathTemplate(window.location.pathname);
  if (path === currentPath) return;
  if (currentPath !== '') leave();
  currentPath = path;
  maxScroll = scrollPct();
  visibleMs = 0;
  visibleSince = document.visibilityState === 'visible' ? Date.now() : 0;
  const query = pageQuery();
  push({ kind: 'page_view', ...(query ? { query } : {}) });
  window.setTimeout(collectShown, 1500);
}

const searchTimers = new WeakMap<Element, number>();
const lastSearch = new WeakMap<Element, string>();

export function isDeviceExcluded(): boolean {
  try {
    return window.localStorage.getItem(EXCLUDED_KEY) === '1';
  } catch {
    return false;
  }
}

/** Keeps this browser's visits out of the counts (or back in), from now on. */
export function setDeviceExcluded(excluded: boolean): void {
  try {
    if (excluded) window.localStorage.setItem(EXCLUDED_KEY, '1');
    else window.localStorage.removeItem(EXCLUDED_KEY);
  } catch {
    // a private window forgets it when closed; nothing else to do
  }
  if (excluded) {
    queue.splice(0, queue.length);
    pendingShown.clear();
  }
  excludedNow = excluded;
}

let excludedNow = false;

export function startAnalytics(): void {
  if (started || typeof window === 'undefined') return;
  excludedNow = isDeviceExcluded();
  started = true;
  arrival = {
    path: window.location.pathname,
    referrer: document.referrer || null,
    src: new URLSearchParams(window.location.search).get('src'),
  };
  try {
    const raw = storage()?.getItem(SHOWN_KEY);
    if (raw) sentShown = new Set(JSON.parse(raw) as string[]);
  } catch {
    sentShown = new Set();
  }

  view();

  // A page that changes its address without reloading.
  for (const method of ['pushState', 'replaceState'] as const) {
    const original = window.history[method].bind(window.history);
    window.history[method] = ((...args: Parameters<History['pushState']>) => {
      original(...args);
      view();
    }) as History['pushState'];
  }
  window.addEventListener('popstate', view);

  document.addEventListener(
    'click',
    (event) => {
      const el = (event.target as Element | null)?.closest?.(INTERACTIVE);
      if (!el) return;
      const key = componentKey(el);
      if (key !== null) push({ kind: 'click', target: key });
    },
    true,
  );

  // What is typed in a search box, once the typing pauses.
  document.addEventListener(
    'input',
    (event) => {
      const el = event.target;
      if (!(el instanceof HTMLInputElement) || el.type !== 'search') return;
      window.clearTimeout(searchTimers.get(el));
      searchTimers.set(
        el,
        window.setTimeout(() => {
          const term = el.value.replace(/\s+/g, ' ').trim().slice(0, 80);
          if (term.length < 2 || lastSearch.get(el) === term) return;
          lastSearch.set(el, term);
          push({ kind: 'search', target: term });
        }, 1500),
      );
    },
    true,
  );

  // A recording played: the player names its content.
  document.addEventListener(
    'play',
    (event) => {
      const el = event.target as HTMLElement | null;
      const id = el?.closest?.('[data-content-id]')?.getAttribute('data-content-id');
      if (id) push({ kind: 'play', target: id });
    },
    true,
  );

  window.addEventListener('scroll', () => {
    maxScroll = Math.max(maxScroll, scrollPct());
  }, { passive: true });

  // Components that appear later — a dialog, a tab, a loaded list.
  let pending = 0;
  let runs = 0;
  new MutationObserver(() => {
    if (pending !== 0 || runs > 40) return;
    pending = window.setTimeout(() => {
      pending = 0;
      runs += 1;
      collectShown();
    }, 1200);
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'hidden'] });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      leave();
      flush();
    } else {
      visibleSince = Date.now();
    }
  });
  window.addEventListener('pagehide', () => {
    if (document.visibilityState === 'visible') leave();
    flush();
  });
  window.setInterval(flush, FLUSH_MS);
}
