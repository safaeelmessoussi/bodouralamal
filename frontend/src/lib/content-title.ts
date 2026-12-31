/**
 * **R259 — a content title, built from its parts** (the Owner, 2026-10-30):
 *
 * «تسجيل صوتي تفسير سورة البقرة الجزء الثاني (من الحزب الثالث الى آخر السورة) الحصة 7 الجزء 2 تعريف الحمد»
 * «صورة 6 تفسير سورة الفاتحة الحصة 1 الجزء 2 تعريف الحمد»
 *
 * The format (with its page number), the Subject («تفسير» for تفسير القرآن),
 * «سورة X», the part of سورة البقرة, «الحصة n», «الجزء m», the description.
 * The format and the three numbers are NOT stored: they live in the title, so
 * an edit reads them back from it (`parseTitle`) and writes them again.
 */

export const TITLE_FORMATS = ['تسجيل صوتي', 'مطبوع', 'صورة', 'تسجيل فيديو'] as const;
export type TitleFormat = (typeof TITLE_FORMATS)[number];

/** The fields of the title that are not stored anywhere else; `''` is empty. */
export interface TitleNumbers {
  format: TitleFormat | '';
  page: string;
  session: string;
  part: string;
}

export const EMPTY_TITLE_NUMBERS: TitleNumbers = { format: '', page: '', session: '', part: '' };

/** The format a file suggests, by what it is. */
export function formatForKind(kind: string): TitleFormat | '' {
  if (kind === 'audio') return 'تسجيل صوتي';
  if (kind === 'video') return 'تسجيل فيديو';
  if (kind === 'image') return 'صورة';
  if (kind === 'pdf') return 'مطبوع';
  return '';
}

/** «تفسير القرآن» reads «تفسير» in a title; every other Subject reads whole. */
export function subjectWord(name: string): string {
  return name.trim() === 'تفسير القرآن' ? 'تفسير' : name.trim();
}

const digits = (value: string): string => value.replace(/[^\d]/g, '');

/** The title, from its parts; empty parts leave no trace. */
export function composeTitle(input: {
  numbers: TitleNumbers;
  subject: string;
  surahName: string | null;
  /** R265 — the part's name as the server gives it (`lib/surah-parts.ts`), or `''`. */
  surahPartLabel: string;
  description: string;
  /** R265 — the chosen session's date («الاثنين 9 نونبر 2026»), last; `''` for none. */
  sessionDate?: string;
}): string {
  const { numbers } = input;
  const page = digits(numbers.page);
  const session = digits(numbers.session);
  const part = digits(numbers.part);
  // A description's first line is what a title can hold.
  const description = (input.description.split('\n')[0] ?? '').trim();
  const text = [
    numbers.format === '' ? '' : [numbers.format, page].filter(Boolean).join(' '),
    subjectWord(input.subject),
    input.surahName ? `سورة ${input.surahName}` : '',
    input.surahName ? input.surahPartLabel.trim() : '',
    session === '' ? '' : `الحصة ${session}`,
    part === '' ? '' : `الجزء ${part}`,
    description,
  ]
    .filter((piece) => piece !== '')
    .join(' ');
  return endWithDate(text, input.sessionDate ?? '');
}

/** The server takes 120 (`content.validators.ts`). */
const TITLE_LIMIT = 120;

/**
 * A title within the limit, its session's date last. The text before the date
 * gives way, never the date: a verse as the description filled the 120
 * characters and pushed the date out of the title.
 */
function endWithDate(text: string, dateLabel: string): string {
  const date = dateLabel.trim();
  if (date === '') return text.slice(0, TITLE_LIMIT);
  const room = TITLE_LIMIT - date.length - 1;
  return [text.slice(0, room).trim(), date].filter((piece) => piece !== '').join(' ');
}

/**
 * The numbers a title holds, for an edit form. Only what is there is read: a
 * title written another way yields empty fields, never a guess. «الجزء الأول
 * (…)» and «الجزء الثاني (…)» (words) are the Surah's part; «الجزء 2» (a
 * number) is the lesson's.
 */
