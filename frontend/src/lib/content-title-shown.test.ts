import { describe, expect, it } from 'vitest';

import { composeTitle, itemTitle, shownTitle, withSessionDate } from './content-title.js';

/** R280 — the title shown above its own description does not repeat it. */
describe('shownTitle', () => {
  const numbers = { format: 'تسجيل صوتي' as const, page: '', session: '5', part: '2' };
  const base = { numbers, subject: 'تفسير القرآن', surahName: 'المائدة', surahPartLabel: '' };

  it('drops a description the title ends with', () => {
    const description = 'تعريف الحمد';
    const title = composeTitle({ ...base, description });
    expect(title).toBe('تسجيل صوتي تفسير سورة المائدة الحصة 5 الجزء 2 تعريف الحمد');
    expect(shownTitle(title, description)).toBe('تسجيل صوتي تفسير سورة المائدة الحصة 5 الجزء 2');
  });

  it('drops the cut-short beginning of a long description (the 120-character title)', () => {
    const description =
      '(إِنَّمَا وَلِيُّكُمُ اللَّهُ وَرَسُولُهُ وَالَّذِينَ آمَنُوا الَّذِينَ يُقِيمُونَ الصَّلَاةَ وَيُؤْتُونَ الزَّكَاةَ وَهُمْ رَاكِعُونَ) الآية 57';
    const title = composeTitle({ ...base, description });
    expect(title.length).toBe(120);
    expect(shownTitle(title, description)).toBe('تسجيل صوتي تفسير سورة المائدة الحصة 5 الجزء 2');
  });

  it('keeps the session date that follows the description', () => {
    const description = 'تعريف الحمد';
    const title = composeTitle({ ...base, description, sessionDate: 'الاثنين 9 نونبر 2026' });
    expect(shownTitle(title, description)).toBe('تسجيل صوتي تفسير سورة المائدة الحصة 5 الجزء 2 الاثنين 9 نونبر 2026');
  });

  it('reads only the first line of a description, as the title was built', () => {
    const title = composeTitle({ ...base, description: 'تعريف الحمد\nسطر ثان' });
    expect(shownTitle(title, 'تعريف الحمد\nسطر ثان')).toBe('تسجيل صوتي تفسير سورة المائدة الحصة 5 الجزء 2');
  });

  it('leaves a title alone when it does not end with the description', () => {
    expect(shownTitle('درس في الفقه', 'تعريف الحمد')).toBe('درس في الفقه');
    expect(shownTitle('درس في الفقه', null)).toBe('درس في الفقه');
    // A short title is not cut: a matching last word is not a cut-short description.
    expect(shownTitle('تفسير سورة الفاتحة تعريف', 'تعريف الحمد')).toBe('تفسير سورة الفاتحة تعريف');
  });

  it('never empties a title that is the description alone', () => {
    expect(shownTitle('تعريف الحمد', 'تعريف الحمد')).toBe('تعريف الحمد');
  });
});

const VERSE_53 =
  '﴿يَا أَيُّهَا الَّذِينَ آمَنُوا لَا تَتَّخِذُوا الْيَهُودَ وَالنَّصَارَىٰ أَوْلِيَاءَ ۘ بَعْضُهُمْ أَوْلِيَاءُ بَعْضٍ ۚ وَمَن يَتَوَلَّهُم مِّنكُمْ فَإِنَّهُ مِنْهُمْ ۗ إِنَّ اللَّهَ لَا يَهْدِي الْقَوْمَ الظَّالِمِينَ﴾ الآية 53';
const DATE = 'الاثنين 14 دجنبر 2026';

