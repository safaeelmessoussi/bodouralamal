import { Prisma, type PrismaClient } from '../generated/prisma/client.js';
import { AppError } from '../lib/errors.js';
import { page, pageWindow, type Page, type PageParams } from '../lib/pagination.js';
import { nextRecordingName, sessionRecordingBaseName } from '../lib/recording-name.js';
import { publicDisplayName } from '../lib/display-name.js';
import { inProgressEnrolmentWhere } from '../policies/level-completion.js';
import * as scope from '../policies/branch-scope.js';

/**
 * The public Educational Library (SRS TD-3.13, §5.2, §4.9, Revision 43).
 *
 * **Public by design.** An anonymous visitor browses the library without
 * authenticating (§5.2); an individual restricted item still requires login and
 * passes the §4.9 checks before any presigned URL is minted (TD-3.5). *Listing
 * is not the gate — minting is.*
 *
 * ---
 *
 * **Two SRS sentences govern this, and they are not in conflict.** TD-3.13 says
 * an authenticated caller receives *the same set in a different order — ordering
 * only, nothing hidden*. §5.2 (SRS line 53) says *identical filters never means
 * identical results: the three-tier visibility model still filters every result
 * set.* The first sentence is about **personalisation**: signing in reorders,
 * it does not unlock. The second is about **§4.9's tiers**, which apply to
 * everyone and are not personalisation at all. So: the filters and the
 * navigation are identical for everyone, the *tier* a caller can see is a
 * property of who they are, and signing in never *narrows* what is visible.
 *
 * §4.9's three tiers, applied here exactly as written:
 *
 * | Tier | Who sees it in a listing |
 * |---|---|
 * | `public` | Everyone, including anonymous |
 * | `private` | Logged-in students enrolled in the target Level, and parents of such students |
 * | `hidden` | **Excluded from Student/Parent directories** — Admins and Teachers only |
 *
 * ---
 *
 * **Ordering (§5.2): own branch → Global → other branches.** `branch_id IS NULL`
 * is *Global*, not *unknown* (§7), which is why it sorts second rather than
 * last: a platform-wide resource is more relevant to a reader than another
 * branch's local one. A caller with no branch context — anonymous, or a member
 * with no enrolment — has no first bucket, so the ordering degrades to
 * Global-then-the-rest without a special case.
 */

/** The caller as the library sees them. `null` is anonymous. */
export interface LibraryActor {
  userId: string;
  roles: string[];
  roleScopes: readonly { role: string; branches: string[] | null }[];
  accountStatus: string;
  /**
   * Set **only** by the presigned-GET mint (TD-3.5), where §4.3's child context
   * applies and the browsing surface's reasoning does not — see
   * `privateLevelIds`. Already verified against an approved `FamilyLink` by the
   * time it arrives here; this type never resolves it.
   */
  actingStudentId?: string;
}

export interface LibraryFilters extends PageParams {
  categoryId?: string;
  levelId?: string;
  academicYearId?: string;
  subjectId?: string;
  /** R177 §7 — items about ONE Surah (1–114); R223 — `null` is «بدون»:
   *  the items about no Surah. */
  surahId?: number | null;
  /** R223 — the items of a branch: filed there, or Global (every branch). */
  branchId?: string;
  /** R242 — one person's items; `null` is «بدون», the items with nobody named. */
  authorId?: string | null;
  /** R167 §5 — only (or never) the items addressed to a whole Category. */
  wholeCategory?: boolean;
  /** R250 — «النوع»: what the screens call the file (`kindOf` in the client). */
  kind?: 'pdf' | 'audio' | 'video' | 'image' | 'document';
  sortBy?: string | undefined;
  sortDir?: string | undefined;
}

/**
 * What مكتبة المحتوى may be sorted by (R76.1), as **`Prisma.sql` fragments**.
 *
 * This list is the only path from a query string to an ORDER BY, and the value
 * is never interpolated: an unknown name is refused by `librarySortOrder`
 * below, so there is no sanitised-column-name path here — there is an *absent*
 * one, which is the version that survives refactoring (`lib/sorting.ts`).
 *
 * **The types order by their own semantics, not by their rendered label:**
 * `size` is `size_bytes`, so it orders **numerically** rather than by the
 * humanised «١٢ ميغابايت» the cell shows; `published` is a timestamp, so it
 * orders **chronologically**; `title` and `branch` are natively `ar-x-icu`
 * collated columns (TD-6a), so Arabic orders correctly with no per-query
 * COLLATE (§20 rule 13).
 *
 * **`kind` and `visibility` sort too since R198 §6** (the Owner: every header
 * sorts). Neither by its label's alphabet: `visibility` by openness — عام,
 * خاص, مخفي — and `kind` by the MIME type, which keeps each kind together.
 */
