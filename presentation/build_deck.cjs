// Génère la présentation du pilote accessibilité (versionnée dans le nom de fichier).
const pptxgen = require('pptxgenjs');
const path = require('path');
const { applyTheme } = require(process.env.PPTX_APPLY_THEME || './apply_theme.cjs');

const VERSION = process.env.DECK_VERSION || 'v0.1';
const OUT = path.join(__dirname, `pilote-accessibilite-wcag_${VERSION}.pptx`);
const IMG = (f) => path.join(__dirname, 'img', f);

const THEME = {
  name: 'Pilote accessibilite',
  headFontFace: 'Cambria',
  bodyFontFace: 'Calibri',
  colors: {
    dk1: '1A1A1A', lt1: 'FFFFFF', dk2: '12343B', lt2: 'EAF2F1',
    accent1: '0B6E69', accent2: 'B3261E', accent3: '2E7D32', accent4: 'B7791F', accent5: '4B3F8A', accent6: '5F6B6D',
    hlink: '0B6E69', folHlink: '4B3F8A',
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5
pres.title = 'Pilote — tests d’accessibilité automatisés sur des parcours utilisateurs';
pres.author = 'Test Authority';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

// ---------- Layouts ----------
pres.defineSlideMaster({
  title: 'TITRE',
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.8, y: 2.0, w: 11.7, h: 1.9, fontSize: 40, bold: true, color: C.background1, valign: 'bottom', align: 'left', margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'body', type: 'body', x: 0.8, y: 4.15, w: 11.7, h: 1.6, fontSize: 20, color: C.background2, valign: 'top', margin: 0 }, text: '' } },
  ],
});
pres.defineSlideMaster({
  title: 'CONTENU',
  background: { color: C.background1 },
  margin: [0.5, 0.6, 0.7, 0.6],
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.35, w: 12.1, h: 0.95, fontSize: 32, bold: true, color: C.text2, valign: 'middle', align: 'left', margin: 0 }, text: '' } },
    { text: { text: 'Pilote accessibilité — portail citoyen fictif, back-end simulé', options: { x: 0.6, y: 7.02, w: 9, h: 0.3, fontSize: 10, color: C.accent6, margin: 0 } } },
  ],
  slideNumber: { x: 12.2, y: 7.02, w: 0.6, h: 0.3, fontSize: 10, color: C.accent6, align: 'right' },
});

// ---------- Helpers ----------
const T = (s, text, o) => s.addText(text, { isTextBox: true, margin: 0, fontSize: 14, color: C.text1, valign: 'top', ...o });
const card = (s, x, y, w, h, fill = C.background2, name) =>
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: fill }, rectRadius: 0.08, objectName: name });
// Motif : pastille ronde (niveau WCAG ou numéro d'étape)
const badge = (s, x, y, d, label, fill, size = 16) => {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: fill }, objectName: `pastille ${label}` });
  s.addText(label, { isTextBox: true, x, y, w: d, h: d, align: 'center', valign: 'middle', fontSize: size, bold: true, color: C.background1, margin: 0, fontFace: 'Calibri' });
};
const img = (s, file, x, y, w, pxW, pxH, alt) => {
  const h = (w * pxH) / pxW;
  s.addShape(pres.shapes.RECTANGLE, { x: x - 0.02, y: y - 0.02, w: w + 0.04, h: h + 0.04, fill: { color: C.background1 }, line: { color: HEX.accent6, width: 0.75 }, shadow: { type: 'outer', color: '000000', opacity: 0.18, blur: 6, offset: 2, angle: 90 } });
  s.addImage({ path: IMG(file), x, y, w, h, altText: alt });
  return h;
};
const bullets = (items, o = {}) => items.map((t, i) => {
  const runs = Array.isArray(t) ? t : [{ text: t }];
  return runs.map((r, j) => ({ text: r.text, options: { ...(j === 0 ? { bullet: { indent: 16 } } : {}), ...(r.options || {}), ...(j === runs.length - 1 && i < items.length - 1 ? { breakLine: true } : {}), paraSpaceAfter: 6, ...o } }));
}).flat();
const HEAD = (cells) => cells.map((t) => ({ text: t, options: { bold: true, color: HEX.lt1, fill: { color: HEX.dk2 }, fontSize: 13 } }));
const tbl = (s, rows, o) => s.addTable(rows, { fontSize: 12.5, fontFace: 'Calibri', color: HEX.dk1, border: { type: 'solid', pt: 0.75, color: 'C9D6D4' }, valign: 'middle', margin: [3, 6, 3, 6], ...o });
const OK = { color: HEX.accent3, bold: true };
const KO = { color: HEX.accent2, bold: true };
const WARN = { color: '8A5A00', bold: true };

// =====================================================================
// 1. Titre
pres.addSection({ title: 'Démarche' });
let s = pres.addSlide({ masterName: 'TITRE', sectionTitle: 'Démarche' });
s.addText('Tester l’accessibilité sur les parcours, pas seulement sur les pages', { placeholder: 'title' });
s.addText('Pilote : Playwright + axe-core + Allure sur un portail citoyen fictif — démarche, résultats par rapport aux attendus, lecture des résultats', { placeholder: 'body' });
['A', 'AA', 'AAA'].forEach((l, i) => badge(s, 0.8 + i * 1.05, 0.9, 0.85, l, [HEX.accent6, HEX.accent1, HEX.accent5][i], l.length > 2 ? 15 : 18));
s.addNotes(`Objectif de cette présentation : montrer ce qu'un contrôle automatique d'accessibilité apporte réellement dans une chaîne de test, et surtout ce qu'il n'apporte pas.
Le pilote est un portail citoyen fictif : on consulte des informations officielles, on fait une démarche, on consulte son espace personnel. Tout le back-end est simulé avec des réponses fixes.
Les trois pastilles A, AA, AAA annoncent le fil rouge : chaque zone du portail vise un niveau WCAG différent, par conception.
Message à retenir dès maintenant : un pipeline vert ne veut pas dire « conforme ».`);

