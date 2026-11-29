// Demonstration server: serves the built application (dist/) and a fully mocked
// back end. Responses are fixed (fixtures/<locale>/) so that every run of the
// pilot is reproducible: no "now" dates, no randomness.
// The language comes from the URL prefix (/en/…, /fr/…) for pages and from ?lang= for the API.
import express from 'express';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { LOCALES, ALL_LOCALES, localeInfo, translator } from '../i18n/lib/catalog.js';
import { pseudoData } from '../i18n/lib/pseudo.js';
import { BUILD } from '../scripts/build-info.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(here, '..', 'dist');

const apiLocale = (req) => (ALL_LOCALES.includes(req.query.lang) ? req.query.lang : LOCALES.default);
function fixture(name, locale) {
  const pseudo = LOCALES.pseudo[locale];
  const data = JSON.parse(readFileSync(path.join(here, 'fixtures', pseudo ? pseudo.from : locale, name), 'utf8'));
  return pseudo ? pseudoData(data) : data;
}

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ status: 'ok', ...BUILD }));
app.get('/api/services', (req, res) => res.json(fixture('services.json', apiLocale(req))));
app.get('/api/news', (req, res) => res.json(fixture('news.json', apiLocale(req)).map(({ body, ...n }) => n)));
app.get('/api/news/:id', (req, res) => {
  const item = fixture('news.json', apiLocale(req)).find((n) => n.id === req.params.id);
  return item ? res.json(item) : res.status(404).json({ error: 'not_found' });
});

// Simulated authentication: any non-empty identifier is accepted.
app.post('/api/login', (req, res) => {
  const { identifier, password } = req.body ?? {};
  if (!identifier || !password) return res.status(400).json({ error: 'missing_credentials' });
  return res.json({ token: 'demo-token' });
});
app.get('/api/me', (req, res) => {
  if (req.get('authorization') !== 'Bearer demo-token') return res.status(401).json({ error: 'unauthorized' });
  return res.json(fixture('me.json', apiLocale(req)));
});

// Request submission: deterministic reference; the delay is a number, worded by the client.
app.post('/api/requests', (req, res) => {
  const { lastName } = req.body ?? {};
  if (!lastName) return res.status(400).json({ error: 'invalid' });
  return res.status(201).json({ reference: 'DEM-2026-000200', delayDays: 10 });
});
app.post('/api/contact', (_req, res) => res.status(201).json({ ticket: 'CT-000031' }));

if (existsSync(dist)) {
  const html = readFileSync(path.join(dist, 'index.html'), 'utf8');
  // Language and direction are set on <html> by the server, before any script runs (WCAG 3.1.1).
  const page = (locale) => {
    const { dir } = localeInfo(locale);
    const t = translator('site', locale);
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    return html
      .replace(/<html lang="[^"]*"( dir="[^"]*")?>/, `<html lang="${locale}" dir="${dir}">`)
      .replace(/<title>[^<]*<\/title>/, `<title>${esc(t('app.name'))}</title>`)
      .replace(/<meta name="description" content="[^"]*"/, `<meta name="description" content="${esc(t('app.description'))}"`);
  };
  app.get('/', (_req, res) => res.redirect(302, `/${LOCALES.default}/`));
  app.use(express.static(dist, { index: false }));
  app.get(/^(?!\/api\/).*/, (req, res) => {
    const prefix = req.path.split('/')[1];
    res.type('html').send(page(ALL_LOCALES.includes(prefix) ? prefix : LOCALES.default));
  });
}

const port = Number(process.env.PORT ?? 4173);
app.listen(port, () => console.log(`Citizen portal (mock): http://localhost:${port}`));
