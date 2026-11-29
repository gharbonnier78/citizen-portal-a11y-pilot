# Arabic — native review

*Version française plus bas.*

**Status: draft, pending native review.** The Arabic tables were written by the pilot team, not by a native speaker. Until the review is done, `i18n/locales.json` marks Arabic as `"status": "draft"`.

## What to review

| Table | Texts | Where it is seen |
|---|---|---|
| `i18n/site/ar.json` | 111 | the portal (`/ar/…`) |
| `server/fixtures/ar/*.json` | 34 | mocked data: news, services, account |
| `i18n/report/ar.json` | ~165 | test titles, steps, failure messages, Allure, GitHub summary |
| `i18n/rules/ar.json` | 47 rules × 4 texts | plain-language explanation of each defect |
| `i18n/deck/ar.json` | ~390 | slides and speaker notes of `accessibility-pilot-wcag_<version>_ar.pptx` |

The easiest way: open **`review-ar.csv`** (in this folder) in Excel or LibreOffice. Each line shows the English reference, the French version and the Arabic text, with three empty columns: *OK? (yes/no)*, *Proposed text*, *Comment*. Regenerate it after changes with `npm run i18n:review ar`.

Please keep, in your proposed texts:
- the arguments between braces, such as `{count}`, `{label}`, `{level}`, unchanged;
- the six plural forms (`zero`, `one`, `two`, `few`, `many`, `other`) of each plural message;
- the marks **⁅ ⁆** around some values: they stand for invisible Unicode isolation characters (U+2068, U+2069) that keep a left-to-right value (a tracking number, an email, `AA`) in the right order inside Arabic text.

To see the texts in context: the site (`/ar/`), the Allure report with `REPORT_LOCALE=ar npm run pilot`, and the deck with `npm run deck`.

## Decisions to confirm

| # | Decision taken in the draft | Alternative |
|---|---|---|
| 1 | Moroccan conventions: `ar-MA` for dates and numbers — Latin digits, Maghreb month names (نونبر) | `ar` (Mashriq months: نوفمبر), or Arabic-Indic digits |
| 2 | Moroccan administrative vocabulary: عقد الازدياد (birth certificate), الجماعة (town hall), زنقة (street), البطاقة الوطنية للتعريف | Pan-Arabic terms: شهادة الميلاد، البلدية، شارع، بطاقة الهوية |
| 3 | Persona kept from the other languages, transliterated: كاميل مارتان | An Arabic name |
| 4 | WCAG criterion names translated by the pilot team (e.g. 4.1.2 الاسم، الدور، القيمة) | The W3C authorised Arabic translation, if one is used in your organisation |
| 5 | Technical terms: الإيداع for *commit*, طلب دمج for *pull request*, التكنولوجيات المساعِدة for *assistive technologies* | Keep the English term, or another usage |
| 6 | Register: Modern Standard Arabic, formal (second person plural in the slides' notes) | — |

## Also to check by eye

- The **mirrored layout** of the site and of the slides: anything that should not be mirrored (a chart, a logo, an arrow)?
- **Mixed Arabic and Latin text** (WCAG levels, product names, codes): is the reading order natural everywhere?
- The screen reader in Arabic (NVDA with an Arabic voice, or VoiceOver): pronunciation of the page and of the language switcher.

---

# Arabe — relecture native

**Statut : version de travail, en attente de relecture native.** Les tables arabes ont été rédigées par l'équipe du pilote, pas par un locuteur natif. Tant que la relecture n'est pas faite, `i18n/locales.json` marque l'arabe `"status": "draft"`.

**Le plus simple :** ouvrir **`review-ar.csv`** (dans ce dossier) dans Excel ou LibreOffice. Chaque ligne montre la référence anglaise, la version française et le texte arabe, avec trois colonnes vides : *OK? (yes/no)*, *Proposed text*, *Comment*.

Dans les textes proposés, merci de conserver les arguments entre accolades (`{count}`…), les six formes de pluriel, et les marques **⁅ ⁆**, qui représentent des caractères Unicode invisibles d'isolation (U+2068, U+2069) gardant dans le bon ordre une valeur écrite de gauche à droite.

Les **décisions à confirmer** sont dans le tableau ci-dessus : conventions marocaines (`ar-MA`), vocabulaire administratif marocain, personnage translittéré, noms des critères WCAG, termes techniques, registre. Il faut aussi vérifier à l'œil la mise en page inversée, l'ordre de lecture des textes mêlant arabe et latin, et l'écoute au lecteur d'écran en arabe.
