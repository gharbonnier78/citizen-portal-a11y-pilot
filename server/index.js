// Serveur de démonstration : sert l'application construite (dist/) et un back-end
// entièrement mocké. Les réponses sont fixes (fixtures/) pour que chaque exécution
// du pilote soit reproductible : aucune date "now", aucun aléa.
import express from 'express';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(here, '..', 'dist');
const fixture = (name) => JSON.parse(readFileSync(path.join(here, 'fixtures', name), 'utf8'));

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/api/services', (_req, res) => res.json(fixture('services.json')));
app.get('/api/news', (_req, res) => res.json(fixture('news.json').map(({ body, ...n }) => n)));
app.get('/api/news/:id', (req, res) => {
  const item = fixture('news.json').find((n) => n.id === req.params.id);
  return item ? res.json(item) : res.status(404).json({ error: 'not_found' });
});

// Authentification simulée : tout identifiant non vide est accepté.
app.post('/api/login', (req, res) => {
  const { identifier, password } = req.body ?? {};
  if (!identifier || !password) return res.status(400).json({ error: 'missing_credentials' });
  return res.json({ token: 'demo-token' });
});
app.get('/api/me', (req, res) => {
  if (req.get('authorization') !== 'Bearer demo-token') return res.status(401).json({ error: 'unauthorized' });
  return res.json(fixture('me.json'));
});

// Dépôt de démarche : référence déterministe.
app.post('/api/requests', (req, res) => {
  const { lastName } = req.body ?? {};
  if (!lastName) return res.status(400).json({ error: 'invalid' });
  return res.status(201).json({ reference: 'DEM-2026-000200', delay: '10 jours ouvrés' });
});
app.post('/api/contact', (_req, res) => res.status(201).json({ ticket: 'CT-000031' }));

if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api\/).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const port = Number(process.env.PORT ?? 4173);
app.listen(port, () => console.log(`Portail citoyen (mock) : http://localhost:${port}`));
