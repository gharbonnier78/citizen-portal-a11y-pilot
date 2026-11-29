// Generates the pilot presentation in one language, from the translation tables.
//   node presentation/build-deck.mjs --lang en [--version v0.5]
// Layout and data live here; every visible text and every speaker note lives in
// i18n/deck/<lang>.json. Screenshots come from presentation/img/<lang>/ (see
// scripts/capture-deck-images.mjs). Output: presentation/<file-prefix>_<version>_<lang>.pptx
import pptxgen from 'pptxgenjs';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { parseArgs } from 'node:util';
import { IntlMessageFormat } from 'intl-messageformat';
import { loadCatalog, localeInfo } from '../i18n/lib/catalog.js';

const require = createRequire(import.meta.url);
const { applyTheme } = require('./apply_theme.cjs');
const { values: args } = parseArgs({ options: { lang: { type: 'string', default: 'en' }, version: { type: 'string', default: process.env.DECK_VERSION ?? 'v0.5' } } });
const LANG = args.lang;
const D = loadCatalog('deck', LANG);
const INTL = localeInfo(LANG).intl;
// Right-to-left languages: the whole layout is mirrored (positions, alignment, table
// columns) and every paragraph is marked right-to-left; see mirror() below.
const RTL = localeInfo(LANG).dir === 'rtl';
const W = 13.333;
const HERE = import.meta.dirname;
const OUT = path.join(HERE, `${D.meta.filePrefix}_${args.version}_${LANG}.pptx`);
const IMG = (f) => path.join(HERE, 'img', LANG, f);
/** Formats an ICU message from the deck table (strict: a missing argument throws). */
const fmt = (msg, values) => new IntlMessageFormat(msg, INTL).format(values);

const THEME = {
  name: 'Accessibility pilot',
  // Cambria and Calibri have no Arabic letters: Arabic decks use Arial, which has them on every Office installation.
  headFontFace: RTL ? 'Arial' : 'Cambria',
  bodyFontFace: RTL ? 'Arial' : 'Calibri',
  colors: {
    dk1: '1A1A1A', lt1: 'FFFFFF', dk2: '12343B', lt2: 'EAF2F1',
    accent1: '0B6E69', accent2: 'B3261E', accent3: '2E7D32', accent4: 'B7791F', accent5: '4B3F8A', accent6: '5F6B6D',
    hlink: '0B6E69', folHlink: '4B3F8A',
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5
pres.title = D.meta.title;
pres.author = 'Test Authority';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

// ---------- Right-to-left mirroring ----------
const flipAlign = (a) => ({ left: 'right', right: 'left' }[a] ?? a);
/** Mirrors the options of a positioned object (x and alignment); no-op in left-to-right decks. */
const mirror = (o = {}) => {
  if (!RTL) return o;
  const out = { ...o, rtlMode: true, align: o.align ? flipAlign(o.align) : 'right' };
  if (typeof o.x === 'number' && typeof o.w === 'number') out.x = W - o.x - o.w;
  return out;
};
/** Text runs: each paragraph gets the right-to-left flag and alignment. */
const mirrorRuns = (text) => (RTL && Array.isArray(text) ? text.map((r) => ({ ...r, options: { ...(r.options || {}), rtlMode: true } })) : text);
const mirrorSlide = (slide) => {
  if (!RTL) return slide;
  const { addText, addShape, addImage, addChart, addTable } = slide;
  slide.addText = (text, o = {}) => addText.call(slide, mirrorRuns(text), o.placeholder ? { ...o, rtlMode: true, align: 'right' } : mirror(o));
  slide.addShape = (shape, o) => addShape.call(slide, shape, { ...o, x: W - o.x - o.w });
  slide.addImage = (o) => addImage.call(slide, { ...o, x: W - o.x - o.w });
  // Charts: categories and bars read from the right; the title becomes a right-to-left text box
  // (chart titles cannot be marked right-to-left, and mixed Arabic and Latin text gets reordered).
  slide.addChart = (type, data, o) => {
    const x = W - o.x - o.w;
    const titleH = o.showTitle ? 0.5 : 0;
    if (o.showTitle) addText.call(slide, o.title, { isTextBox: true, x, y: o.y, w: o.w, h: titleH, fontSize: o.titleFontSize, bold: true, color: o.titleColor, align: 'center', valign: 'middle', rtlMode: true, lang: INTL, margin: 0 });
    const flip = o.barDir === 'bar' ? { valAxisOrientation: 'maxMin' } : { catAxisOrientation: o.catAxisOrientation === 'maxMin' ? 'minMax' : 'maxMin' };
    return addChart.call(slide, type, data, { ...o, ...flip, x, y: o.y + titleH, h: o.h - titleH, showTitle: false });
  };
  // Tables: columns in reverse order, cells right-to-left.
  slide.addTable = (rows, o) => addTable.call(slide, rows.map((row) => [...row].reverse().map((cell) => (typeof cell === 'string'
    ? { text: cell, options: { rtlMode: true, align: 'right' } }
    : { ...cell, text: mirrorRuns(cell.text), options: { ...(cell.options || {}), rtlMode: true, align: cell.options?.align ?? 'right' } }))),
  { ...o, x: W - o.x - o.w, colW: o.colW ? [...o.colW].reverse() : o.colW });
  return slide;
};
const addSlide = (opts) => mirrorSlide(pres.addSlide(opts));

// ---------- Layouts ----------
pres.defineSlideMaster({
  title: 'TITLE',
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: mirror({ name: 'title', type: 'title', x: 0.8, y: 2.0, w: 11.7, h: 1.9, fontSize: 40, bold: true, color: C.background1, valign: 'bottom', align: 'left', margin: 0 }), text: '' } },
    { placeholder: { options: mirror({ name: 'body', type: 'body', x: 0.8, y: 4.15, w: 11.7, h: 1.6, fontSize: 20, color: C.background2, valign: 'top', margin: 0 }), text: '' } },
  ],
});
pres.defineSlideMaster({
  title: 'CONTENT',
  background: { color: C.background1 },
  margin: [0.5, 0.6, 0.7, 0.6],
  objects: [
    { placeholder: { options: mirror({ name: 'title', type: 'title', x: 0.6, y: 0.35, w: 12.1, h: 0.95, fontSize: 32, bold: true, color: C.text2, valign: 'middle', align: 'left', margin: 0 }), text: '' } },
    { text: { text: D.meta.footer, options: mirror({ x: 0.6, y: 7.02, w: 9, h: 0.3, fontSize: 10, color: C.accent6, margin: 0, lang: INTL }) } },
  ],
  slideNumber: mirror({ x: 12.2, y: 7.02, w: 0.6, h: 0.3, fontSize: 10, color: C.accent6, align: 'right' }),
});

