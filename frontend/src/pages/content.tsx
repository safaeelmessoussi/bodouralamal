import { SearchableSelect } from '../components/ui/searchable-select.js';
import { BranchScopeField } from '../components/content/branch-scope-field.js';
import { AuthorPicker, NO_AUTHOR, type AuthorValue } from '../components/content/author-picker.js';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { kindOf, type ContentItem, type ContentKind } from '../adapters/content.js';
import { deleteContent, updateContent } from '../adapters/uploads.js';
import { MultiSelectField } from '../components/ui/multi-select.js';
import { AdminLayout } from '../components/admin/admin-layout.js';
import { ContentRecorderForm } from '../components/content/content-recorder-form.js';
import { ContentUploadForm } from '../components/content/content-upload-form.js';
import { RecordingSlidesDialog } from '../components/content/recording-slides-dialog.js';
import { ContentPreviewDialog } from '../components/content/content-preview-dialog.js';
import { TeacherLayout } from '../components/teacher/teacher-layout.js';
import { ConfirmDialog } from '../components/ui/confirm-dialog.js';
import { FormDialog } from '../components/ui/form-dialog.js';
import { CheckboxField, SelectField, TextArea, TextField } from '../components/ui/field.js';
import { VisibilityField } from '../components/scheduling/visibility-field.js';
import { isDirty } from '../lib/form-dirty.js';
import {
  DataTable,
  type Column,
  type RowAction,
  type SortState,
  type TableStatus,
} from '../components/ui/data-table.js';
import { Button } from '../components/ui/button.js';
import { Dialog } from '../components/ui/dialog.js';
import { ScopeSelectors } from '../components/scope/scope-selectors.js';
import { useScopeOptions } from '../hooks/use-scope-options.js';
import { useSession } from '../contexts/session.js';
import { useActiveRole } from '../contexts/active-role.js';
import { t } from '../i18n/index.js';
import { formatDate } from '../lib/format-date.js';
import { applySort } from '../adapters/reorder.js';
import { api, ApiError } from '../lib/api.js';
import { Feedback } from '../components/ui/feedback.js';
import { Badge } from '../components/ui/badge.js';
import { GLOBAL } from '../components/content/content-scope-fields.js';
import { TitleNumbersFields } from '../components/content/title-numbers-fields.js';
import { composeTitle, itemTitle, parseTitle, trailingDate, withSessionDate, type TitleNumbers } from '../lib/content-title.js';
import { subjectWorksBySurah, surahChoices } from '../components/scheduling/surahs.js';
import { partLabel, useSurahParts } from '../lib/surah-parts.js';
import { SessionChoiceField } from '../components/content/session-choice-field.js';

/**
 * The content library management screen — `/admin/content` (§5.6) and
 * `/teacher/content` (§5.5).
 *
 * **One screen, two portals.** The capability is identical: attach a file to a
 * Subject within a Level, upload it, delete it. What differs is the chrome and
 * what the server will accept from the caller — a Teacher cannot choose the
 * Global scope and is confined to the branches of the schedules they staff
 * (§4.9). Building two screens would mean maintaining that difference in the
 * client, which is precisely where it must not live: the server decides, and
 * this page renders the refusal.
 *
 * **The list is `GET /library`, not a new endpoint.** TD-3.13's route is already
 * tier-aware and shows staff all three visibilities including `hidden`, which is
 * exactly the management view. A parallel admin listing would have been a second
 * expression of the §4.9 tiers — the duplication that drifts.
 *
 * **The scope is chosen before the upload, not inside it.** Level, Subject, Year
 * and Branch are the filters *and* the target: what you are looking at is what
 * you are adding to. That removes a whole class of mistake where a form's
 * defaults disagree with the list behind it.
 */
/**
 * **Editing what a content item IS** (UAT, 2026-09-02).
 *
 * A self-contained form (rule AX): every field that decides what will be saved
 * is inside it, pre-filled from the row. It carries **no file input** — TD-9's
 * replacement is a different act with a different route, and offering both here
 * would invite an administrator to re-upload a file to fix a word.
 *
 * `dirty` compares against the row as loaded, so opening and closing without a
 * change asks nothing (rule AY.1), and a value typed and undone is pristine
 * again.
 */
/**
 * What to send for the item's OTHER Levels (R169 §10): nothing when the set did
 * not change; the new set when it did; and `[]` when «كل مستويات الفئة» was just
 * ticked, because that statement already covers every Level and the two must
 * not disagree.
 */
export function additionalLevelsPatch(
  editing: { level_id: string; additional_levels?: { id: string }[] },
  patch: { levelId: string; wholeCategory: boolean; additionalLevelIds: string[] },
): { additional_level_ids?: string[] } {
  const before = (editing.additional_levels ?? []).map((level) => level.id).sort();
  const after = patch.wholeCategory
    ? []
    : [...new Set(patch.additionalLevelIds)].filter((id) => id !== patch.levelId).sort();
  return before.length === after.length && before.every((id, i) => id === after[i])
    ? {}
    : { additional_level_ids: after };
}

