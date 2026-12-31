import { api, ApiError } from '../lib/api.js';
import { classifyError } from '../lib/error-classes.js';
import type { Occurrence } from './calendar.js';

/**
 * The educational-content adapter (§4.9, §5.2, TD-3.13).
 *
 * **Backed by the real `GET /library` since Revision 43 landed it.** The mock
 * this file used to carry promised that *"swapping the mock for real `api()`
 * calls is a change to the two exported functions and to nothing else"*, and
 * that is what happened: every type below, and every component and page reading
 * them, is unchanged.
 *
 * ## Two things the endpoint does not carry, and what happens to them
 *
 * **`teacher_display_name` is always `null`.** `EducationalContent` has **no
 * uploader field** — §7 defines none, and adding one is a schema decision the
 * Document Owner has not taken (it is recorded as deferred). The key stays on
 * the type so a client coded against §5.2 finds it where the specification says
 * it is, and the card renders nothing rather than a guess.
 *
 * **`kind` is derived here from the MIME type.** The mock argued this belonged
 * server-side; on reflection it does not. §14.6 defines *presentation*
 * behaviour per class — PDFs inline, audio in place, office files
 * download-only — and presentation is the client's job (§1.1 gives the server
 * authority over decisions, not over rendering). One mapping in one module
 * keeps that true without a column that would have to be kept in step with the
 * MIME allow-list.
 *
 * ## The level index lists only Levels that HOLD content
 *
 * It used to list every Level the calendar bootstrap publishes, so the index
 * offered a card for each of the twenty-one whether or not any held an item, and
 * every empty one opened onto nothing. A directory that lists what does not
 * exist is worse than a short directory: it spends the reader's attention on
 * doors that do not open.
 *
 * The index is now **derived from the library rows themselves**. `GET /library`
 * carries the §5.2 headings on every row, so grouping them *is* the index — and
 * the counts §5.2's cards asked for come with it rather than being approximated
 * or omitted. The read is paged to the end; see `fetchAllLibraryRows`.
 */

/* ── The contract shape ──────────────────────────────────────────────────── */

/**
 * How a file is *presented*, derived server-side from its MIME type.
 *
 * A presentation class rather than a file extension, because §14.6 defines
 * behaviour per class: PDFs open inline, audio and video play in place, images
 * open in a lightbox, and **office files are download-only in the MVP**. The
 * client should never have to map MIME strings to behaviour itself — one
 * mapping, server-side, is what keeps a new accepted MIME type from silently
 * rendering as "unknown" in the interface.
 */
export type ContentKind = 'pdf' | 'video' | 'audio' | 'image' | 'document';

export interface ContentItem {
  id: string;
  title: string;
  /** R258 — its place among its Subject's items (`PUT /content/order`); absent or null: title order. */
  display_order?: number | null;
  description: string | null;
  kind: ContentKind;
  /** The declared MIME type, for the `<source>` element and the download name. */
  mime_type: string;
  /** Bytes. `null` where the size is genuinely unknown rather than zero. */
  size_bytes: number | null;
  /** Publication date, `YYYY-MM-DD` local calendar date (TD-11) — never an instant. */
  published_on: string;
  /**
   * **Already resolved by the backend**, per §7's Public display identity
   * invariant — the single statement of that rule. Render it verbatim; this type
   * deliberately carries no other name field, so there is nothing here to choose
   * between (§20 rule 21).
   *
   * `null` where no instructor is attributed to the item.
   */
  teacher_display_name: string | null;
  /** R215 — the capacity that person made it in; `null` when none is said. */
  author_role?: 'teacher' | 'assistant' | 'admin' | 'student' | null;
  /** R235 — «الأستاذة فاطمة بوخبزى» for a teaching author (the server's words). */
  author_title?: string | null;
  /** R215 — their id, for staff (the edit form); `null` for everyone else. */
  author_id?: string | null;
  /** Optional subject label. A BADGE, not a hierarchy tier — see the note in
   *  `resources.tsx` about §5.2's third tier. */
  subject_name: string | null;
  /** R167 §5 — addressed to EVERY Level of its Category («كل مستويات الفئة»). */
  whole_category: boolean;
  /** R223 — a public audio's stable address: its player shows at once and
   *  plays in one click; absent/`null` mints through `download-url`. */
  stream_url?: string | null;
  /** R247 — the academic year it was filed in («حسب السورة» groups by it). */
  academic_year_label?: string;
  /** R247/R265 — on an image: every recording it is a page of, with its place there. */
  pages_of?: PageOf[];
  /** R263 — an image cut from a «مطبوع». */
  print_page?: boolean;
  /** R247 — the class sessions it is attached to; a session's images are
   *  the slides of its recordings. */
  session_ids?: string[];
  /** The first of those sessions' date, in the server's words («الاثنين 14 دجنبر 2026»). */
  session_date_label?: string | null;
  /** Another recording of the same session starts from the same verse. */
  verse_shared?: boolean;
}

