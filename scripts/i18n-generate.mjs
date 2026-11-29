// Generates the pseudo-locale catalogues (e.g. i18n/site/en-XA.json) from their source.
// They are build artefacts: never edited, never committed (see .gitignore).
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { I18N_DIR, LOCALES, loadCatalog } from '../i18n/lib/catalog.js';

for (const locale of Object.keys(LOCALES.pseudo)) {
  for (const domain of ['site']) {
    const file = path.join(I18N_DIR, domain, `${locale}.json`);
    writeFileSync(file, `${JSON.stringify(loadCatalog(domain, locale), null, 2)}\n`);
    console.log(`generated ${path.relative(process.cwd(), file)}`);
  }
}
