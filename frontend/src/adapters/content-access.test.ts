import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchContentUrl, fetchLibraryEntries, withoutWaitingPages, type LibraryEntry } from './content.js';

afterEach(() => vi.unstubAllGlobals());
describe('the shared content reader', () => {
  it('requests anonymous public files without inventing a credential', async () => {
    const request = vi.fn().mockResolvedValue(new Response(JSON.stringify({ url: '/storage/public/current.pdf', expires_in: 600 })));
    vi.stubGlobal('fetch', request);
    expect(await fetchContentUrl('item')).toBe('/storage/public/current.pdf');
    expect(request.mock.calls[0]![1].headers).toEqual({});
  });
  it('preserves both authenticated and guardian request authority', async () => {
    const request = vi.fn().mockResolvedValue(new Response(JSON.stringify({ url: '/storage/private/file' })));
    vi.stubGlobal('fetch', request);
    await fetchContentUrl('item', 'token', 'child');
    expect(request.mock.calls[0]![1].headers).toEqual({ Authorization: 'Bearer token', 'X-Active-Child-ID': 'child' });
  });
  it('does not turn an outage into a false unavailable/empty answer', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 503 })));
    await expect(fetchContentUrl('item')).rejects.toMatchObject({ status: 503 });
  });
  it('keeps missing and forbidden indistinguishable in the viewer', async () => {
    for (const status of [401, 403, 404]) {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status })));
      expect(await fetchContentUrl('item')).toBeNull();
    }
  });
});

/** R263 — a page cut from a «مطبوع» waits until it is attached to a recording. */
describe('withoutWaitingPages', () => {
  const entry = (id: string, over: { print_page?: boolean; pages_of?: { recording_id: string; position: number }[] }) =>
    ({ item: { id, ...over } }) as unknown as LibraryEntry;
  it('keeps every other item and an attached page, drops a waiting one', () => {
    const rows = [entry('a', {}), entry('p1', { print_page: true }), entry('p2', { print_page: true, pages_of: [{ recording_id: 'r', position: 0 }] })];
    expect(withoutWaitingPages(rows).map((r) => r.item.id)).toEqual(['a', 'p2']);
  });
});

describe('the whole library, page after page', () => {
  afterEach(() => vi.useRealTimers());

  /** A server holding `total` items; `answer` may stand in for a given request. */
  function serve(total: number, answer: (request: number) => Response | Error | null = () => null) {
    let request = 0;
    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      request += 1;
      const instead = answer(request);
      if (instead instanceof Error) throw instead;
      if (instead) return instead;
      const page = Number(new URL(String(input), 'http://localhost').searchParams.get('page'));
      const start = (page - 1) * 100;
      const data = Array.from({ length: Math.max(0, Math.min(100, total - start)) }, (_, i) => ({
        id: `i${String(start + i)}`, title: '', mime_type: 'audio/mpeg', created_at: '2026-12-28T00:00:00Z', branch_id: null, level_id: 'l',
      }));
      return new Response(JSON.stringify({ data, meta: { total } }));
    });
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  }

  it('reads past the thousandth item', async () => {
    const fetchMock = serve(1250);
    const entries = await fetchLibraryEntries();
    expect(new Set(entries.map((e) => e.item.id)).size).toBe(1250);
    expect(fetchMock).toHaveBeenCalledTimes(13);
  });

  it('asks again for the one page that failed, and loses none of the others', async () => {
    vi.useFakeTimers();
    const fetchMock = serve(300, (n) =>
      n === 2 ? new TypeError('Failed to fetch') : n === 3 ? new Response('{}', { status: 503 }) : null);
    const pending = fetchLibraryEntries();
    await vi.advanceTimersByTimeAsync(4000);
    expect(await pending).toHaveLength(300);
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it('gives up with the real error after the third failure', async () => {
    vi.useFakeTimers();
    const fetchMock = serve(300, () => new Response('{}', { status: 503 }));
    const outcome = expect(fetchLibraryEntries()).rejects.toMatchObject({ status: 503 });
    await vi.advanceTimersByTimeAsync(4000);
    await outcome;
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('takes a refusal as the answer at once', async () => {
    const fetchMock = serve(300, () => new Response('{}', { status: 403 }));
    await expect(fetchLibraryEntries()).rejects.toMatchObject({ status: 403 });
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
