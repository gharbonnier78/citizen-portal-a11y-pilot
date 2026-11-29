// Turns an axe violation into a "defect sheet" the whole team can read:
// what, where (human landmark + HTML), who is affected, severity, how to fix, WCAG/RGAA.
// All texts come from i18n/report and i18n/rules, in the report language.
import { r, rules } from './i18n.js';

const NATURES = ['div', 'section', 'form', 'button', 'a', 'img', 'input', 'select', 'textarea', 'p', 'iframe', 'svg', 'li', 'ul', 'ol', 'table', 'html'];
// Templates passed to the browser, where the element is described.
const WHERE = {
  natures: Object.fromEntries(NATURES.map((n) => [n, r(`nature.${n}`)])),
  role: r('where.role', { role: '%ROLE%' }),
  tag: r('where.tag', { tag: '%TAG%' }),
  named: r('where.named', { nature: '%N%', text: '%T%' }),
  iconOnly: r('where.iconOnly', { nature: '%N%', shown: '%T%' }),
  noText: r('where.noText', { nature: '%N%' }),
  after: r('where.after', { text: '%T%' }),
  section: r('where.section', { text: '%T%' }),
  // List separator of the report language (", " in English and French, "، " in Arabic).
  sep: r('list.sep'),
};

/** Human landmark of the element, computed in the page: nature, text, neighbour, section. */
export async function locate(page, target) {
  return page.evaluate(({ sel, W }) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const clean = (s, n = 50) => (s || '').replace(/\s+/g, ' ').trim().slice(0, n);
    const fill = (tpl, map) => Object.entries(map).reduce((acc, [k, v]) => acc.replace(k, v), tpl);
    const role = el.getAttribute('role');
    const tag = el.tagName.toLowerCase();
    const nature = role ? fill(W.role, { '%ROLE%': role }) : (W.natures[tag] ?? fill(W.tag, { '%TAG%': tag }));
    // Text actually exposed to assistive technologies (aria-hidden content excluded).
    const clone = el.cloneNode(true);
    clone.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    // A block containing a heading is named after it; otherwise text nodes joined with spaces.
    const innerHeading = el.querySelector('h1,h2,h3,h4,h5,h6');
    const words = [];
    const walker = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) words.push(walker.currentNode.nodeValue);
    const own = clean(el.getAttribute('aria-label') || (innerHeading && innerHeading.innerText) || words.join(' ') || el.getAttribute('alt') || el.getAttribute('value'));
    const shown = clean(el.innerText || el.getAttribute('placeholder'), 30);
    let prev = null;
    for (let n = el; n && !prev; n = n.parentElement) {
      for (let s = n.previousElementSibling; s && !prev; s = s.previousElementSibling) {
        const txt = clean(s.innerText, 40);
        if (txt) prev = txt;
      }
    }
    const heads = [...document.querySelectorAll('h1,h2,h3,h4')].filter((h) => h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
    const section = heads.length ? clean(heads[heads.length - 1].innerText, 60) : '';
    const r = el.getBoundingClientRect();
    const parts = [own ? fill(W.named, { '%N%': nature, '%T%': own }) : (shown ? fill(W.iconOnly, { '%N%': nature, '%T%': shown }) : fill(W.noText, { '%N%': nature }))];
    if (prev && prev !== own) parts.push(fill(W.after, { '%T%': prev }));
    if (section) parts.push(fill(W.section, { '%T%': section }));
    return { text: parts.join(W.sep), box: { x: r.left + window.scrollX, y: r.top + window.scrollY, width: r.width, height: r.height } };
  }, { sel: target.split(' >> ')[0], W: WHERE });
}

/** Screenshot cropped around the element, with a margin, the element outlined in red. */
export async function zoomShot(page, target, box) {
  if (!box || !box.width || !box.height) return null;
  const sel = target.split(' >> ')[0];
  await page.evaluate((s) => {
    const el = document.querySelector(s);
    el?.style.setProperty('outline', '4px solid #d6001c', 'important');
    el?.style.setProperty('outline-offset', '3px', 'important');
  }, sel);
  const m = 60;
  const doc = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight }));
  const x = Math.max(0, box.x - m * 3);
  const y = Math.max(0, box.y - m);
  const clip = { x, y, width: Math.min(doc.w - x, box.width + m * 6), height: Math.min(doc.h - y, box.height + m * 2) };
  const shot = await page.screenshot({ fullPage: true, clip });
  await page.evaluate((s) => {
    const el = document.querySelector(s);
    el?.style.removeProperty('outline');
    el?.style.removeProperty('outline-offset');
  }, sel);
  return shot;
}

/** Structured sheet for one violation (axe + explanation catalogue + landmark). */
export function sheet(f, where) {
  const c = rules.rules[f.rule];
  return {
    rule: f.rule,
    title: c?.title ?? r('fiche.untranslated', { help: f.help }),
    problem: c?.problem ?? f.help,
    affected: c?.affected ?? '—',
    fix: c?.fix ?? r('fiche.seeDoc', { url: f.helpUrl }),
    severity: rules.severity[f.impact] ?? f.impact,
    wcag: c?.wcag?.join(' · ') ?? (f.wcag || '—'),
    rgaa: c?.rgaa?.join(r('list.sep')) ?? r('fiche.rgaaUnknown'),
    where: where?.text ?? r('fiche.notFound'),
    html: f.html,
    selector: f.target,
    detail: f.summary ?? '',
    doc: f.helpUrl,
    explained: !!c,
  };
}

const LABELS = ['problem', 'where', 'element', 'affected', 'severity', 'fix', 'standards', 'rule'];

/** Plain-text sheet (test failure message, CI console). */
export function sheetText(x, n) {
  const label = Object.fromEntries(LABELS.map((k) => [k, r(`fiche.${k}`)]));
  const width = Math.max(...Object.values(label).map((s) => s.length));
  const line = (k, v) => `   ${label[k].padEnd(width)}${r('fiche.sep')}${v}`;
  return [
    `${n ? `${n}. ` : ''}${x.title.toLocaleUpperCase(r.locale)}`,
    line('problem', x.problem),
    line('where', x.where),
    line('element', x.html),
    line('affected', x.affected),
    line('severity', x.severity),
    line('fix', x.fix),
    line('standards', `WCAG ${x.wcag} · RGAA ${x.rgaa}`),
    line('rule', `${x.rule} — ${x.doc}`),
  ].join('\n');
}

/** Markdown sheet (Allure summary). */
export function sheetMarkdown(x, n) {
  const esc = (s) => s.replace(/\|/g, '\\|');
  return [
    `### ${n}. ${x.title}`,
    '',
    '| | |',
    '|---|---|',
    `| **${r('fiche.problem')}** | ${x.problem} |`,
    `| **${r('fiche.where')}** | ${x.where} |`,
    `| **${r('fiche.element')}** | \`${esc(x.html)}\` |`,
    `| **${r('fiche.affected')}** | ${x.affected} |`,
    `| **${r('fiche.severity')}** | ${x.severity} |`,
    `| **${r('fiche.fix')}** | ${x.fix} |`,
    `| **${r('fiche.standards')}** | WCAG ${x.wcag} · RGAA ${x.rgaa} |`,
    `| **${r('fiche.rule')}** | [${x.rule}](${x.doc}) — ${r('fiche.selector')} \`${esc(x.selector)}\` |`,
    x.detail ? `\n<details><summary>${r('fiche.diagnostic')}</summary>\n\n\`\`\`\n${x.detail}\n\`\`\`\n</details>` : '',
    '',
  ].join('\n');
}