const LIBRARY_SORT_COLUMNS: Record<string, Prisma.Sql> = {
  title: Prisma.sql`c."title"`,
  published: Prisma.sql`c."created_at"`,
  size: Prisma.sql`c."size_bytes"`,
  branch: Prisma.sql`b."name"`,
  kind: Prisma.sql`c."mime_type"`,
  visibility: Prisma.sql`CASE c."visibility" WHEN 'public' THEN 0 WHEN 'private' THEN 1 ELSE 2 END`,
  // R242 — «صاحب المحتوى», by the name the table shows (a departed person's is not shown).
  author: Prisma.sql`CASE WHEN au."deleted_at" IS NULL THEN COALESCE(au."public_display_name", au."name_arabic") END`,
};

/**
 * Resolves the request's sort into an ORDER BY fragment.
 *
 * **NULLS LAST in both directions**, deliberately: a Global item has no branch
 * and an absent value is not «smallest», so rows with nothing to order by sit
 * at the end whichever way the reader is looking. The `id` tie-break is what
 * keeps offset pagination deterministic — without it two rows sharing a value
 * have no defined relative position and one can appear on two pages or none.
 */
function librarySortOrder(filters: LibraryFilters): Prisma.Sql {
  const { sortBy, sortDir } = filters;
  if (sortDir !== undefined && sortDir !== 'asc' && sortDir !== 'desc') {
    throw new AppError('VALIDATION_FAILED', 'sort_dir must be asc or desc', {
      issues: [{ path: 'sort_dir', message: "expected 'asc' or 'desc'" }],
    });
  }
  if (sortBy === undefined) {
    if (sortDir !== undefined) {
      throw new AppError('VALIDATION_FAILED', 'sort_dir requires sort_by', {
        issues: [{ path: 'sort_by', message: 'required when sort_dir is given' }],
      });
    }
    return Prisma.sql``;
  }
  const column = Object.prototype.hasOwnProperty.call(LIBRARY_SORT_COLUMNS, sortBy)
    ? LIBRARY_SORT_COLUMNS[sortBy]
    : undefined;
  if (column === undefined) {
    throw new AppError('VALIDATION_FAILED', `cannot sort by ${sortBy}`, {
      issues: [
        { path: 'sort_by', message: `expected one of: ${Object.keys(LIBRARY_SORT_COLUMNS).join(', ')}` },
      ],
    });
  }
  return sortDir === 'desc'
    ? Prisma.sql`${column} DESC NULLS LAST, c."id" ASC,`
    : Prisma.sql`${column} ASC NULLS LAST, c."id" ASC,`;
}