export interface BranchGroup {
  /** `null` is the Global / بدون فرع scope (§4.9, BR-20), which sorts first. */
  branch_id: string | null;
  branch_name: string | null;
  items: ContentItem[];
}

export interface YearGroup {
  academic_year_id: string;
  /** `YYYY-YYYY` (TD-6). */
  label: string;
  is_current: boolean;
  branches: BranchGroup[];
}

/** One level as it appears on the library index. */
export interface LevelSummary {
  /**
   * R167 §5 — `whole_category` is the shelf of what was made for EVERY Level of
   * a Category. It is a Category's shelf, so `level_id` then carries the
   * CATEGORY id and `level_name` is empty: the page names it.
   */
  kind: 'level' | 'whole_category';
  level_id: string;
  level_name: string;
  category_id: string;
  category_name: string;
  description: string | null;
  /**
   * Real counts, from the rows the index is built out of.
   *
   * They were `null` while the index came from the calendar bootstrap, where no
   * aggregate existed and page-one arithmetic would have been a guess. Counting
   * the content the index is *derived from* is not a guess — and a Level with a
   * count of zero never appears at all, because it is not in the library.
   */
  content_count: number | null;
  academic_year_count: number | null;
}

export interface LevelContent {
  level_id: string;
  level_name: string;
  category_name: string;
  description: string | null;
  years: YearGroup[];
}

/* ── The whole library at once (the Owner, 2026-09-25) ──────────────────── */

/** One item's place on every axis a reader may filter by. */
/** R265 — one recording an image is a page of, and its place among that recording's pages. */
export interface PageOf {
  recording_id: string;
  position: number;
}

/** R247/R265 — is this image a page of some recording? */
export function isPage(item: { pages_of?: readonly PageOf[] }): boolean {
  return (item.pages_of?.length ?? 0) > 0;
}

/** R265 — its place among `recording`'s pages, or `null` when it is not one of them. */
export function pagePosition(item: { pages_of?: readonly PageOf[] }, recording: string): number | null {
  return item.pages_of?.find((page) => page.recording_id === recording)?.position ?? null;
}

export interface LibraryEntry {
  item: ContentItem;
  category_id: string;
  category_name: string;
  /** `category:<id>` for «كل مستويات الفئة», else the Level id. */
  shelf_key: string;
  shelf_kind: 'level' | 'whole_category';
  level_id: string;
  level_name: string;
  academic_year_id: string;
  academic_year_label: string;
  branch_id: string | null;
  branch_name: string | null;
  /** R195 — `null` is «عام»: what a class of all its Level's Subjects produced. */
  subject_id: string | null;
  subject_name: string | null;
  /** R177 §7 — the one Surah the item is about, or none. */
  surah_id: number | null;
  surah_name: string | null;
  /** R256 — a «دورة موسمية» / a Subject of every Level of the Category («محتوى عام»). */
  subject_seasonal: boolean;
  subject_shared: boolean;
}

/**
 * Every visible row, one entry per shelf and branch it belongs to (an item
 * filed for several Levels appears under each — R169 §10; for several
 * branches, under each — R198 §2). The page groups and filters
 * these itself: the rows are already all fetched for the index, so a second
 * request per Level bought nothing.
 */
