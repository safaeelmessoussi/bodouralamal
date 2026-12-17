import { describe, expect, it } from 'vitest';

import { ADMIN_MODULES, canAccess } from '../../lib/admin-modules.js';
import PAGE from './statistics.tsx?raw';
import { componentName, pageName } from './statistics.js';

describe('R278 — «الإحصائيات» names what it counts in Arabic', () => {
  it('a page by its menu name, a public page by its own', () => {
    expect(pageName('/admin/statistics')).toBe('الإحصائيات');
    expect(pageName('/calendar')).toBe('الجدول الزمني');
    expect(pageName('/admin/schedules/:id/sessions')).toBe('الجدولة ← :id/sessions');
    expect(pageName('/somewhere/new')).toBe('/somewhere/new');
  });

  it('a component by its kind and label; a row link without its text', () => {
    expect(componentName('button:حفظ')).toBe('زر: حفظ');
    expect(componentName('link:(صف)')).toBe('رابط داخل صف من جدول');
    expect(componentName('install')).toBe('install');
  });

  it('is the Super Admin’s alone', () => {
    const module = ADMIN_MODULES.find((m) => m.path === '/admin/statistics')!;
    expect(canAccess(module, ['super_admin'])).toBe(true);
    expect(canAccess(module, ['admin'])).toBe(false);
    expect(canAccess(module, ['teacher'])).toBe(false);
  });

  it('opens on the last 30 days and «الكل»', () => {
    expect(PAGE).toContain("useState<Preset>('30')");
    expect(PAGE).toContain("useState<StatisticsAudience>('all')");
  });
});