export interface LibraryItem {
  id: string;
  title: string;
  description: string | null;
  visibility: string;
  /** R99.12's marker — whether this file IS a class recording. */
  origin: string;
  /**
   * **R170 §3 — the consent WARNING, for staff only.** `true`: a student in this
   * recording's audience has no media release. Always `null` for a student, a
   * guardian or an anonymous reader — it is a fact about a child, told to the
   * people who decide the visibility and to nobody else.
   */
  mediaConsentMissing: boolean | null;
  /** R215 — who made it: their id for staff only (the edit form), their
   *  public display name for everyone, and in which capacity. */
  authorId: string | null;
  authorPublicName: string | null;
  authorNameArabic: string | null;
  authorRole: string | null;
  levelId: string;
  /** R167 §5 — addressed to every Level of `categoryId`, not to `levelId` alone. */
  wholeCategory: boolean;
  /** R169 §10 — the item's OTHER Levels, in the Levels' own order. `levelId`
   *  stays its home; an item with none here belongs to that Level alone. */
  additionalLevels: { id: string; name: string }[];
  /** R195 — `null` («عام») for what a class of all a Level's Subjects produced. */
  subjectId: string | null;
  academicYearId: string;
  branchId: string | null;
  /** R198 §2 — the item's OTHER branches, in the branches' own order;
   *  `branchId` stays its home. `[]` for one branch or Global. */
  additionalBranches: { id: string; name: string }[];
  mimeType: string;
  sizeBytes: bigint;
  createdAt: Date;
  /**
   * **The labels the ids stand for, resolved here.**
   *
   * §5.2 groups the library **Category → Level → Academic Year → Branch**, and a
   * client cannot render any of those headings from ids alone. There is no
   * public source for the names either: `/admin/subjects` and
   * `/admin/academic-years` are Admin-only by design (R30), and
   * `/calendar/bootstrap` publishes Categories, Levels and Branches but neither
   * Subjects nor Academic Years.
   *
   * So the response carries them, which is the property TD-3.4 already gives the
   * calendar — *self-sufficient, opening an item costs no further request*. The
   * alternatives were worse: widening the calendar's cached payload for an
   * unrelated screen (rejected twice already), or a new public reference surface
   * exposing the whole curriculum to anonymous callers when the library only
   * needs the names of rows it is already returning.
   *
   * **Labels, never identifiers.** The ids above remain what a client filters
   * and links by.
   */
  levelName: string;
  categoryId: string;
  categoryName: string;
  subjectName: string | null;
  academicYearLabel: string;
  /** `null` is **Global / بدون فرع** (§4.9, BR-20), not unknown. */
  branchName: string | null;
  /** R177 §7 — the one Surah the item is about, or none. */
  surahId: number | null;
  surahName: string | null;
  /** R259 — the part of سورة البقرة (1 | 2), or `null`. */
  surahPart: number | null;
  /**
   * R256 — «محتوى عام» holds the content of the «دورات موسمية» (a seasonal
   * Subject, R183 §1) and of the «مواد مشتركة في كل المستويات» (a Subject the
   * item's Category offers to all its Levels, R172 §1).
   */
  subjectSeasonal: boolean;
  subjectShared: boolean;
  /** R258 — its place among its Subject's items, or `null` (title order). */
  displayOrder: number | null;
  /** R223 — a PUBLIC audio's storage key, so the list can carry its stable
   *  address (§3.1) and the page plays it in one click; `null` otherwise. */
  publicAudioKey: string | null;
  /** R247 — on an image: the live recording it is a page of, and its place. */
  /** R265 — the live recordings it is a page of, each with its place there. */
  pagesOf: { recording_id: string; position: number }[];
  /** R263 — an image cut from a «مطبوع»: shown to a reader only as a recording's page. */
  printPage: boolean;
  /** R247 — the live sessions it is attached to (a session's images are the
   *  slides of its recordings). */
  sessionIds: string[];
  /** The date of the first of those sessions, `YYYY-MM-DD`; `null` for none. */
  sessionDate: string | null;
  /** Another recording of one of those sessions starts from the same verse:
   *  a title naming the verse and the date must say its part too. */
  verseShared: boolean;
}

/** «الآية 70» at the end of a description's line — what the browser's `itemTitle`
 *  names a recording by, its digits written either way (`frontend/src/lib/content-title.ts`). */
const VERSE_PATTERN = '(?n)(?:^|[[:space:]﴾»)])الآية[[:space:]]+([0-9]+)[[:space:]]*[.،]?[[:space:]]*$';
/** 0–9 as a pasted verse may write them, read as Western digits (§6). */
const ARABIC_INDIC_DIGITS = '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669';

/** Staff — Admin, Super Admin or Teacher — are the only ones §4.9 shows `hidden` to. */
function isStaff(actor: LibraryActor): boolean {
  return (
    scope.isSuperAdmin(actor.roleScopes) ||
    scope.hasRole(actor.roleScopes, 'admin') ||
    scope.hasRole(actor.roleScopes, 'teacher')
  );
}

/**
 * The Levels this caller may see `private` content for (§4.9 tier 2).
 *
 * Their own enrolments, **plus those of every child they have an approved
 * `FamilyLink` to** — §4.9 grants the tier to *"Parents of such students"*, and
 * a parent browsing the library is not in a child context: `X-Active-Child-ID`
 * governs acting *as* a child on student-context endpoints, while the library is
 * one shared reading surface (§5.2, "one reader and one permission path"). A
 * parent who could only see a child's materials by switching context would be
 * unable to compare two children's resources at all.
 *
 * **`actingStudentId` narrows this to one child, and only the presigned-GET mint
 * sets it** (TD-3.5). The reasoning above is about *browsing*; minting a URL for
 * a private recording is the safeguarding-sensitive act TD-12 singles out, and
 * §4.3 requires the specific link to be verified on that very request. So the
 * two surfaces genuinely differ, and they differ in the direction that is safe:
 * the narrower rule applies where the file is actually opened.
 */
