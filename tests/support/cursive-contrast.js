// Complement to axe-core for languages written in a cursive (joined) script, such as Arabic.
//
// Why: axe-core skips text that it takes for an "icon ligature" (an icon font that turns a
// word into a picture). Its heuristic compares the first letter drawn alone with the whole
// word. In a joined script the letters change shape and the word is narrower than the sum of
// its letters, so ordinary Arabic words are taken for icons: the contrast rules then report
// them as "inapplicable" (seen with axe-core 4.14.1, see docs). Without this complement, a
// real contrast defect in Arabic goes unnoticed.
//
// What: for every visible text in that script that axe did not evaluate for a contrast rule
// of the scan, compute the contrast with axe's own colour functions (same algorithm, same
// thresholds as color-contrast and color-contrast-enhanced). Failures are added to the axe
// results as violations of the same rule, marked "pilotComplement", so that the baseline,
// the readable sheets and the reports treat them exactly like axe's own findings.
import { createRequire } from 'node:module';
import { localeInfo } from '../../i18n/lib/catalog.js';

const AXE_PATH = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
/** Scripts whose letters join (ISO 15924 codes). */
const CURSIVE = new Set(['Arab', 'Syrc', 'Nkoo', 'Mong', 'Adlm']);
const RULES = { 'color-contrast': { normal: 4.5, large: 3 }, 'color-contrast-enhanced': { normal: 7, large: 4.5 } };

export const needsCursiveComplement = (locale) => CURSIVE.has(localeInfo(locale).script);

/** Adds the complement's findings to `results` (axe results object), in place. Returns a short report. */
export async function addCursiveContrast(page, results, locale) {
  const script = localeInfo(locale).script;
  const ran = Object.keys(RULES).filter((id) => [...results.passes, ...results.violations, ...results.incomplete, ...results.inapplicable].some((x) => x.id === id));
  if (!ran.length) return { checked: 0, failed: 0 };
  const covered = Object.fromEntries(ran.map((id) => [id, [...results.passes, ...results.violations, ...results.incomplete]
    .filter((x) => x.id === id).flatMap((x) => x.nodes.map((n) => n.target.flat().join(' >> ')))]));
  if (!(await page.evaluate(() => typeof window.axe === 'object'))) await page.addScriptTag({ path: AXE_PATH });

  const found = await page.evaluate(({ script: sc, ran: ids, covered: cov, thresholds }) => {
    const { axe } = window;
    const re = new RegExp(`\\p{Script=${sc}}`, 'u');
    axe.setup(document);
    const out = { checked: 0, failures: [] };
    try {
      const meta = Object.fromEntries(axe.getRules(ids.map((id) => id)).map((x) => [x.ruleId, x]));
      for (const el of document.body.querySelectorAll('*')) {
        const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join('').trim();
        if (!text || !re.test(text) || el.closest('[disabled], [aria-disabled="true"]')) continue;
        const vNode = axe.utils.getNodeFromTree(el);
        if (!vNode || !axe.commons.dom.isVisibleOnScreen(vNode)) continue;
        const target = axe.utils.getSelector(el);
        const pending = ids.filter((id) => !cov[id].includes(target));
        if (!pending.length) continue;
        const bgNodes = [];
        const bg = axe.commons.color.getBackgroundColor(el, bgNodes);
        const fg = bg && axe.commons.color.getForegroundColor(el, false, bg);
        if (!bg || !fg) continue;
        out.checked += 1;
        const ratio = axe.commons.color.getContrast(bg, fg);
        const cs = getComputedStyle(el);
        const pt = parseFloat(cs.fontSize) * 0.75;
        const bold = Number(cs.fontWeight) >= 700 || cs.fontWeight === 'bold';
        const large = pt >= 18 || (bold && pt >= 14);
        for (const id of pending) {
          const expected = thresholds[id][large ? 'large' : 'normal'];
          if (ratio + 0.005 >= expected) continue;
          out.failures.push({
            id, target, html: el.outerHTML.slice(0, 250),
            tags: meta[id]?.tags ?? [], help: meta[id]?.help ?? id, helpUrl: meta[id]?.helpUrl,
            summary: `Fix any of the following:\n  Element has insufficient color contrast of ${ratio.toFixed(2)} (foreground color: ${fg.toHexString()}, background color: ${bg.toHexString()}, font size: ${pt.toFixed(1)}pt (${cs.fontSize}), font weight: ${cs.fontWeight}). Expected contrast ratio of ${expected}:1. [Pilot complement: axe-core skipped this text, written in a joined script, as a possible icon ligature.]`,
          });
        }
      }
    } finally { axe.teardown(); }
    return out;
  }, { script, ran, covered, thresholds: RULES });

  for (const f of found.failures) {
    let v = results.violations.find((x) => x.id === f.id);
    if (!v) {
      v = { id: f.id, impact: 'serious', tags: f.tags, description: f.help, help: f.help, helpUrl: f.helpUrl, nodes: [], pilotComplement: true };
      results.violations.push(v);
      results.inapplicable = results.inapplicable.filter((x) => x.id !== f.id);
    }
    v.nodes.push({ target: [f.target], html: f.html, impact: 'serious', failureSummary: f.summary, any: [], all: [], none: [], pilotComplement: true });
  }
  return { checked: found.checked, failed: found.failures.length };
}