// 2. En bref
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Démarche' });
s.addText('En bref : ce que le pilote démontre', { placeholder: 'title' });
const stats = [
  ['6', 'parcours utilisateurs automatisés'],
  ['13', 'étapes vérifiées par axe-core, états dynamiques compris'],
  ['3', 'défauts existants tolérés, toute nouvelle violation bloque'],
  ['1', 'défaut WCAG que ni axe ni le lint ne détectent'],
];
stats.forEach(([n, l], i) => {
  const x = 0.6 + i * 3.08;
  card(s, x, 1.55, 2.85, 2.55, C.background2, `chiffre ${n}`);
  T(s, n, { x: x + 0.25, y: 1.7, w: 2.4, h: 1.2, fontSize: 60, bold: true, color: i === 3 ? C.accent2 : C.accent1, fontFace: 'Cambria' });
  T(s, l, { x: x + 0.25, y: 2.95, w: 2.4, h: 1.0, fontSize: 15, color: C.text1 });
});
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 4.45, w: 12.1, h: 2.2, fill: { color: C.background1 }, line: { color: HEX.accent1, width: 1.5 }, rectRadius: 0.08 });
T(s, bullets([
  [{ text: 'Faisable de bout en bout ', options: { bold: true } }, { text: 'en Codespaces, en local ou en GitHub Actions, avec le même script en 5 étapes, rejouable à l’identique.' }],
  [{ text: 'Utile : ', options: { bold: true } }, { text: 'les régressions détectables sont bloquées tôt, et l’existant est suivi par une référence initiale avec effet cliquet.' }],
  [{ text: 'Insuffisant seul : ', options: { bold: true } }, { text: 'l’outil ne voit qu’une partie des défauts. Il faut une revue manuelle et des essais avec des technologies d’assistance.' }],
]), { x: 0.9, y: 4.65, w: 11.5, h: 1.9, fontSize: 16 });
s.addNotes(`Quatre chiffres pour résumer.
Six parcours, treize étapes vérifiées : on ne scanne pas seulement la page d'accueil, on scanne chaque étape, y compris les états qui apparaissent en cours de route, comme un résumé d'erreurs.
Trois défauts existants tolérés : ils sont dans la page héritée « Contact ». Ils sont tracés, pas cachés, et toute nouvelle violation fait échouer le pipeline.
Et le chiffre le plus important : un défaut WCAG réel que ni axe ni le lint ne voient. Il est là volontairement pour montrer la limite de l'outil.
Conclusion : c'est faisable, c'est utile, mais ça ne suffit pas.`);

// 3. Le cadre
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Démarche' });
s.addText('Le cadre : trois niveaux WCAG, une obligation légale AA', { placeholder: 'title' });
const levels = [
  ['A', HEX.accent6, 'Niveau minimal', 'Sans lui, certains publics ne peuvent pas utiliser le service : alternative textuelle, accès au clavier, titre de page, étiquettes de champs.'],
  ['AA', HEX.accent1, 'Niveau exigé', 'Contraste 4,5:1, messages d’erreur explicites, focus visible, adaptation au zoom. C’est la cible du RGAA 4.1 (WCAG 2.1 AA) pour les services publics.'],
  ['AAA', HEX.accent5, 'Niveau renforcé', 'Contraste 7:1, cibles de 44 px, liens explicites hors contexte, aide contextuelle. Jamais exigé globalement, visé par zone.'],
];
levels.forEach(([l, col, h, d], i) => {
  const y = 1.55 + i * 1.45;
  badge(s, 0.6, y + 0.1, 1.0, l, col, l.length > 2 ? 17 : 20);
  T(s, h, { x: 1.85, y: y + 0.05, w: 5.6, h: 0.4, fontSize: 18, bold: true, color: C.text2 });
  T(s, d, { x: 1.85, y: y + 0.48, w: 5.6, h: 0.9, fontSize: 14 });
});
card(s, 7.9, 1.55, 4.8, 4.25, C.background2, 'encadré automatisation');
T(s, 'Ce qu’un test automatisé fait', { x: 8.2, y: 1.8, w: 4.2, h: 0.4, fontSize: 18, bold: true, color: C.text2 });
T(s, bullets([
  'Détecte des défauts observables dans le code ou dans le DOM rendu',
  'Rejoue les mêmes contrôles à chaque commit, sans fatigue',
  'Bloque les régressions avant la livraison',
]), { x: 8.2, y: 2.3, w: 4.2, h: 1.6, fontSize: 14 });
T(s, 'Ce qu’il ne fait pas', { x: 8.2, y: 3.95, w: 4.2, h: 0.4, fontSize: 18, bold: true, color: C.accent2 });
T(s, bullets([
  'Certifier la conformité WCAG ou RGAA',
  'Juger la pertinence, la logique, la compréhension',
]), { x: 8.2, y: 4.45, w: 4.2, h: 1.2, fontSize: 14 });
T(s, 'Le RGAA 4.1 compte 106 critères. axe-core exécute entre 13 et 30 règles par page dans ce pilote, et beaucoup de critères ne sont pas automatisables.', { x: 0.6, y: 6.15, w: 12.1, h: 0.6, fontSize: 13, italic: true, color: C.accent6 });
s.addNotes(`Rappel du cadre. Les WCAG définissent trois niveaux cumulatifs : A, AA, AAA.
En France, pour un service public, l'obligation légale passe par le RGAA 4.1, qui reprend les WCAG 2.1 au niveau AA. Le AAA n'est jamais exigé globalement, car certains critères sont impossibles à tenir sur tous les contenus ; on peut le viser sur une zone précise. C'est ce que fait le pilote.
À droite, la distinction clé : l'outil détecte, il ne certifie pas. Sur ce pilote, axe exécute entre 13 et 30 règles applicables par page, à comparer aux 106 critères du RGAA, dont beaucoup demandent un jugement humain.`);

