import { useEffect, useState, type ReactNode } from 'react';

import { t } from '../../i18n/index.js';
import { Icon } from '../ui/icon.js';

/**
 * **R280 — the address of one item on its page** (the Owner: «sometimes,
 * someone asks me for a specific audio … i want to be able to send a link that
 * opens that page, but with تسجيلات الدروس expanded, with the audio shared
 * having a highlight»). `?item=` shows the item where it is read — its section
 * and year open, brought into view, marked for a few seconds — and opens no
 * preview over it (`?content=`, a session's «المواد المرفقة», still does, R255).
 * The Surah is in the address too, so the link reads what it is about.
 */
export function itemLink(id: string, surah: number | null): string {
  const params = new URLSearchParams();
  if (surah !== null) params.set('surah', String(surah));
  params.set('item', id);
  return `/resources?${params.toString()}`;
}

type Shared = 'idle' | 'copied' | 'failed';

/**
 * «مشاركة»: a phone's own share sheet (WhatsApp, a message…) where there is
 * one; anywhere else the link is copied and the button says so for a moment.
 */
export function ShareButton({
  href,
  title,
  className,
  labelled = true,
}: {
  href: string;
  title: string;
  className: string;
  /** The word beside the icon (a recording's row); a card's button is the icon alone. */
  labelled?: boolean;
}): ReactNode {
  const [shared, setShared] = useState<Shared>('idle');
  useEffect(() => {
    if (shared === 'idle') return;
    const timer = window.setTimeout(() => setShared('idle'), 2500);
    return () => window.clearTimeout(timer);
  }, [shared]);

  async function share(): Promise<void> {
    // The whole address, read at the press (the page may be drawn on a server).
    const link = new URL(href, window.location.origin).toString();
    const sheet = typeof navigator.share === 'function' && window.matchMedia?.('(pointer: coarse)').matches;
    if (sheet) {
      try {
        await navigator.share({ title, url: link });
        return;
      } catch (error) {
        // Closed without choosing: nothing to say.
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      setShared('copied');
    } catch {
      setShared('failed');
    }
  }

  const word =
    shared === 'copied'
      ? t('content.bySurah.shareCopied')
      : shared === 'failed'
        ? t('content.bySurah.shareFailed')
        : t('content.bySurah.share');
  return (
    <>
      <button
        type="button"
        className={className}
        data-shared={shared === 'idle' ? undefined : shared}
        onClick={() => void share()}
        aria-label={`${t('content.bySurah.share')} — ${title}`}
        title={t('content.bySurah.share')}
      >
        <Icon name={shared === 'copied' ? 'check' : 'share'} size={18} />
        {labelled ? <span aria-hidden="true">{word}</span> : null}
      </button>
      <span className="visually-hidden" role="status">
        {shared === 'idle' ? '' : word}
      </span>
    </>
  );
}