export function parseTitle(title: string): TitleNumbers {
  const text = title.replace(/\s+/g, ' ').trim();
  const format = TITLE_FORMATS.find((f) => text === f || text.startsWith(`${f} `)) ?? '';
  const page = format === '' ? '' : (new RegExp(`^${format} (\\d+)(?: |$)`).exec(text)?.[1] ?? '');
  const session = /(?:^| )الحصة (\d+)(?= |$)/.exec(text)?.[1] ?? '';
  const part = /(?:^| )الجزء (\d+)(?= |$)/.exec(text)?.[1] ?? '';
  return { format, page, session, part };
}

/** Arabic ordinals a file name may spell a session with, both genders. */
const ORDINALS: Record<string, number> = {
  الأولى: 1, الاولى: 1, الأول: 1, الاول: 1,
  الثانية: 2, الثاني: 2,
  الثالثة: 3, الثالث: 3,
  الرابعة: 4, الرابع: 4,
  الخامسة: 5, الخامس: 5,
  السادسة: 6, السادس: 6,
  السابعة: 7, السابع: 7,
  الثامنة: 8, الثامن: 8,
  التاسعة: 9, التاسع: 9,
  العاشرة: 10, العاشر: 10,
};
/** «الحادية عشرة» … «التاسعة عشرة»: the unit's ordinal before «عشرة/عشر». */
const TEEN_UNITS: Record<string, number> = {
  الحادية: 1, الحادي: 1, الثانية: 2, الثاني: 2, الثالثة: 3, الثالث: 3, الرابعة: 4, الرابع: 4,
  الخامسة: 5, الخامس: 5, السادسة: 6, السادس: 6, السابعة: 7, السابع: 7, الثامنة: 8, الثامن: 8,
  التاسعة: 9, التاسع: 9,
};

/**
 * **R260 — the numbers a file's own name already says** (the Owner, with
 * «Z0000121الحصة الأولى من تفسير سورة البقرة ج 1.mp3», «ح 7 ج 2 من تفسير سورة
 * ال عمران.mp3», «الحصة_الثالثة_تفسير_سورة_البقرة_ج2.mp3»): «الحصة n» or «ح n»
 * — a number or an ordinal word — is the session; «الجزء n» or «ج n» (a number)
 * is the session's part, never the Surah's; «صفحة n» or «ص n» is the page.
 * The format is the file's kind. Whatever the name does not say stays empty.
 */
export function parseFileName(name: string, kind: string): TitleNumbers {
  const text = ` ${name
    .replace(/\.[^.]+$/, '')
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[_\-.]+/g, ' ')
    .replace(/(\D)(\d)/g, '$1 $2')
    .replace(/(\d)(\D)/g, '$1 $2')
    .replace(/\s+/g, ' ')} `;
  const number = (pattern: RegExp): string => pattern.exec(text)?.[1] ?? '';
  let session = number(/ (?:الحصة|حصة|ح) (\d+) /);
  if (session === '') {
    const words = / (?:الحصة|حصة) (\S+)(?: (عشرة|عشر))? /.exec(text);
    if (words) {
      const value = words[2] ? (TEEN_UNITS[words[1]!] ?? 0) + 10 : ORDINALS[words[1]!];
      if (value) session = String(value);
    }
  }
  return {
    format: formatForKind(kind),
    page: number(/ (?:صفحة|الصفحة|ص) (\d+) /),
    session,
    part: number(/ (?:الجزء|جزء|ج) (\d+) /),
  };
}

/** An Arabic date at a title's end, as the platform writes one: «الاثنين 9 نونبر 2026». */
const TRAILING_DATE = /\s*(?:الأحد|الاثنين|الإثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت) \d{1,2} \S+ \d{4}$/;

/**
 * R265 — a title that ends with its session's date: a date already at the end
 * (typed, or a previous session's) is replaced, never doubled.
 */
export function withSessionDate(title: string, dateLabel: string): string {
  const bare = title.replace(TRAILING_DATE, '').trim();
  return endWithDate(bare, dateLabel);
}

/** The date a title ends with («الاثنين 9 نونبر 2026»), or `''`. */
export function trailingDate(title: string): string {
  return TRAILING_DATE.exec(title)?.[0].trim() ?? '';
}

/**
 * **R280 — a title shown above its own description** (the Owner, with a
 * recording whose title ended «… (إِنَّمَا وَلِيُّكُمُ … الَّذِينَ ي» over the
 * same verse in full). `composeTitle` ends a title with the description's
 * first line (R259), cut at 120 characters; where the description is shown
 * under the title, the title is read without it — whole, or the cut-short part
 * a 120-character title ends with. The stored title is untouched (search, the
 * edit form, a downloaded file's name read it). A session date after the
 * description stays.
 */