/** R201 — the branches, home first, sent only when the set or its home changed. */
function branchesPatch(row: LibraryRow, next: string[]): { branch_ids?: string[] } {
  const before = row.branch_id === null ? [] : [row.branch_id, ...(row.additional_branches ?? []).map((b) => b.id)];
  const same =
    before.length === next.length && before[0] === next[0] && [...before].sort().join() === [...next].sort().join();
  return same ? {} : { branch_ids: next };
}

function ContentEditDialog({
  row,
  levels,
  subjects,
  years,
  branches,
  mayAssignGlobal,
  busy,
  onCancel,
  onSave,
  facts,
  token,
}: {
  row: LibraryRow;
  levels: { value: string; label: string }[];
  subjects: { value: string; label: string }[];
  /** R201 — the year and branches are editable here too. */
  years: { value: string; label: string }[];
  branches: { value: string; label: string }[];
  /** §4.9 — no branch (Global) is an administrator's choice only. */
  mayAssignGlobal: boolean;
  /** R177 §7 — which Subjects work by Surah and each Level's syllabus. */
  facts: Parameters<typeof subjectWorksBySurah>[0] & Parameters<typeof surahChoices>[0];
  busy: boolean;
  onCancel: () => void;
  onSave: (patch: {
    title: string;
    levelId: string;
    subjectId: string;
    visibility: string;
    isRecording: boolean;
    wholeCategory: boolean;
    additionalLevelIds: string[];
    surahId: number | null;
    surahPart: 1 | 2 | null;
    /** R265 — the session chosen in the form (`''` for none). */
    sessionId: string;
    description: string;
    academicYearId: string;
    branchIds: string[];
    author: AuthorValue;
  }) => void;
  /** R215 — the directory the author is found in is the administration's. */
  token: string | null;
}): ReactNode {
  const pristine = {
    title: row.title,
    levelId: row.level_id,
    // R195 — an item of no Subject opens with none chosen; choosing one
    // files it (the server checks the pair); leaving it keeps none.
    subjectId: row.subject_id ?? '',
    visibility: row.visibility,
    isRecording: row.origin === 'session_recording',
    wholeCategory: row.whole_category,
    // R177 §7 — hydrated from the row, like everything else here.
    surahId: row.surah_id ?? null,
    // R259 — its part of سورة البقرة, from the row.
    surahPart: ((row.surah_part ?? null) as 1 | 2 | null),
    // R265 — the session it is attached to (its first); choosing another
    // attaches it there too.
    sessionId: row.session_ids?.[0] ?? '',
    // R169 §10 — the item's OTHER Levels, hydrated from the row.
    additionalLevelIds: (row.additional_levels ?? []).map((level) => level.id),
    // R201 — the description, the year and the branches (home first), from the row.
    description: row.description ?? '',
    academicYearId: row.academic_year_id,
    branchIds: row.branch_id === null ? [] : [row.branch_id, ...(row.additional_branches ?? []).map((b) => b.id)],
    // R215 — who made it, from the row.
    author: { id: row.author_id ?? null, name: row.author_name ?? null } as AuthorValue,
  };
  const [form, setForm] = useState(pristine);
  const [touched, setTouched] = useState(false);
  /**
   * R259 — the format and numbers live only in the title: read from it when
   * the form opens, and changing one writes the title again from its parts
   * (the Subject, the Surah and its part, and the description, as they stand).
   */
  const [numbers, setNumbers] = useState<TitleNumbers>(() => parseTitle(row.title));
  // R265 — the part's name as the server gives it.
  const baqaraParts = useSurahParts(2);
  const surahNameOf = (id: number | null): string | null =>
    id === null
      ? null
      : (surahChoices(facts, [form.levelId, ...form.additionalLevelIds]).find((s) => s.id === id)?.name ??
        (id === row.surah_id ? (row.surah_name ?? null) : null));
  // R265 — a rebuilt title keeps the session date it ends with; one that lost
  // it to a long description takes its session's again.
  const rebuild = (next: TitleNumbers, f: typeof form): string =>
    composeTitle({
      numbers: next,
      subject: subjects.find((o) => o.value === f.subjectId)?.label ?? '',
      surahName: surahNameOf(f.surahId),
      surahPartLabel: partLabel(baqaraParts, f.surahId === 2 ? f.surahPart : null),
      description: f.description,
      sessionDate: trailingDate(f.title) || (f.sessionId === pristine.sessionId ? (row.session_date_label ?? '') : ''),
    });
  const error = form.title.trim() === '' ? t('common.required') : null;
  const branchError = !mayAssignGlobal && form.branchIds.length === 0 ? t('common.required') : null;

  return (
    <FormDialog
      open
      title={t('content.edit.title')}
      submitLabel={t('common.save')}
      busy={busy}
      dirty={isDirty(form, pristine)}
      onCancel={onCancel}
      onSubmit={() => {
        setTouched(true);
        if (error || branchError) return;
        onSave({ ...form, title: form.title.trim(), description: form.description.trim() });
      }}
    >
      <p className="field__hint">{t('content.edit.fileUnchanged')}</p>

      {/* R259 — the title's parts that are kept only in it. */}
      <TitleNumbersFields
        value={numbers}
        onChange={(next) => {
          setNumbers(next);
          setForm((f) => ({ ...f, title: rebuild(next, f) }));
        }}
      />
      <p className="field__hint">{t('content.titleParts.hint')}</p>
      <TextField
        label={t('content.col.title')}
        value={form.title}
        onChange={(v) => setForm((f) => ({ ...f, title: v }))}
        required
        error={touched ? error : null}
      />

      {/* R201 — what an upload asks, an edit corrects. */}
      <TextArea
        label={t('content.upload.description')}
        value={form.description}
        onChange={(v) => setForm((f) => ({ ...f, description: v }))}
        rows={3}
      />

      <SelectField
        label={t('scope.academicYear')}
        value={form.academicYearId}
        onChange={(v) => setForm((f) => ({ ...f, academicYearId: v }))}
        options={years}
        required
      />

      <BranchScopeField
        branches={branches}
        selected={form.branchIds}
        onChange={(ids) => setForm((f) => ({ ...f, branchIds: ids }))}
        mayAssignGlobal={mayAssignGlobal}
        error={touched ? branchError : null}
      />

      {/* R265 — the session it belongs to; choosing one dates the title. */}
      <SessionChoiceField
        filter={
          form.wholeCategory || form.levelId === '' || form.academicYearId === ''
            ? null
            : {
                levelId: form.levelId,
                academicYearId: form.academicYearId,
                ...(form.subjectId !== '' ? { subjectId: form.subjectId } : {}),
                ...(form.surahId !== null ? { surahId: form.surahId } : {}),
                ...(form.branchIds.length === 1 ? { branchId: form.branchIds[0]! } : {}),
              }
        }
        value={form.sessionId}
        onChange={(choice) =>
          setForm((f) => ({
            ...f,
            sessionId: choice?.id ?? '',
            title: choice ? withSessionDate(f.title, choice.date_label) : f.title,
          }))
        }
        token={token}
      />

      <SelectField
        label={t('content.col.level')}
        value={form.levelId}
        onChange={(v) => setForm((f) => ({ ...f, levelId: v }))}
        options={levels}
      />

      <SelectField
        label={t('content.col.subject')}
        value={form.subjectId}
        onChange={(v) => setForm((f) => ({ ...f, subjectId: v, surahId: subjectWorksBySurah(facts, v) ? f.surahId : null }))}
        options={subjects}
      />

      {/* R177 §7 — one Surah, optional, only for a Subject taught by Surah,
          from the syllabus of the Levels the item is filed under. */}
      {subjectWorksBySurah(facts, form.subjectId) ? (
        // R219 — the platform's own searchable list (a long native <select>
        // opened and closed at once inside a dialog on the Owner's Chrome).
        <SearchableSelect
          label={t('content.upload.surah')}
          value={form.surahId === null ? '' : String(form.surahId)}
          onChange={(v) => setForm((f) => ({ ...f, surahId: v === '' ? null : Number(v), surahPart: v === '2' ? f.surahPart : null }))}
          hint={t('content.upload.surahHint')}
          placeholder={t('content.upload.noSurah')}
          options={surahChoices(facts, [form.levelId, ...form.additionalLevelIds]).map((s) => ({
            value: String(s.id),
            label: s.name,
          }))}
        />
      ) : null}

      {/* R259 — سورة البقرة is taught in two parts (R232): which one. */}
      {form.surahId === 2 && subjectWorksBySurah(facts, form.subjectId) ? (
        <SelectField
          label={t('content.upload.surahPart')}
          value={form.surahPart === null ? '' : String(form.surahPart)}
          onChange={(v) => {
            const surahPart = v === '' ? null : (Number(v) as 1 | 2);
            setForm((f) => {
              const next = { ...f, surahPart };
              // A built title follows the part too.
              return numbers.format !== '' || numbers.session !== '' || numbers.part !== '' || numbers.page !== ''
                ? { ...next, title: rebuild(numbers, next) }
                : next;
            });
          }}
          placeholder={t('content.upload.surahPartWhole')}
          options={baqaraParts.map((p) => ({ value: String(p.part), label: p.label }))}
        />
      ) : null}

      {/* The shared control, so the three tiers read identically wherever they
          are chosen — and the server still decides (rule O). */}
      {/* The same marker the upload form sets, with the same label and hint —
          one concept, one control vocabulary (rule C). It has no storage
          meaning, so changing it moves and re-uploads nothing. */}
      <CheckboxField
        label={t('content.upload.isRecording')}
        checked={form.isRecording}
        onChange={(v) => setForm((f) => ({ ...f, isRecording: v }))}
        hint={t('content.upload.isRecordingHint')}
      />

      {/* R167 §5 — addressed to every Level of the chosen Level's Category. A
          scope statement only: the file, its tier and where it is filed stay. */}
      <CheckboxField
        label={t('content.edit.wholeCategory')}
        checked={form.wholeCategory}
        onChange={(v) => setForm((f) => ({ ...f, wholeCategory: v }))}
        hint={t('content.edit.wholeCategoryHint')}
      />

      {/* R169 §10 — the item's OTHER Levels: a recording of a class over two
          Levels belongs to both, and a PRIVATE one then reaches both. The home
          Level is the select above and is never offered here twice; «كل
          مستويات الفئة» already covers every Level, so the two are not asked
          together. The server still checks each Level teaches the Subject. */}
      {form.wholeCategory ? null : (
        <MultiSelectField
          label={t('content.edit.additionalLevels')}
          options={levels.filter((level) => level.value !== '' && level.value !== form.levelId)}
          selected={form.additionalLevelIds.filter((id) => id !== form.levelId)}
          onChange={(ids) => setForm((f) => ({ ...f, additionalLevelIds: ids }))}
          emptyLabel={t('content.edit.additionalLevelsEmpty')}
          hint={t('content.edit.additionalLevelsHint')}
        />
      )}

      {/**
        * **R170 §3 — a WARNING beside the choice, never a lock** (the Owner,
        * 2026-09-21: «just a warning … nothing should be forced, keep the by
        * default public, and it's up to the teacher/admin/super admin to read
        * the warning and switch manually to private»). The control used to be
        * withdrawn once the server refused; now it is always hers, and the
        * sentence says what she is deciding about.
        */}
      {row.media_consent_missing ? (
        <Feedback tone="warn" data-consent-warning>
          {t('content.edit.consentWarning')}
        </Feedback>
      ) : null}
      <VisibilityField
        value={form.visibility}
        onChange={(v) => setForm((f) => ({ ...f, visibility: v }))}
      />
      {/* R215 — who made it (an administrator's choice: the directory is hers). */}
      {mayAssignGlobal ? (
        <AuthorPicker value={form.author} onChange={(author) => setForm((f) => ({ ...f, author }))} token={token} />
      ) : null}
    </FormDialog>
  );
}

