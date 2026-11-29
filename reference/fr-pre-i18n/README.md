# Frozen French reference (before internationalisation)

*Version française en bas de page.*

This folder freezes what the pilot produced **in French before i18n** (commit `45e6cc7`, pull request #1), so that the French version can be compared with it at any time — after a refactoring, a dependency upgrade or the addition of a language.

## Content (`data/`)

| File | What it is |
|---|---|
| `site.json` | 15 states of the portal: title, `lang`, `dir`, ARIA snapshot (accessibility tree) and visible text |
| `tests-and-axe.json` | 11 tests with their steps and statuses; axe results of the 13 journey steps (passes, violations, incomplete, with selectors); Markdown summaries |
| `baseline/` | the initial baselines of the 13 steps |
| `regression-message.txt`, `regression-tests-and-axe.json` | failure message and axe result of the simulated regression |
| `summary.md` | GitHub summary of the baseline |
| `pilote-accessibilite-wcag_v0.3.pptx`, `deck-v0.3.txt` | French deck v0.3 and its extracted text (slides, tables, charts, speaker notes) |

## Replay the comparison

```bash
npm run compare:fr-reference     # or: bash reference/fr-pre-i18n/tools/run.sh
```

The script builds the site, captures the 15 states in French, runs the tests with a French report, replays the simulated regression, generates the French deck, then runs `tools/compare.py`. It prints a result per level and **exits with 1 on any unexpected deviation**. The accepted deviations are listed and neutralised in `compare.py` (`ACCEPTED`): language prefix in URLs, language-neutral identifiers, real plurals, formatted article date, language switcher (and the passing `valid-lang` rule), one GitHub summary section per language, two deck lines.

Expected result today: **0 unexpected deviation** (15/15 states, 13/13 axe steps, 11/11 tests, 13/13 summaries, 13/13 baselines, regression, GitHub summary, deck). A negative control (one word changed in the deck, one page title changed) makes it fail, as expected.

Requirements: `npm ci`, Chromium, Python 3 with `python-pptx` (installed by the script if missing).

---

## En français

Ce dossier fige ce que le pilote produisait **en français avant l'internationalisation** (commit `45e6cc7`, PR n°1), pour pouvoir y comparer la version française à tout moment : après une refonte, une montée de version ou l'ajout d'une langue.

`npm run compare:fr-reference` reconstruit le site, capture les 15 états en français, exécute les tests avec un rapport en français, rejoue la régression simulée, génère le deck français, puis compare tout à la référence. Le script s'arrête en erreur au moindre écart inattendu ; les écarts acceptés et justifiés sont listés dans `tools/compare.py`. Résultat attendu aujourd'hui : **0 écart inattendu**.