// ---------- Helpers ----------
// Every text run carries the language of the deck, so that PowerPoint proofs it in the right language.
const T = (s, text, o) => s.addText(text, { isTextBox: true, margin: 0, fontSize: 14, color: C.text1, valign: 'top', lang: INTL, ...o });
const card = (s, x, y, w, h, fill = C.background2, name) =>
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: fill }, rectRadius: 0.08, objectName: name });
// Motif: round badge (WCAG level or step number).
const badge = (s, x, y, d, label, fill, size = 16) => {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: fill }, objectName: `badge ${label}` });
  s.addText(label, { isTextBox: true, x, y, w: d, h: d, align: 'center', valign: 'middle', fontSize: size, bold: true, color: C.background1, margin: 0, fontFace: 'Calibri' });
};
/** Pixel size read from the PNG header, so that a re-captured image keeps its proportions. */
const pngSize = (file) => { const b = readFileSync(file); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };
const img = (s, file, x, y, w, alt) => {
  const px = pngSize(IMG(file));
  const h = (w * px.h) / px.w;
  s.addShape(pres.shapes.RECTANGLE, { x: x - 0.02, y: y - 0.02, w: w + 0.04, h: h + 0.04, fill: { color: C.background1 }, line: { color: HEX.accent6, width: 0.75 }, shadow: { type: 'outer', color: '000000', opacity: 0.18, blur: 6, offset: 2, angle: 90 } });
  s.addImage({ path: IMG(file), x, y, w, h, altText: alt });
  return h;
};
/** Bullets; an item is a string or { b: bold lead-in, t: text, em: true for an emphasised item }. */
const bullets = (items, o = {}) => items.map((it, i) => {
  const runs = typeof it === 'string' ? [{ text: it }]
    : it.em ? [{ text: it.t, options: { bold: true, color: HEX.accent2 } }]
      : [{ text: it.b, options: { bold: true } }, { text: it.t }];
  return runs.map((r, j) => ({ text: r.text, options: { ...(j === 0 ? { bullet: { indent: 16 } } : {}), ...(r.options || {}), ...(j === runs.length - 1 && i < items.length - 1 ? { breakLine: true } : {}), paraSpaceAfter: 6, ...o } }));
}).flat();
const lead = (leadIn, text) => [{ text: leadIn, options: { bold: true, color: HEX.dk2 } }, { text }];
const HEAD = (cells) => cells.map((t) => ({ text: t, options: { bold: true, color: HEX.lt1, fill: { color: HEX.dk2 }, fontSize: 13 } }));
const tbl = (s, rows, o) => s.addTable(rows, { fontSize: 12.5, fontFace: 'Calibri', color: HEX.dk1, border: { type: 'solid', pt: 0.75, color: 'C9D6D4' }, valign: 'middle', margin: [3, 6, 3, 6], lang: INTL, ...o });
const OK = { color: HEX.accent3, bold: true };
const KO = { color: HEX.accent2, bold: true };
const WARN = { color: '8A5A00', bold: true };
const LVL_COL = { A: HEX.accent6, AA: HEX.accent1, AAA: HEX.accent5 };
const chartText = { titleFontFace: '+mn-lt', dataLabelFontFace: '+mn-lt', catAxisLabelFontFace: '+mn-lt', legendFontFace: '+mn-lt' };
const S = D.sections;