export async function fetchLibraryEntries(token: string | null = null): Promise<LibraryEntry[]> {
  const rows = await fetchAllLibraryRows(token);
  const entries: LibraryEntry[] = [];
  for (const row of rows) {
    const item: ContentItem = {
      id: row.id,
      title: row.title,
      description: row.description,
      kind: kindOf(row.mime_type),
      mime_type: row.mime_type,
      size_bytes: row.size_bytes,
      published_on: row.created_at.slice(0, 10),
      // R215 — who made it, under their public name (resolved by the server).
      teacher_display_name: row.author_name ?? null,
      author_role: (row.author_role as ContentItem['author_role']) ?? null,
      author_title: row.author_title ?? null,
      author_id: row.author_id ?? null,
      subject_name: row.subject_name,
      whole_category: row.whole_category,
      stream_url: row.stream_url ?? null,
      academic_year_label: row.academic_year_label,
      pages_of: row.pages_of ?? [],
      print_page: row.print_page ?? false,
      session_ids: row.session_ids ?? [],
      session_date_label: row.session_date_label ?? null,
      verse_shared: row.verse_shared ?? false,
      display_order: row.display_order ?? null,
    };
    const shelves = row.whole_category
      ? [{ key: `category:${row.category_id}`, kind: 'whole_category' as const, id: row.category_id, name: '' }]
      : [
          { key: row.level_id, kind: 'level' as const, id: row.level_id, name: row.level_name },
          ...(row.additional_levels ?? []).map((l) => ({ key: l.id, kind: 'level' as const, id: l.id, name: l.name })),
        ];
    // R198 §2 — and under each branch it is filed for (home first).
    const branchesOf = [
      { id: row.branch_id, name: row.branch_name },
      ...(row.branch_id === null ? [] : (row.additional_branches ?? [])),
    ];
    for (const shelf of shelves) for (const branch of branchesOf) {
      entries.push({
        item,
        category_id: row.category_id,
        category_name: row.category_name,
        shelf_key: shelf.key,
        shelf_kind: shelf.kind,
        level_id: shelf.id,
        level_name: shelf.name,
        academic_year_id: row.academic_year_id,
        academic_year_label: row.academic_year_label,
        branch_id: branch.id,
        branch_name: branch.name,
        subject_id: row.subject_id,
        subject_name: row.subject_name,
        surah_id: row.surah_id ?? null,
        surah_name: row.surah_name ?? null,
        subject_seasonal: row.subject_seasonal ?? false,
        subject_shared: row.subject_shared ?? false,
      });
    }
  }
  return entries;
}

/* ── The two calls the pages make ────────────────────────────────────────── */

/**
 * Page 1: every level that currently HAS content, with its counts.
 *
 * One request rather than one per level — the counts are what the cards show, and
 * fetching them per level would be an N+1 on a public page.
 *
 * **Levels with no content are absent from the response, not filtered here.** A
 * client filtering a list it was handed is the pattern §4.4 forbids for the
 * calendar's levels, and the same reasoning applies: the server decides what
 * exists.
 */
export async function fetchContentLevels(token: string | null = null): Promise<LevelSummary[]> {
  // **Derived from the content itself, not from the curriculum.**
  //
  // This used to list every Level the calendar bootstrap publishes, so the index
  // offered a card for each of the twenty-one Levels whether or not any held a
  // single item — and every empty one opened onto nothing. A directory that
  // lists what does not exist is worse than a short directory: it spends the
  // reader's attention on doors that do not open.
  //
  // `GET /library` already carries the §5.2 headings on every row
  // (`level_name`, `category_id`, `category_name`), so grouping the rows *is*
  // the index, and the counts come with it rather than being approximated. The
  // server still decides what exists — the tier rules, the BR-2 consent gate
  // and the §5.2 ordering are all applied before this sees a row.
  const rows = await fetchAllLibraryRows(token);

  const byLevel = new Map<string, LevelSummary & { years: Set<string> }>();
  for (const row of rows) {
    // What was made for every Level of a Category is counted on the Category's
    // own shelf — never on the one Level it happens to be filed under. An item
    // that belongs to SEVERAL Levels (R169 §10) is on each of their shelves,
    // because that is where a reader of any of them looks for it.
    const shelves: { key: string; kind: 'level' | 'whole_category'; id: string; name: string }[] =
      row.whole_category
        ? [{ key: `category:${row.category_id}`, kind: 'whole_category', id: row.category_id, name: '' }]
        : [
            { key: row.level_id, kind: 'level', id: row.level_id, name: row.level_name },
            ...(row.additional_levels ?? []).map((level) => ({
              key: level.id,
              kind: 'level' as const,
              id: level.id,
              name: level.name,
            })),
          ];
    for (const shelf of shelves) {
      let entry = byLevel.get(shelf.key);
      if (!entry) {
        entry = {
          kind: shelf.kind,
          level_id: shelf.id,
          level_name: shelf.name,
          category_id: row.category_id,
          category_name: row.category_name,
          description: null,
          content_count: 0,
          academic_year_count: 0,
          years: new Set<string>(),
        };
        byLevel.set(shelf.key, entry);
      }
      entry.content_count = (entry.content_count ?? 0) + 1;
      entry.years.add(row.academic_year_id);
    }
  }

  return [...byLevel.values()].map(({ years, ...level }) => ({
    ...level,
    // **Real counts now, not `null`.** The earlier note said no aggregate
    // existed and an approximation would be worse than an absence — true while
    // the index came from the bootstrap. Counting the rows the index is built
    // from is not an approximation.
    academic_year_count: years.size,
  }));
}