export interface LibraryRow {
  id: string;
  title: string;
  description: string | null;
  visibility: string;
  /** R99.12's marker — «هذا تسجيل حصة». */
  origin: string;
  /**
   * **R170 §3 — the consent WARNING.** `true`: a student in this recording's
   * audience has no media release. `null` for a reader who is not staff (this
   * page is staff's, so it is a boolean here in practice). It forces nothing:
   * the visibility control stays hers, and this is what she reads beside it.
   */
  media_consent_missing: boolean | null;
  /** R215 — who made it: public name, capacity, and (staff) id. */
  author_name?: string | null;
  author_role?: string | null;
  author_id?: string | null;
  level_id: string;
  /** R167 §5 — «لكل مستويات الفئة». */
  whole_category: boolean;
  /** R169 §10 — the item's OTHER Levels; `level_id` is its home. */
  additional_levels?: { id: string; name: string }[];
  /** R195 — `null` for what a class of all its Level's Subjects produced. */
  subject_id: string | null;
  academic_year_id: string;
  branch_id: string | null;
  /** R198 §2 — the item's OTHER branches; `branch_id` is its home. */
  additional_branches?: { id: string; name: string }[];
  mime_type: string;
  size_bytes: number;
  created_at: string;
  level_name: string;
  /** R195 — `null` for what a class of all its Level's Subjects produced. */
  subject_name: string | null;
  academic_year_label: string;
  branch_name: string | null;
  /** R177 §7 — the one Surah the item is about, or none. */
  surah_id?: number | null;
  surah_name?: string | null;
  /** R259 — the part of سورة البقرة, or null. */
  surah_part?: number | null;
  /** R247 — the class sessions it is attached to. */
  session_ids?: string[];
  session_date_label?: string | null;
  verse_shared?: boolean;
}