// =====================================================================
// Data (language-neutral): 10 criteria per level, axe status and status in pilot v0.1.
// axe: 'yes' | 'partial' | 'no'  (at least one axe-core 4.14 rule mapped to the criterion)
// pilot: 'axe' and 'pw' = verified automatically, 'designed' = implemented, not verified, 'nc' = not covered
// ko: 'det' (defect planted and detected) | 'nondet' (planted, not detected) | undefined
// Names and examples are in D.crit[level][i], in the same order.
const STATUS = {
  A: [['1.1.1', 'yes', 'axe', 'det'], ['1.3.1', 'partial', 'axe'], ['2.1.1', 'partial', 'pw'], ['2.1.2', 'no', 'nc'], ['2.4.1', 'yes', 'axe'],
    ['2.4.2', 'partial', 'axe'], ['2.4.3', 'no', 'pw'], ['3.3.1', 'no', 'pw'], ['3.3.2', 'partial', 'axe', 'nondet'], ['4.1.2', 'yes', 'axe', 'det']],
  AA: [['1.3.5', 'yes', 'axe'], ['1.4.3', 'yes', 'axe', 'det'], ['1.4.4', 'partial', 'designed'], ['1.4.10', 'no', 'nc'], ['1.4.11', 'no', 'designed'],
    ['1.4.12', 'partial', 'nc'], ['2.4.6', 'no', 'designed'], ['2.4.7', 'no', 'pw'], ['3.3.3', 'no', 'designed'], ['4.1.3', 'no', 'designed']],
  AAA: [['1.4.6', 'yes', 'axe', 'det'], ['1.4.8', 'no', 'designed'], ['2.1.3', 'partial', 'pw'], ['2.2.3', 'no', 'designed'], ['2.4.9', 'partial', 'axe'],
    ['2.4.10', 'no', 'designed'], ['2.5.5', 'no', 'designed'], ['3.1.3', 'no', 'nc'], ['3.1.4', 'no', 'designed'], ['3.3.5', 'no', 'designed']],
};
const AXE_STYLE = { yes: OK, partial: WARN, no: KO };
const stats = (lvl) => {
  const L = STATUS[lvl];
  return {
    axe: L.filter((c) => c[1] !== 'no').length,
    designed: L.filter((c) => c[2] !== 'nc').length,
    verified: L.filter((c) => c[2] === 'axe' || c[2] === 'pw').length,
    ko: L.filter((c) => c[3]).length,
    koDet: L.filter((c) => c[3] === 'det').length,
  };
};

const critSlide = (lvl, content) => {
  const s = addSlide({ masterName: 'CONTENT', sectionTitle: S.recap });
  s.addText(content.title, { placeholder: 'title' });
  const L = D.labels;
  const rows = [HEAD(L.critHead)];
  STATUS[lvl].forEach(([id, axe, pil, ko], i) => {
    const { name, ex } = D.crit[lvl][i];
    const pStyle = pil === 'nc' ? KO : (ko === 'nondet' ? KO : (pil === 'designed' ? WARN : OK));
    rows.push([
      { text: [{ text: `${id} `, options: { bold: true } }, { text: name }] },
      ex,
      { text: L.axeValue[axe], options: AXE_STYLE[axe] },
      { text: L.pilot[pil] + (ko ? L.ko[ko] : ''), options: { color: pStyle.color, bold: ko === 'nondet' || pil === 'nc' } },
    ]);
  });
  tbl(s, rows, { x: 0.6, y: 1.4, w: 12.1, colW: [3.0, 3.9, 1.5, 3.7], fontSize: 12.5, rowH: 0.44 });
  const st = stats(lvl);
  T(s, [
    { text: L.critFooterLead, options: { bold: true, color: HEX.dk2 } },
    { text: fmt(L.critFooter, { ...st, hasKo: st.ko ? 'yes' : 'no' }) },
  ], { x: 0.6, y: 6.45, w: 12.1, h: 0.4, fontSize: 14 });
  s.addNotes(content.notes);
};

// =====================================================================
// 1. Title
let c = D.s01;
pres.addSection({ title: S.intro });
let s = addSlide({ masterName: 'TITLE', sectionTitle: S.intro });
s.addText(c.title, { placeholder: 'title' });
s.addText(c.body, { placeholder: 'body' });
['A', 'AA', 'AAA'].forEach((l, i) => badge(s, 0.8 + i * 1.05, 0.9, 0.85, l, LVL_COL[l], l.length > 2 ? 15 : 18));
s.addNotes(c.notes);