// 4. Trois couches
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Démarche' });
s.addText('Trois couches de vérification complémentaires', { placeholder: 'title' });
const layers = [
  ['1', 'Lint JSX', 'eslint-plugin-jsx-a11y, profil strict', 'Dès l’écriture du code, sans navigateur : alt manquant, clic sur un élément non interactif, ARIA invalide, lien sans cible.', 'Aveugle au contraste, au DOM final et aux états dynamiques', HEX.accent6],
  ['2', 'Parcours + axe-core', 'Playwright + @axe-core/playwright', 'Dans le vrai navigateur, à chaque étape du parcours : noms accessibles, contrastes, structure, ARIA, formulaires, selon le niveau visé.', 'Aveugle à la pertinence, au sens et à l’usage réel', HEX.accent1],
  ['3', 'Humain + technologies d’assistance', 'Revue manuelle, lecteur d’écran, zoom, clavier', 'Juge ce que l’automate ne peut pas juger : textes alternatifs, logique de navigation, compréhension.', 'Coûteux : à cibler sur les parcours critiques', HEX.accent5],
];
layers.forEach(([n, h, sub, d, lim, col], i) => {
  const x = 0.6 + i * 4.1;
  card(s, x, 1.5, 3.85, 4.6, C.background2, `couche ${n}`);
  badge(s, x + 0.25, 1.75, 0.7, n, col, 20);
  T(s, h, { x: x + 1.1, y: 1.72, w: 2.6, h: 0.8, fontSize: 18, bold: true, color: C.text2, valign: 'middle' });
  T(s, sub, { x: x + 0.25, y: 2.65, w: 3.4, h: 0.5, fontSize: 12.5, italic: true, color: C.accent6 });
  T(s, d, { x: x + 0.25, y: 3.2, w: 3.4, h: 1.75, fontSize: 14 });
  T(s, [{ text: 'Limite : ', options: { bold: true, color: HEX.accent2 } }, { text: lim }], { x: x + 0.25, y: 5.0, w: 3.4, h: 0.9, fontSize: 13 });
});
T(s, 'Complément : Lighthouse CI (score par page, sans parcours). Il repose lui aussi sur axe-core, donc il ne s’ajoute pas aux deux premières couches pour l’accessibilité.', { x: 0.6, y: 6.3, w: 12.1, h: 0.55, fontSize: 13, italic: true, color: C.accent6 });
s.addNotes(`L'architecture de vérification en trois couches.
Couche 1, le lint : le moins cher, il réagit dans l'éditeur. Mais il ne voit que le code source, pas la page rendue : ni le contraste, ni ce qui apparaît après une action.
Couche 2, le cœur du pilote : Playwright joue un parcours comme un utilisateur, et à chaque étape on lance axe-core dans la page telle qu'elle est à cet instant.
Couche 3, l'humain : revue manuelle et essais avec des technologies d'assistance. C'est la seule couche qui juge le sens.
Lighthouse est en complément ; attention, son score d'accessibilité est calculé avec axe, donc ce n'est pas une source d'information indépendante.`);

// 5. Pipeline
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Démarche' });
s.addText('Un pipeline en 5 étapes, identique partout', { placeholder: 'title' });
const steps5 = [
  ['1', 'Dépendances', 'npm ci (lockfile, versions exactes)'],
  ['2', 'Chromium', 'version liée à Playwright'],
  ['3', 'Build', 'npm run build'],
  ['4', 'Démarrage', 'application et mock en arrière-plan'],
  ['5', 'Tests', 'lint, parcours + axe, rapport Allure'],
];
steps5.forEach(([n, h, d], i) => {
  const x = 0.6 + i * 2.46;
  s.addShape(i === 0 ? pres.shapes.PENTAGON : pres.shapes.CHEVRON, { x, y: 1.6, w: 2.4, h: 1.0, fill: { color: i === 4 ? HEX.accent1 : HEX.dk2 }, line: { color: HEX.lt1, width: 1 }, objectName: `étape ${n}` });
  T(s, `${n}. ${h}`, { x: x + 0.35, y: 1.6, w: 1.8, h: 1.0, fontSize: 16, bold: true, color: C.background1, valign: 'middle', align: 'center' });
  T(s, d, { x: x + 0.1, y: 2.75, w: 2.25, h: 0.8, fontSize: 13, align: 'center', color: C.text1 });
});
const envs = [
  ['Codespaces', 'Conteneur défini (.devcontainer) : Node 22, Chromium installé à la création. npm run pilot, rapport ouvert sur le port 8080.'],
  ['GitHub Actions', 'À chaque push et PR. Lancement manuel possible avec « Injecter une régression » pour montrer un build rouge.'],
  ['Local', 'Même commande : npm run pilot. Aucune étape manuelle.'],
];
envs.forEach(([h, d], i) => {
  const x = 0.6 + i * 4.1;
  card(s, x, 3.75, 3.85, 1.75, C.background2, h);
  T(s, h, { x: x + 0.25, y: 3.9, w: 3.4, h: 0.4, fontSize: 17, bold: true, color: C.text2 });
  T(s, d, { x: x + 0.25, y: 4.35, w: 3.4, h: 1.1, fontSize: 13 });
});
T(s, [{ text: 'Reproductibilité : ', options: { bold: true, color: HEX.dk2 } }, { text: 'versions figées, mocks déterministes (aucune date « maintenant »), un seul worker sans retry, locale et fuseau imposés. Vérifié : la référence régénérée deux fois produit des fichiers identiques.' }], { x: 0.6, y: 5.75, w: 12.1, h: 0.9, fontSize: 14 });
s.addNotes(`Les cinq étapes demandées : dépendances, Chromium, build, démarrage en arrière-plan, tests.
Le point important est que c'est le même script partout : Codespaces, GitHub Actions et poste local. Pas de recette manuelle.
Pour que le pilote soit reproductible à souhait : toutes les versions sont figées, y compris axe-core ; le back-end simulé renvoie toujours les mêmes données ; l'exécution est séquentielle et sans nouvelle tentative, pour qu'un test instable ne passe pas par chance.
Seule exception, voulue : les exclusions ont une date d'expiration, donc dépendent du jour. On peut fixer la date pour rejouer un ancien run.`);

// =====================================================================
// 6. Le portail et ses zones
pres.addSection({ title: 'Conception' });
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Conception' });
s.addText('Le portail : un niveau WCAG visé par zone', { placeholder: 'title' });
tbl(s, [
  HEAD(['Zone', 'Pages', 'Niveau visé', 'Intention de conception']),
  ['Informations officielles', '/actualites, article', { text: 'A', options: { bold: true } }, 'Dates en gris 5,3:1 : conforme AA mais pas AAA, de façon délibérée'],
  ['Accueil, démarche, connexion', '/, /demarches/acte-naissance, /connexion', { text: 'AA', options: { bold: true } }, 'Formulaires exemplaires : étiquettes, erreurs reliées, focus géré'],
  ['Mon espace', '/mon-espace', { text: 'AAA', options: { bold: true } }, 'Contraste 7:1, cibles 44 px, liens explicites, onglets au clavier'],
  ['Contact (hérité)', '/contact', { text: 'AA (non atteint)', options: KO }, 'Existant non conforme, avec des défauts placés volontairement'],
], { x: 0.6, y: 1.5, w: 7.6, colW: [1.75, 1.9, 1.05, 2.9] });
img(s, 'home.png', 8.55, 1.5, 4.15, 1280, 800, 'Capture de la page d’accueil du portail citoyen fictif, avec le badge « Niveau WCAG visé : AA »');
T(s, 'Chaque page affiche et déclare son niveau (data-a11y-level). Le test vérifie que le niveau déclaré est bien celui qu’il contrôle.', { x: 8.55, y: 4.25, w: 4.15, h: 1.0, fontSize: 13, italic: true, color: C.accent6 });
s.addNotes(`Le portail est découpé en zones, chacune avec un niveau cible.
Les informations officielles visent seulement A. Les dates y sont volontairement en gris moyen : suffisant pour AA, insuffisant pour AAA. Cela sert à prouver que nos scans par niveau sont réellement différents.
Accueil, démarche et connexion visent AA, l'obligation légale.
Mon espace vise AAA.
Et la page Contact simule l'existant : un écran livré avant le pilote, avec des défauts. Cela permet de démontrer la référence initiale.
Petite garantie supplémentaire : la page déclare son niveau dans son code, et le test échoue si on la scanne avec un autre niveau que celui annoncé.`);

