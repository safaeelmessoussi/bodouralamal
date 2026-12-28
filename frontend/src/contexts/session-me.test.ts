import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../lib/api.js';
import { renewSession, resetTokenRefreshForTests } from '../lib/token-refresh.js';
import { fetchMe, sessionFailure } from './session.js';

/** R214 — a `/me` refused for being too quick is asked again, never read as «not signed in». */
describe('fetchMe', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const status = (code: number) => new Response('{}', { status: code, headers: { 'Retry-After': '1' } });

  it('waits out a 429 and returns the real answer', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(status(429)).mockResolvedValueOnce(status(200));
    vi.stubGlobal('fetch', fetchMock);
    const pending = fetchMe('t');
    await vi.advanceTimersByTimeAsync(1000);
    expect((await pending).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('takes a 401 as the answer at once', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(status(401));
    vi.stubGlobal('fetch', fetchMock);
    expect((await fetchMe('t')).status).toBe(401);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});

/** Only a real answer says «not signed in»; an outage is a failure to show. */
describe('a session that could not be read', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetTokenRefreshForTests();
  });

  it('reads a 401 as an answer, with no failure to show', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status: 401 })));
    const { token, refusal } = await renewSession();
    expect(token).toBeNull();
    expect(await sessionFailure(refusal!)).toBeNull();
  });

  it.each([429, 500, 503])('keeps a %i, with the server reference, as the failure', async (code) => {
    const body = JSON.stringify({ error: { code: 'X', message_key: '', message: '', details: {}, request_id: 'req-1' } });
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(new Response(body, { status: code })));
    const { refusal } = await renewSession();
    const failure = await sessionFailure(refusal!);
    expect(failure).toBeInstanceOf(ApiError);
    expect((failure as ApiError).status).toBe(code);
    expect((failure as ApiError).requestId).toBe('req-1');
  });

  it('keeps what fetch threw when no server answered', async () => {
    const dropped = new TypeError('Failed to fetch');
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockRejectedValue(dropped));
    expect(await renewSession()).toEqual({ token: null, refusal: null, unreachable: dropped });
  });
});