/**
 * Every library row the caller may see, paged through.
 *
 * TD-10 caps a page at 100, so this follows `meta.total` to the last row: a
 * ceiling here once dropped every item past the thousandth without a word. It
 * ends at the server's total, or at an empty page should the total be wrong.
 *
 * One page that fails would lose all the others, so a page met by an outage or
 * a dropped connection is asked again before the whole read is given up.
 */
async function fetchAllLibraryRows(token: string | null, filter = ''): Promise<LibraryItemWire[]> {
  const rows: LibraryItemWire[] = [];
  let page = 1;
  let total = Infinity;
  while (rows.length < total) {
    const body = await fetchLibraryPage(
      `/library?page=${String(page)}&page_size=${String(MAX_PAGE_SIZE)}${filter}`,
      token,
    );
    total = body.meta.total;
    rows.push(...body.data);
    if (body.data.length === 0) break;
    page += 1;
  }
  return rows;
}

const PAGE_RETRY_WAITS_MS = [1000, 3000];

interface LibraryPageWire {
  data: LibraryItemWire[];
  meta: { total: number };
}

async function fetchLibraryPage(path: string, token: string | null): Promise<LibraryPageWire> {
  for (const wait of PAGE_RETRY_WAITS_MS) {
    try {
      return await api<LibraryPageWire>(path, { token });
    } catch (error) {
      // A refusal is an answer; `api()` has already waited out a `429`.
      const kind = classifyError(error);
      if (kind !== 'offline' && kind !== 'server') throw error;
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
  return api<LibraryPageWire>(path, { token });
}

/**
 * R265 — every image of a Level (and Surah), page after page: a «مطبوع» cut
 * into pages holds more than one page of the list (البقرة: 186).
 */
export async function fetchLibraryImages(
  levelId: string,
  surahId: number | null,
  token: string | null,
): Promise<{ id: string; title: string }[]> {
  const surah = surahId === null ? '' : `&surah_id=${String(surahId)}`;
  const rows = await fetchAllLibraryRows(token, `&level_id=${encodeURIComponent(levelId)}${surah}&kind=image`);
  return rows.map((row) => ({ id: row.id, title: row.title }));
}

/** TD-10 caps a page at 100. The library is filtered to one Level here, so this
 *  is a bound on how much one Level may hold before the view truncates — stated
 *  rather than assumed infinite. */
const MAX_PAGE_SIZE = 100;

/** §14.6 maps a MIME type to how the item is PRESENTED. Unknown types fall to
 *  `document`, which is download-only — the safe end of the range. */
export function kindOf(mime: string): ContentKind {
  if (mime === 'application/pdf') return 'pdf';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('image/')) return 'image';
  return 'document';
}

/** One item as `GET /library` sends it (TD-3.13). */
interface LibraryItemWire {
  id: string;
  title: string;
  description: string | null;
  visibility: string;
  /** R215 — who made it (public name), in which capacity, and (staff only) who. */
  author_name?: string | null;
  author_role?: string | null;
  author_title?: string | null;
  author_id?: string | null;
  level_id: string;
  whole_category: boolean;
  /** R169 §10 — the item's OTHER Levels (`level_id` is its home), in the
   *  Levels' own order. `[]` for an item that belongs to one Level. */
  additional_levels?: { id: string; name: string }[];
  /** R198 §2 — the item's OTHER branches; `branch_id` is its home. */
  additional_branches?: { id: string; name: string }[];
  /** R195 — `null` is «عام». */
  subject_id: string | null;
  academic_year_id: string;
  branch_id: string | null;
  mime_type: string;
  size_bytes: number;
  created_at: string;
  category_id: string;
  category_name: string;
  level_name: string;
  subject_name: string | null;
  academic_year_label: string;
  branch_name: string | null;
  /** R177 §7 — the one Surah, or none; optional while a server older than it could answer. */
  surah_id?: number | null;
  surah_name?: string | null;
  /** R256 — absent from a server older than it. */
  subject_seasonal?: boolean;
  /** R258 — absent from a server older than it. */
  display_order?: number | null;
  subject_shared?: boolean;
  /** R223 — a public audio's stable address. */
  stream_url?: string | null;
  /** R247/R265 — absent from a server older than it. */
  pages_of?: PageOf[];
  session_ids?: string[];
  session_date_label?: string | null;
  /** Another recording of the same session starts from the same verse. */
  verse_shared?: boolean;
  /** R263 — absent from a server older than it. */
  print_page?: boolean;
}

/**
 * R263 — a page cut from a «مطبوع» reaches a reader only beside a recording
 * it is a page of; until it is attached it waits in «مكتبة المحتوى».
 */
export function withoutWaitingPages(rows: readonly LibraryEntry[]): LibraryEntry[] {
  return rows.filter((row) => !row.item.print_page || isPage(row.item));
}

/**
 * Page 2: one level's content, grouped **year → branch** (§5.2).
 *
 * **The grouping is done here, from a flat list.** TD-3.13 specifies one
 * filtered paginated route and no nested shape, so the hierarchy §5.2 describes
 * is a rendering of what the server returned — not a second contract. The
 * server still decides *which items exist*: the tier rules, the BR-2 consent
 * gate and the own-branch-first ordering are all applied before this sees a row.
 *
 * **Branch order is preserved from the response, not re-sorted.** §5.2 orders
 * own branch → Global → other branches for a signed-in reader, and that decision
 * is the server's; re-sorting here would be a second implementation of it.
 */
export async function fetchLevelContent(levelId: string, token: string | null = null): Promise<LevelContent | null> {
  return shelfOf(`level_id=${encodeURIComponent(levelId)}`, levelId, false, token);
}

/**
 * R167 §5 — «كل مستويات الفئة»: what was made for EVERY Level of one Category.
 * The same shelf a Level has, grouped the same way, read through the same
 * route; `level_name` is empty because the page names this shelf itself.
 */
export async function fetchCategoryWideContent(
  categoryId: string,
  token: string | null = null,
): Promise<LevelContent | null> {
  return shelfOf(
    `category_id=${encodeURIComponent(categoryId)}&whole_category=true`,
    categoryId,
    true,
    token,
  );
}

async function shelfOf(
  query: string,
  shelfId: string,
  categoryWide: boolean,
  token: string | null,
): Promise<LevelContent | null> {
  const body = await api<{ data: LibraryItemWire[]; meta: { total: number } }>(
    `/library?${query}&page_size=${MAX_PAGE_SIZE}`,
    { token },
  );
  const rows = body.data;
  if (rows.length === 0) return null;

  const years: YearGroup[] = [];
  for (const row of rows) {
    let year = years.find((y) => y.academic_year_id === row.academic_year_id);
    if (!year) {
      year = {
        academic_year_id: row.academic_year_id,
        label: row.academic_year_label,
        // No public source says which year is current, and guessing from the
        // label would be a second answer to a question `is_current` already
        // owns. Absent is the honest value.
        is_current: false,
        branches: [],
      };
      years.push(year);
    }
    let branch = year.branches.find((b) => b.branch_id === row.branch_id);
    if (!branch) {
      branch = { branch_id: row.branch_id, branch_name: row.branch_name, items: [] };
      year.branches.push(branch);
    }
    branch.items.push({
      id: row.id,
      title: row.title,
      description: row.description,
      kind: kindOf(row.mime_type),
      mime_type: row.mime_type,
      size_bytes: row.size_bytes,
      // TD-11: an upload is an instant; the card shows the calendar date of it.
      published_on: row.created_at.slice(0, 10),
      // R215 — who made it, under their public name (resolved by the server).
      teacher_display_name: row.author_name ?? null,
      author_role: (row.author_role as ContentItem['author_role']) ?? null,
      author_title: row.author_title ?? null,
      author_id: row.author_id ?? null,
      subject_name: row.subject_name,
      whole_category: row.whole_category,
      session_date_label: row.session_date_label ?? null,
      verse_shared: row.verse_shared ?? false,
    });
  }

  const first = rows[0]!;
  return {
    level_id: shelfId,
    level_name: categoryWide ? '' : first.level_name,
    category_name: first.category_name,
    description: null,
    years,
  };
}

/**
 * The download or preview URL for one item.
 *
 * In production this is **not** a URL the client can construct. Private content
 * is reachable only through a short-lived presigned GET minted after a
 * server-side permission check (§3.1, TD-12), which is why this is an async call
 * and not a field on `ContentItem`: a URL that expires in ten minutes must be
 * fetched when it is used, not when the list is drawn.
 */
/** R258 — one Subject's items in the order wanted (each takes 1…n). */
export async function saveContentOrder(ids: readonly string[], token: string | null): Promise<void> {
  await api('/content/order', { method: 'PUT', token, body: { ids } });
}

export async function fetchContentUrl(
  contentId: string,
  token?: string | null,
  activeChildId?: string | null,
  /** `'attachment'` mints a URL that forces a real save-to-disk rather than
   *  the in-place rendering the previewer's own surfaces need. */
  disposition: 'inline' | 'attachment' = 'inline',
): Promise<string | null> {
  try {
    const query = disposition === 'attachment' ? '?disposition=attachment' : '';
    const body = await api<{ url: string; expires_in: number }>(
      `/content/${encodeURIComponent(contentId)}/download-url${query}`,
      { ...(token ? { token } : {}), ...(activeChildId ? { activeChildId } : {}) },
    );
    return body.url;
  } catch (error) {
    // §4.9's tiers are applied server-side and out-of-scope content answers 404
    // rather than 403 (§20 rule 17), so a refusal here is indistinguishable from
    // a missing item **by design**. `null` is what the preview dialog already
    // renders as "not available", and the client must not try to say more —
    // guessing which of the two it was is exactly the existence leak the uniform
    // status exists to close.
    if (error instanceof ApiError && [401, 403, 404].includes(error.status)) return null;
    throw error;
  }
}


/**
 * `GET /library/{id}/sessions` — **which class sessions reference this content.**
 *
 * `SessionContent` read backwards. §4.9 says content is *referenced, never
 * owned* — *"one semester PDF is referenced by every session that uses it"* — and
 * this is the other half of that sentence. **No new relationship**: it projects
 * rows the join already holds.
 *
 * **Both resources gate independently (R109).** The content must be visible,
 * and the returned Sessions separately pass the calendar tier. Publishing a
 * file never publishes the private class that used it.
 */
export async function fetchContentSessions(
  contentId: string,
  token: string | null,
): Promise<Occurrence[]> {
  return (
    await api<{ data: Occurrence[] }>(`/library/${contentId}/sessions`, { token })
  ).data;
}

/** R247 — one page of a recording's «مطبوع». */
export interface RecordingSlide {
  id: string;
  title: string;
  position: number;
}

/** `GET /content/{id}/slides` (R247) — the recording's pages, in order. */
export async function fetchRecordingSlides(recordingId: string, token: string | null): Promise<RecordingSlide[]> {
  return (await api<{ data: RecordingSlide[] }>(`/content/${encodeURIComponent(recordingId)}/slides`, { token })).data;
}

/** `PUT /content/{id}/slides` (R247) — the whole ordered list; `[]` clears it. */
export async function saveRecordingSlides(
  recordingId: string,
  slideIds: readonly string[],
  token: string | null,
): Promise<RecordingSlide[]> {
  return (
    await api<{ data: RecordingSlide[] }>(`/content/${encodeURIComponent(recordingId)}/slides`, {
      token,
      method: 'PUT',
      body: { slide_ids: slideIds },
    })
  ).data;
}

/** R265 — a class session an item may be attached to (`GET /content/session-choices`). */
export interface SessionChoice {
  id: string;
  date: string;
  start_time: string | null;
  title: string;
  /** «الاثنين 9 نونبر 2026» — what a title built for it ends with. */
  date_label: string;
}

export interface SessionChoiceFilter {
  levelId: string;
  academicYearId: string;
  subjectId?: string;
  surahId?: number | null;
  branchId?: string;
}

/** R265 — the sessions the caller may attach an item to, narrowed by its form, newest first. */
export async function fetchSessionChoices(filter: SessionChoiceFilter, token: string | null): Promise<SessionChoice[]> {
  const query = new URLSearchParams({ level_id: filter.levelId, academic_year_id: filter.academicYearId });
  if (filter.subjectId) query.set('subject_id', filter.subjectId);
  if (filter.surahId !== undefined && filter.surahId !== null) query.set('surah_id', String(filter.surahId));
  if (filter.branchId) query.set('branch_id', filter.branchId);
  return (await api<{ data: SessionChoice[] }>(`/content/session-choices?${query.toString()}`, { token })).data;
}