// 7. Zone AA
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Conception' });
s.addText('Zone AA : la démarche en ligne', { placeholder: 'title' });
img(s, 'form-errors-crop.png', 0.6, 1.5, 6.3, 1280, 720, 'Formulaire de demande d’acte de naissance après une soumission vide : résumé « 4 erreur(s) à corriger » avec des liens vers chaque champ, et messages d’erreur rouges sous les étiquettes');
badge(s, 7.3, 1.5, 0.7, 'AA', HEX.accent1, 15);
T(s, 'Règles implémentées dans le formulaire', { x: 8.15, y: 1.5, w: 4.6, h: 0.7, fontSize: 18, bold: true, color: C.text2, valign: 'middle' });
tbl(s, [
  HEAD(['Implémentation', 'WCAG']),
  ['Étiquette visible reliée à chaque champ', '1.3.1 · 3.3.2'],
  ['Résumé d’erreurs focalisé, avec liens vers les champs', '3.3.1'],
  ['aria-invalid + message relié par aria-describedby', '3.3.1 · 4.1.2'],
  ['Aide de format (JJ/MM/AAAA) avant la saisie', '3.3.2'],
  ['autocomplete (nom, date, e-mail…)', '1.3.5'],
  ['Titre de page par étape, focus sur le h1', '2.4.2 · 2.4.3'],
  ['Étapes signalées par aria-current="step"', '1.3.1'],
], { x: 7.3, y: 2.35, w: 5.4, colW: [4.0, 1.4], fontSize: 12 });
T(s, 'Le parcours scanne l’état « erreurs affichées », pas seulement le formulaire vierge.', { x: 0.6, y: 5.25, w: 6.3, h: 0.6, fontSize: 13, italic: true, color: C.accent6 });
s.addNotes(`Exemple de zone AA : la demande d'acte de naissance, en trois étapes.
La capture montre l'état après avoir cliqué sur « Continuer » avec le formulaire vide. C'est un état dynamique : il n'existe pas au chargement de la page. Un scan de la page initiale ne le verrait jamais.
À droite, les règles implémentées et les critères WCAG correspondants. Le résumé d'erreurs reçoit le focus pour que le lecteur d'écran l'annonce, chaque champ en erreur est marqué et relié à son message, et chaque étape a son propre titre de page.
Les tests fonctionnels vérifient d'ailleurs certains de ces points directement, par exemple que la description accessible du champ contient bien le message d'erreur.`);

// 8. Zone AAA
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Conception' });
s.addText('Zone AAA : l’espace personnel', { placeholder: 'title' });
img(s, 'mon-espace-crop.png', 0.6, 1.5, 5.4, 1280, 830, 'Page « Mon espace » : informations personnelles, lien explicite de demande de correction, onglets « Mes démarches » et « Mes documents », tableau des démarches');
badge(s, 6.45, 1.5, 0.7, 'AAA', HEX.accent5, 13);
T(s, 'Règles AAA implémentées', { x: 7.3, y: 1.5, w: 5.4, h: 0.7, fontSize: 18, bold: true, color: C.text2, valign: 'middle' });
tbl(s, [
  HEAD(['Implémentation', 'WCAG']),
  ['Contraste du texte ≥ 7:1 (texte secondaire à 11:1)', '1.4.6'],
  ['Cibles cliquables ≥ 44 × 44 px', '2.5.5'],
  ['Liens explicites hors contexte (« Télécharger le document … (PDF, 212 Ko) »)', '2.4.9'],
  ['Abréviations développées (<abbr title>)', '3.1.4'],
  ['Aide contextuelle pour corriger ses informations', '3.3.5'],
  ['Interlignage 1,6, largeur de ligne ≤ 70 caractères', '1.4.8'],
  ['Aucune limite de temps', '2.2.3'],
  ['Onglets ARIA pilotables aux flèches (testé)', '2.1.1 · 4.1.2'],
], { x: 6.45, y: 2.35, w: 6.25, colW: [5.0, 1.25], fontSize: 12 });
s.addNotes(`La zone AAA : l'espace personnel, après connexion simulée.
Cette zone ajoute des exigences du niveau AAA : contraste renforcé à 7:1, grandes cibles cliquables, liens qui se comprennent hors contexte (utile quand un lecteur d'écran liste tous les liens de la page), abréviations développées, aucune limite de temps.
Les onglets sont construits selon le modèle ARIA, et le parcours automatisé vérifie qu'on change d'onglet avec la flèche droite et que le focus suit.
Résultat : zéro violation en AAA sur les deux états scannés. Mais plusieurs de ces critères, comme la pertinence d'un lien ou d'une aide, ne sont vérifiables que par un humain.`);

