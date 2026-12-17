[Documentation](../README.md) › [Architecture](README.md) › **Design system**

# Design system

Plain CSS, three layers, no framework. RTL-first, mobile-first, **light theme only**.

**The visual rulebook is [`design.mmd`](../../design.mmd) at the repository root**
(SRS Revision 173): the identity, the colour roles and their measured contrast, the two
faces and the type scale, the tap floors, the motion tokens, the page anatomy and the
audit checklist. This page keeps the *architecture* of the stylesheet — the layers, the
import order, the guards — and does not restate the rulebook.

## The palette comes from the association's own world

Not a template: the **deep emerald of Moroccan zellij** as the one dominant colour (the
header bar, the hero, every primary control), **saffron** — the association's orange
taken down to a value that carries text — as the one warmth, and neutrals biased mint so
nothing reads as unconsidered grey. The roles and where each is allowed:
[`design.mmd` §2](../../design.mmd).

A pure mid-grey reads as unchosen. The neutrals here have a slight hue bias toward the
dominant colour, which is the difference between a palette that was picked and one that
was inherited.

### The brand colours, and a contrast decision recorded rather than hidden

The association's two official values: **orange `#f39200`** and **green `#8dc63f`**. The dual
calendar uses them to tell the two date systems apart — orange is Gregorian, green is Hijri,
in the title and in every day cell, so a reader learns the pairing once.

**Both fall below the contrast floors, and are used anyway — by decision.**

| Token | Value | Contrast on white | WCAG |
|---|---|---|---|
| `--color-gregorian` | `#f39200` | **2.35:1** | below 4.5:1 body text **and** 3:1 large text |
| `--color-hijri` | `#8dc63f` | **2.02:1** | below both |
| `--color-gregorian-ink` | `#9a5a05` | 5.47:1 (5.03 on the pale greens) | passes body text |
| `--color-hijri-ink` | `#5d7118` | 5.47:1 (5.02 on the pale greens) | passes body text |

**SRS Revision 279 (2026-12-17) — the calendar's dates now use the `-ink` pair.** The Owner had
decided to use the brand values on the calendar's day numbers and titles (decorative labels,
identity first); after an accessibility audit measured them at 2:1, she asked to «fix the
contrast». The `-ink` pair was darkened at the same time (`#a86206`/`#64791a` read 4.37 and
4.49:1 on today's and the timeline's pale greens). The brand values remain for fills and marks.
The paragraphs below record why the brand values had been accepted, and still apply to any
surface that uses them on text.

**One property makes that defensible, and it is worth knowing before reusing these tokens:**
the numbers are **not the only way the date is conveyed**. Every day cell is a `<button>`
whose accessible name carries the full ISO date, so a screen-reader user receives the date
regardless of the rendered colour. The residual risk falls on **low-vision sighted** users,
and it is accepted knowingly rather than overlooked.

**The `-ink` variants remain, and are the correct choice anywhere these hues must carry text
a reader depends on** — a form label, an error, a data value with no other representation.
Which pair applies is a **decision, not a detail**: do not silently swap one for the other,
in either direction. If a new surface needs the brand hue on text that has no alternative
representation, raise it rather than resolving it in CSS.

**Changing any of the four values means re-measuring.** The ratios are recorded beside the
tokens because they are the reason those values are what they are.

**A colour that carries meaning must not be overwritten by a state.** Today's cell originally
marked itself with a *filled* green disc on the Gregorian number — which erased the orange that
now says "this is the Gregorian calendar", making today's cell the one place the colour
language broke. It was redesigned to a **ring in `currentcolor`** plus a soft cell wash: the
familiar "today circle" convention survives, the number keeps its own colour by construction,
and nothing is filled, so it stays light beside a busy day.

`currentcolor` rather than a repeated token is the point — the ring **cannot** drift from the
numeral it encircles.

The semantic names say *what the colour means* — a date system — rather than naming a hue, so
a rebrand moves them in one place. This is the same discipline the brass accent got: it was
chosen dark enough to carry text at 4.5:1, not chosen and then tested.

### The exam hue is a third colour, on purpose (R58)

`--color-exam` (`#6b2496`, violet) marks a physical exam sitting in the calendar,
the scheduling list, the details dialog and the type indicator.

**Why not reuse a colour already in the palette.** Zellij green means *class* and
brass means *activity*; an exam wearing either would be the one item on a
timetable a reader must not misread. Red was rejected for the opposite reason —
it means *danger* everywhere else on this platform, and an exam is significant,
not an error. Violet is far from all three on the wheel and measures **8.6:1** on
`--neutral-0`, so unlike the brand pair above it carries as text rather than only
as a fill, and needs no exception recorded.

**Colour is never the only signal.** The chip carries a full-strength inline edge
and the badge a ring, so an exam is still the odd one out for a reader who cannot
separate the hues — and every surface prints `امتحان` in words. One token feeds
all four surfaces (`event-chip--exam`, `badge--exam`, the dialog, the indicator),
which is what stops the list and the grid from disagreeing about what an exam
looks like.

## Two faces, self-hosted — and why that is not the web font that was refused

Until Revision 173 the platform used the system Arabic stack: the content security policy
is `default-src 'self'` with no font host, so a *linked* face would be **blocked and
silently fall back**, and *inlining* an Arabic face costs 200 KB–1 MB, which the
connectivity constraint (§2.2) rules out. Both reasons stand.