export function shownTitle(title: string, description: string | null | undefined): string {
  const line = (description ?? '').split('\n')[0]?.replace(/\s+/g, ' ').trim() ?? '';
  if (line === '') return title;
  const text = title.replace(/\s+/g, ' ').trim();
  const date = trailingDate(text);
  const bare = date === '' ? text : text.slice(0, text.length - date.length).trim();
  let rest: string | null = null;
  if (bare === line) rest = null;
  else if (bare.endsWith(` ${line}`)) rest = bare.slice(0, bare.length - line.length - 1);
  else if (title.trim().length >= TITLE_LIMIT - 1) {
    // Cut at 120 (119 when the cut fell on a space): what comes before the
    // date is the description's beginning.
    for (let cut = Math.min(line.length - 1, bare.length - 2); cut >= 1; cut -= 1) {
      if (bare.endsWith(` ${line.slice(0, cut).trim()}`) && line.slice(0, cut).trim().length === cut) {
        rest = bare.slice(0, bare.length - cut - 1);
        break;
      }
    }
  }
  if (rest === null || rest.trim() === '') return title;
  return [rest.trim(), date].filter((piece) => piece !== '').join(' ');
}

/** «الآية 53» at the end of a line of a description: the verse a lesson starts from. */
const VERSE = /(?:^|[^\p{L}\p{M}])الآية\s+(\d+)\s*[.،]?\s*$/mu;
/** A date anywhere in a title: «الأحد 20 شتنبر 2026 18:05», «2026-09-20». */
const ANY_DATE =
  /(?:الأحد|الاثنين|الإثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت) \d{1,2} \S+ \d{4}|\d{4}-\d{2}-\d{2}/;
const SESSION_NUMBER = /(^| )الحصة \d+(?= |$)/;
const PART_NUMBER = /(^| )الجزء \d+(?= |$)/;

/**
 * **An item's title as a reader sees it** (the Owner, 2026-12-31):
 *
 * «تسجيل صوتي تفسير سورة المائدة من الآية 53 الاثنين 14 دجنبر 2026»
 *
 * A recording is named by the verse it starts from (its description ends
 * «الآية 53») — and its part, where another recording of the session starts
 * from the same verse — else by its «الجزء n»; then its session's date. «الحصة n» says
 * which lesson only where no date does — a recording attached to no session —
 * or where there is nothing else to tell it by. Everything that is not a
 * recording reads `shownTitle`.
 *
 * Shown, never stored: the lists are ordered by the stored title's numbers
 * (`byTitle`) and the edit form reads them from it (`parseTitle`).
 */
export function itemTitle(item: {
  title: string;
  description: string | null;
  kind: string;
  session_date_label?: string | null;
  verse_shared?: boolean;
}): string {
  const shown = shownTitle(item.title, item.description);
  if (item.kind !== 'audio' && item.kind !== 'video') return shown;
  const text = shown.replace(/\s+/g, ' ').trim();
  const ending = trailingDate(text);
  // The title's own date first; a date elsewhere in it is not said twice.
  const date = ending !== '' ? ending : ANY_DATE.test(text) ? '' : (item.session_date_label ?? '').trim();
  let name = ending === '' ? text : text.slice(0, text.length - ending.length).trim();
  const western = (item.description ?? '').replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
  const verse = VERSE.exec(western)?.[1];
  if (verse !== undefined) {
    // Two recordings of one session from one verse: the part tells them apart.
    const part = item.verse_shared ? (PART_NUMBER.exec(name)?.[0].trim() ?? '') : '';
    const from = [`من الآية ${verse}`, part].filter((piece) => piece !== '').join(' ');
    name = PART_NUMBER.test(name) ? name.replace(PART_NUMBER, `$1${from}`) : `${name} ${from}`;
  }
  const told = verse !== undefined || PART_NUMBER.test(name);
  if (told && (date !== '' || ANY_DATE.test(text))) name = name.replace(SESSION_NUMBER, '').trim();
  return [name, date].filter((piece) => piece !== '').join(' ');
}
