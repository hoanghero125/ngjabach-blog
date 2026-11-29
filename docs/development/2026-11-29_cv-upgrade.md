# CV and portfolio upgrade (2026-11-29)

Branch `feature/cv-upgrade`. Planned with the brain session (BACH_BRAIN), built and audited here.
Not pushed: pushing `main` deploys production, so push, PR and merge wait for Bach's word.

## What changed

- **Awards** gain `tier` (gold, diamond, silver or none), `group` (University & research, School,
  Scholarships) and `note`. On /cv, gold and diamond in the first group are cards with a metal ring
  ("foil"); everything else is a row, silver with a small gem. A one-line key explains the metals.
  Tier colours are CSS variables (`--gold-*`, `--diamond-*`, `--silver-*`) in both themes; metal is
  always a gradient, so it never reads as the flat gold accent. Dark-theme silver is toned down.
- **Home:** status line, then the name and bio. "News" becomes **Recent updates** (latest 5, "Show all").
  Selected publications follow, then **Highlights** (gold and diamond awards as tiles). The
  "Fresh from the shelves" posts block is gone.
- **Nav:** Blog is no longer in the menu; /blog and /post/... still work (linked from updates and projects).
- **Publications:** "Your role" line (`authorNote`); the owner's name is bolded even with `*` or `†`;
  status pills. **Projects:** `status` (In progress, Under review, Accepted, Published, Shipped),
  `highlight` (an award line), new category **Competitions**. **Profile:** `status` line.
- **Placeholders:** `[placeholder]` / `[placeholder: what]` marks an unknown fact. `src/lib/site/public.ts`
  removes them from everything public (getStaticProps, `GET /api/site`, the client fallback).
  The admin reads `GET /api/site?raw=1` (session required) and flags each one in amber, with a
  count per section.
- **Admin:** select options can have labels (tiers); "Use built-in content" loads a section's
  shipped content into the form (needed if a section was saved before and so ignores new defaults).
  The raw view returns 503 instead of defaults when the database read fails, so a save can never
  overwrite real content with defaults.
- **Content** (`src/lib/site/defaults.ts`): rewritten from the brain's CV index
  (`memory/bach-cv-profile.md`), its project notes and the design canvas content. 13 placeholders
  remain (below).
- **Mascot:** Roland, cut from Bach's chosen image by `scripts/make-mascot.py` (transparent sticker,
  cream outline, thin gold edge). Used in the navbar logo, the 404 page and the favicons.
- **Style:** section headings get a short gold "bookmark" segment on their rule; status pills have
  their own AA-contrast colours (`--pill-review`, `--pill-done`).

## Placeholders to fill (Admin → Site content shows each in amber)

- Profile: the LinkedIn URL.
- Recent updates: the date of the "three papers under review" item; the month you joined VNPT.
- Publications: your author position on Paper #2 and Paper #3; the two VLSP 2026 papers
  (titles and authors), which are hidden until their titles are filled.
- Ongoing work: MalEvo's lab or collaborator, and its scope.
- Research experience: the VNPT start month.
- Awards: the years of the mathematics medals.

## Decisions (Bach's go of 2026-11-29 took the recommended options)

- **Content route:** the content ships in `defaults.ts`; the admin can override any section later.
- **Award style:** the canvas proposal, with cards for gold and diamond only.
- **Scholarships:** a group inside Honors & awards.
- **Contacts:** the lab address in the sidebar (the HUST address contains part of the student
  number); the personal and lab addresses in the links; Facebook dropped; LinkedIn hidden until filled.
- **Papers under review:** masked as "Paper #1/#2/#3" with only your role, and no title, venue,
  authors or method anywhere public. This includes the bio, the updates, the CV, the projects page,
  this repo and its history (2026-11-29, Bach: "or else reviewers could find us"). Fill in the
  details in the admin once a paper is accepted. Never put an under-review title in `defaults.ts`:
  the file is public on GitHub and in the browser bundle.
- **OlpAI 2026 final:** written as "December 2026" (the event runs 7–9 Dec; the contest is on 8 Dec).

## Verification

- `next build` and `tsc --noEmit` are clean.
- Baseline on main: 44/44 API checks and 43/43 CMS checks.
- After the change, on a fresh in-memory DB:
  - 68/68 upgrade checks: placeholders never public, the raw view admin-only, every default section
    saves unchanged, tiers and groups validated, old-style awards still valid, the page structure,
    the assets, and the clean-up edge cases;
  - 44/44 API checks;
  - 43/43 CMS checks. Two expectations were updated for the new content: the "Recent updates" label
    and the new default skills and projects.
- Renders in dark and light at 1280, 1024 and 390 px, with no horizontal overflow at 390 px.
- Contrast: tier text 4.9 or higher; pills 6.2 or higher in light mode.
- **Audit 1** (an independent code review): 10 findings.
  - Fixed:
    - an unclosed `[placeholder` (the admin flag and the public output disagreed);
    - the raw view returning defaults on a DB error;
    - clean-up eating real punctuation;
    - long status pills overflowing at phone width;
    - two title-only keys;
    - the admin dead-ending on 401.
  - By design: a placeholder in a non-title field leaves that field blank (e.g. an update with no date).
  - Accepted:
    - the raw defaults ship in the client bundle (not visible on any page);
    - rolling back to the old code would reject a saved project in the new "Competitions" category.
- **Audit 2** (a fact-check of every content line against the brain's sources): no ruling or privacy
  violations; 4 wording conflicts and 15 unsupported claims, all fixed. The fixes:
  - the final's date;
  - "First author" wording;
  - methods no longer attributed to work the sources do not describe;
  - HERMES "Accepted" rather than "Published";
  - the SoICT name;
  - unsourced tech tags and the SoDiTEC host dropped.

The test scripts (upgrade, API and CMS) live in the session scratchpad. Moving them into the repo
(`tests/`) is still proposed.

## After the merge

1. Check `https://www.ngjabach.blog/api/site`: `profile.status` should be set and `awards` should have 19 entries.
2. Any section still showing the old content was saved in the admin earlier. Open it in Admin → Site
   content, press **Use built-in content**, review, then Save.