// 2. Three messages
c = D.s02;
s = addSlide({ masterName: 'CONTENT', sectionTitle: S.intro });
s.addText(c.title, { placeholder: 'title' });
c.messages.forEach(({ h, d }, i) => {
  const y = 1.5 + i * 1.75;
  card(s, 0.6, y, 12.1, 1.5, C.background2, `message ${i + 1}`);
  badge(s, 0.9, y + 0.35, 0.8, String(i + 1), HEX.accent1, 22);
  T(s, h, { x: 2.0, y: y + 0.22, w: 10.4, h: 0.5, fontSize: 20, bold: true, color: C.text2 });
  T(s, d, { x: 2.0, y: y + 0.75, w: 10.4, h: 0.7, fontSize: 15 });
});
s.addNotes(c.notes);

// =====================================================================
// 3. Accessibility in one minute
c = D.s03;
pres.addSection({ title: S.recap });
s = addSlide({ masterName: 'CONTENT', sectionTitle: S.recap });
s.addText(c.title, { placeholder: 'title' });
T(s, c.intro, { x: 0.6, y: 1.4, w: 12.1, h: 0.9, fontSize: 16 });
c.principles.forEach(({ l, h, d }, i) => {
  const x = 0.6 + i * 3.08;
  card(s, x, 2.55, 2.85, 3.0, C.background2, `principle ${i + 1}`);
  badge(s, x + 0.2, 2.8, 0.62, l, HEX.accent1, 18);
  T(s, h, { x: x + 0.95, y: 2.8, w: 1.85, h: 0.62, fontSize: 16, bold: true, color: C.text2, valign: 'middle' });
  T(s, d, { x: x + 0.25, y: 3.75, w: 2.4, h: 1.7, fontSize: 13.5 });
});
T(s, lead(c.legalLead, c.legal), { x: 0.6, y: 5.8, w: 12.1, h: 0.85, fontSize: 14 });
s.addNotes(c.notes);

// 4. How many rules
c = D.s04;
s = addSlide({ masterName: 'CONTENT', sectionTitle: S.recap });
s.addText(c.title, { placeholder: 'title' });
s.addChart(pres.charts.BAR, [{ name: c.chartSeries, labels: c.chartLabels, values: [31, 24, 31] }], {
  x: 0.6, y: 1.4, w: 6.2, h: 4.2, barDir: 'col', chartColors: [HEX.accent6, HEX.accent1, HEX.accent5],
  showTitle: true, title: c.chartTitle, titleFontSize: 15, titleColor: HEX.dk2,
  showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 16, dataLabelColor: HEX.dk1,
  valAxisHidden: true, valAxisMaxVal: 38, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
  catAxisLabelColor: HEX.dk1, catAxisLabelFontSize: 14, showLegend: false, ...chartText,
});
T(s, c.note, { x: 0.6, y: 5.75, w: 6.2, h: 0.8, fontSize: 13.5, italic: true, color: C.accent6 });
card(s, 7.2, 1.4, 5.5, 5.2, C.background2, 'RGAA');
T(s, c.rgaaTitle, { x: 7.5, y: 1.6, w: 5.0, h: 0.5, fontSize: 18, bold: true, color: C.text2 });
c.rgaa.forEach(({ n, l }, i) => {
  T(s, n, { x: 7.5, y: 2.25 + i * 1.3, w: 1.6, h: 1.0, fontSize: 40, bold: true, color: C.accent1, fontFace: 'Cambria', valign: 'middle' });
  T(s, l, { x: 9.15, y: 2.25 + i * 1.3, w: 3.35, h: 1.0, fontSize: 14, valign: 'middle' });
});
T(s, c.rgaaNote, { x: 7.5, y: 6.1, w: 5.0, h: 0.4, fontSize: 12.5, italic: true, color: C.accent6 });
s.addNotes(c.notes);

// 5. What must we comply with
c = D.s05;
s = addSlide({ masterName: 'CONTENT', sectionTitle: S.recap });
s.addText(c.title, { placeholder: 'title' });
['A', 'AA', 'AAA'].forEach((l, i) => {
  const { st, d } = c.levels[i];
  const y = 1.5 + i * 1.6;
  card(s, 0.6, y, 12.1, 1.4, C.background2, `level ${l}`);
  badge(s, 0.9, y + 0.22, 0.95, l, LVL_COL[l], l.length > 2 ? 16 : 20);
  T(s, st, { x: 2.15, y: y + 0.2, w: 2.2, h: 1.0, fontSize: 20, bold: true, color: l === 'AAA' ? WARN.color : OK.color, valign: 'middle' });
  T(s, d, { x: 4.4, y: y + 0.2, w: 8.0, h: 1.0, fontSize: 15, valign: 'middle' });
});
T(s, lead(c.leadIn, c.text), { x: 0.6, y: 6.3, w: 12.1, h: 0.6, fontSize: 14 });
s.addNotes(c.notes);

// 6-8. 10 criteria per level
critSlide('A', D.s06);
critSlide('AA', D.s07);
critSlide('AAA', D.s08);

