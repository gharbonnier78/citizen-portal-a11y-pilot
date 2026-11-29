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

## Minimal protocol per journey (about 30 min per journey)

Replay **the same journeys** as the automated tests, in **each site language** (`/en/…`, `/fr/…`).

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

## Trap defect present in the pilot

On `/en/contact` (and `/fr/contact`), the email field **only has a placeholder**. axe and the linter report nothing. With a screen reader, the field is announced differently depending on the browser / screen reader pair, and the hint disappears as soon as you type. It is a good exercise to show what layer 3 adds.

## Going further

- **Guidepup** (open-source library) drives VoiceOver and NVDA from code. To be assessed in step 2 of the pilot, on GitHub macOS or Windows runners. Codespaces (a Linux container without a graphical interface) cannot run these screen readers.
- Full RGAA audit: official grid (106 criteria), carried out by a qualified auditor, on a representative sample of pages, with an accessibility statement.
- User tests with people with disabilities: irreplaceable to judge real use.
