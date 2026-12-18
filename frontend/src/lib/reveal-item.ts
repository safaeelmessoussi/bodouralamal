/**
 * **R280 — the item a link names, brought into view and marked for a moment.**
 *
 * The mark holds while the reader's eye lands (the page has just scrolled) and
 * then fades: 3.5 s steady, 1.5 s fading — 5 s in all, long enough to find it
 * on a long page and over before it reads as a state (selected, playing). With
 * reduced motion it does not fade: it is there, then gone. A link opened in a
 * background tab waits until the tab is shown, so the mark is never spent
 * unseen. The steady/fade split is `content.css` (`content-reveal`).
 */
export const REVEAL_MS = 5000;

export function revealItem(id: string, doc: Document = document): () => void {
  const node = doc.querySelector(`[data-content-id="${CSS.escape(id)}"]`);
  if (!node) return () => undefined;
  // The page is still settling (sections, pictures, other rows load above
  // it): kept centred while it does — 1.5 s at most, and never once the
  // reader has touched, scrolled or typed.
  const centre = (): void => node.scrollIntoView({ block: 'center' });
  centre();
  const settle = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(centre);
  settle?.observe(doc.body);
  const stopSettling = (): void => {
    settle?.disconnect();
    for (const kind of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) doc.removeEventListener(kind, stopSettling);
  };
  for (const kind of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) doc.addEventListener(kind, stopSettling, { passive: true });
  const settled = window.setTimeout(stopSettling, 1500);
  let timer: number | undefined;
  const mark = (): void => {
    if (doc.visibilityState === 'hidden') return;
    doc.removeEventListener('visibilitychange', mark);
    node.classList.add('is-focused');
    timer = window.setTimeout(() => node.classList.remove('is-focused'), REVEAL_MS);
  };
  mark();
  if (timer === undefined) doc.addEventListener('visibilitychange', mark);
  return () => {
    stopSettling();
    window.clearTimeout(settled);
    doc.removeEventListener('visibilitychange', mark);
    if (timer !== undefined) window.clearTimeout(timer);
    node.classList.remove('is-focused');
  };
}