// 9. What the tool can check
c = D.s09;
s = addSlide({ masterName: 'CONTENT', sectionTitle: S.recap });
s.addText(c.title, { placeholder: 'title' });
s.addChart(pres.charts.BAR, [
  { name: c.series[0], labels: ['A', 'AA', 'AAA'], values: [16, 7, 5] },
  { name: c.series[1], labels: ['A', 'AA', 'AAA'], values: [15, 17, 26] },
], {
  x: 0.6, y: 1.4, w: 7.0, h: 4.9, barDir: 'bar', barGrouping: 'stacked', chartColors: ['7FB8B3', 'DDE6E4'],
  showTitle: true, title: c.chartTitle, titleFontSize: 14, titleColor: HEX.dk2,
  showValue: true, dataLabelPosition: 'ctr', dataLabelFontSize: 14, dataLabelColor: HEX.dk1,
  valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, catAxisOrientation: 'maxMin',
  catAxisLabelColor: HEX.dk1, catAxisLabelFontSize: 14,
  showLegend: true, legendPos: 'b', legendFontSize: 12, legendColor: HEX.dk1, ...chartText,
});
card(s, 8.0, 1.4, 4.7, 4.9, C.background2, 'how to read');
T(s, c.readTitle, { x: 8.3, y: 1.6, w: 4.2, h: 0.5, fontSize: 18, bold: true, color: C.text2 });
T(s, bullets(c.bullets), { x: 8.3, y: 2.15, w: 4.2, h: 3.4, fontSize: 14 });
T(s, c.note, { x: 8.3, y: 5.6, w: 4.2, h: 0.6, fontSize: 12, italic: true, color: C.accent6 });
s.addNotes(c.notes);

// =====================================================================
// 10. The pilot in one diagram
c = D.s10;
pres.addSection({ title: S.pilot });
s = addSlide({ masterName: 'CONTENT', sectionTitle: S.pilot });
s.addText(c.title, { placeholder: 'title' });
['A', 'AA', 'AAA', '!'].forEach((l, i) => {
  const { h, d } = c.zones[i];
  const y = 1.45 + i * 1.12;
  card(s, 0.6, y, 6.0, 0.98, C.background2, `zone ${l}`);
  badge(s, 0.8, y + 0.14, 0.7, l, l === '!' ? HEX.accent2 : LVL_COL[l], l.length > 2 ? 13 : 16);
  T(s, h, { x: 1.7, y: y + 0.1, w: 4.8, h: 0.4, fontSize: 16, bold: true, color: C.text2 });
  T(s, d, { x: 1.7, y: y + 0.5, w: 4.8, h: 0.4, fontSize: 13 });
});
c.steps.forEach((h, i) => {
  const y = 1.45 + i * 0.9;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 7.0, y, w: 2.3, h: 0.7, fill: { color: i === 4 ? HEX.accent1 : HEX.dk2 }, line: { color: i === 4 ? HEX.accent1 : HEX.dk2 }, rectRadius: 0.08 });
  T(s, `${i + 1}. ${h}`, { x: 7.0, y, w: 2.3, h: 0.7, fontSize: 15, bold: true, color: C.background1, align: 'center', valign: 'middle' });
});
T(s, c.note, { x: 7.0, y: 6.0, w: 2.5, h: 0.8, fontSize: 12, italic: true, color: C.accent6 });
card(s, 9.7, 1.45, 3.0, 4.3, C.background2, 'each step');
T(s, c.eachTitle, { x: 9.95, y: 1.6, w: 2.55, h: 0.7, fontSize: 15, bold: true, color: C.text2 });
T(s, bullets(c.each), { x: 9.95, y: 2.35, w: 2.55, h: 3.2, fontSize: 13.5 });
s.addNotes(c.notes);

// 11. Real coverage
c = D.s11;
s = addSlide({ masterName: 'CONTENT', sectionTitle: S.pilot });
s.addText(c.title, { placeholder: 'title' });
const sA = stats('A'); const sAA = stats('AA'); const sAAA = stats('AAA');
s.addChart(pres.charts.BAR, [
  { name: c.series[0], labels: ['A', 'AA', 'AAA'], values: [sA.designed, sAA.designed, sAAA.designed] },
  { name: c.series[1], labels: ['A', 'AA', 'AAA'], values: [sA.verified, sAA.verified, sAAA.verified] },
  { name: c.series[2], labels: ['A', 'AA', 'AAA'], values: [sA.ko, sAA.ko, sAAA.ko] },
], {
  x: 0.6, y: 1.4, w: 7.2, h: 5.1, barDir: 'col', barGrouping: 'clustered', chartColors: [HEX.dk2, HEX.accent1, HEX.accent2],
  showTitle: true, title: c.chartTitle, titleFontSize: 14, titleColor: HEX.dk2,
  showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 13, dataLabelColor: HEX.dk1,
  valAxisHidden: true, valAxisMaxVal: 11, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
  catAxisLabelColor: HEX.dk1, catAxisLabelFontSize: 14,
  showLegend: true, legendPos: 'b', legendFontSize: 12, legendColor: HEX.dk1, ...chartText,
});
card(s, 8.15, 1.4, 4.55, 5.1, C.background2, 'answer');
T(s, c.answerTitle, { x: 8.45, y: 1.6, w: 4.0, h: 0.5, fontSize: 18, bold: true, color: C.text2 });
const vals = {
  a: sA.designed, aa: sAA.designed, aaa: sAAA.designed,
  va: sA.verified, vaa: sAA.verified, vaaa: sAAA.verified,
  ka: sA.ko, kaa: sAA.ko, kaaa: sAAA.ko,
  det: sA.koDet + sAA.koDet + sAAA.koDet, total: sA.ko + sAA.ko + sAAA.ko,
};
T(s, bullets(c.bullets.map(({ b, t }) => ({ b, t: fmt(t, vals) }))), { x: 8.45, y: 2.15, w: 4.0, h: 4.2, fontSize: 14 });
s.addNotes(c.notes);