async function privateLevelIds(prisma: PrismaClient, actor: LibraryActor): Promise<string[]> {
  if (actor.actingStudentId !== undefined) {
    const own = await prisma.enrollment.findMany({
      where: {
        studentId: actor.actingStudentId,
        // R172 §14 — a completed Level is behind her (its enrolment stays).
        ...inProgressEnrolmentWhere(actor.actingStudentId),
        // R66 — a group-less enrolment is a valid enrolment; a relation filter
        // never matches a NULL relation, so this hid her own Level's private
        // content from her.
        OR: [{ administrativeGroupId: null }, { administrativeGroup: { deletedAt: null } }],
      },
      select: { levelId: true },
      distinct: ['levelId'],
    });
    return own.map((e) => e.levelId);
  }

  const links = await prisma.familyLink.findMany({
    where: { parentId: actor.userId, status: 'approved', deletedAt: null },
    select: { studentId: true },
  });
  const studentIds = [actor.userId, ...links.map((l) => l.studentId)];

  // R172 §14 — each person's completed Levels are behind THEM: the predicate
  // is per student, so it is asked per student.
  const perStudent = await Promise.all(
    studentIds.map((studentId) =>
      prisma.enrollment.findMany({
        where: {
          studentId,
          ...inProgressEnrolmentWhere(studentId),
          // R66 — same rule for a parent's children: a group-less child's Level
          // must reach their parent's library exactly as a grouped child's does.
          OR: [{ administrativeGroupId: null }, { administrativeGroup: { deletedAt: null } }],
        },
        select: { levelId: true },
        distinct: ['levelId'],
      }),
    ),
  );
  return [...new Set(perStudent.flat().map((e) => e.levelId))];
}

/**
 * The branches whose content sorts first for this caller.
 *
 * Resolved through **`Enrollment.branch_id`** for a member (R66 moved it there
 * from the Administrative Group, precisely so an ungrouped student has one) and
 * through the role scopes for staff. §5.2's library ordering is one of the three
 * things R66 names as resolving through the enrolment's own column.
 */
async function ownBranchIds(prisma: PrismaClient, actor: LibraryActor): Promise<string[]> {
  const staffBranches = scope.reachableBranches(actor.roleScopes, ['admin', 'teacher']);
  // `null` means all-branches (§7, R24). Every branch being "own" would make the
  // ordering meaningless rather than wrong, so such a caller simply gets no
  // first bucket.
  if (staffBranches !== null && staffBranches.length > 0) return staffBranches;

  const enrolments = await prisma.enrollment.findMany({
    // R66 — the enrolment carries the branch. The `select` below was migrated
    // and this `where` was not, so an ungrouped student still resolved to no
    // branch and lost her own branch's ordering.
    where: {
      studentId: actor.userId,
      deletedAt: null,
      OR: [{ administrativeGroupId: null }, { administrativeGroup: { deletedAt: null } }],
    },
    select: { branchId: true },
  });
  return [...new Set(enrolments.map((e) => e.branchId))];
}

/**
 * The §4.9 tier predicate for this caller.
 *
 * Until SRS Revision 170 §3 it also excluded `consent_forced_private` rows from
 * the public tier — BR-2's forced-private rule, held here so it could not race a
 * background job. The Owner replaced forcing with a WARNING: a recording is as
 * visible as its `visibility` says, and the staff who chose that were warned.
 */
function tierPredicate(
  actor: LibraryActor | null,
  privateLevels: string[],
): Prisma.Sql {
  // Anonymous, or an account that is not yet approved: the public tier only.
  // A Pending account exists but grants nothing (TD-1).
  if (actor === null || actor.accountStatus !== 'active') {
    return Prisma.sql`(c."visibility" = 'public')`;
  }

  // §4.9 tier 3: hidden is excluded from Student/Parent directories and visible
  // to Admins and Teachers. Staff therefore see all three tiers.
  if (isStaff(actor)) return Prisma.sql`TRUE`;

  if (privateLevels.length === 0) {
    return Prisma.sql`(c."visibility" = 'public')`;
  }
  const mine = Prisma.join(privateLevels.map((id) => Prisma.sql`${id}::uuid`));
  // SRS Revision 169 §10 — an item may ALSO belong to other Levels
  // (`educational_content_level`); it is hers when any of them is.
  // SRS Revision 167 §5 — an item addressed to EVERY Level of its Category is
  // hers when any of her Levels belongs to that Category. The Category is read
  // through the item's own Level, here, at the moment of the read.
  return Prisma.sql`(
    (c."visibility" = 'public')
    OR (c."visibility" = 'private' AND (
      c."level_id" IN (${mine})
      OR EXISTS (
        SELECT 1 FROM "educational_content_level" also
        WHERE also."content_id" = c."id" AND also."level_id" IN (${mine})
      )
      OR (c."whole_category" = true AND EXISTS (
        SELECT 1 FROM "level" home
        JOIN "level" own ON own."category_id" = home."category_id"
        WHERE home."id" = c."level_id" AND own."id" IN (${mine})
      ))
    ))
  )`;
}

