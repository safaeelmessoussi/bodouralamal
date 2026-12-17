/**
 * **R278 — what a visit says about itself, in words fit for totals**: the kind
 * of device, the system and the browser (from the browser's own description,
 * `User-Agent`), and the site that sent the visitor (`Referer`, reduced to its
 * host). Nothing here identifies a person: no version strings, no screen size,
 * no fingerprint — the Owner chose «device and browser» and «where they came
 * from», and these words are exactly that.
 */

export interface Device {
  deviceType: 'mobile' | 'tablet' | 'desktop';
  os: string;
  browser: string;
}

/** Crawlers, link previews and uptime probes: not people, never counted. */
const BOT = /bot\b|bot\/|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegrambot|discord|embedly|headless|lighthouse|pingdom|uptime|monitor|curl\/|wget\/|python-requests|axios\/|node-fetch|go-http-client|okhttp/i;

export function isBot(userAgent: string | undefined): boolean {
  return !userAgent || userAgent.length < 10 || BOT.test(userAgent);
}

export function deviceOf(userAgent: string | undefined): Device {
  const ua = userAgent ?? '';
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && /Mobile\//.test(ua));
  const tablet = ipad || /Tablet|SM-T\d|Tab\b/i.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua));
  const mobile = !tablet && /Mobi|iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua);

  const os = /Windows/.test(ua)
    ? 'Windows'
    : /iPhone|iPad|iPod/.test(ua) || ipad
      ? 'iOS'
      : /Android/.test(ua)
        ? 'Android'
        : /CrOS/.test(ua)
          ? 'ChromeOS'
          : /Mac OS X|Macintosh/.test(ua)
            ? 'macOS'
            : /Linux/.test(ua)
              ? 'Linux'
              : 'other';

  // Order matters: every Chromium browser also says «Chrome», and Chrome on
  // iOS says «Safari».
  const browser = /SamsungBrowser/.test(ua)
    ? 'Samsung Internet'
    : /EdgA?\/|Edg\//.test(ua)
      ? 'Edge'
      : /OPR\/|Opera/.test(ua)
        ? 'Opera'
        : /FBAN|FBAV|FB_IAB/.test(ua)
          ? 'Facebook'
          : /Instagram/.test(ua)
            ? 'Instagram'
            : /Firefox|FxiOS/.test(ua)
              ? 'Firefox'
              : /CriOS|Chrome\//.test(ua)
                ? 'Chrome'
                : /Safari\//.test(ua)
                  ? 'Safari'
                  : 'other';

  return { deviceType: tablet ? 'tablet' : mobile ? 'mobile' : 'desktop', os, browser };
}

export type SourceKind = 'direct' | 'search' | 'social' | 'messaging' | 'qr' | 'internal' | 'other';

const SEARCH = /(^|\.)(google|bing|yahoo|duckduckgo|yandex|ecosia|qwant|baidu|brave)\./i;
const SOCIAL = /(^|\.)(facebook|fb|instagram|tiktok|twitter|x|linkedin|youtube|youtu|pinterest|snapchat|threads|reddit)\.(com|be|net|me)$/i;
const MESSAGING = /(^|\.)(whatsapp|wa|telegram|t|messenger|signal|viber)\.(com|me|org|net)$/i;

/**
 * Where a visit came from. `src=qr` on the landing address is the poster's own
 * mark (the association's QR code); a referrer from this same site is
 * `internal`; no referrer at all is `direct` (typed, bookmarked, or an app that
 * sends none — WhatsApp often does not).
 */
export function sourceOf(
  referrer: string | null | undefined,
  src: string | null | undefined,
  ownHost: string,
): { kind: SourceKind; host: string | null } {
  if (src && /^qr\b/i.test(src)) return { kind: 'qr', host: null };
  if (!referrer) return { kind: 'direct', host: null };
  let host: string;
  try {
    host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '').replace(/^l\./, '').replace(/^lm\./, '');
  } catch {
    return { kind: 'other', host: null };
  }
  if (!host) return { kind: 'direct', host: null };
  if (host === ownHost.toLowerCase().replace(/^www\./, '')) return { kind: 'internal', host: null };
  const kind: SourceKind = SEARCH.test(host)
    ? 'search'
    : MESSAGING.test(host)
      ? 'messaging'
      : SOCIAL.test(host)
        ? 'social'
        : 'other';
  return { kind, host: host.slice(0, 120) };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * A page's address as a TEMPLATE: every id becomes `:id` and every number
 * `:n`, so the totals are per screen and no address names a person, a session
 * or a file. The client sends templates already; the server re-applies the
 * rule so a hand-made request cannot store anything else.
 */
export function pathTemplate(path: string): string {
  const clean = path.split(/[?#]/)[0] ?? '/';
  const segments = clean
    .split('/')
    .filter((s, i) => i === 0 || s !== '')
    .map((segment) => {
      if (segment === ':id' || segment === ':n') return segment;
      let decoded = segment;
      try {
        decoded = decodeURIComponent(segment);
      } catch {
        return ':x';
      }
      if (UUID.test(decoded)) return ':id';
      if (/^\d+$/.test(decoded)) return ':n';
      if (/[0-9a-f]{16,}/i.test(decoded) || decoded.length > 40) return ':x';
      return decoded.replace(/[^\p{L}\p{N}_.:-]/gu, '');
    });
  const joined = segments.join('/') || '/';
  return (joined.startsWith('/') ? joined : `/${joined}`).slice(0, 200);
}