// 9. Zone A et diagnostic
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Conception' });
s.addText('Zone A : des niveaux réellement différenciés', { placeholder: 'title' });
img(s, 'actualites-crop.png', 0.6, 1.5, 5.6, 1280, 720, 'Liste des informations officielles : trois cartes d’actualité avec une date de publication en gris moyen');
s.addChart(pres.charts.BAR, [{ name: 'Violations', labels: ['Scan A', 'Scan AA', 'Scan AAA'], values: [0, 0, 1] }], {
  x: 6.6, y: 1.45, w: 6.1, h: 3.3, barDir: 'col', chartColors: [HEX.accent1, HEX.accent1, HEX.accent2],
  showTitle: true, title: 'Violations sur la même page selon le niveau scanné', titleFontSize: 14, titleColor: HEX.dk2, titleFontFace: '+mn-lt',
  showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 14, dataLabelColor: HEX.dk1, dataLabelFontFace: '+mn-lt',
  valAxisHidden: true, valAxisMaxVal: 1.4, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
  catAxisLabelColor: HEX.dk1, catAxisLabelFontSize: 13, catAxisLabelFontFace: '+mn-lt', showLegend: false,
});
T(s, bullets([
  [{ text: 'Attendu : ', options: { bold: true } }, { text: '0 violation en A et en AA, et une détection en AAA.' }],
  [{ text: 'Observé : ', options: { bold: true } }, { text: 'color-contrast-enhanced (1.4.6) sur les dates, avec un contraste de 5,3:1 pour 7:1 requis.' }],
  [{ text: 'Lecture : ', options: { bold: true } }, { text: 'le niveau passé à axe change bien ce qui est contrôlé. Une page « verte » ne l’est que pour le niveau demandé.' }],
]), { x: 6.6, y: 4.95, w: 6.1, h: 1.8, fontSize: 14 });
s.addNotes(`Comment être sûr que scanner « en AAA » change vraiment quelque chose ? On a fait un test de diagnostic.
On prend la page des informations officielles, conçue pour le niveau A, et on la scanne trois fois : en A, en AA, en AAA.
Résultat conforme à l'attendu : rien en A, rien en AA, et une violation en AAA, le contraste renforcé des dates.
L'enseignement : la configuration du niveau est un paramètre de gouvernance. Une page déclarée conforme ne l'est que pour le niveau qu'on a demandé à l'outil de contrôler.`);

// 10. Parcours
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Conception' });
s.addText('Les parcours couverts et les étapes vérifiées', { placeholder: 'title' });
tbl(s, [
  HEAD(['Parcours', 'Étapes scannées par axe', 'Niveau', 'Règles OK']),
  ['1. Consulter les informations', 'accueil → résultats de recherche → liste → article', 'AA puis A', '24 · 24 · 13 · 13'],
  ['2. Demander un acte de naissance', 'étape 1 → résumé d’erreurs → étape 2 → vérification → confirmation', 'AA', '23 · 23 · 23 · 20 · 19'],
  ['3. Consulter mon espace', 'connexion → démarches → onglet documents (au clavier)', 'AA puis AAA', '22 · 30 · 28'],
  ['4. Contacter un conseiller (hérité)', 'formulaire', 'AA', '26 (+ 4 violations)'],
  ['5. Clavier', 'lien d’évitement, ordre de tabulation, soumission, focus visible', '—', 'assertions Playwright'],
  ['6. Diagnostic de niveaux', 'même page en A, AA, AAA', 'A / AA / AAA', '0 · 0 · 1 violation'],
], { x: 0.6, y: 1.5, w: 12.1, colW: [3.0, 5.2, 1.6, 2.3] });
card(s, 0.6, 4.3, 12.1, 1.3, C.background2, 'principe');
T(s, [{ text: 'Principe : ', options: { bold: true, color: HEX.dk2 } }, { text: 'chaque étape enchaîne une action utilisateur, une assertion fonctionnelle (la démarche a abouti, la référence DEM-2026-000200 est affichée), puis une vérification d’accessibilité. Un échec fonctionnel et un échec d’accessibilité sont classés séparément dans le rapport.' }], { x: 0.9, y: 4.45, w: 11.5, h: 1.05, fontSize: 14 });
s.addNotes(`Vue d'ensemble des parcours.
On commence par les pages et composants les plus utilisés : l'accueil, la recherche, la démarche. Puis on élargit.
La colonne « Règles OK » donne le nombre de règles axe applicables et réussies à chaque étape : entre 13 et 30. C'est la mesure honnête de ce qu'un résultat vert couvre.
Le parcours 5 est particulier : ce ne sont pas des règles axe, mais des assertions clavier écrites à la main. C'est lui qui a trouvé un vrai défaut, j'y reviens.
Chaque étape associe action, vérification fonctionnelle et vérification d'accessibilité, ce qui répond à la demande de simuler les parcours utilisateurs pendant les tests fonctionnels.`);

// =====================================================================
// 11. Résultats vs attendus
pres.addSection({ title: 'Résultats' });
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Résultats' });
s.addText('Résultats par rapport aux attendus', { placeholder: 'title' });
tbl(s, [
  HEAD(['Situation testée', 'Attendu', 'Observé', 'Verdict']),
  ['12 étapes des zones conçues (A, AA, AAA)', '0 violation', '0 violation, 8 tests sur 8 réussis', { text: 'Conforme', options: OK }],
  ['Page héritée : 5 défauts placés', 'Détection partielle', 'axe en voit 4 (dont 1 exclu et justifié), 1 reste invisible', { text: 'Conforme, limite démontrée', options: WARN }],
  ['Zone A scannée en AAA', '1 écart', 'color-contrast-enhanced', { text: 'Conforme', options: OK }],
  ['Régression injectée (bouton sans nom)', 'Pipeline rouge', '[A11Y-NEW] button-name, code de sortie 1', { text: 'Conforme', options: OK }],
  ['Lien d’évitement, 1er arrêt clavier', 'OK', 'Échec au premier run : le focus initial allait sur le h1', { text: 'Défaut réel trouvé, corrigé', options: KO }],
  ['Résumé d’erreurs de la démarche', '0 remarque', 'axe « à vérifier » : aria-prohibited-attr', { text: 'À traiter', options: WARN }],
  ['Lighthouse CI', '≥ 0,9 hors page héritée', '1,0 sur les 3 pages propres · 0,82 sur Contact', { text: 'Conforme, à relativiser', options: WARN }],
], { x: 0.6, y: 1.45, w: 12.1, colW: [3.3, 2.0, 4.4, 2.4], fontSize: 12.5 });
s.addNotes(`Le cœur de la présentation : ce qu'on attendait et ce qu'on a observé.
Les zones conçues pour être conformes donnent zéro violation : c'est l'attendu. Mais ce zéro veut dire « zéro parmi les règles exécutées », pas « conforme ».
Sur la page héritée, on avait placé cinq défauts. axe en voit quatre, dont un widget tiers exclu avec justification. Le cinquième lui échappe complètement.
Le scan AAA et la régression simulée se comportent comme prévu.
Deux résultats inattendus, et ce sont les plus intéressants. Premier run : le test clavier a trouvé un vrai défaut de conception, que j'ai corrigé. Deuxième : axe signale un point « à vérifier manuellement » sur le résumé d'erreurs. Ce n'est pas bloquant, mais c'est un vrai sujet.
Enfin, Lighthouse met 1,0 sur les pages propres, ce qui doit être relativisé.`);