// 12. Results of v0.1
c = D.s12;
s = addSlide({ masterName: 'CONTENT', sectionTitle: S.pilot });
s.addText(c.title, { placeholder: 'title' });
const RES_STYLE = [OK, WARN, OK, OK, KO, OK];
tbl(s, [HEAD(c.head), ...c.rows.map(([a, b, d], i) => [a, { text: b, options: RES_STYLE[i] }, d])],
  { x: 0.6, y: 1.45, w: 12.1, colW: [3.4, 2.6, 6.1], fontSize: 14, rowH: 0.54 });
img(s, 'contact-crop.png', 0.6, 5.5, 2.1, c.imageAlt);
T(s, c.caption, { x: 2.95, y: 5.65, w: 9.7, h: 0.9, fontSize: 13.5, italic: true, color: C.accent6 });
s.addNotes(c.notes);

// 13. Reading the report
c = D.s13;
s = addSlide({ masterName: 'CONTENT', sectionTitle: S.pilot });
s.addText(c.title, { placeholder: 'title' });
const FOUR_COL = [HEX.accent2, HEX.accent4, HEX.accent5, HEX.accent6];
c.cases.forEach(({ colour, h, d }, i) => {
  const x = 0.6 + (i % 2) * 6.1;
  const y = 1.5 + Math.floor(i / 2) * 2.2;
  card(s, x, y, 5.85, 1.95, C.background2, `case ${i + 1}`);
  s.addShape(pres.shapes.OVAL, { x: x + 0.3, y: y + 0.35, w: 0.55, h: 0.55, fill: { color: FOUR_COL[i] }, line: { color: FOUR_COL[i] }, objectName: `badge ${colour}` });
  T(s, h, { x: x + 1.1, y: y + 0.3, w: 4.5, h: 0.6, fontSize: 18, bold: true, color: C.text2, valign: 'middle' });
  T(s, d, { x: x + 1.1, y: y + 0.95, w: 4.5, h: 0.95, fontSize: 14 });
});
T(s, c.note, { x: 0.6, y: 6.05, w: 12.1, h: 0.6, fontSize: 14, italic: true, color: C.accent6 });
s.addNotes(c.notes);

// 14. A defect explained for the whole team
c = D.s14;
s = addSlide({ masterName: 'CONTENT', sectionTitle: S.pilot });
s.addText(c.title, { placeholder: 'title' });
const Lb = (t) => ({ text: t, options: { bold: true, color: HEX.dk2 } });
tbl(s, [HEAD(c.head), ...c.rows.map(([k, v], i) => [Lb(k), i === 3 ? { text: v, options: KO } : v])],
  { x: 0.6, y: 1.4, w: 7.4, colW: [1.9, 5.5], fontSize: 14, rowH: 0.62 });
img(s, 'zoom-button-name.png', 8.4, 1.4, 4.3, c.imageAlt);
T(s, c.imageCaption, { x: 8.4, y: 3.2, w: 4.3, h: 0.4, fontSize: 12, italic: true, color: C.accent6 });
card(s, 8.4, 3.75, 4.3, 2.9, C.background2, 'how it works');
T(s, c.howTitle, { x: 8.65, y: 3.9, w: 3.8, h: 0.45, fontSize: 16, bold: true, color: C.text2 });
T(s, bullets(c.how), { x: 8.65, y: 4.4, w: 3.85, h: 2.2, fontSize: 13 });
s.addNotes(c.notes);


