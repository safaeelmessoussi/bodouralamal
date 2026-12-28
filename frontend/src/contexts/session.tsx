import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { setAnalyticsToken } from '../lib/analytics.js';
import { errorFromResponse } from '../lib/api.js';
import { fetchSiteConfig } from '../adapters/site-config.js';
import {
  ACCESS_TTL_MS,
  RENEW_AHEAD_MS,
  accessTokenObtainedAt,
  noteAccessTokenObtained,
  onAccessTokenRefreshed,
  refreshAccessToken,
  renewSession,
} from '../lib/token-refresh.js';

/**
 * Session context (SRS TD-12, §14.4).
 *
 * The access token is held **in memory only** and sent as
 * `Authorization: Bearer` — TD-12 forbids putting it in a cookie, and keeping it
 * out of `localStorage` means a stored token cannot outlive the tab or be read
 * by injected script.
 */
export interface Me {
  id: string;
  /** Protected singleton lifecycle status; it is not an RBAC role. */
  is_platform_owner: boolean;
  account_status: 'pending' | 'active' | 'rejected' | 'suspended';
  roles: string[];
  /** One entry per role; `branches: null` = all branches (§4.2 Revision 24). */
  role_scopes: { role: string; branches: string[] | null }[];
  /**
   * R60 — which of `roles` this session is working as; `null` when un-narrowed.
   *
   * `roles` above stays the LIVE assignment list even while narrowed, because
   * the switcher's menu is built from it: reporting only the active role would
   * let a person narrow themselves and never widen again.
   */
  active_role: string | null;
  /**
   * R62 — the approved links, each carrying the child's name so the account
   * switcher can label an option with a person rather than an index.
   */
  approved_child_links: { id: string; display_name: string }[];
  /**
   * **R87 §M — does this person actually staff a Quran class?**
   *
   * A structural answer from the server: staffing a schedule (or one occurrence)
   * whose Subject carries R73's `tracks_quran_progress` marker. The menu shows
   * «إدخال الحفظ» on this and on nothing else — not the teacher role, not a
   * declared capability, not the Subject's name.
   */
  teaches_quran: boolean;
  /**
   * **R123 — may this person record her own presence at all?**
   *
   * Structural, from the server, on the same footing as `teaches_quran`: every
   * Category she is enrolled in must permit it. **This is what hides the
   * «تسجيل حضوري» control from a teen and a child**, rather than a client
   * comparing a Category's Arabic name (§4.4b forbids that) or discovering the
   * rule by pressing a button that can only fail.
   */
  self_attendance_allowed: boolean;
}

interface SessionState {
  status: 'loading' | 'anonymous' | 'authenticated';
  /**
   * R175 §2 — whether this deployment offers «تسجيل الدخول» on its public
   * chrome. `null` until the answer arrives, so the control never flashes
   * into view on a deployment that does not offer it.
   */
  signInOffered: boolean | null;
  me: Me | null;
  /**
   * Why the session could not be established when the server did not answer the
   * question (offline, `429`, `5xx`) — absent when it did. `status` is then
   * `anonymous`, so the public pages read as they do for any visitor; a private
   * page shows this failure instead of treating its reader as signed out.
   */
  failure?: unknown;
  accessToken: string | null;
  setAccessToken: (token: string | null) => void;
}

/** Exported so a test can render the header in a chosen session state without
 *  standing up a provider that would fetch. Application code uses
 *  `SessionProvider` / `useSession`, never this directly. */
export const SessionContext = createContext<SessionState | null>(null);

/**
 * R172 §5 — the refresh itself, the role memory and the renewal timing live
 * in `lib/token-refresh.ts`, where `api()` can reach them without importing a
 * React context. Re-exported so the existing callers keep their import.
 */
export { refreshAccessToken, storedActiveRole, storeActiveRole } from '../lib/token-refresh.js';