// 12. Page héritée
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Résultats' });
s.addText('Page héritée : qui détecte quoi ?', { placeholder: 'title' });
img(s, 'contact-crop.png', 0.6, 1.5, 5.2, 1280, 720, 'Capture annotée de la page Contact : quatre éléments encadrés en pointillés rouges par le test (image, texte gris clair, bouton icône, widget de chat). Le champ e-mail sans étiquette n’est pas encadré.');
T(s, 'Capture jointe au rapport : les éléments en échec sont encadrés. Le champ e-mail ne l’est pas.', { x: 0.6, y: 4.5, w: 5.2, h: 0.6, fontSize: 12.5, italic: true, color: C.accent6 });
const y_ = { text: 'oui', options: OK };
const n_ = { text: 'non', options: KO };
tbl(s, [
  HEAD(['Défaut placé', 'WCAG', 'Lint', 'axe', 'Manuel']),
  ['Image sans alternative', '1.1.1', y_, y_, y_],
  ['Texte gris clair (2,8:1)', '1.4.3', n_, y_, y_],
  ['Bouton icône sans nom', '4.1.2', n_, y_, y_],
  ['Widget tiers sans nom (exclu EXC-001)', '4.1.2', n_, y_, y_],
  [{ text: 'Champ e-mail : placeholder seul, sans étiquette', options: { bold: true } }, '3.3.2', n_, { text: 'non', options: KO }, y_],
], { x: 6.15, y: 1.5, w: 6.55, colW: [3.05, 0.8, 0.85, 0.85, 1.0], fontSize: 12.5 });
card(s, 6.15, 4.6, 6.55, 1.55, C.background2, 'lecture');
T(s, [{ text: 'Pourquoi axe ne voit pas le champ e-mail : ', options: { bold: true, color: HEX.dk2 } }, { text: 'il accepte le placeholder comme nom accessible. Or l’indication disparaît à la saisie et l’annonce varie selon le couple navigateur et lecteur d’écran. Ce défaut relève du RGAA 11.1 et seule la couche 3 le trouve.' }], { x: 6.4, y: 4.75, w: 6.1, h: 1.35, fontSize: 13.5 });
s.addNotes(`La page Contact est le laboratoire du pilote. On y a placé cinq défauts connus.
Le tableau montre qui détecte quoi. Le lint ne voit que l'image sans alternative. Notez que le lint l'a signalée et que nous l'avons désactivé localement, avec un commentaire et une référence : on ne masque rien sans justification.
axe voit les quatre premiers, y compris le contraste, que le lint ne peut pas voir car il ne connaît pas le rendu.
Le cinquième, le champ e-mail avec un simple texte indicatif, passe à travers tout : axe considère le placeholder comme un nom acceptable. Pourtant c'est un défaut réel pour les utilisateurs.
C'est la démonstration concrète que le vert ne suffit pas.`);

// 13. Ce que vert veut dire
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Résultats' });
s.addText('Ce que « 0 violation » couvre vraiment', { placeholder: 'title' });
const stepNames = ['accueil', 'recherche', 'liste info.', 'article', 'acte ét.1', 'erreurs', 'acte ét.2', 'vérif.', 'confirm.', 'connexion', 'esp. démarches', 'esp. documents', 'contact'];
const passes = [24, 24, 13, 13, 23, 23, 23, 20, 19, 22, 30, 28, 26];
s.addChart(pres.charts.BAR, [{ name: 'Règles axe réussies', labels: stepNames, values: passes }], {
  x: 0.6, y: 1.4, w: 8.3, h: 5.3, barDir: 'bar', chartColors: [HEX.accent1],
  showTitle: true, title: 'Règles axe applicables et réussies, par étape', titleFontSize: 14, titleColor: HEX.dk2, titleFontFace: '+mn-lt',
  showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 11, dataLabelColor: HEX.dk1, dataLabelFontFace: '+mn-lt',
  valAxisHidden: true, valAxisMaxVal: 35, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
  catAxisLabelColor: HEX.dk1, catAxisLabelFontSize: 11, catAxisLabelFontFace: '+mn-lt', catAxisOrientation: 'maxMin', showLegend: false,
});
card(s, 9.2, 1.4, 3.5, 5.3, C.background2, 'lecture');
T(s, '13 à 30', { x: 9.45, y: 1.6, w: 3.0, h: 0.9, fontSize: 44, bold: true, color: C.accent1, fontFace: 'Cambria' });
T(s, 'règles exécutées et réussies par étape', { x: 9.45, y: 2.5, w: 3.0, h: 0.6, fontSize: 14 });
T(s, '106', { x: 9.45, y: 3.3, w: 3.0, h: 0.9, fontSize: 44, bold: true, color: C.accent5, fontFace: 'Cambria' });
T(s, 'critères RGAA à évaluer, dont une large part demande un jugement humain', { x: 9.45, y: 4.2, w: 3.0, h: 0.9, fontSize: 14 });
T(s, 'Une page simple (article) n’active que 13 règles : moins de contenu, moins de contrôles. Le vert ne pèse pas pareil partout.', { x: 9.45, y: 5.25, w: 3.0, h: 1.3, fontSize: 12.5, italic: true, color: C.accent6 });
s.addNotes(`Ce graphique donne la bonne grille de lecture d'un résultat vert.
Pour chaque étape, voici le nombre de règles axe qui s'appliquaient et qui ont réussi. Entre 13 pour un article simple et 30 pour l'espace personnel.
« 0 violation » signifie donc « ces 13 à 30 vérifications sont passées », et rien de plus. Rien sur la pertinence des textes, la logique de navigation ou l'expérience avec un lecteur d'écran.
À mettre en regard des 106 critères du RGAA. C'est pour cela que le rapport affiche toujours le nombre de règles passées, pas seulement un statut vert.`);