What ships now is neither: **Readex Pro** (the interface) and **El Messiri** (headings) as
**subset WOFF2 files from our own origin** — `frontend/src/styles/fonts/`, SIL OFL, the
licence texts beside them. Same-origin, so the CSP admits them; subset, so the two Arabic
files are 45 KB together (less than `logo.png`) and the two Latin files 55 KB, each loaded
only when its `unicode-range` is used; hashed by Vite into the immutable `/assets/` path,
so a returning visitor never fetches them twice; `font-display: swap`, so text is readable
in the system face for the fraction of a second before they land. The budget is written
into the rulebook: **no third-party host, ever, and under 120 KB in total.**

The `@font-face` rules live in `tokens/typography.css` — definitions, like every token —
and the families are consumed only through `--font-family-base` and
`--font-family-display`.

## Light only

There is no dark theme and no `prefers-color-scheme` branch. `color-scheme: light` is part
of that decision and is **not cosmetic**: it is what stops the browser rendering **native**
controls — selects, scrollbars, date and form widgets — in dark on a dark operating system,
which is the mismatch that actually looks broken. Removing the media query alone would have
left those.

The tokens stay structured, so reintroducing a dark theme later is one block of overrides
rather than a rewrite.

## Three layers

```
tokens/       definitions only — no rules render from these
  primitives    raw values: the actual greens, the actual pixel sizes
  semantic      MEANING: --color-primary, --color-surface, --color-backdrop
  spacing · radius · elevation · motion · typography · layout

base/         reset · element defaults · layout primitives · utilities

components/   one file per component
              button · header · hero · card · footer · status-pages
              branch-card · calendar · dialog
```

**Components consume the semantic layer only.** `--color-primary`, never
`--brand-green-700`. `--space-4`, never `1rem`.

Rebranding is therefore an edit to the semantic mappings and **to nothing else** — which is
the property the layering exists to buy.

`scripts/ci/check-design-tokens.sh` fails the build on a raw colour, on a component reaching
past the semantic layer, and on a stylesheet nobody imports.

> That guard caught one of its author's own violations two commits after it was added: a
> hardcoded `rgb(7 56 38 / 45%)` dialog backdrop, fixed with a proper `--color-backdrop`
> token. A guard that only ever catches other people's mistakes is not being tested.

## Import order **is** the cascade

`styles.css` is an index of imports, and that list is **load-bearing**.

Every rule in this system has single-class specificity by design. Which declaration wins is
therefore decided by **which file loads last** — not by selector weight. Reordering two lines
can change the rendered page without touching a single declaration.

```
1. TOKENS      definitions only. Nothing renders, so relative order is free;
               they come first because everything below resolves against them.
2. BASE        reset, element defaults, layout primitives, utilities.
3. COMPONENTS  one file per component. These may override base, never each
               other — two components fighting is a naming problem.
```

Adding a component means adding a file **and** a line to the index. A file nobody imports is
invisible, which is a far quieter failure than a missing rule.

**The architecture is documented once, at the top of that index**, where it cannot drift from
the code it describes.

### The bug that made this explicit

The header burger was re-declared *after* the media query that hides it, at equal
specificity — so it was visible at every width. `check-header-nav-exclusive.sh` exists
because of it, and was proven by reintroducing the bug.

### State layering: order encodes priority

The calendar's day cell is the clearest example of the general pattern. Three states share
identical `0,2,0` specificity, so **the winner is whichever is declared last** — which makes
the order load-bearing rather than stylistic:

```css
.cal-day.is-today    { … }  /* weakest — a standing marker, overridable */
.cal-day:hover       { … }  /* must beat it, or pointing at today gives no feedback */
.cal-day.is-selected { … }  /* must beat both, or selecting today looks unselected */
```

**Write equal-specificity states in ascending order of priority, and say so in a comment.**
Reordering those three lines changes behaviour without touching a declaration — and the bug
above is what this project has to show for learning that the hard way.

This was caught during review of the change that introduced it: `is-today` was appended at the
end of the file, where it silently overrode both hover and selection.

### The near-miss during a refactor

Splitting the monolithic stylesheet into files, an unrequested tidy-up moved the utilities
block. The value-level resolver reported **zero change**. Comparing the **built** CSS showed
**52 chunks had moved**. The change was reverted.

Hence the standing note in the index: the utilities and reduced-motion imports sit in the
position they held in the monolith, and although they could arguably sit last, **reordering
rules is a visual change** in a stylesheet with uniform specificity — so any move is its own
separately verified commit.

## Verifying a styling change

Three checks, and **none is sufficient alone**:

| Tool | Catches |
|---|---|
| `scripts/dev/css-resolve.py` | Changed **values** — resolves every `var()` to literals, follows imports, normalises hex shorthand, reports one line per declaration |
| Diffing built `dist/assets/*.css` | Changed **order** — which the resolver cannot see |
| `scripts/dev/browser/shoot-pages.sh` | What it **looks like** — the key surfaces at 390 px and 1366 px as PNGs, each shot reporting whether the document scrolls sideways (`design.mmd` §13) |

## RTL

The document sets `lang="ar" dir="rtl"` **in the HTML**, not by script. A right-to-left
layout that reflows after hydration reads as broken, so the very first paint is correct.

Layout uses logical properties and flex/grid with `gap` rather than directional margins, so
a future LTR locale is a `dir` change rather than a stylesheet fork.

## Conventions

- **Layout does the spacing.** Flex/grid with `gap`, not per-element margins that collapse
  or double.
- **Wide content scrolls in its own container.** Tables, code, diagrams get
  `overflow-x: auto`; the page body never scrolls sideways.
- **Keyboard focus is always visible.**
- **`prefers-reduced-motion` is respected**, with the override kept in its established
  cascade position.
- **Tabular numerals** wherever digits line up in columns.

---

**Next:** [Internationalization](internationalization.md) · **Related:**
[Frontend](frontend.md), [CI/CD](../development/ci-cd.md#guards-scriptscicheck-sh--each-proven-by-reintroducing-its-bug)