/** R250 — a row as the shared previewer reads an item. */
function previewItem(row: LibraryRow): ContentItem {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    kind: kindOf(row.mime_type),
    mime_type: row.mime_type,
    size_bytes: row.size_bytes,
    published_on: row.created_at.slice(0, 10),
    teacher_display_name: row.author_name ?? null,
    subject_name: row.subject_name,
    whole_category: row.whole_category,
    session_date_label: row.session_date_label ?? null,
    verse_shared: row.verse_shared ?? false,
  };
}

/** A row's title as «المحتوى التعليمي» shows it: the verse or part, then the session's date. */
export function rowTitle(row: LibraryRow): string {
  return itemTitle(previewItem(row));
}

/** `null` branch is the Global scope (§4.9) and needs a value a `<select>` can
 *  carry — `''` already means "no filter", so the two cannot share it. */
/**
 * The scope this screen selects on — and uploads into.
 *
 * **The filters and the upload target are deliberately the same four values**:
 * what you are looking at is what you are adding to, which removes the whole
 * class of mistake where a form's defaults disagree with the list behind it.
 */
const SCOPE_FIELDS = ['levelId', 'subjectId', 'surahId', 'academicYearId', 'branchId'] as const;

/** R223 — «بدون» in the Surah filter: the items about no Surah. */
const NO_SURAH = 'none';