// =====================================================================
// 14. Lire un résultat
pres.addSection({ title: 'Interprétation' });
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Interprétation' });
s.addText('Comment lire un résultat du rapport', { placeholder: 'title' });
const reads = [
  ['Nouvelle violation', '[A11Y-NEW]', 'Défaut absent de la référence. Bloquant : corriger avant de fusionner.', HEX.accent2],
  ['Violation tolérée', 'référence initiale', 'Dette connue et listée. Non bloquante, mais visible à chaque run.', HEX.accent4],
  ['Corrigée', 'à retirer', 'Disparue depuis la référence. Régénérer la référence : la dette baisse.', HEX.accent3],
  ['Exclusion justifiée', 'EXC-001', 'Élément précis, raison, responsable, ticket, échéance. Expirée, elle bloque.', HEX.accent5],
  ['À vérifier manuellement', 'axe « incomplete »', 'axe n’a pas pu conclure. Exemple : aria-prohibited-attr sur le résumé d’erreurs, qu’on corrige avec un rôle explicite.', HEX.accent6],
  ['Impact', 'critical · serious · moderate · minor', 'Priorise la correction. Ce n’est pas un niveau WCAG : un défaut « minor » peut bloquer un utilisateur.', HEX.dk2],
];
reads.forEach(([h, tag, d, col], i) => {
  const x = 0.6 + (i % 2) * 6.1;
  const y = 1.45 + Math.floor(i / 2) * 1.75;
  card(s, x, y, 5.85, 1.55, C.background2, h);
  s.addShape(pres.shapes.OVAL, { x: x + 0.25, y: y + 0.3, w: 0.42, h: 0.42, fill: { color: col }, line: { color: col } });
  T(s, [{ text: h, options: { bold: true, color: HEX.dk2 } }, { text: `   ${tag}`, options: { color: HEX.accent6, fontSize: 12 } }], { x: x + 0.85, y: y + 0.22, w: 4.8, h: 0.5, fontSize: 16, valign: 'middle' });
  T(s, d, { x: x + 0.85, y: y + 0.72, w: 4.8, h: 0.8, fontSize: 13 });
});
s.addNotes(`Une grille de lecture pour les équipes qui ouvrent le rapport.
Rouge, la nouvelle violation : c'est le seul cas bloquant.
Orange, la violation tolérée : c'est la dette connue. Elle ne bloque pas mais reste affichée à chaque run, donc on ne l'oublie pas.
Vert, la violation corrigée : on régénère la référence et la dette diminue. C'est l'effet cliquet.
Violet, l'exclusion : jamais une règle entière, toujours un élément précis, avec un responsable et une date d'expiration.
Gris, le « à vérifier manuellement » : axe dit qu'il ne sait pas conclure. Notre exemple concret est le résumé d'erreurs, où un attribut ARIA est posé sur un conteneur sans rôle. La correction est simple : lui donner un rôle explicite.
Enfin, l'impact sert à prioriser. Il ne dit rien du niveau WCAG.`);

// 15. Référence et cliquet
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Interprétation' });
s.addText('Référence initiale et effet cliquet', { placeholder: 'title' });
const flow = [
  ['Établir', 'npm run a11y:baseline écrit les violations connues de chaque étape'],
  ['Bloquer', 'toute violation absente de la référence fait échouer la CI'],
  ['Corriger', 'le rapport signale les violations disparues'],
  ['Resserrer', 'on régénère et on commite en revue : la dette ne peut que baisser'],
];
flow.forEach(([h, d], i) => {
  const x = 0.6 + i * 3.08;
  badge(s, x, 1.55, 0.75, String(i + 1), HEX.accent1, 20);
  T(s, h, { x: x + 0.9, y: 1.55, w: 1.9, h: 0.75, fontSize: 18, bold: true, color: C.text2, valign: 'middle' });
  T(s, d, { x, y: 2.45, w: 2.8, h: 1.1, fontSize: 13.5 });
  if (i < 3) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + 2.75, y: 1.8, w: 0.3, h: 0.28, fill: { color: HEX.accent6 }, line: { color: HEX.accent6 } });
});
card(s, 0.6, 3.85, 6.0, 2.8, C.background2, 'état de la dette');
T(s, 'État actuel de la référence', { x: 0.9, y: 4.0, w: 5.4, h: 0.45, fontSize: 17, bold: true, color: C.text2 });
T(s, bullets([
  '13 étapes couvertes, 12 sans aucune violation',
  '3 violations tolérées, toutes sur /contact : button-name, color-contrast, image-alt',
  '1 exclusion : widget de chat tiers, avec une alternative accessible sur la page (échéance 30/06/2027)',
]), { x: 0.9, y: 4.5, w: 5.4, h: 2.0, fontSize: 14 });
card(s, 6.85, 3.85, 5.85, 2.8, C.background2, 'règles de gouvernance');
T(s, 'Règles de gouvernance', { x: 7.15, y: 4.0, w: 5.3, h: 0.45, fontSize: 17, bold: true, color: C.text2 });
T(s, bullets([
  'Jamais d’exclusion d’une règle entière',
  'Chaque exclusion est vérifiée dans le DOM réel, pas sur un simple texte',
  'Limite : l’empreinte repose sur le sélecteur CSS. Une refonte du DOM peut faire passer un défaut connu pour nouveau, ce qui se tranche en revue',
]), { x: 7.15, y: 4.5, w: 5.3, h: 2.0, fontSize: 14 });
s.addNotes(`Comment on gère un existant qui a déjà des défauts, sans bloquer toute l'équipe et sans masquer les problèmes.
Un : on établit une référence par étape de parcours. Deux : on bloque tout ce qui est nouveau. Trois : le rapport signale ce qui a été corrigé. Quatre : on régénère et la référence se resserre ; c'est un cliquet, la dette ne remonte pas.
Aujourd'hui : treize étapes, douze propres, trois violations tolérées toutes sur la page héritée, et une exclusion justifiée.
Une limite honnête : l'identification d'un défaut repose sur le sélecteur calculé par axe. Si on refond la page, un défaut connu peut apparaître comme nouveau. C'est volontairement tranché en revue de code, pas automatiquement.`);

