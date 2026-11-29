# Manual checks and assistive technologies

*Version française : [manual-verification.fr.md](manual-verification.fr.md)*

The automated tests (lint + axe) are **layers 1 and 2**. This document describes **layer 3**: what a human must check, and with which tools.

## What is an assistive technology?

It is software or hardware that a person with a disability uses to access digital services. A "technically valid" page can still be unusable with these tools.

| Technology | For whom | Examples | What it reveals |
|---|---|---|---|
| **Screen reader** (speech synthesis) | blind or severely sight-impaired people | NVDA (Windows, free), JAWS (Windows), VoiceOver (macOS, iOS), TalkBack (Android), Orca (Linux) | reading order, names and roles of elements, announcements of changes (errors, loading), consistency of headings |
| **Braille display** | blind and deafblind people | braille displays driven by the screen reader | the same information, as tactile text |
| **Magnifier / zoom** | partially sighted people | Windows Magnifier, macOS zoom, ZoomText | loss of context, content that overlaps or overflows at 200 % or 400 % |
| **Keyboard only** | people with motor impairments, power users | Tab, Shift+Tab, Enter, Space, arrows | keyboard traps, focus order, invisible focus |
| **Voice control** | people with motor impairments | Voice Control (macOS, iOS), Voice Access (Windows), Dragon | elements that cannot be named by voice (the visible name must match the accessible name) |
| **Switch access** | people with severe motor impairments | switch scanning (Switch Control) | journeys that are too long, targets that are too small |
| **Display customisation** | visual or cognitive impairments, dyslexia | Windows high contrast, forced fonts and spacing, reader mode | content that disappears or becomes unreadable |

## Before you start: access, version and test environment

A manual evaluation can only be compared with the automated run if both look at **the same build** in **known conditions**. Fill in the record below once per session, and attach it to your findings.

### Access to the site (Codespaces, public port)

The site is not hosted permanently: it runs in a GitHub Codespace, which keeps it dynamic (real server, real API calls), exactly as the tests see it.

1. The pilot owner starts the Codespace and the application (`npm run build && npm start`, or `npm run pilot`).
2. They make port 4173 public: **Ports** panel → right-click on 4173 → **Port visibility → Public**, or `gh codespace ports visibility 4173:public -c <codespace-name>`.
3. The evaluator opens `https://<codespace-name>-4173.app.github.dev/en/` (or `/fr/`). No GitHub account is needed to view a public port.

Limits to know:
- The Codespace **stops after 30 minutes of inactivity** (default; the owner can raise it to 4 hours in their GitHub settings). The address stays the same when the same Codespace is restarted; after a restart, the owner starts the application again (`npm start`) and checks that port 4173 is still public.
- Only the owner of a Codespace can restart it. If the evaluator must restart it alone, give them access to the repository: they then create **their own** Codespace, which has **another address**.
- A public port is visible to anyone who has the address. Acceptable here: all data is fictitious. An organisation policy may forbid public ports; in that case the port is shared as "Private to organisation".

### Version of the site

The footer of every page shows **"Version x.y.z · commit abcdef0"** (also returned by `/api/health`). Note it in the record. The Allure report shows the same value under **Environment → Site version**: if the two differ, the evaluation and the automated run do not cover the same build.

### Test environment record (one per session)

| Item | Your session | Automated run (reference, see Allure → Environment) | Why it matters |
|---|---|---|---|
| Site version and commit (footer) | | Same value | Same build on both sides |
| Browser, exact version, channel | e.g. Chrome 1xx.0.xxxx stable | Chromium bundled with Playwright, exact version in Allure | Engine and version decide rendering and how roles and names are exposed |
| Operating system and version | e.g. Windows 11 24H2 | Linux (GitHub runner or Codespace), exact value in Allure | Accessibility APIs, fonts, forced colours |
| Browser extensions | List all active ones | None (clean profile) | Ad blockers, dark mode, translators or audit tools inject code or styles |
| Browser zoom | 100 % at the start | 100 % | 1.4.4 and 1.4.10 are measured from 100 % |
| Default and minimum font size | 16 px / no minimum | 16 px / no minimum | A minimum size hides text that is too small |
| Forced colours, high contrast, dark mode | Off / on (which theme) | `forced-colors: none`, `prefers-color-scheme: light` | Changes perceived contrast completely |
| Reduced motion | OS setting | `prefers-reduced-motion: no-preference` | The page may behave differently |
| Browser and OS language | e.g. fr-FR | en-GB for `/en/`, fr-FR for `/fr/` | Announcements, native controls (dates) |
| Screen, OS scaling, window size | e.g. 1920×1080, 125 %, window 1280 px | 1280 × 900 CSS px, scale 1 | Reflow at 400 % assumes a 1280 CSS px window |
| Assistive technology, version, settings | e.g. NVDA 2026.x, browse mode | None | Behaviour changes between versions |
| Date and time, pages and states tested | | Journeys of the report | To replay the same states |