// =====================================================================
// 15. Third language: Arabic, right to left
c = D.s20;
pres.addSection({ title: S.languages });
s = addSlide({ masterName: 'CONTENT', sectionTitle: S.languages });
s.addText(c.title, { placeholder: 'title' });
card(s, 0.6, 1.4, 7.25, 5.25, C.background2, 'right to left');
T(s, c.changesTitle, { x: 0.9, y: 1.6, w: 6.7, h: 0.5, fontSize: 18, bold: true, color: C.text2 });
T(s, bullets(c.changes), { x: 0.9, y: 2.2, w: 6.75, h: 4.3, fontSize: 15.5 });
card(s, 8.15, 1.4, 4.55, 5.25, C.background2, 'results');
T(s, c.resultsTitle, { x: 8.45, y: 1.6, w: 4.0, h: 0.5, fontSize: 18, bold: true, color: C.text2 });
T(s, bullets(c.results), { x: 8.45, y: 2.2, w: 4.0, h: 4.3, fontSize: 15 });
s.addNotes(c.notes);

// =====================================================================
// 16. Proposal: compliant and trapped pages
c = D.s15;
pres.addSection({ title: S.proposal });
s = addSlide({ masterName: 'CONTENT', sectionTitle: S.proposal });
s.addText(c.title, { placeholder: 'title' });
T(s, c.compliant, { x: 1.9, y: 1.4, w: 4.6, h: 0.45, fontSize: 17, bold: true, color: C.accent3, align: 'center' });
T(s, c.trapped, { x: 6.8, y: 1.4, w: 4.6, h: 0.45, fontSize: 17, bold: true, color: C.accent2, align: 'center' });
['A', 'AA', 'AAA'].forEach((l, i) => {
  const y = 1.95 + i * 1.15;
  badge(s, 0.75, y + 0.05, 0.85, l, LVL_COL[l], l.length > 2 ? 15 : 18);
  card(s, 1.9, y, 4.6, 0.95, C.background2, `compliant ${l}`);
  T(s, fmt(c.ok, { level: l }), { x: 2.1, y, w: 4.2, h: 0.95, fontSize: 15, valign: 'middle', align: 'center' });
  card(s, 6.8, y, 4.6, 0.95, 'FBEAEA', `trapped ${l}`);
  T(s, fmt(c.ko, { level: l }), { x: 7.0, y, w: 4.2, h: 0.95, fontSize: 15, valign: 'middle', align: 'center' });
});
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 5.5, w: 12.1, h: 1.2, fill: { color: C.background1 }, line: { color: HEX.accent1, width: 1.5 }, rectRadius: 0.08, objectName: 'principle' });
T(s, lead(c.leadIn, c.text), { x: 0.9, y: 5.62, w: 11.5, h: 1.0, fontSize: 14.5 });
s.addNotes(c.notes);

// 17. The 15 targeted defects
c = D.s16;
s = addSlide({ masterName: 'CONTENT', sectionTitle: S.proposal });
s.addText(c.title, { placeholder: 'title' });
const DET = { axe: { text: c.detector.axe, options: OK }, pw: { text: c.detector.pw, options: { color: HEX.accent1, bold: true } }, man: { text: c.detector.man, options: KO } };
const KO_DATA = [['A', '1.1.1', 'axe'], ['A', '4.1.2', 'axe'], ['A', '2.4.2', 'axe'], ['A', '2.1.2', 'pw'], ['A', '3.3.2', 'man'],
  ['AA', '1.4.3', 'axe'], ['AA', '1.3.5', 'axe'], ['AA', '1.4.10', 'pw'], ['AA', '2.4.7', 'pw'], ['AA', '4.1.3', 'man'],
  ['AAA', '1.4.6', 'axe'], ['AAA', '2.4.9', 'axe'], ['AAA', '2.5.5', 'pw'], ['AAA', '3.1.4', 'man'], ['AAA', '2.2.3', 'man']];
const koRows = KO_DATA.map(([l, crit, det], i) => [{ text: l, options: { bold: true, color: LVL_COL[l] } }, crit, c.defects[i], DET[det]]);
tbl(s, [HEAD(c.head), ...koRows.slice(0, 8)], { x: 0.6, y: 1.4, w: 6.0, colW: [0.6, 0.75, 3.15, 1.5], fontSize: 12, rowH: 0.5 });
tbl(s, [HEAD(c.head), ...koRows.slice(8)], { x: 6.75, y: 1.4, w: 5.95, colW: [0.6, 0.75, 3.1, 1.5], fontSize: 12, rowH: 0.5 });
const count = (d) => KO_DATA.filter((x) => x[2] === d).length;
T(s, fmt(c.note, { axe: count('axe'), pw: count('pw'), man: count('man'), total: KO_DATA.length }), { x: 6.75, y: 5.95, w: 5.95, h: 0.8, fontSize: 13, italic: true, color: C.accent6 });
s.addNotes(c.notes);

