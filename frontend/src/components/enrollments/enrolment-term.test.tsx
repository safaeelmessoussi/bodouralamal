import { describe, expect, it } from 'vitest';

import TERM from './enrolment-term.tsx?raw';
import GROUPS from '../../pages/admin/groups.tsx?raw';
import ADAPTER from '../../adapters/administrative-groups.ts?raw';
import type { Me } from '../../contexts/session.js';
import { leavesForHome } from '../portal/portal-shell.js';
import SHELL from '../portal/portal-shell.tsx?raw';
import SESSIONS from '../../pages/admin/schedule-sessions.tsx?raw';

describe('R271 on «مجموعات المستويات» — the whole year by default, one semester as the exception', () => {
  it('opens on the year, the current one chosen', () => {
    expect(TERM).toContain("useState<'year' | 'semester'>('year')");
    expect(TERM).toContain("rows.find((y) => y.is_current)?.id");
  });

  it('the roster sends what the form chose — it sent no term at all before (refused since R122)', () => {
    expect(ADAPTER).toContain('body: { student_id: studentId, ...term },');
    expect(GROUPS).toContain('await enrolStudent(group.id, studentId, term.value, token);');
    expect(GROUPS).toContain('{term.field}');
  });
});

describe('R273 — a role switch lands on that role\'s dashboard', () => {
  it('the shell sends a refused reader home only once the session has said who she is', () => {
    expect(SHELL).toContain('const leaving = leavesForHome(permitted, status, me);');
    expect(SHELL).toContain("if (leaving) window.location.replace('/');");
    // The gap between `authenticated` and `/me`: no answer yet, so she stays.
    expect(leavesForHome(false, 'authenticated', null)).toBe(false);
    expect(leavesForHome(false, 'loading', null)).toBe(false);
    expect(leavesForHome(false, 'authenticated', {} as Me)).toBe(true);
    expect(leavesForHome(true, 'authenticated', {} as Me)).toBe(false);
  });

  it('a visitor who is not signed in leaves too, never left on the loading bars', () => {
    expect(leavesForHome(false, 'anonymous', null)).toBe(true);
  });
});

describe('R272 — «حصص الجدول» names its class', () => {
  it('the class title is the page subtitle', () => {
    expect(SESSIONS).toContain('lede={klass?.title ?? null}');
  });
});