Use a **dedicated, clean browser profile** (no extension, or only the audit tool, turned off during rendering checks). Otherwise an extension can create or hide a gap that would wrongly be blamed on the tool.

### Which browsers, in which order

The automated run uses Chromium, the engine of Chrome and Edge. Results of rule-based checks (axe) rarely differ between engines, except for rendering rules such as colour contrast. With a screen reader, on the other hand, the browser + screen reader pair changes the result a lot.

1. **Pass 1, without assistive technology**: keyboard, visible focus, zoom 200 % and 400 %, contrast, forced colours. In **Chrome or Edge** (same engine as the automated run), clean profile.
2. **Pass 2, screen reader, RGAA reference combination**: **NVDA + Firefox** on Windows (free).
3. **Pass 3, most common real use**: NVDA + Chrome or Edge, and JAWS + Chrome or Edge if a licence is available.
4. If Apple devices are available: VoiceOver + Safari (macOS), and VoiceOver + Safari on iOS.

For each gap between your findings and the automated report, say which kind it is: **outside what a tool can check**, **difference of environment**, or **false positive / false negative of the tool**.

## Minimal protocol per journey (about 30 min per journey)

Replay **the same journeys** as the automated tests, in **each site language** (`/en/…`, `/fr/…`, `/ar/…`).

### 1. Keyboard only (no mouse)
- [ ] The first Tab reaches "Skip to main content".
- [ ] All interactive elements can be reached, in a logical order.
- [ ] The focus is **always visible**.
- [ ] No keyboard trap (you can always get out of a component).
- [ ] The "My account" tabs can be operated with the arrow keys.

### 2. Screen reader (NVDA + Firefox or Chrome, or VoiceOver + Safari)
- [ ] The page title is announced at every change of step.
- [ ] The list of headings (H key, or VoiceOver rotor) gives an understandable structure.
- [ ] Every field announces its label, that it is required and its format hint.
- [ ] After a submission with errors, the summary is announced and each link leads to the right field.
- [ ] The confirmation and the tracking number are announced.
- [ ] **Relevance** of text alternatives and link texts (the tool does not judge it).

### 3. Zoom and display
- [ ] Zoom 200 %: no lost content, no overlap.
- [ ] Width 320 px (zoom 400 %): no horizontal scrolling.
- [ ] Increased text spacing (WCAG 1.4.12): nothing is cut off.
- [ ] High contrast mode: buttons and focus remain visible.

### 4. Understanding
- [ ] Clear error messages that say how to fix the problem.
- [ ] Simple vocabulary, abbreviations explained (AAA zone).
- [ ] No imposed time limit.

### 5. Languages
- [ ] The screen reader uses the right voice for each page (`lang` of the page, WCAG 3.1.1).
- [ ] In the language switcher, each language name is pronounced in its own language (`lang` of the link, WCAG 3.1.2).
- [ ] Changing language keeps you on the same page, and the focus starts again at the top of the page.
- [ ] Dates, numbers and plurals read naturally in each language ("1 result", "4 errors to fix").
- [ ] No text remains in the other language (labels, error messages, page titles, alternatives).
- [ ] **Arabic (`/ar/…`)**: the whole page reads from right to left (header, menus, labels, tables); tracking numbers, email addresses and dates keep their order; the screen reader uses an Arabic voice (NVDA with an Arabic voice, or VoiceOver).
- [ ] **Arabic, contrast**: check the contrast of Arabic texts with a measuring tool. axe-core 4.14 skips many of them (see the README); the pilot compensates, but a human check remains the reference.

## Trap defect present in the pilot

On `/en/contact` (and `/fr/contact`), the email field **only has a placeholder**. axe and the linter report nothing. With a screen reader, the field is announced differently depending on the browser / screen reader pair, and the hint disappears as soon as you type. It is a good exercise to show what layer 3 adds.

## Going further

- **Guidepup** (open-source library) drives VoiceOver and NVDA from code. To be assessed in step 2 of the pilot, on GitHub macOS or Windows runners. Codespaces (a Linux container without a graphical interface) cannot run these screen readers.
- Full RGAA audit: official grid (106 criteria), carried out by a qualified auditor, on a representative sample of pages, with an accessibility statement.
- User tests with people with disabilities: irreplaceable to judge real use.