/**
 * Lists the library (TD-3.13), paginated per TD-10.
 *
 * **Raw SQL, deliberately.** The §5.2 ordering is a three-way bucket —
 * own branch, then Global, then everything else — which is a `CASE` in `ORDER
 * BY`, and Prisma's `orderBy` takes fields rather than expressions. The
 * alternatives were worse: sorting in application code after the fact cannot be
 * combined with `LIMIT`/`OFFSET` without reading the whole table, and running
 * three paginated queries would make a page boundary fall inside a bucket.
 *
 * **The `WHERE` is built once and shared by the page and the count.** Two copies
 * of a visibility predicate is exactly the drift this project has been bitten by
 * before, and here it would show up as a `total` that disagrees with the rows —
 * the kind of bug that looks like an off-by-one in the client.
 */
export async function listLibrary(
  prisma: PrismaClient,
  actor: LibraryActor | null,
  filters: LibraryFilters,
): Promise<Page<LibraryItem> & { suggestedRecordingName: string | null }> {
  // R170 §3 — the consent warning is projected for staff and for nobody else.
  const staff = actor !== null && actor.accountStatus === 'active' && isStaff(actor);
  const privateLevels =
    actor !== null && actor.accountStatus === 'active' && !isStaff(actor)
      ? await privateLevelIds(prisma, actor)
      : [];
  const ownBranches =
    actor !== null && actor.accountStatus === 'active' ? await ownBranchIds(prisma, actor) : [];

  const conditions: Prisma.Sql[] = [
    Prisma.sql`c."deleted_at" IS NULL`,
    tierPredicate(actor, privateLevels),
  ];
  if (filters.levelId) {
    // A Level's shelf holds what is filed under it AND what is addressed to
    // every Level of its Category (R167 §5) — otherwise filtering by her own
    // Level would hide exactly the recordings that were made for everybody.
    conditions.push(
      Prisma.sql`(
        c."level_id" = ${filters.levelId}::uuid
        OR EXISTS (
          SELECT 1 FROM "educational_content_level" also
          WHERE also."content_id" = c."id" AND also."level_id" = ${filters.levelId}::uuid
        )
        OR (c."whole_category" = true AND EXISTS (
          SELECT 1 FROM "level" home
          JOIN "level" asked ON asked."category_id" = home."category_id"
          WHERE home."id" = c."level_id" AND asked."id" = ${filters.levelId}::uuid
        ))
      )`,
    );
  }
  if (filters.subjectId) conditions.push(Prisma.sql`c."subject_id" = ${filters.subjectId}::uuid`);
  // R177 §7 — items about that Surah; an item about none never matches.
  if (filters.surahId === null) conditions.push(Prisma.sql`c."surah_id" IS NULL`);
  else if (filters.surahId !== undefined) conditions.push(Prisma.sql`c."surah_id" = ${filters.surahId}`);
  if (filters.authorId === null) conditions.push(Prisma.sql`c."author_id" IS NULL`);
  else if (filters.authorId !== undefined) conditions.push(Prisma.sql`c."author_id" = ${filters.authorId}::uuid`);
  // R223 — a branch's items: its own (home or additional) and the Global ones,
  // which are every branch's («الكل» on that dimension).
  if (filters.branchId) {
    conditions.push(Prisma.sql`(
      c."branch_id" IS NULL OR c."branch_id" = ${filters.branchId}::uuid OR EXISTS (
        SELECT 1 FROM "educational_content_branch" fb
        WHERE fb."content_id" = c."id" AND fb."branch_id" = ${filters.branchId}::uuid
      )
    )`);
  }
  if (filters.wholeCategory !== undefined) {
    conditions.push(Prisma.sql`c."whole_category" = ${filters.wholeCategory}`);
  }
  // R250 — the same five kinds the client derives from the MIME type.
  if (filters.kind === 'pdf') conditions.push(Prisma.sql`c."mime_type" = 'application/pdf'`);
  else if (filters.kind === 'document') {
    conditions.push(Prisma.sql`c."mime_type" <> 'application/pdf' AND c."mime_type" NOT LIKE 'audio/%'
      AND c."mime_type" NOT LIKE 'video/%' AND c."mime_type" NOT LIKE 'image/%'`);
  } else if (filters.kind !== undefined) conditions.push(Prisma.sql`c."mime_type" LIKE ${`${filters.kind}/%`}`);
  if (filters.academicYearId) {
    conditions.push(Prisma.sql`c."academic_year_id" = ${filters.academicYearId}::uuid`);
  }
  if (filters.categoryId) {
    // Category reaches content through the Level it owns — content carries no
    // category of its own, and deriving it here keeps §4.4's Category → Level
    // hierarchy the single place that relationship is expressed.
    conditions.push(
      Prisma.sql`EXISTS (
        SELECT 1 FROM "level" l
        WHERE l."category_id" = ${filters.categoryId}::uuid
          AND (
            l."id" = c."level_id"
            OR EXISTS (
              SELECT 1 FROM "educational_content_level" also
              WHERE also."content_id" = c."id" AND also."level_id" = l."id"
            )
          )
      )`,
    );
  }
  const where = Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}`;

  // §5.2: own branch (0) → Global (1) → other branches (2). With no own branch
  // the first arm simply never matches, so an anonymous caller gets Global first
  // and then the rest, with no separate code path.
  const bucket =
    ownBranches.length > 0
      ? Prisma.sql`CASE
          WHEN c."branch_id" IN (${Prisma.join(ownBranches.map((id) => Prisma.sql`${id}::uuid`))}) THEN 0
          -- R198 §2 — an item filed for her branch among others is hers too.
          WHEN EXISTS (
            SELECT 1 FROM "educational_content_branch" ob
            WHERE ob."content_id" = c."id"
              AND ob."branch_id" IN (${Prisma.join(ownBranches.map((id) => Prisma.sql`${id}::uuid`))})
          ) THEN 0
          WHEN c."branch_id" IS NULL THEN 1
          ELSE 2 END`
      : Prisma.sql`CASE WHEN c."branch_id" IS NULL THEN 1 ELSE 2 END`;

  const window = pageWindow(filters);
  const [rows, counted] = await Promise.all([
    prisma.$queryRaw<LibraryItem[]>`
      SELECT c."id",
             c."title",
             c."description",
             c."visibility"::text        AS "visibility",
             c."origin"::text            AS "origin",
             -- R170 §3: the warning reaches STAFF and nobody else.
             ${staff ? Prisma.sql`c."media_consent_missing"` : Prisma.sql`NULL::boolean`} AS "mediaConsentMissing",
             -- R215 — who made it. Their PUBLIC name reaches every reader
             -- (resolved by \`publicDisplayName\`); their id, only staff.
             ${staff ? Prisma.sql`c."author_id"` : Prisma.sql`NULL::uuid`} AS "authorId",
             CASE WHEN au."deleted_at" IS NULL THEN au."public_display_name" END AS "authorPublicName",
             CASE WHEN au."deleted_at" IS NULL THEN au."name_arabic" END AS "authorNameArabic",
             c."author_role"::text       AS "authorRole",
             c."level_id"                AS "levelId",
             c."whole_category"          AS "wholeCategory",
             COALESCE((
               SELECT json_agg(json_build_object('id', al."id", 'name', al."name")
                               ORDER BY al."display_order" NULLS LAST, al."name", al."id")
               FROM "educational_content_level" also
               JOIN "level" al ON al."id" = also."level_id" AND al."deleted_at" IS NULL
               WHERE also."content_id" = c."id"
             ), '[]'::json)              AS "additionalLevels",
             c."subject_id"              AS "subjectId",
             c."academic_year_id"        AS "academicYearId",
             c."branch_id"               AS "branchId",
             COALESCE((
               SELECT json_agg(json_build_object('id', ab."id", 'name', ab."name")
                               ORDER BY ab."display_order" NULLS LAST, ab."name", ab."id")
               FROM "educational_content_branch" ob
               JOIN "branch" ab ON ab."id" = ob."branch_id" AND ab."deleted_at" IS NULL
               WHERE ob."content_id" = c."id"
             ), '[]'::json)              AS "additionalBranches",
             c."mime_type"               AS "mimeType",
             c."size_bytes"              AS "sizeBytes",
             c."created_at"              AS "createdAt",
             -- §5.2's headings. INNER joins on level/year because each FK is
             -- NOT NULL and Restrict, so a row without them cannot exist; the
             -- branch is LEFT because NULL there means Global (§4.9), which is
             -- a value rather than a missing one — and so is the subject since
             -- R195: NULL is «عام», what a class of all a Level's Subjects
             -- produced.
             l."name"                    AS "levelName",
             l."category_id"             AS "categoryId",
             cat."name"                  AS "categoryName",
             s."name"                    AS "subjectName",
             y."label"                   AS "academicYearLabel",
             b."name"                    AS "branchName",
             c."surah_id"                AS "surahId",
             q."name_arabic"             AS "surahName",
             c."surah_part"              AS "surahPart",
             COALESCE(s."is_seasonal", false) AS "subjectSeasonal",
             c."display_order"           AS "displayOrder",
             EXISTS (
               SELECT 1 FROM "category_subject" cs
               WHERE cs."subject_id" = c."subject_id" AND cs."category_id" = l."category_id"
                 AND cs."deleted_at" IS NULL
             )                           AS "subjectShared",
             CASE WHEN c."storage_bucket" = 'public' AND c."visibility" = 'public'
                       AND c."mime_type" LIKE 'audio/%'
                  THEN c."storage_key" END AS "publicAudioKey",
             (c."print_page_of" IS NOT NULL) AS "printPage",
             COALESCE((
               SELECT json_agg(json_build_object('recording_id', rs."recording_id", 'position', rs."position")
                               ORDER BY rs."created_at", rs."recording_id")
               FROM "recording_slide" rs
               JOIN "educational_content" rec ON rec."id" = rs."recording_id" AND rec."deleted_at" IS NULL
               WHERE rs."slide_id" = c."id"
             ), '[]'::json)              AS "pagesOf",
             COALESCE((
               SELECT json_agg(DISTINCT sc."session_id")
               FROM "session_content" sc
               JOIN "session" se ON se."id" = sc."session_id" AND se."deleted_at" IS NULL
               WHERE sc."educational_content_id" = c."id" AND sc."deleted_at" IS NULL
             ), '[]'::json)              AS "sessionIds",
             (
               SELECT to_char(MIN(se."date"), 'YYYY-MM-DD')
               FROM "session_content" sc
               JOIN "session" se ON se."id" = sc."session_id" AND se."deleted_at" IS NULL
               WHERE sc."educational_content_id" = c."id" AND sc."deleted_at" IS NULL
             )                           AS "sessionDate",
             (c."mime_type" ~ '^(audio|video)/' AND EXISTS (
               SELECT 1
               FROM "session_content" sc
               JOIN "session" se ON se."id" = sc."session_id" AND se."deleted_at" IS NULL
               JOIN "session_content" twin ON twin."session_id" = sc."session_id" AND twin."deleted_at" IS NULL
                                          AND twin."educational_content_id" <> c."id"
               JOIN "educational_content" other ON other."id" = twin."educational_content_id"
                                               AND other."deleted_at" IS NULL
                                               AND other."mime_type" ~ '^(audio|video)/'
               WHERE sc."educational_content_id" = c."id" AND sc."deleted_at" IS NULL
                 AND other."surah_id" IS NOT DISTINCT FROM c."surah_id"
                 AND substring(translate(other."description", ${ARABIC_INDIC_DIGITS}::text, '0123456789') from ${VERSE_PATTERN}::text)
                   = substring(translate(c."description", ${ARABIC_INDIC_DIGITS}::text, '0123456789') from ${VERSE_PATTERN}::text)
             ))                          AS "verseShared"
      FROM "educational_content" c
      LEFT JOIN "quran_surah" q ON q."surah_id" = c."surah_id"
      JOIN "level" l          ON l."id"  = c."level_id"
      JOIN "category" cat     ON cat."id" = l."category_id"
      LEFT JOIN "subject" s   ON s."id"  = c."subject_id"
      JOIN "academic_year" y  ON y."id"  = c."academic_year_id"
      LEFT JOIN "branch" b    ON b."id"  = c."branch_id"
      LEFT JOIN "user" au     ON au."id" = c."author_id"
      ${where}
      -- **The reader's sort comes FIRST, then the bucket.** R76's ordering is
      -- what she asked for; the bucket is the default grouping she gets when
      -- she asked for nothing. Leaving the bucket ahead of it would make every
      -- header click look broken — the rows would regroup and barely move.
      -- Newest first within each bucket otherwise; the title tie-break is
      -- natively ar-x-icu collated (TD-6a), so no per-query COLLATE (§20 r13).
      ORDER BY ${librarySortOrder(filters)} ${bucket} ASC, c."created_at" DESC, c."title" ASC
      LIMIT ${window.take} OFFSET ${window.skip}`,
    prisma.$queryRaw<{ total: bigint }[]>`
      SELECT COUNT(*)::bigint AS "total" FROM "educational_content" c ${where}`,
  ]);

  return {
    ...page(rows, window, Number(counted[0]?.total ?? 0)),
    suggestedRecordingName: await suggestLibraryRecordingName(prisma, actor, filters, rows),
  };
}

