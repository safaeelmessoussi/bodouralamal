import { describe, expect, it } from 'vitest';

import { deviceOf, isBot, pathTemplate, sourceOf } from './visit-context.js';

const ANDROID_CHROME = 'Mozilla/5.0 (Linux; Android 14; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const IPHONE_SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const WINDOWS_EDGE = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';
const ANDROID_TABLET = 'Mozilla/5.0 (Linux; Android 13; SM-X200) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const FACEBOOK_APP = 'Mozilla/5.0 (Linux; Android 14; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/490.0.0.0]';

describe('R278 — device and browser, in words fit for totals', () => {
  it('names the device, system and browser', () => {
    expect(deviceOf(ANDROID_CHROME)).toEqual({ deviceType: 'mobile', os: 'Android', browser: 'Chrome' });
    expect(deviceOf(IPHONE_SAFARI)).toEqual({ deviceType: 'mobile', os: 'iOS', browser: 'Safari' });
    expect(deviceOf(WINDOWS_EDGE)).toEqual({ deviceType: 'desktop', os: 'Windows', browser: 'Edge' });
    expect(deviceOf(ANDROID_TABLET).deviceType).toBe('tablet');
    expect(deviceOf(FACEBOOK_APP).browser).toBe('Facebook');
    expect(deviceOf(undefined)).toEqual({ deviceType: 'desktop', os: 'other', browser: 'other' });
  });

  it('crawlers and link previews are not visitors', () => {
    expect(isBot('Googlebot/2.1 (+http://www.google.com/bot.html)')).toBe(true);
    expect(isBot('WhatsApp/2.23.20.0')).toBe(true);
    expect(isBot('facebookexternalhit/1.1')).toBe(true);
    expect(isBot('curl/8.5.0')).toBe(true);
    expect(isBot(undefined)).toBe(true);
    expect(isBot(ANDROID_CHROME)).toBe(false);
  });
});

describe('R278 — where a visit came from', () => {
  const own = 'bodouralamal.com';
  it('classifies the referring site by its host only', () => {
    expect(sourceOf('https://www.google.com/search?q=بذور', null, own)).toEqual({ kind: 'search', host: 'google.com' });
    expect(sourceOf('https://l.facebook.com/l.php?u=x', null, own)).toEqual({ kind: 'social', host: 'facebook.com' });
    expect(sourceOf('https://web.whatsapp.com/', null, own)).toEqual({ kind: 'messaging', host: 'web.whatsapp.com' });
    expect(sourceOf('https://bodouralamal.com/calendar', null, own)).toEqual({ kind: 'internal', host: null });
    expect(sourceOf('https://example.org/page', null, own)).toEqual({ kind: 'other', host: 'example.org' });
    expect(sourceOf('', null, own)).toEqual({ kind: 'direct', host: null });
  });

  it('the QR poster marks its own visits', () => {
    expect(sourceOf(null, 'qr', own)).toEqual({ kind: 'qr', host: null });
    expect(sourceOf('https://www.google.com/', 'qr-poster', own).kind).toBe('qr');
  });
});

describe('R278 — a page is counted by its template, never an address naming someone', () => {
  it('replaces ids and numbers', () => {
    expect(pathTemplate('/admin/schedules/5db114f1-4404-4bd5-be67-03ee55bf0558/sessions')).toBe('/admin/schedules/:id/sessions');
    expect(pathTemplate('/classroom/5db114f1-4404-4bd5-be67-03ee55bf0558?x=1#y')).toBe('/classroom/:id');
    expect(pathTemplate('/resources/surah/20')).toBe('/resources/surah/:n');
    expect(pathTemplate('/')).toBe('/');
    expect(pathTemplate('/admin/')).toBe('/admin');
  });

  it('keeps nothing that is not a plain segment', () => {
    expect(pathTemplate('/a/<script>')).toBe('/a/script');
    expect(pathTemplate(`/x/${'a'.repeat(60)}`)).toBe('/x/:x');
    expect(pathTemplate('/%E0%A4%A')).toBe('/:x');
  });
});