/** A recording's title as a reader sees it (the Owner, 2026-12-31). */
describe('itemTitle', () => {
  const recording = (title: string, description: string | null = null, session_date_label: string | null = null, kind = 'audio') =>
    itemTitle({ title, description, kind, session_date_label });
  const cut = 'تسجيل صوتي تفسير سورة المائدة الحصة 5 الجزء 1 ﴿يَا أَيُّهَا الَّذِينَ آمَنُوا لَا تَتَّخِذُوا الْيَهُودَ وَالنَّصَارَىٰ';

  it('names it by its verse, then its session date, where the stored title was cut at 120', () => {
    // As stored on the live site: the cut fell on a space, so 119 characters.
    expect(cut.length).toBe(119);
    expect(recording(cut, VERSE_53, DATE)).toBe(`تسجيل صوتي تفسير سورة المائدة من الآية 53 ${DATE}`);
  });

  it('says its part too where another recording of the session starts from the same verse', () => {
    const item = { title: cut, description: VERSE_53, kind: 'audio', session_date_label: DATE, verse_shared: true };
    expect(itemTitle(item)).toBe(`تسجيل صوتي تفسير سورة المائدة من الآية 53 الجزء 1 ${DATE}`);
    expect(itemTitle({ ...item, title: 'تسجيل صوتي تفسير سورة المائدة الحصة 5' })).toBe(`تسجيل صوتي تفسير سورة المائدة من الآية 53 ${DATE}`);
  });

  it('names it by its part where the description says no verse', () => {
    expect(recording('تسجيل صوتي تفسير سورة المائدة الحصة 4 الجزء 7 الاثنين 9 نونبر 2026', null, 'الاثنين 9 نونبر 2026')).toBe(
      'تسجيل صوتي تفسير سورة المائدة الجزء 7 الاثنين 9 نونبر 2026',
    );
    expect(recording('تسجيل صوتي تفسير سورة الفاتحة الحصة 1 الجزء 2 تعريف الحمد الأربعاء 21 أكتوبر 2026', 'تعريف الحمد')).toBe(
      'تسجيل صوتي تفسير سورة الفاتحة الجزء 2 الأربعاء 21 أكتوبر 2026',
    );
    expect(recording('تسجيل تفسير سورة المائدة — الحصة 1 الجزء 1 — الاثنين 19 أكتوبر 2026')).toBe(
      'تسجيل تفسير سورة المائدة — الجزء 1 — الاثنين 19 أكتوبر 2026',
    );
  });

  it('keeps «الحصة n» where no session dates it, or where nothing else tells it', () => {
    const baqara = 'تسجيل صوتي تفسير سورة البقرة الجزء الأول (الحزب الأول و الثاني) الحصة 11 الجزء 1';
    expect(recording(baqara)).toBe(baqara);
    expect(recording('تسجيل تفسير سورة ال عمران — الحصة 4')).toBe('تسجيل تفسير سورة ال عمران — الحصة 4');
    expect(recording(cut, VERSE_53)).toBe('تسجيل صوتي تفسير سورة المائدة الحصة 5 من الآية 53');
    expect(recording('تسجيل صوتي تفسير سورة المائدة الحصة 5', null, DATE)).toBe(`تسجيل صوتي تفسير سورة المائدة الحصة 5 ${DATE}`);
  });

  it('says a date once, wherever the title holds it', () => {
    const captured = 'تسجيل صوتي — حصة — تفسير القرآن — سورة المائدة — الأستاذة صفاء — الاثنين 14 دجنبر 2026 18:05';
    expect(recording(captured, null, DATE)).toBe(captured);
  });

  it('leaves what is not a recording as it was', () => {
    const page = 'صورة 6 تفسير سورة الفاتحة الحصة 1 الجزء 2';
    expect(recording(page, null, DATE, 'image')).toBe(page);
  });

  it('a stored title never loses its session date to a long description', () => {
    const title = composeTitle({
      numbers: { format: 'تسجيل صوتي', page: '', session: '5', part: '1' },
      subject: 'تفسير القرآن', surahName: 'المائدة', surahPartLabel: '', description: VERSE_53, sessionDate: DATE,
    });
    expect(title.length).toBeLessThanOrEqual(120);
    expect(title.endsWith(` ${DATE}`)).toBe(true);
    expect(recording(title, VERSE_53, DATE)).toBe(`تسجيل صوتي تفسير سورة المائدة من الآية 53 ${DATE}`);
    expect(withSessionDate(cut, DATE).endsWith(` ${DATE}`)).toBe(true);
    expect(withSessionDate(cut, DATE).length).toBeLessThanOrEqual(120);
  });
});
