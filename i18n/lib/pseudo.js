// Pseudo-localisation: accents every letter of the translatable text, lengthens it
// by about 30 % and wraps it in ⟦ ⟧. Any visible text without ⟦ is therefore a
// hard-coded string. The ICU structure (arguments, plurals, tags) is parsed with the
// FormatJS parser and printed back unchanged: only literal text is transformed.
import { parse, isLiteralElement, isPluralElement, isSelectElement, isTagElement } from '@formatjs/icu-messageformat-parser';
import { printAST } from '@formatjs/icu-messageformat-parser/printer.js';

const MAP = Object.fromEntries([...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c, i) => [c, [...'àƀçďéƒĝĥîĵķļɱñöþǫŕšţûṽŵẋýžÀƁÇĎÉƑĜĤÎĴĶĻṀÑÖÞǪŔŠŢÛṼŴẊÝŽ'][i]]));
const accent = (s) => [...s].map((c) => MAP[c] ?? c).join('');

function walk(nodes) {
  for (const n of nodes) {
    if (isLiteralElement(n)) n.value = accent(n.value);
    else if (isPluralElement(n) || isSelectElement(n)) Object.values(n.options).forEach((o) => walk(o.value));
    else if (isTagElement(n)) walk(n.children);
  }
}

export function pseudoMessage(text) {
  if (typeof text !== 'string' || !/[A-Za-z]/.test(text)) return text;
  const ast = parse(text);
  walk(ast);
  const visible = text.replace(/\{[^{}]*\}/g, '').length;
  return `⟦${printAST(ast)} ${'·'.repeat(Math.max(1, Math.round(visible * 0.3)))}⟧`;
}

/** Pseudo-localises every string value of a JSON-like structure, except technical keys. */
export function pseudoData(value, skip = /^(id|date|birthDate|updated|reference|route|format|\$comment)$/) {
  if (Array.isArray(value)) return value.map((v) => pseudoData(v, skip));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, skip.test(k) ? v : pseudoData(v, skip)]));
  return typeof value === 'string' ? pseudoMessage(value) : value;
}
