// Synthèse de la "dette" d'accessibilité suivie par la référence initiale.
// Sert de tableau de bord de l'effet cliquet : ce total ne doit que baisser.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const dir = path.resolve(import.meta.dirname, '..', 'a11y', 'baseline');
const { regles } = JSON.parse(readFileSync(path.resolve(dir, '..', 'catalogue-fr.json'), 'utf8'));
const titre = (r) => regles[r]?.titre ?? `${r} (explication à rédiger)`;
const { exclusions } = JSON.parse(readFileSync(path.resolve(dir, '..', 'exclusions.json'), 'utf8'));
const steps = readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join(dir, f), 'utf8')));
const total = steps.reduce((n, s) => n + s.findings.length, 0);

const lines = [
  '## Accessibilité — référence initiale (dette connue)',
  '',
  `Étapes de parcours couvertes : **${steps.length}** · violations tolérées : **${total}** · exclusions justifiées : **${exclusions.length}**`,
  '',
  '| Étape | Niveau | URL | Défauts tolérés | Problèmes |',
  '|---|---|---|---|---|',
  ...steps.sort((a, b) => b.findings.length - a.findings.length).map((s) =>
    `| ${s.step} | ${s.level} | \`${s.url}\` | ${s.findings.length} | ${[...new Set(s.findings.map((f) => titre(f.rule)))].join(' ; ') || '—'} |`),
  '',
  ...exclusions.map((e) => `- Exception **${e.id}** — ${titre(e.rule)} : ${e.reason} (expire le ${e.expires})`),
];
console.log(lines.join('\n'));