/** `branch_id = null` — a real scope (§4.9), and the one value a branch list can
 *  never contain. `''` already means *no filter*, so the two cannot share it. */

export function ContentPage({ portal }: { portal: 'admin' | 'teacher' }): ReactNode {
  const { accessToken } = useSession();
  const Layout = portal === 'admin' ? AdminLayout : TeacherLayout;

  /**
   * **One dependency graph, shared with every other screen** — not a chain
   * re-implemented here. Choosing a Level reloads the Subjects it actually
   * teaches (`LevelSubject`, R43) and clears a stale choice, so the pair this
   * page sends can never be one the server has to refuse.
   */
  const scope = useScopeOptions({
    token: accessToken,
    fields: SCOPE_FIELDS,
    /**
     * **This is a filter, so a Subject may be chosen with no Level**
     * (Owner, 2026-08-17). The control was disabled behind
     * *«اختاري المستوى أولًا»*, which asked a question the contract never
     * required: `GET /library` takes `level_id` and `subject_id` as independent
     * optionals. Choosing a Level still narrows the Subjects to the ones it
     * teaches — the narrowing is the useful half and it is kept.
     */
    mode: 'filter',
    // R205 — «السنة الدراسية» opens on «الكل»: the library is every year's.
    // The upload form still seeds the live year itself (content-scope-fields).
    defaultCurrentYear: false,
    // R223 — «بدون» narrows to the items about no Surah: a legal value the
    // Surah list cannot contain, so rule 2 must not clear it. («كل الفروع»,
    // Global only, is withdrawn: «الكل» is every item, in a branch or not.)
    sentinels: { surahId: [NO_SURAH] },
  });
  const { levelId, subjectId, surahId, academicYearId, branchId } = scope.value;

  /** R242 — «صاحب المحتوى» as a filter: a person, «بدون», or «الكل» (`NO_AUTHOR`). */
  const [author, setAuthor] = useState<AuthorValue>(NO_AUTHOR);
  const authorId = author.id ?? '';
  /** R250 — «النوع», narrowed on the server (`?kind=`). */
  const [kind, setKind] = useState<'' | ContentKind>('');
  /** R250 — the item opened from its row, read here as a reader would. */
  const [previewing, setPreviewing] = useState<LibraryRow | null>(null);
  const [rows, setRows] = useState<LibraryRow[]>([]);
  /** R76 — server-side: this list is paginated, so the DATABASE orders it. */
  const [sort, setSort] = useState<SortState | null>(null);
  const [status, setStatus] = useState<TableStatus>('loading');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<LibraryRow | null>(null);
  const [editing, setEditing] = useState<LibraryRow | null>(null);
  /** R247 — the recording whose «صفحات المطبوع» are open. */
  const [slidesOf, setSlidesOf] = useState<LibraryRow | null>(null);
  /** Set when the server reports consent keeps THIS item private (see the
   *  catch below). Cleared whenever a different item is opened. */
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const { activeRoles } = useActiveRole();

  // R60 — the ACTIVE role. A Super Admin working as مؤطِّرة must not be offered
  // a control the server will refuse: the affordance follows the authority.
  const isAdmin = activeRoles.some((r) => r === 'admin' || r === 'super_admin');

  const load = useCallback(async () => {
    setStatus('loading');
    const params = new URLSearchParams({ page: String(page), page_size: '25' });
    applySort(params, sort);
    if (levelId) params.set('level_id', levelId);
    if (subjectId) params.set('subject_id', subjectId);
    if (academicYearId) params.set('academic_year_id', academicYearId);
    // R223 — branch and Surah narrow on the server, so the count and the
    // pages are the filtered set's (a branch filtered one page of 25 here).
    if (branchId) params.set('branch_id', branchId);
    if (surahId) params.set('surah_id', surahId);
    if (authorId) params.set('author_id', authorId);
    if (kind) params.set('kind', kind);
    try {
      const body = await api<{
        data: LibraryRow[];
        meta: { total: number };
        /** R75.6, server-owned since R99 — what to call a recording made here.
         *  `null` when no Subject is in view, which is also when the recorder is
         *  not offered. */
        suggested_recording_name: string | null;
      }>(`/library?${params.toString()}`, { token: accessToken });
      setRows(body.data);
      setTotal(body.meta.total);
      setSuggestedName(body.suggested_recording_name ?? '');
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [accessToken, levelId, subjectId, surahId, academicYearId, branchId, authorId, kind, page, sort]);

  useEffect(() => {
    void load();
  }, [load]);

  // Any narrowing re-queries from page 1: staying on page 3 of a smaller result
  // shows an empty table that reads as "there is no content".
  useEffect(() => {
    setPage(1);
  }, [levelId, subjectId, surahId, academicYearId, branchId, authorId, kind]);

  function refilter(apply: () => void): void {
    apply();
    setPage(1);
  }

  /** The upload target — the same scope the list is showing. */
  const [recordingOpen, setRecordingOpen] = useState(false);

  /**
   * **What a library recording is named after — decided by the server** (R75.6,
   * moved there by R99).
   *
   * There is no occurrence here, so R75.6's *title · description · date* does
   * not apply — that rule is about a class, and this screen has none. What it
   * does have is the scope the list is showing, so the server names it after the
   * Subject in view and the association's own date, and numbers it with the same
   * shared rule. It used to be composed here, which made the numbering algorithm
   * exist twice; R99 added a producer that is not a browser at all, and a rule
   * one producer cannot reach is a rule that drifts.
   */
  const [suggestedName, setSuggestedName] = useState('');

  /**
   * **The page's filters seed an upload; they no longer decide it** (Owner UX
   * rule, 2026-08-25).
   *
   * Every field that determines what gets created now lives inside the dialog
   * and is editable there, so the page holds no upload meta, no visibility and
   * no scope hint. Holding any of them would be a second answer to *what is
   * about to be saved* — and the first answer would be the invisible one.
   */
  const uploadSeed = useMemo(
    () => ({ levelId, subjectId, academicYearId, branchId }),
    [levelId, subjectId, academicYearId, branchId],
  );

  /**
   * **The recorder still takes its scope from the page, and that is a known
   * remaining instance of the same pattern**, listed in the platform audit
   * (`docs/development/ux-architecture.md`, rule AX). It is left as it was in
   * this slice rather than converted half-way: R75's recorder has its own
   * dialog and its own submit path, and changing both flows at once would make
   * one browser regression answer for two behaviours.
   */
  const columns: Column<LibraryRow>[] = [
    {
      key: 'title',
      sortKey: 'title',
      header: t('content.col.title'),
      // R250 — the title opens the item (the keyboard's way; a click on the row is the pointer's).
      cell: (r) => (
        <button type="button" className="admin-table__open" onClick={() => setPreviewing(r)}>
          {rowTitle(r)}
        </button>
      ),
    },
    // R242 — who made it (the «الحجم» column withdrawn the same day).
    { key: 'author', sortKey: 'author', header: t('content.author.label'), cell: (r) => r.author_name ?? '' },
    {
      key: 'kind',
      sortKey: 'kind',
      header: t('content.col.kind'),
      cell: (r) => t(`content.kind.${kindOf(r.mime_type) satisfies ContentKind}`),
    },
    {
      key: 'visibility',
      sortKey: 'visibility',
      header: t('content.col.visibility'),
      // R170 §3 — the warning travels with the tier it warns about, in words.
      cell: (r) => (
        <>
          {t(`content.visibility.${r.visibility}`)}
          {r.media_consent_missing ? (
            <>
              {' '}
              <Badge tone="warn">{t('content.consentBadge')}</Badge>
            </>
          ) : null}
        </>
      ),
    },
    {
      key: 'branch',
      sortKey: 'branch',
      header: t('content.col.branch'),
      secondary: true,
      // `null` is Global, a real scope — never "unknown" (§4.9, BR-20).
      cell: (r) =>
        r.branch_name === null
          ? t('content.globalScope')
          : [r.branch_name, ...(r.additional_branches ?? []).map((b) => b.name)].join('، '),
    },
    {
      key: 'created',
      // A timestamp, so it orders chronologically.
      sortKey: 'published',
      header: t('content.col.published'),
      secondary: true,
      cell: (r) => <time dateTime={r.created_at}>{formatDate(r.created_at)}</time>,
    },
  ];

  const actions: RowAction<LibraryRow>[] = [
    // Rule AC — contextual, then تعديل, then the destructive one.
    // R247 — a recording's «صفحات المطبوع».
    { label: t('content.slides.action'), onSelect: (r) => setSlidesOf(r), available: (r) => r.mime_type.startsWith('audio/') },
    { label: t('common.edit'), onSelect: (r) => setEditing(r) },
    { label: t('common.delete'), onSelect: (r) => setDeleting(r), danger: true },
  ];

  /**
   * **Correcting an item, without touching its bytes** (UAT, 2026-09-02).
   *
   * The library could upload and delete and nothing between, so fixing a typed
   * title or a Level chosen under the wrong filter meant re-uploading the same
   * file. Only the fields that actually changed are sent, so an edit never
   * restates a value nobody touched — and the server decides everything: a
   * visibility the consent rule forbids comes back as a refusal, not as a
   * control this screen quietly hides.
   */
  async function confirmEdit(patch: {
    title: string;
    levelId: string;
    subjectId: string;
    visibility: string;
    isRecording: boolean;
    wholeCategory: boolean;
    additionalLevelIds: string[];
    surahId: number | null;
    surahPart: 1 | 2 | null;
    /** R265 — the session chosen in the form (`''` for none). */
    sessionId: string;
    description: string;
    academicYearId: string;
    branchIds: string[];
    author: AuthorValue;
  }): Promise<void> {
    if (!editing) return;
    setBusy(true);
    setNotice(null);
    try {
      await updateContent(
        editing.id,
        {
          ...(patch.title !== editing.title ? { title: patch.title } : {}),
          ...(patch.levelId !== editing.level_id ? { level_id: patch.levelId } : {}),
          ...(patch.subjectId !== (editing.subject_id ?? '') && patch.subjectId !== ''
            ? { subject_id: patch.subjectId }
            : {}),
          ...(patch.visibility !== editing.visibility
            ? { visibility: patch.visibility as 'public' | 'private' | 'hidden' }
            : {}),
          // R99.12's marker, sent only when it actually changed — like every
          // other field here, so an edit never restates what nobody touched.
          ...(patch.isRecording !== (editing.origin === 'session_recording')
            ? { origin: (patch.isRecording ? 'session_recording' : 'uploaded') as
                'session_recording' | 'uploaded' }
            : {}),
          ...(patch.wholeCategory !== editing.whole_category
            ? { whole_category: patch.wholeCategory }
            : {}),
          // R177 §7 — sent only when it changed; `null` clears it.
          ...(patch.surahId !== (editing.surah_id ?? null) ? { surah_id: patch.surahId } : {}),
          // R259 — sent only when it changed; `null` clears it.
          ...(patch.surahPart !== (editing.surah_part ?? null) ? { surah_part: patch.surahPart } : {}),
          // R265 — a session newly chosen: the item is attached there too.
          ...(patch.sessionId !== '' && !(editing.session_ids ?? []).includes(patch.sessionId)
            ? { session_id: patch.sessionId }
            : {}),
          // R169 §10 — sent only when the SET changed, like every field here.
          // «كل مستويات الفئة» makes naming Levels redundant, so it clears them.
          ...additionalLevelsPatch(editing, patch),
          // R201 — sent only when changed, like every field here.
          ...(patch.description !== (editing.description ?? '')
            ? { description: patch.description === '' ? null : patch.description }
            : {}),
          ...(patch.academicYearId !== editing.academic_year_id ? { academic_year_id: patch.academicYearId } : {}),
          ...branchesPatch(editing, patch.branchIds),
          // R215 — sent only when the person changed; R217 — the server reads
          // the capacity off her roles.
          ...(patch.author.id !== (editing.author_id ?? null) ? { author_id: patch.author.id } : {}),
        },
        accessToken,
      );
      setEditing(null);
      await load();
      setNotice(t('common.saved'));
    } catch (error) {
      const reason =
        error instanceof ApiError ? (error.details?.['reason'] as string | undefined) : undefined;
      /**
       * **Every coded refusal gets its own sentence** (UAT, 2026-09-02). The
       * consent refusal is gone (R170 §3): publishing is never refused on
       * consent grounds now, only warned about beforehand.
       */
      const named: Record<string, string> = {
        OBJECT_MISSING: 'content.edit.objectMissing',
        STORAGE_MOVE_FAILED: 'content.edit.storageMoveFailed',
        CONCURRENT_MODIFICATION: 'content.edit.concurrent',
        UNKNOWN_LEVEL: 'content.edit.unknownLevel',
        UNKNOWN_SUBJECT: 'content.edit.unknownSubject',
      };
      setNotice(t(named[reason ?? ''] ?? 'common.saveFailed'));
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete(): Promise<void> {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteContent(deleting.id, accessToken);
      setNotice(t('content.deleted'));
      await load();
    } catch {
      setNotice(t('content.deleteFailed'));
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  }

  return (
    <Layout
      title={t(`${portal}.nav.content`)}
      lede={null}
      actions={
        <>
          {/* **The same recorder as الجدولة**, from the library's own scope
              (§4.9 as amended by R75). A recording made here is an ordinary
              `EducationalContent` and needs no occurrence to exist first; it is
              linked to a Session later through the existing content-linking
              flow, which is the half R43 already provides. */}
          <Button variant="secondary" onClick={() => setRecordingOpen(true)}>
            {t('recorder.title')}
          </Button>
          <Button variant="add" onClick={() => setUploading(true)}>
            {t('content.upload.action')}
          </Button>
        </>
      }
    >
      {notice ? (
        <Feedback>
          {notice}
        </Feedback>
      ) : null}

      <DataTable
        caption={t('content.caption')}
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        status={status}
        actions={actions}
        onRetry={() => void load()}
        filtered={levelId !== '' || subjectId !== '' || surahId !== '' || branchId !== '' || authorId !== '' || kind !== ''}
        onOpenRow={setPreviewing}
        onClearFilters={() =>
          refilter(() => {
            scope.setMany({ levelId: '', subjectId: '', surahId: '', branchId: '' });
            setAuthor(NO_AUTHOR);
            setKind('');
          })
        }
        toolbar={
          <>
            {/* The same four selectors, with the same dependency rules, as every
                other screen in the platform — the page states WHICH it needs and
                nothing about how they relate. */}
            <ScopeSelectors
              scope={scope}
              fields={SCOPE_FIELDS}
              mode="filter"
              extraOptions={{ surahId: [{ value: NO_SURAH, label: t('common.noneChosen') }] }}
            />
            <AuthorPicker value={author} onChange={(next) => refilter(() => setAuthor(next))} token={accessToken} filter />
            <SelectField
              label={t('content.typeLabel')}
              value={kind}
              onChange={(next) => refilter(() => setKind(next as '' | ContentKind))}
              placeholder={t('common.all')}
              options={(['pdf', 'audio', 'video', 'image', 'document'] as const).map((k) => ({
                value: k,
                label: t(`content.kind.${k}`),
              }))}
            />
          </>
        }
        sort={sort}
        onSort={setSort}
        pagination={{ page, pageSize: 25, total, onPage: setPage }}
      />

      <Dialog
        open={recordingOpen}
        onClose={() => setRecordingOpen(false)}
        title={t('recorder.title')}
      >
        {/* **Mounted only while open**, exactly as the upload dialog is, and for
            two reasons. Each opening then seeds itself from the filters as they
            are NOW rather than from a stale first render — and a form left
            mounted behind a closed dialog puts a SECOND set of scope selectors
            in the document, which is a real defect and not merely wasteful:
            anything reading the page by label finds the hidden empty ones. */}
        {recordingOpen ? (
          <ContentRecorderForm
            token={accessToken}
            mayAssignGlobal={isAdmin}
            // Seeded from the page's filters and then **owned by the form**
            // (rule AX). It was the reverse: the filters WERE the scope, and an
            // unset filter refused to open the recorder at all — a filter
            // acting as a precondition, which rule A/F forbids.
            initial={{
              levelId,
              subjectId,
              academicYearId,
              ...(branchId === '' || branchId === GLOBAL ? {} : { branchId }),
            }}
            suggestedName={suggestedName}
            onSaved={() => {
              setRecordingOpen(false);
              setNotice(t('content.uploaded'));
              void load();
            }}
            onCancel={() => setRecordingOpen(false)}
          />
        ) : null}
      </Dialog>

      <Dialog open={uploading} onClose={() => setUploading(false)} title={t('content.upload.action')}>
        {/**
          * §14.1 — offered on UPLOAD only. Replacement deliberately has no such
          * control: R53 keeps the record and changes only the object, so the
          * existing row's visibility is authoritative and a selector there
          * would quietly turn a file swap into a publication decision.
          *
          * All three tiers are offered to everyone who can reach this screen,
          * and that is derived rather than assumed: `assertUploadScope` gates
          * the Global/branch scope and nothing else, so §4.9 places no
          * per-role limit on the tier itself. (§14.1's *"not editable by
          * Teachers"* was about the consent-forced state, which R170 §3
          * retired: the consent gate is a warning now, and a new upload has no
          * audience to be warned about yet.)
          */}
        {/* Mounted only while open, so each opening seeds itself from the
            filters as they are NOW rather than from a stale first render. */}
        {uploading ? (
          <ContentUploadForm
            token={accessToken}
            mayAssignGlobal={isAdmin}
            initial={uploadSeed}
            submitLabel={t('content.upload.action')}
            onCancel={() => setUploading(false)}
            onUploaded={() => {
              setUploading(false);
              setNotice(t('content.uploaded'));
              void load();
            }}
          />
        ) : null}
      </Dialog>

      <ContentPreviewDialog
        item={previewing === null ? null : previewItem(previewing)}
        onClose={() => setPreviewing(null)}
        accessToken={accessToken}
        activeChildId={null}
      />

      {slidesOf === null ? null : (
        <RecordingSlidesDialog
          recording={slidesOf}
          name={rowTitle(slidesOf)}
          token={accessToken}
          onClose={() => {
            setSlidesOf(null);
            void load();
          }}
        />
      )}

      {editing === null ? null : (
        <ContentEditDialog
          row={editing}
          levels={scope.options.levelId}
          subjects={scope.options.subjectId}
          years={scope.options.academicYearId}
          branches={scope.options.branchId}
          mayAssignGlobal={isAdmin}
          facts={scope}
          busy={busy}
          onCancel={() => setEditing(null)}
          onSave={(patch) => void confirmEdit(patch)}
          token={accessToken}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        title={t('content.deleteTitle')}
        body={t('content.deleteBody').replace('{title}', deleting ? rowTitle(deleting) : '')}
        confirmLabel={t('common.delete')}
        busy={busy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleting(null)}
      />
    </Layout>
  );
}
