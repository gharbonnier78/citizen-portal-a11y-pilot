# Pilot — Automated accessibility tests on user journeys

*Version française : [README.fr.md](README.fr.md)*

A **fictitious**, multilingual citizen portal (fully mocked back end) used as a test bench for:

- **automated user journeys** (Playwright), step by step, not only the home page;
- a **WCAG check at every step** (axe-core), with a target level **per zone**: A, AA, AAA;
- an **initial baseline**: existing non-compliant content is tolerated and tracked, **any new violation blocks**;
- **justified exclusions** only (rule + selector + reason + owner + ticket + expiry date);
- a **lint layer** (eslint-plugin-jsx-a11y + no hard-coded text) as soon as code is written;
- an **Allure report** (and Playwright HTML), plus **Lighthouse CI** as a complement;
- **every text in translation tables** (English, French): site, tests, reports and presentation.

> ⚠️ An automated test **does not certify** WCAG / RGAA compliance. It detects part of the defects observable in the code or the DOM. See [What the tool does not see](#what-the-tool-does-not-see) and [docs/manual-verification.md](docs/manual-verification.md).

---

## Running the pilot

### In GitHub Codespaces (recommended)

1. **Code → Codespaces → Create codespace on main.** The container (`.devcontainer/`) installs Node 22.23.5, the dependencies and Chromium.
2. In the terminal:
   ```bash
   npm run pilot                    # replays the 5 steps end to end (English report)
   REPORT_LOCALE=fr npm run pilot   # same, with the report in French
   npm run report:open              # serves the Allure report on port 8080 (opened automatically)
   ```
3. To see the application: `npm start`, then open port **4173** in the *Ports* tab (`/en/` or `/fr/`).
4. To let someone else evaluate it manually (for example the CX team), make port 4173 public and give them the record of [docs/manual-verification.md](docs/manual-verification.md#before-you-start-access-version-and-test-environment). The footer shows the version and commit of the build.

### Locally (Node 22.18 or later, 22.23.5 recommended)

```bash
npm run pilot
```

### In GitHub Actions

The workflow `.github/workflows/a11y.yml` runs on every push and pull request. It can also be started by hand (*Actions → Accessibility → Run workflow*), with two options: **plant a regression** (to show a red build) and **report language** (en, fr). Reports are published as the `accessibility-reports-<language>` artefact, the baseline summary appears in the job summary, and the EN and FR decks are published as the `presentation` artefact.

### The 5 steps (identical everywhere)

| # | Step | Command |
|---|---|---|
| 1 | Install dependencies (exact versions, lockfile) | `npm ci` |
| 2 | Install Chromium (version tied to `@playwright/test`) | `npx playwright install --with-deps chromium` |
| 3 | Build the application (pseudo-locale generated first) | `npm run build` |
| 4 | Start the application and the mock in the background | `node server/index.js &` + `wait-on` |
| 5 | Lint, journeys + axe in every language, Allure report | `npm run lint && npx playwright test && npm run report:allure` |

### Reproducibility

- **Pinned versions**: exact dependency versions (`.npmrc save-exact`) + `package-lock.json`, Node 22.23.5 (`.nvmrc`, devcontainer feature; `engines` requires ≥ 22.18, the minimum of Allure 3), Chromium tied to the Playwright version, explicit devcontainer image and runner (`ubuntu-24.04`).
- **Deterministic data**: the mocked back end (`server/fixtures/<language>/`) always returns the same answers (fixed request references, no "now" dates).
- **Deterministic execution**: a single worker, fixed order, no retries, locale and time zone set per project.
- **Checked**: regenerating the baseline twice in a row produces identical files.
- **One deliberate exception**: exclusion expiry depends on today's date. To replay a past run: `A11Y_TODAY=2027-01-15 npx playwright test`.

---

## Languages

**English is the reference language.** Every other language must have exactly the same keys, the same ICU arguments and complete plural forms; the CI checks it.

```
i18n/
  locales.json          supported languages (name, direction, Intl tag, status) + pseudo-locales
  site/<lang>.json      texts of the portal (ICU MessageFormat)
  report/<lang>.json    test titles, steps, summaries, failure messages, GitHub summary
  rules/<lang>.json     plain-language explanations of 47 axe rules (problem, who is affected, fix, WCAG, RGAA)
  deck/<lang>.json      slides and speaker notes of the presentation
  lib/                  strict loader (a missing key throws) and pseudo-localisation
```

| Layer | How the language is chosen |
|---|---|
| Site | URL prefix: `/en/…`, `/fr/…`, `/ar/…` (Arabic, right to left). The server sets `<html lang dir>`, the title and the description before any script runs. An accessible language switcher sits in the header (each language written in its own language, with its own `lang`). |
| Mocked back end | `?lang=` on every API call; fixtures in `server/fixtures/<lang>/`. |
| Tests | One Playwright project per site language (`site-en`, `site-fr`, `site-ar`); journeys find elements by their **translated** label. Right-to-left languages also get `rtl-<lang>`: direction served before any script, mirrored layout, no horizontal scrolling, arrow keys in the tabs, isolated values. `SITE_LOCALES=fr` restricts the run. |
| Reports | `REPORT_LOCALE` (default `en`), **independent from the site language**: the French site can be tested with an English report. The Allure interface follows `REPORT_LOCALE`. The raw axe diagnostic stays in English and is labelled as such. |
| Baselines | One per site language: `a11y/baseline/<lang>/<step>.json`. They only contain language-independent facts. |
| Presentation | `npm run deck` produces `presentation/accessibility-pilot-wcag_<version>_en.pptx` and `presentation/pilote-accessibilite-wcag_<version>_fr.pptx` and `…_ar.pptx` from the same generator (the Arabic deck is mirrored: positions, table columns, charts); screenshots per language with `npm run deck:images`. |

Quality gates:
- **Lint**: `formatjs/no-literal-string-in-jsx` forbids text written directly in JSX.
- **Pseudo-locale `en-XA`**: every text is accented, lengthened by about 30 % and wrapped in ⟦ ⟧; the `pseudo-en-XA` project fails if a visible text was not translated (hard-coded) or if a page scrolls horizontally.
- **Unit tests** (`tests/unit/catalogue.spec.js`): key parity, same ICU arguments, CLDR plural categories, same list lengths, rule explanations in every language, every known defect explained.

Adding a language: add it to `i18n/locales.json`, create the `site`, `report`, `rules` and `deck` tables and the `server/fixtures/<lang>/` folder, then run `npm run a11y:baseline`. The unit tests list everything that is missing. **Arabic** (phase 2) is in place as a **draft**: Moroccan conventions (`ar-MA`), six plural forms, values isolated with Unicode marks, layout mirrored with CSS logical properties. It waits for a native review: see [i18n/review/ar.md](i18n/review/ar.md) and the review sheet produced by `npm run i18n:review ar`.

Non-regression of the other languages: `npm run compare:fr-reference` (French against the version before internationalisation) and `npm run compare:pre-arabic` (English and French against the version just before Arabic). Both exit with an error on any unexpected deviation.

---

## The portal and its target levels "by design"

| Zone | Pages | Target level | Design choice |
|---|---|---|---|
| Official information | `/<lang>/news`, article | **A** | Dates in grey at 5.3:1: AA compliant, **not AAA** (deliberate) |
| Home, online service, sign-in | `/<lang>/`, `/<lang>/services/birth-certificate`, `/<lang>/sign-in` | **AA** | Labels, linked error summary, `aria-invalid`, `aria-describedby`, focus management, page titles |
| My account | `/<lang>/my-account` | **AAA** | Contrast ≥ 7:1, targets ≥ 44 px, link texts meaningful out of context, abbreviations expanded, keyboard tabs |
| Contact (legacy) | `/<lang>/contact` | AA (not met) | **Existing non-compliant page**, under the initial baseline |

Each page declares its level (`data-a11y-level`). The test checks that the declared level is the one being tested (Allure category "Declared level / tested level mismatch").

The `06-level-gap` test proves that the levels are really differentiated: the "A" zone passes A and AA, but an AAA scan reveals `color-contrast-enhanced`.

> French framework: for a public service, the legal reference is **RGAA 4.1**, aligned with **WCAG 2.1 level AA**. Level AAA is never required globally; here it is targeted on one zone for the exercise.

## The journeys

| Journey | Steps checked (axe) |
|---|---|
| 1. Read government information | home → search results → list → article |
| 2. Request a birth certificate | blank step 1 → **error summary** → step 2 → review → confirmation |
| 3. View my information | sign-in → my account (requests) → documents tab **with the keyboard** |
| 4. Contact an advisor (legacy) | form (initial baseline + justified exclusion) |
| 5. Keyboard (automatable) | skip link first, tab order, keyboard submission, visible focus |
| 6. Diagnostic | level gap A / AA / AAA |

Dynamic states (errors shown, tab changed, confirmation) are scanned, not only pages on load. Every journey runs in every site language.

## Initial baseline, ratchet and exclusions

- `a11y/baseline/<lang>/<step>.json`: known violations **per step and per language**, with their fingerprint (rule + selector).
  - A **new** violation → failure (`[A11Y-NEW]`).
  - A known violation → tolerated, but **listed** in the report.
  - A **fixed** violation → reported as "to remove": run `npm run a11y:baseline` and commit. The debt goes down; it never goes back up.
- `a11y/exclusions.json`: **no exclusion of a whole rule**. Each exclusion targets a precise element, checked in the DOM, with a reason (in every language), an owner and an **expiry date**. An expired exclusion fails the CI (`[A11Y-EXCLUSION]`).
- `npm run a11y:summary`: debt dashboard per language (shown in the GitHub Actions summary).

**Known limit**: the fingerprint relies on the CSS selector computed by axe. A DOM rework can make a known violation look "new"; it is then reviewed, and the baseline regenerated, in code review.

## Defects everyone can understand

Each new defect produces a **plain-language sheet** in the report language, identical in the test failure message and in the Allure summary:

```
1. BUTTON WITHOUT A NAME
   Problem        : A button has no text that assistive technologies can read (often: an icon on its own).
   Where          : button without readable text (only shows “⚙”), right after “Search”, section “Welcome to the citizen portal”
   Element        : <button type="button" class="secondary"><span aria-hidden="true">⚙</span></button>
   Who is affected: Screen reader users: they hear “button” without knowing what it does. …
   Severity       : Blocking — some people cannot use this element
   Fix            : Add visible text inside the button, or failing that aria-label="…" describing the action.
   Standards      : WCAG 4.1.2 Name, Role, Value (A) · RGAA 7.1, 11.9
   axe rule       : button-name — link to the documentation
```

- Explanations come from `i18n/rules/<lang>.json` (47 axe rules). A rule missing from the catalogue is still reported, with axe's English text and the mention "explanation to be written".
- **RGAA mappings are indicative and must be reviewed by an accessibility expert** before any contractual use.
- The "Where" is computed in the page: nature of the element, text actually exposed to screen readers, neighbouring label, section heading.
- Each new defect has its own **zoomed screenshot**, with the element outlined in red (`a11y-<step>-defect-N-<rule>.png`).
- "To be checked by a human" items (axe `incomplete` results) are explained with the same catalogue.

## The Allure report

For each journey step, the report provides:
- a **summary** (Markdown): rules passed, **detailed sheet for each new defect**, tolerated defects, fixed ones, exceptions, and items **"to be checked by a human"**;
- a **zoomed screenshot** per new defect;
- an **annotated screenshot** of the page, with the failing elements outlined;
- the **raw axe JSON**: rule, impact, WCAG criterion, selector, HTML, link to the rule documentation.

Tests are grouped by epic, feature and story, with a `WCAG-A`, `WCAG-AA` or `WCAG-AAA` tag and a "Site language" parameter. The environment is recorded: site and report languages, axe-core, Playwright and Node versions, OS and commit.

## Ready-to-use demonstrations

```bash
npm run demo:regression   # adds an icon button without a name → the pipeline fails (axe sees it, the linter does not)
npm run demo:lint         # faulty JSX file → the linter sees it as soon as it is written, without a browser
npm run lhci              # Lighthouse CI: 1.0 on the clean pages… which does not prove compliance
npm run deck              # regenerates the EN and FR presentations from the translation tables
npm run compare:fr-reference  # compares the French version with the frozen pre-i18n reference (0 unexpected deviation)
```

## What the tool does not see

The pilot deliberately contains an **undetected** defect: on `/<lang>/contact`, the email field only has a *placeholder* and no label. axe accepts the placeholder as an accessible name and the linter does not see it. It is nevertheless a WCAG 3.3.2 / RGAA 11.1 defect, and it illustrates what only a human check finds.

More generally, automation does not judge:
- the **relevance** of a text alternative, a link text or an error message;
- the **logic** of navigation and the understanding of the content;
- the **real experience** with the keyboard, a screen reader, 200 % zoom or voice control;
- videos (captions, audio description), animations and complex content.

**Tool limitation found with Arabic.** axe-core 4.14 skips the contrast of many Arabic texts: its heuristic for icon fonts ("icon ligatures") compares a letter drawn alone with the whole word, and joined Arabic letters look like an icon to it. The contrast rules then report the text as *inapplicable*, and a real defect goes unnoticed. The pilot adds a complement for joined scripts (`tests/support/cursive-contrast.js`): it computes the contrast of the text axe skipped, with axe's own colour functions and thresholds, and its findings go through the same baseline and reports, marked `pilotComplement`. The diagnostic test `rtl-ar › axe-core skips the contrast of Arabic text` fails the day axe-core evaluates this text itself.

→ Complement with a manual review and tests with assistive technologies: [docs/manual-verification.md](docs/manual-verification.md).

## Structure

```
i18n/                    translation tables (site, report, rules, deck) + strict loader and pseudo-localisation
server/                  mocked back end (Express) + deterministic fixtures per language
src/                     React portal (react-intl); src/legacy/ = non-compliant legacy page
tests/journeys/          Playwright journeys (run in every site language)
tests/pseudo/            hard-coded text check on the pseudo-locale
tests/unit/              guard rails of the translation tables and of the rule explanations
tests/support/           step check: level, axe, exclusions, baseline, sheets, Allure attachments
a11y/                    levels → axe tags, initial baselines per language, justified exclusions
presentation/            deck generator (build-deck.mjs) and screenshots per language
scripts/                 pilot.sh (the 5 steps), snapshot-site.mjs, capture-deck-images.mjs, a11y-summary.js
.devcontainer/           Codespaces environment
.github/workflows/       CI: lint → journeys + axe → Allure; Lighthouse and decks in parallel
lighthouserc.cjs         Lighthouse thresholds per page (floor for the legacy page), every language
```