/**
 * **What to call a recording made from the library screen** (R75.6, server-owned
 * since R99; **R172 §3/§12 — the same composition as a class recording**).
 *
 * The Owner asked (2026-09-23) that a library audio be named automatically
 * «following the same logic as a session recording», and then (the same day)
 * without a type word: «المادة — الأستاذة من سجّلت — التاريخ الوقت». So this
 * is `sessionRecordingBaseName` with the parts this screen has: no type, the
 * Subject in view when there is one, no Surah, the LEAD is the person
 * recording — her public display name, the server's to compose (§20 rule 12),
 * honoured by the composer — and the date and time are the association's
 * clock now. A recording made with no Subject
 * in view therefore still gets a name (before this it got `null`, and the
 * Owner's phone asked her to type one after fifteen seconds of upload).
 *
 * **The suffix rule is the shared one**, from `lib/recording-name.ts`, numbered
 * against what this page shows — the library namespace is a shelf a person is
 * looking at, not a Session's link set.
 */

async function suggestLibraryRecordingName(
  prisma: PrismaClient,
  actor: LibraryActor | null,
  filters: LibraryFilters,
  rows: readonly LibraryItem[],
): Promise<string | null> {
  // Only staff record (the recorder is theirs): no name for an anonymous
  // reader, a Pending account or a beneficiary — their page stays exactly the
  // public tier's (TD-3.13, `pending-denial`).
  if (actor === null || actor.accountStatus !== 'active' || !isStaff(actor)) return null;
  const subjectName = filters.subjectId
    ? (rows.find((r) => r.subjectId === filters.subjectId)?.subjectName ??
      (
        await prisma.subject.findFirst({
          where: { id: filters.subjectId, deletedAt: null },
          select: { name: true },
        })
      )?.name ??
      '')
    : '';
  const recorder = await prisma.user.findUnique({
    where: { id: actor.userId },
    select: { publicDisplayName: true, nameArabic: true },
  });
  // R172 §12 (the Owner): no type word — «المادة — الأستاذة من سجّلت — التاريخ الوقت».
  const base = sessionRecordingBaseName({
    typeName: null,
    subjectName,
    surahNames: [],
    teacherName: recorder ? publicDisplayName(recorder) : null,
    at: new Date(),
  });
  return nextRecordingName(base, rows.map((r) => r.title));
}

/**
 * Which of these content ids the caller may see, under **the same §4.9 tier
 * rule the library list applies**.
 *
 * Exported so the §5.2 Session page does not grow a second expression of that
 * rule. It reuses `tierPredicate` verbatim: one rule, one rendering, and a
 * change to the tiers cannot reach one surface without the other. Writing a
 * Prisma-`where` twin of the predicate for the Session page was the obvious
 * alternative and is exactly the duplication that drifts here.
 */
export async function visibleContentIds(
  prisma: PrismaClient,
  actor: LibraryActor | null,
  ids: readonly string[],
): Promise<Set<string>> {
  if (ids.length === 0) return new Set();

  const privateLevels =
    actor !== null && actor.accountStatus === 'active' && !isStaff(actor)
      ? await privateLevelIds(prisma, actor)
      : [];

  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT c."id"
    FROM "educational_content" c
    WHERE c."deleted_at" IS NULL
      AND c."id" IN (${Prisma.join(ids.map((id) => Prisma.sql`${id}::uuid`))})
      AND ${tierPredicate(actor, privateLevels)}`;
  return new Set(rows.map((r) => r.id));
}