export function SessionProvider({ children }: { children: ReactNode }): ReactNode {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  // R278 — «الإحصائيات» counts a signed-in visit by its role: the statistics
  // send the current token, and the server keeps the role, never the person.
  useEffect(() => {
    setAnalyticsToken(accessToken);
  }, [accessToken]);
  const [me, setMe] = useState<Me | null>(null);
  const [status, setStatus] = useState<SessionState['status']>('loading');
  const [failure, setFailure] = useState<unknown>(null);
  const [signInOffered, setSignInOffered] = useState<boolean | null>(null);

  // R175 §2 — one public, anonymous read about the DEPLOYMENT (no cookie, no
  // personal data), in parallel with the session check below.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const site = await fetchSiteConfig();
      // Unanswered stays `null`, and nothing is offered on an unanswered
      // question — see the adapter.
      if (!cancelled) setSignInOffered(site?.sign_in_offered ?? null);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // The OAuth callback delivers the token in the URL fragment, which browsers
  // never send to a server (TD-12). Read it once, then strip it from the bar so
  // it does not survive in history or get copied into a shared link.
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const fromCallback = hash.get('access_token');
    if (fromCallback) {
      noteAccessTokenObtained();
      setAccessToken(fromCallback);
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const withoutSession = (reason: unknown): void => {
      if (cancelled) return;
      setFailure(reason);
      setStatus('anonymous');
    };
    void (async () => {
      let token = accessToken;
      // No token in memory (fresh tab): try the refresh cookie before giving up.
      if (token === null) {
        const renewed = await renewSession();
        token = renewed.token;
        if (token === null) {
          withoutSession(renewed.refusal ? await sessionFailure(renewed.refusal) : renewed.unreachable);
          return;
        }
      }
      let response: Response;
      try {
        response = await fetchMe(token);
      } catch (error) {
        withoutSession(error);
        return;
      }
      if (cancelled) return;
      if (!response.ok) {
        withoutSession(await sessionFailure(response));
        return;
      }
      setFailure(null);
      setMe((await response.json()) as Me);
      if (token !== accessToken) setAccessToken(token);
      setStatus('authenticated');
    })();
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  /**
   * **R172 §5 — the token is renewed before it dies.** A refresh from any
   * source (the timer here, a 401 retry inside `api()`, a fresh tab) lands in
   * this state, so every later request carries it. The timer fires a few
   * minutes before expiry; a tab that was hidden longer than that renews the
   * moment it is looked at again, because timers are throttled in the
   * background and a stale token is exactly what an idle tab used to hold.
   */
  useEffect(() => {
    if (status !== 'authenticated') return undefined;
    const unsubscribe = onAccessTokenRefreshed((token) => setAccessToken(token));
    const dueIn = (): number =>
      Math.max(0, accessTokenObtainedAt() + ACCESS_TTL_MS - RENEW_AHEAD_MS - Date.now());
    let timer = window.setTimeout(function renew() {
      void refreshAccessToken().then(() => {
        timer = window.setTimeout(renew, dueIn());
      });
    }, dueIn());
    const onVisible = (): void => {
      if (document.visibilityState === 'visible' && dueIn() === 0) void refreshAccessToken();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      unsubscribe();
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [status]);

  const value = useMemo<SessionState>(
    () => ({ status, me, failure, accessToken, setAccessToken, signInOffered }),
    [status, me, failure, accessToken, signInOffered],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/**
 * **R214 (Owner-reported, 2026-10-10) — `/me` refused for being too quick is
 * asked again, never read as «not signed in».** After a tour of several pages
 * the edge's per-IP limit (TD-13) answered `429`, the session fell back to
 * anonymous, and the next page said «ليست لديك صلاحية لعرض هذه الصفحة» to its
 * own administrator until a reload a few seconds later. A `429` (or a passing
 * `5xx`) is waited out a few times, the edge's own pause first; only a real
 * answer — success or `401` — decides who is signed in.
 */
const ME_RETRY_WAITS_MS = [1500, 3000, 5000];
export async function fetchMe(token: string): Promise<Response> {
  let response = await fetch('/api/v1/me', { headers: { Authorization: `Bearer ${token}` } });
  for (const wait of ME_RETRY_WAITS_MS) {
    if (response.status !== 429 && response.status < 500) break;
    const header = Number(response.headers.get('Retry-After'));
    const pause = Number.isFinite(header) && header > 0 ? Math.min(header * 1000, wait) : wait;
    await new Promise((resolve) => setTimeout(resolve, pause));
    response = await fetch('/api/v1/me', { headers: { Authorization: `Bearer ${token}` } });
  }
  return response;
}

/**
 * The failure behind a refused session read, or `null` when the refusal IS the
 * answer: a `4xx` other than `429` says there is no session here (R214).
 */
export async function sessionFailure(response: Response): Promise<unknown> {
  if (response.status !== 429 && response.status < 500) return null;
  // A clone: one in-flight refresh is shared, so its body may be read twice.
  return errorFromResponse(response.clone());
}

export function useSession(): SessionState {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession must be used inside SessionProvider');
  return context;
}
