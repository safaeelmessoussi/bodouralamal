import { describe, expect, it } from 'vitest';

import { composeTitle, shownTitle } from './content-title.js';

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