// 16. Rapport Allure
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Interprétation' });
s.addText('Le rapport Allure : une preuve par étape', { placeholder: 'title' });
img(s, 'allure-crop.png', 0.6, 1.5, 5.9, 920, 630, 'Page d’accueil du rapport Allure : 100 % de réussite, 8 tests, métadonnées (axe-core 4.14.1, Playwright 1.65.1, Node.js 22)');
T(s, 'Pour chaque étape de parcours', { x: 6.9, y: 1.5, w: 5.8, h: 0.5, fontSize: 18, bold: true, color: C.text2 });
T(s, bullets([
  [{ text: 'Synthèse : ', options: { bold: true } }, { text: 'règles réussies, nouvelles violations, violations tolérées et corrigées, exclusions, points à vérifier manuellement' }],
  [{ text: 'Capture annotée : ', options: { bold: true } }, { text: 'éléments en échec encadrés' }],
  [{ text: 'JSON brut d’axe : ', options: { bold: true } }, { text: 'règle, impact, critère WCAG, sélecteur, HTML, lien vers la documentation' }],
]), { x: 6.9, y: 2.05, w: 5.8, h: 2.3, fontSize: 14 });
T(s, 'Organisation et traçabilité', { x: 6.9, y: 4.45, w: 5.8, h: 0.5, fontSize: 18, bold: true, color: C.text2 });
T(s, bullets([
  'Epic, feature, story par parcours, tags WCAG-A, WCAG-AA, WCAG-AAA',
  'Catégories séparées : accessibilité, fonctionnel, technique',
  'Environnement tracé : versions d’axe-core, de Playwright et de Node, commit',
]), { x: 6.9, y: 5.0, w: 5.8, h: 1.7, fontSize: 14 });
s.addNotes(`Le rapport Allure est l'élément de preuve.
Chaque étape de parcours contient trois pièces jointes : une synthèse lisible, une capture où les éléments en échec sont encadrés, et le résultat brut d'axe pour les développeurs.
Les défauts d'accessibilité sont classés à part des défauts fonctionnels : on sait immédiatement si le parcours est cassé ou s'il est fonctionnel mais non accessible.
Les versions des outils sont tracées dans le rapport. C'est indispensable pour comparer deux runs, car une nouvelle version d'axe peut ajouter des règles.`);

// =====================================================================
// 17. Ce que l'automate ne voit pas
pres.addSection({ title: 'Suite' });
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Suite' });
s.addText('Compléter par l’humain et les technologies d’assistance', { placeholder: 'title' });
T(s, 'Ce que l’automate ne juge pas', { x: 0.6, y: 1.45, w: 5.6, h: 0.5, fontSize: 18, bold: true, color: C.accent2 });
T(s, bullets([
  'Pertinence d’un texte alternatif ou d’un intitulé de lien',
  'Logique de navigation et ordre de lecture',
  'Compréhension du contenu et des messages d’erreur',
  'Expérience réelle au clavier, au lecteur d’écran, en zoom à 200 %',
]), { x: 0.6, y: 2.0, w: 5.6, h: 2.2, fontSize: 15 });
card(s, 0.6, 4.4, 5.6, 1.9, C.background2, 'protocole');
T(s, 'Protocole manuel proposé', { x: 0.85, y: 4.55, w: 5.1, h: 0.4, fontSize: 16, bold: true, color: C.text2 });
T(s, 'Environ 30 minutes par parcours critique : clavier seul, NVDA ou VoiceOver, zoom et espacement du texte, compréhension. La grille est dans docs/verification-manuelle.md.', { x: 0.85, y: 5.0, w: 5.1, h: 1.55, fontSize: 14 });
tbl(s, [
  HEAD(['Technologie d’assistance', 'Ce qu’elle révèle']),
  ['Lecteur d’écran : NVDA, JAWS, VoiceOver, TalkBack', 'Ordre de lecture, noms et rôles, annonces des erreurs'],
  ['Plage braille', 'Mêmes informations, en texte tactile'],
  ['Loupe, zoom 200 à 400 %', 'Chevauchements, contenus perdus'],
  ['Clavier seul', 'Pièges, ordre du focus, focus invisible'],
  ['Commande vocale', 'Écart entre le nom visible et le nom accessible'],
  ['Contacteurs', 'Parcours trop longs, cibles trop petites'],
], { x: 6.55, y: 1.45, w: 6.15, colW: [3.0, 3.15], fontSize: 14, rowH: 0.62 });
s.addNotes(`Ce que l'automate ne fait pas, et comment le compléter.
Les technologies d'assistance sont les outils qu'utilisent les personnes en situation de handicap : lecteur d'écran avec synthèse vocale, plage braille, loupe, navigation au clavier seul, commande vocale, contacteurs.
Chacune révèle des problèmes différents. Le lecteur d'écran, par exemple, montre si le résumé d'erreurs est bien annoncé, et comment le champ e-mail sans étiquette est perçu.
Proposition : une demi-heure de vérification manuelle par parcours critique, avec la grille fournie dans le dépôt.
Codespaces ne permet pas de faire tourner un vrai lecteur d'écran. Il faut un poste Windows ou un Mac.`);

// 18. Suite
s = pres.addSlide({ masterName: 'TITRE', sectionTitle: 'Suite' });
s.addText('Suites proposées', { placeholder: 'title' });
s.addText('Ordre de priorité ; chaque étape s’appuie sur la précédente', { placeholder: 'body' });
const nexts = [
  ['1', 'Corriger', 'Corriger le point « à vérifier » du résumé d’erreurs, puis résorber les 3 défauts de Contact'],
  ['2', 'Manuel', 'Faire tourner la grille manuelle sur les parcours 2 et 3 avec NVDA'],
  ['3', 'Transposer', 'Appliquer le même schéma à un portail réel, en commençant par les écrans les plus utilisés'],
  ['4', 'Expérimenter', 'Évaluer Guidepup sur des runners macOS et Windows pour piloter un lecteur d’écran'],
];
nexts.forEach(([n, h, d], i) => {
  const x = 0.8 + i * 3.0;
  badge(s, x, 5.0, 0.6, n, HEX.accent1, 16);
  T(s, h, { x: x + 0.75, y: 5.0, w: 2.1, h: 0.6, fontSize: 17, bold: true, color: C.background1, valign: 'middle' });
  T(s, d, { x, y: 5.7, w: 2.75, h: 1.3, fontSize: 13, color: C.background2 });
});
s.addNotes(`Pour conclure, quatre suites dans l'ordre.
Un : corriger ce que le pilote a trouvé, à commencer par le point « à vérifier » sur le résumé d'erreurs, puis les trois défauts tolérés de la page Contact. C'est aussi l'occasion de voir l'effet cliquet fonctionner.
Deux : faire passer la grille manuelle sur la démarche et l'espace personnel avec un lecteur d'écran, pour mesurer l'écart entre « vert » et « utilisable ».
Trois : transposer le schéma à un portail réel. L'investissement principal est l'écriture des parcours, pas l'outillage.
Quatre, plus exploratoire : automatiser un lecteur d'écran sur des runners macOS ou Windows.
Décision attendue : valider la transposition sur un premier portail réel.`);

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('OK', OUT);
})();