// 18. What v0.2 will measure
c = D.s17;
s = addSlide({ masterName: 'CONTENT', sectionTitle: S.proposal });
s.addText(c.title, { placeholder: 'title' });
const byLevel = (d) => ['A', 'AA', 'AAA'].map((l) => KO_DATA.filter((x) => x[0] === l && x[2] === d).length);
s.addChart(pres.charts.BAR, [
  { name: c.series[0], labels: ['A', 'AA', 'AAA'], values: byLevel('axe') },
  { name: c.series[1], labels: ['A', 'AA', 'AAA'], values: byLevel('pw') },
  { name: c.series[2], labels: ['A', 'AA', 'AAA'], values: byLevel('man') },
], {
  x: 0.6, y: 1.4, w: 6.6, h: 5.0, barDir: 'col', barGrouping: 'stacked', chartColors: [HEX.accent3, HEX.accent1, HEX.accent2],
  showTitle: true, title: c.chartTitle, titleFontSize: 14, titleColor: HEX.dk2,
  showValue: true, dataLabelPosition: 'ctr', dataLabelFontSize: 14, dataLabelColor: 'FFFFFF',
  valAxisHidden: true, valAxisMaxVal: 5, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
  catAxisLabelColor: HEX.dk1, catAxisLabelFontSize: 14,
  showLegend: true, legendPos: 'b', legendFontSize: 12, legendColor: HEX.dk1, ...chartText,
});
card(s, 7.6, 1.4, 5.1, 5.0, C.background2, 'indicators');
T(s, c.indicatorsTitle, { x: 7.9, y: 1.6, w: 4.6, h: 0.5, fontSize: 17, bold: true, color: C.text2 });
T(s, bullets(c.bullets), { x: 7.9, y: 2.15, w: 4.6, h: 4.1, fontSize: 14 });
s.addNotes(c.notes);

// =====================================================================
// 19. Comparing with a manual evaluation
c = D.s21;
pres.addSection({ title: S.evaluation });
s = addSlide({ masterName: 'CONTENT', sectionTitle: S.evaluation });
s.addText(c.title, { placeholder: 'title' });
c.steps.forEach(({ h, d }, i) => {
  const x = 0.6 + i * 4.1;
  card(s, x, 1.45, 3.85, 3.55, C.background2, `step ${i + 1}`);
  badge(s, x + 0.25, 1.7, 0.7, String(i + 1), HEX.accent1, 18);
  T(s, h, { x: x + 1.1, y: 1.7, w: 2.6, h: 0.7, fontSize: 18, bold: true, color: C.text2, valign: 'middle' });
  T(s, d, { x: x + 0.3, y: 2.6, w: 3.3, h: 2.3, fontSize: 14 });
});
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 5.25, w: 12.1, h: 1.45, fill: { color: C.background1 }, line: { color: HEX.accent1, width: 1.5 }, rectRadius: 0.08, objectName: 'recorded' });
T(s, lead(c.leadIn, c.text), { x: 0.9, y: 5.37, w: 11.5, h: 1.25, fontSize: 14 });
s.addNotes(c.notes);

// 20. Does the browser change the results?
c = D.s22;
s = addSlide({ masterName: 'CONTENT', sectionTitle: S.evaluation });
s.addText(c.title, { placeholder: 'title' });
const BR_STYLE = [OK, WARN, KO, WARN];
tbl(s, [HEAD(c.head), ...c.rows.map(([a, b, d], i) => [{ text: a, options: { bold: true, color: HEX.dk2 } }, { text: b, options: BR_STYLE[i] }, d])],
  { x: 0.6, y: 1.4, w: 12.1, colW: [3.3, 3.7, 5.1], fontSize: 13, rowH: 0.78 });
T(s, lead(c.leadIn, c.text), { x: 0.6, y: 5.45, w: 12.1, h: 1.2, fontSize: 14 });
s.addNotes(c.notes);

// 21. Assistive technologies
c = D.s18;
s = addSlide({ masterName: 'CONTENT', sectionTitle: S.evaluation });
s.addText(c.title, { placeholder: 'title' });
tbl(s, [HEAD(c.head), ...c.rows], { x: 0.6, y: 1.4, w: 12.1, colW: [3.9, 3.4, 4.8], fontSize: 14, rowH: 0.62 });
T(s, lead(c.leadIn, c.text), { x: 0.6, y: 5.6, w: 12.1, h: 0.9, fontSize: 14.5 });
s.addNotes(c.notes);

// 22. Next steps
c = D.s19;
pres.addSection({ title: S.next });
s = addSlide({ masterName: 'TITLE', sectionTitle: S.next });
s.addText(c.title, { placeholder: 'title' });
s.addText(c.body, { placeholder: 'body' });
c.next.forEach(({ h, d }, i) => {
  const x = 0.8 + i * 2.4;
  badge(s, x, 5.0, 0.6, String(i + 1), HEX.accent1, 16);
  T(s, h, { x: x + 0.72, y: 5.0, w: 1.55, h: 0.6, fontSize: 15, bold: true, color: C.background1, valign: 'middle' });
  T(s, d, { x, y: 5.7, w: 2.25, h: 1.4, fontSize: 12.5, color: C.background2 });
});
s.addNotes(c.notes);

await pres.writeFile({ fileName: OUT });
await applyTheme(OUT, THEME);
console.log(`OK ${path.relative(process.cwd(), OUT)}`);
