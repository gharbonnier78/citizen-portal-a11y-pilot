// Transforme une violation axe en « fiche » lisible par toute l'équipe :
// quoi, où (repère humain + HTML), qui est gêné, gravité, comment corriger, WCAG/RGAA.
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
export const CATALOGUE = JSON.parse(readFileSync(path.join(ROOT, 'a11y', 'catalogue-fr.json'), 'utf8'));

/** Repère humain de l'élément, calculé dans la page : nature, texte, voisin, section. */
export async function locate(page, target) {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const clean = (t, n = 50) => (t || '').replace(/\s+/g, ' ').trim().slice(0, n);
    const TAGS = { div: 'bloc', section: 'section', form: 'formulaire', button: 'bouton', a: 'lien', img: 'image', input: 'champ de saisie', select: 'liste déroulante', textarea: 'zone de texte', p: 'paragraphe', iframe: 'cadre', svg: 'image SVG', li: 'élément de liste', ul: 'liste', ol: 'liste', table: 'tableau', html: 'page' };
    const role = el.getAttribute('role');
    const nature = role ? `élément « ${role} »` : (TAGS[el.tagName.toLowerCase()] ?? `élément <${el.tagName.toLowerCase()}>`);
    // Texte réellement exposé aux technologies d'assistance (hors contenu aria-hidden).
    const clone = el.cloneNode(true);
    clone.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    // Un bloc qui contient un titre est désigné par ce titre ; sinon, texte des nœuds joints par des espaces.
    const innerHeading = el.querySelector('h1,h2,h3,h4,h5,h6');
    const words = [];
    const walker = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) words.push(walker.currentNode.nodeValue);
    const own = clean(el.getAttribute('aria-label') || (innerHeading && innerHeading.innerText) || words.join(' ') || el.getAttribute('alt') || el.getAttribute('value'));
    const shown = clean(el.innerText || el.getAttribute('placeholder'), 30);
    // Voisin visible le plus proche avant l'élément (même parent puis parents successifs).
    let prev = null;
    for (let n = el; n && !prev; n = n.parentElement) {
      for (let s = n.previousElementSibling; s && !prev; s = s.previousElementSibling) {
        const t = clean(s.innerText, 40);
        if (t) prev = t;
      }
    }
    // Titre de section le plus proche au-dessus.
    const heads = [...document.querySelectorAll('h1,h2,h3,h4')].filter((h) => h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
    const section = heads.length ? clean(heads[heads.length - 1].innerText, 60) : '';
    const r = el.getBoundingClientRect();
    const parts = [own ? `${nature} « ${own} »` : (shown ? `${nature} sans texte lisible (affiche seulement « ${shown} »)` : `${nature} sans texte`)];
    if (prev && prev !== own) parts.push(`juste après « ${prev} »`);
    if (section) parts.push(`section « ${section} »`);
    return { text: parts.join(', '), box: { x: r.left + window.scrollX, y: r.top + window.scrollY, width: r.width, height: r.height } };
  }, target.split(' >> ')[0]);
}

/** Capture recadrée autour de l'élément, avec une marge, l'élément encadré en rouge. */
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

/** Fiche structurée pour une violation (axe + catalogue + repère). */
export function fiche(f, where) {
  const c = CATALOGUE.regles[f.rule];
  return {
    rule: f.rule,
    titre: c?.titre ?? `${f.help} (explication à rédiger)`,
    probleme: c?.probleme ?? f.help,
    gene: c?.gene ?? '—',
    correction: c?.correction ?? `Voir la documentation de la règle : ${f.helpUrl}`,
    gravite: CATALOGUE.gravite[f.impact] ?? f.impact,
    wcag: c?.wcag?.join(' · ') ?? (f.wcag || '—'),
    rgaa: c?.rgaa?.join(', ') ?? 'à établir',
    ou: where?.text ?? 'élément introuvable au moment de l’analyse',
    html: f.html,
    selecteur: f.target,
    detail: f.summary ?? '',
    doc: f.helpUrl,
    traduite: !!c,
  };
}

/** Texte brut d'une fiche (message d'échec du test, console CI). */
export function ficheTexte(x, n) {
  return [
    `${n ? `${n}. ` : ''}${x.titre.toUpperCase()}`,
    `   Problème     : ${x.probleme}`,
    `   Où           : ${x.ou}`,
    `   Élément      : ${x.html}`,
    `   Qui est gêné : ${x.gene}`,
    `   Gravité      : ${x.gravite}`,
    `   Correction   : ${x.correction}`,
    `   Référentiels : WCAG ${x.wcag} · RGAA ${x.rgaa}`,
    `   Règle axe    : ${x.rule} — ${x.doc}`,
  ].join('\n');
}

/** Fiche en Markdown (synthèse Allure). */
export function ficheMarkdown(x, n) {
  return [
    `### ${n}. ${x.titre}`,
    '',
    `| | |`,
    `|---|---|`,
    `| **Problème** | ${x.probleme} |`,
    `| **Où** | ${x.ou} |`,
    `| **Élément** | \`${x.html.replace(/\|/g, '\\|')}\` |`,
    `| **Qui est gêné** | ${x.gene} |`,
    `| **Gravité** | ${x.gravite} |`,
    `| **Correction** | ${x.correction} |`,
    `| **Référentiels** | WCAG ${x.wcag} · RGAA ${x.rgaa} |`,
    `| **Règle axe** | [${x.rule}](${x.doc}) — sélecteur \`${x.selecteur.replace(/\|/g, '\\|')}\` |`,
    x.detail ? `\n<details><summary>Diagnostic technique d'axe (anglais)</summary>\n\n\`\`\`\n${x.detail}\n\`\`\`\n</details>` : '',
    '',
  ].join('\n');
}
