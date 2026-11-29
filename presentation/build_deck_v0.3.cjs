// Génère la présentation du pilote accessibilité (versionnée dans le nom de fichier).
const pptxgen = require('pptxgenjs');
const path = require('path');
const { applyTheme } = require(process.env.PPTX_APPLY_THEME || './apply_theme.cjs');

const VERSION = process.env.DECK_VERSION || 'v0.3';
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
// Données : 10 critères par niveau, statut axe et statut dans le pilote v0.1.
// axe : 'oui' | 'partiel' | 'non'  (au moins une règle axe-core 4.14 rattachée au critère)
// pilote : code → libellé ; 'axe' et 'pw' = vérifié automatiquement, 'conçu' = implémenté non vérifié, 'nc' = non couvert
// ko : 'det' (défaut provoqué et détecté) | 'nondet' (provoqué, non détecté) | undefined
const CRIT = {
  A: [
    ['1.1.1', 'Contenu non textuel', 'Toute image utile a une alternative textuelle', 'oui', 'axe', 'det'],
    ['1.3.1', 'Information et relations', 'Titres, listes, tableaux, groupes de champs balisés', 'partiel', 'axe'],
    ['2.1.1', 'Clavier', 'Tout est utilisable au clavier', 'partiel', 'pw'],
    ['2.1.2', 'Pas de piège au clavier', 'On peut toujours sortir d’un composant', 'non', 'nc'],
    ['2.4.1', 'Contourner des blocs', 'Lien « Aller au contenu principal »', 'oui', 'axe'],
    ['2.4.2', 'Titre de page', 'Un titre unique et explicite par page', 'partiel', 'axe'],
    ['2.4.3', 'Parcours du focus', 'Ordre de tabulation logique', 'non', 'pw'],
    ['3.3.1', 'Identification des erreurs', 'Le champ en erreur est signalé en texte', 'non', 'pw'],
    ['3.3.2', 'Étiquettes ou instructions', 'Chaque champ a une étiquette visible', 'partiel', 'axe', 'nondet'],
    ['4.1.2', 'Nom, rôle, valeur', 'Un bouton icône a un nom accessible', 'oui', 'axe', 'det'],
  ],
  AA: [
    ['1.3.5', 'Finalité des champs', 'autocomplete="email" sur le champ e-mail', 'oui', 'axe'],
    ['1.4.3', 'Contraste minimum', 'Texte contrasté à 4,5:1 au moins', 'oui', 'axe', 'det'],
    ['1.4.4', 'Redimensionnement du texte', 'Zoom texte à 200 % sans perte', 'partiel', 'conçu'],
    ['1.4.10', 'Redistribution', 'Lisible à 320 px sans défilement horizontal', 'non', 'nc'],
    ['1.4.11', 'Contraste non textuel', 'Bordures de champs, icônes à 3:1', 'non', 'conçu'],
    ['1.4.12', 'Espacement du texte', 'Rien ne se coupe si on espace le texte', 'partiel', 'nc'],
    ['2.4.6', 'En-têtes et étiquettes', 'Des intitulés qui décrivent le contenu', 'non', 'conçu'],
    ['2.4.7', 'Visibilité du focus', 'On voit où est le focus clavier', 'non', 'pw'],
    ['3.3.3', 'Suggestion après erreur', '« Format : JJ/MM/AAAA »', 'non', 'conçu'],
    ['4.1.3', 'Messages d’état', '« 1 résultat » annoncé sans déplacer le focus', 'non', 'conçu'],
  ],
  AAA: [
    ['1.4.6', 'Contraste renforcé', 'Texte contrasté à 7:1 au moins', 'oui', 'axe', 'det'],
    ['1.4.8', 'Présentation visuelle', 'Lignes courtes, interlignage 1,5', 'non', 'conçu'],
    ['2.1.3', 'Clavier, sans exception', 'Aucune fonction réservée à la souris', 'partiel', 'pw'],
    ['2.2.3', 'Pas de délai', 'Aucune limite de temps', 'non', 'conçu'],
    ['2.4.9', 'Fonction du lien (lien seul)', '« Télécharger l’avis d’imposition (PDF) »', 'partiel', 'axe'],
    ['2.4.10', 'En-têtes de section', 'Contenu découpé par des titres', 'non', 'conçu'],
    ['2.5.5', 'Taille de cible renforcée', 'Cibles cliquables de 44 × 44 px', 'non', 'conçu'],
    ['3.1.3', 'Mots rares', 'Le jargon administratif est expliqué', 'non', 'nc'],
    ['3.1.4', 'Abréviations', '« PDF » développé', 'non', 'conçu'],
    ['3.3.5', 'Aide', 'Aide contextuelle disponible', 'non', 'conçu'],
  ],
};
const PILOTE_LBL = { axe: 'Conçu · vérifié par axe', pw: 'Conçu · vérifié par test Playwright', 'conçu': 'Conçu · non vérifié automatiquement', nc: 'Non couvert' };
const KO_LBL = { det: ' · défaut provoqué, détecté', nondet: ' · défaut provoqué, NON détecté' };
const AXE_STYLE = { oui: OK, partiel: WARN, non: KO };
const stats = (lvl) => {
  const L = CRIT[lvl];
  return {
    axe: L.filter((c) => c[3] !== 'non').length,
    designed: L.filter((c) => c[4] !== 'nc').length,
    verified: L.filter((c) => c[4] === 'axe' || c[4] === 'pw').length,
    ko: L.filter((c) => c[5]).length,
    koDet: L.filter((c) => c[5] === 'det').length,
  };
};
const LVL_COL = { A: HEX.accent6, AA: HEX.accent1, AAA: HEX.accent5 };

const critSlide = (lvl, title, notes) => {
  const s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Rappel accessibilité' });
  s.addText(title, { placeholder: 'title' });
  const rows = [HEAD(['Critère WCAG', 'Ce que ça veut dire, concrètement', 'axe le vérifie ?', 'Dans le pilote v0.1'])];
  for (const [id, name, ex, axe, pil, ko] of CRIT[lvl]) {
    const pStyle = pil === 'nc' ? KO : (ko === 'nondet' ? KO : (pil === 'conçu' ? WARN : OK));
    rows.push([
      { text: [{ text: `${id} `, options: { bold: true } }, { text: name }] },
      ex,
      { text: axe, options: AXE_STYLE[axe] },
      { text: PILOTE_LBL[pil] + (ko ? KO_LBL[ko] : ''), options: { color: pStyle.color, bold: ko === 'nondet' || pil === 'nc' } },
    ]);
  }
  tbl(s, rows, { x: 0.6, y: 1.4, w: 12.1, colW: [3.0, 3.9, 1.5, 3.7], fontSize: 12.5, rowH: 0.44 });
  const st = stats(lvl);
  T(s, [
    { text: `Sur ces 10 critères : `, options: { bold: true, color: HEX.dk2 } },
    { text: `axe en touche ${st.axe} · le pilote en implémente ${st.designed} · en vérifie automatiquement ${st.verified} · défauts provoqués : ${st.ko}${st.ko ? ` (${st.koDet} détecté${st.koDet > 1 ? 's' : ''})` : ''}` },
  ], { x: 0.6, y: 6.45, w: 12.1, h: 0.4, fontSize: 14 });
  s.addNotes(notes);
  return s;
};

// =====================================================================
// 1. Titre
pres.addSection({ title: 'Introduction' });
let s = pres.addSlide({ masterName: 'TITRE', sectionTitle: 'Introduction' });
s.addText('Tester automatiquement l’accessibilité : ce qui est vérifié, ce qui ne l’est pas', { placeholder: 'title' });
s.addText('Pilote sur un portail citoyen fictif — rappel WCAG/RGAA, couverture réelle, et cible pour la suite', { placeholder: 'body' });
['A', 'AA', 'AAA'].forEach((l, i) => badge(s, 0.8 + i * 1.05, 0.9, 0.85, l, LVL_COL[l], l.length > 2 ? 15 : 18));
s.addNotes(`Cette présentation répond à trois questions simples.
Un : qu'est-ce que l'accessibilité et combien de règles existent, par niveau.
Deux : parmi ces règles, lesquelles un outil automatique comme axe-core sait vérifier, et ce que notre pilote couvre réellement aujourd'hui.
Trois : comment organiser le pilote pour mesurer cela proprement, avec des pages conformes et des pages volontairement fautives à chaque niveau.
Je vais commencer par un rappel, sans jargon.`);

// 2. Trois messages
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Introduction' });
s.addText('Les trois messages à retenir', { placeholder: 'title' });
const msgs = [
  ['1', 'L’obligation, c’est le niveau AA', 'En France, le RGAA (106 critères) traduit les 50 critères A et AA des WCAG 2.1. Le niveau AAA n’est pas exigé.'],
  ['2', 'L’automate ne voit qu’une partie', 'axe-core touche 16 critères A sur 31, 7 AA sur 24 et 5 AAA sur 31, souvent partiellement. Plus le niveau monte, moins il aide.'],
  ['3', 'Il faut mesurer avec des défauts connus', 'Des pages conformes et des pages piégées, avec 5 défauts par niveau, permettent de mesurer ce que la chaîne détecte vraiment.'],
];
msgs.forEach(([n, h, d], i) => {
  const y = 1.5 + i * 1.75;
  card(s, 0.6, y, 12.1, 1.5, C.background2, `message ${n}`);
  badge(s, 0.9, y + 0.35, 0.8, n, HEX.accent1, 22);
  T(s, h, { x: 2.0, y: y + 0.22, w: 10.4, h: 0.5, fontSize: 20, bold: true, color: C.text2 });
  T(s, d, { x: 2.0, y: y + 0.75, w: 10.4, h: 0.7, fontSize: 15 });
});
s.addNotes(`Si vous ne deviez retenir que trois choses.
Un : l'obligation légale est le niveau AA. Le RGAA, référentiel français, contient 106 critères qui vérifient les 50 critères A et AA des WCAG 2.1.
Deux : l'outil automatique ne voit qu'une partie. Au niveau A, axe touche environ la moitié des critères ; au niveau AA, moins d'un tiers ; au niveau AAA, presque rien. Et « touche » veut souvent dire « en partie ».
Trois : pour savoir ce que notre chaîne de test détecte vraiment, il faut l'éprouver avec des défauts connus, placés exprès. Le pilote v0.1 l'a fait partiellement ; je propose de le faire systématiquement.`);

// =====================================================================
// 3. Rappel : l'accessibilité en une minute
pres.addSection({ title: 'Rappel accessibilité' });
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Rappel accessibilité' });
s.addText('L’accessibilité numérique en une minute', { placeholder: 'title' });
T(s, 'Permettre à toute personne d’utiliser un service en ligne, quel que soit son handicap ou sa situation : aveugle, malvoyante, sourde, à mobilité réduite, avec des troubles cognitifs… mais aussi au soleil, avec un bras dans le plâtre, ou âgée.', { x: 0.6, y: 1.4, w: 12.1, h: 0.9, fontSize: 16 });
const pour = [
  ['P', 'Perceptible', 'L’information doit pouvoir être perçue autrement : texte pour une image, sous-titres pour une vidéo, contraste suffisant.'],
  ['U', 'Utilisable', 'Tout doit fonctionner au clavier, sans piège, sans limite de temps imposée, avec un focus visible.'],
  ['C', 'Compréhensible', 'Textes clairs, comportement prévisible, erreurs expliquées et aide pour les corriger.'],
  ['R', 'Robuste', 'Le code doit être lisible par les technologies d’assistance : bons noms, rôles et états.'],
];
pour.forEach(([l, h, d], i) => {
  const x = 0.6 + i * 3.08;
  card(s, x, 2.55, 2.85, 3.0, C.background2, h);
  badge(s, x + 0.2, 2.8, 0.62, l, HEX.accent1, 18);
  T(s, h, { x: x + 0.95, y: 2.8, w: 1.85, h: 0.62, fontSize: 16, bold: true, color: C.text2, valign: 'middle' });
  T(s, d, { x: x + 0.25, y: 3.75, w: 2.4, h: 1.7, fontSize: 13.5 });
});
T(s, [{ text: 'Cadre légal en France : ', options: { bold: true, color: HEX.dk2 } }, { text: 'loi du 11 février 2005 (article 47), décret 2019-768 et RGAA 4.1.2 pour les services publics. L’Acte européen sur l’accessibilité étend l’obligation à de nombreux services privés depuis le 28 juin 2025.' }], { x: 0.6, y: 5.8, w: 12.1, h: 0.85, fontSize: 14 });
s.addNotes(`L'accessibilité numérique, c'est permettre à chacun d'utiliser un service en ligne. Pas seulement les personnes en situation de handicap permanent : aussi quelqu'un en situation temporaire ou passagère.
Les règles WCAG s'organisent autour de quatre principes, qu'on peut retenir avec l'acronyme « POUR » en anglais.
Perceptible : on doit pouvoir percevoir l'information par un autre sens. Utilisable : on doit pouvoir tout faire au clavier, sans piège. Compréhensible : le contenu et les erreurs doivent être clairs. Robuste : le code doit être compris par les technologies d'assistance, comme un lecteur d'écran.
Côté légal en France : la loi de 2005 et le RGAA pour le secteur public ; et depuis juin 2025, l'Acte européen sur l'accessibilité concerne aussi de nombreux services privés.`);

// 4. Combien de règles
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Rappel accessibilité' });
s.addText('Combien de règles ? WCAG 2.2 et RGAA 4.1.2', { placeholder: 'title' });
s.addChart(pres.charts.BAR, [{ name: 'Critères WCAG 2.2', labels: ['Niveau A', 'Niveau AA', 'Niveau AAA'], values: [31, 24, 31] }], {
  x: 0.6, y: 1.4, w: 6.2, h: 4.2, barDir: 'col', chartColors: [HEX.accent6, HEX.accent1, HEX.accent5],
  showTitle: true, title: 'WCAG 2.2 : 86 critères de succès', titleFontSize: 15, titleColor: HEX.dk2, titleFontFace: '+mn-lt',
  showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 16, dataLabelColor: HEX.dk1, dataLabelFontFace: '+mn-lt',
  valAxisHidden: true, valAxisMaxVal: 38, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
  catAxisLabelColor: HEX.dk1, catAxisLabelFontSize: 14, catAxisLabelFontFace: '+mn-lt', showLegend: false,
});
T(s, 'Les niveaux sont cumulatifs : être AA, c’est respecter les 31 critères A et les 24 critères AA, soit 55 critères.', { x: 0.6, y: 5.75, w: 6.2, h: 0.8, fontSize: 13.5, italic: true, color: C.accent6 });
card(s, 7.2, 1.4, 5.5, 5.2, C.background2, 'RGAA');
T(s, 'RGAA 4.1.2 (référentiel français)', { x: 7.5, y: 1.6, w: 5.0, h: 0.5, fontSize: 18, bold: true, color: C.text2 });
const rg = [['106', 'critères de contrôle, environ 2,5 tests chacun'], ['13', 'thématiques : images, couleurs, formulaires, navigation…'], ['50', 'critères WCAG 2.1 couverts : 30 de niveau A et 20 de niveau AA']];
rg.forEach(([n, l], i) => {
  T(s, n, { x: 7.5, y: 2.25 + i * 1.3, w: 1.6, h: 1.0, fontSize: 40, bold: true, color: C.accent1, fontFace: 'Cambria', valign: 'middle' });
  T(s, l, { x: 9.15, y: 2.25 + i * 1.3, w: 3.35, h: 1.0, fontSize: 14, valign: 'middle' });
});
T(s, 'Le RGAA s’appuie sur WCAG 2.1, pas encore sur 2.2.', { x: 7.5, y: 6.1, w: 5.0, h: 0.4, fontSize: 12.5, italic: true, color: C.accent6 });
s.addNotes(`Combien de règles exactement ?
La norme internationale WCAG, version 2.2, compte 86 critères de succès : 31 de niveau A, 24 de niveau AA, 31 de niveau AAA.
Les niveaux s'empilent : viser AA, c'est respecter A et AA, donc 55 critères.
Le RGAA, référentiel français, est construit sur la version précédente, WCAG 2.1. Il traduit ses 50 critères A et AA en 106 critères de contrôle, répartis en 13 thématiques, avec en moyenne deux à trois tests concrets par critère. C'est cette grille qu'utilise un auditeur.
Les WCAG disent ce qu'il faut obtenir ; le RGAA dit comment le vérifier.`);

// 5. À quoi doit-on être conforme
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Rappel accessibilité' });
s.addText('À quoi doit-on être conforme ?', { placeholder: 'title' });
const oblig = [
  ['A', 'Obligatoire', 'Le minimum vital. Sans lui, des personnes sont tout simplement bloquées : image sans texte, formulaire impossible au clavier.', OK.color],
  ['AA', 'Obligatoire', 'La cible légale (RGAA, norme européenne EN 301 549). Elle ajoute contraste, zoom, focus visible, messages d’erreur utiles.', OK.color],
  ['AAA', 'Non exigé', 'Impossible à garantir sur tous les contenus. On peut le viser sur des zones précises, comme l’espace personnel dans le pilote.', WARN.color],
];
oblig.forEach(([l, st, d, col], i) => {
  const y = 1.5 + i * 1.6;
  card(s, 0.6, y, 12.1, 1.4, C.background2, `niveau ${l}`);
  badge(s, 0.9, y + 0.22, 0.95, l, LVL_COL[l], l.length > 2 ? 16 : 20);
  T(s, st, { x: 2.15, y: y + 0.2, w: 2.2, h: 1.0, fontSize: 20, bold: true, color: col, valign: 'middle' });
  T(s, d, { x: 4.4, y: y + 0.2, w: 8.0, h: 1.0, fontSize: 15, valign: 'middle' });
});
T(s, [{ text: 'Conséquence pour les tests : ', options: { bold: true, color: HEX.dk2 } }, { text: 'tout ce qui est A et AA doit être vérifié, automatiquement quand c’est possible, sinon manuellement. Le AAA est un objectif de qualité, pas une conformité à démontrer.' }], { x: 0.6, y: 6.3, w: 12.1, h: 0.6, fontSize: 14 });
s.addNotes(`Concrètement, à quoi doit-on être conforme ?
Niveaux A et AA : obligatoires. C'est ce que demandent le RGAA et la norme européenne.
Niveau AAA : non exigé, parce que certains critères ne sont pas atteignables pour tous les contenus. Par exemple, un contraste de 7:1 partout, ou expliquer chaque mot rare. On peut le viser sur une zone, comme on l'a fait sur l'espace personnel.
Conséquence directe pour la stratégie de test : tout ce qui relève de A et AA doit être vérifié. Automatiquement quand l'outil le permet, et sinon par une vérification manuelle. C'est précisément ce partage que les slides suivantes rendent visible.`);

// 6-8. 10 critères par niveau
critSlide('A', 'Niveau A : 10 critères représentatifs (sur 31)', `Voici dix critères du niveau A, choisis parmi les 31 parce qu'on les rencontre dans presque tout service en ligne.
Colonne « axe le vérifie ? » : oui si une règle de l'outil le contrôle bien, partiel s'il ne contrôle qu'un aspect, non s'il ne le contrôle pas du tout. Exemple de partiel : pour le titre de page, axe vérifie qu'il existe, pas qu'il est pertinent.
Colonne pilote : ce que la version actuelle fait. Neuf critères sur dix sont implémentés. Trois défauts ont été provoqués : deux sont détectés, et un, l'étiquette manquante remplacée par un texte indicatif, n'est pas détecté par axe.
Seul le piège au clavier n'est pas couvert du tout.`);
critSlide('AA', 'Niveau AA : 10 critères représentatifs (sur 24)', `Dix critères du niveau AA, sur 24.
On voit tout de suite la différence avec le niveau A : axe n'en touche que quatre sur dix. Le contraste et l'autocomplétion sont bien vérifiés. Le zoom et l'espacement du texte, seulement en partie. La redistribution à 320 pixels, les intitulés pertinents, les suggestions après erreur ou l'annonce des messages d'état ne sont pas vérifiés du tout par l'outil.
Dans le pilote, huit sont implémentés, mais seulement trois sont vérifiés automatiquement. Le focus visible l'est grâce à un test Playwright écrit à la main, pas grâce à axe.
Un seul défaut AA a été provoqué : le contraste, et il est détecté.`);
critSlide('AAA', 'Niveau AAA : 10 critères représentatifs (sur 31)', `Dix critères AAA sur 31.
Ici, l'automate n'aide presque plus : le contraste renforcé est vérifié, la fonction d'un lien et le clavier sans exception en partie, et c'est tout.
Le pilote implémente neuf de ces critères dans l'espace personnel, mais n'en vérifie automatiquement que trois. Les autres, comme les abréviations, l'aide contextuelle ou l'absence de limite de temps, demandent un humain.
Un seul défaut AAA a été provoqué : le contraste des dates dans la zone A, détecté uniquement quand on scanne en AAA.
Message : pour le AAA, une page verte ne prouve à peu près rien.`);

// 9. Ce que l'outil peut vérifier
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Rappel accessibilité' });
s.addText('Plus le niveau monte, moins l’automate aide', { placeholder: 'title' });
s.addChart(pres.charts.BAR, [
  { name: 'Critères touchés par axe', labels: ['A', 'AA', 'AAA'], values: [16, 7, 5] },
  { name: 'Critères non touchés', labels: ['A', 'AA', 'AAA'], values: [15, 17, 26] },
], {
  x: 0.6, y: 1.4, w: 7.0, h: 4.9, barDir: 'bar', barGrouping: 'stacked', chartColors: ['7FB8B3', 'DDE6E4'],
  showTitle: true, title: 'Critères WCAG 2.2 touchés par au moins une règle axe-core 4.14', titleFontSize: 14, titleColor: HEX.dk2, titleFontFace: '+mn-lt',
  showValue: true, dataLabelPosition: 'ctr', dataLabelFontSize: 14, dataLabelColor: HEX.dk1, dataLabelFontFace: '+mn-lt',
  valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, catAxisOrientation: 'maxMin',
  catAxisLabelColor: HEX.dk1, catAxisLabelFontSize: 14, catAxisLabelFontFace: '+mn-lt',
  showLegend: true, legendPos: 'b', legendFontSize: 12, legendFontFace: '+mn-lt', legendColor: HEX.dk1,
});
card(s, 8.0, 1.4, 4.7, 4.9, C.background2, 'lecture');
T(s, 'Comment le lire', { x: 8.3, y: 1.6, w: 4.2, h: 0.5, fontSize: 18, bold: true, color: C.text2 });
T(s, bullets([
  [{ text: 'A : ', options: { bold: true } }, { text: '16 critères sur 31, environ la moitié.' }],
  [{ text: 'AA : ', options: { bold: true } }, { text: '7 sur 24, moins d’un tiers.' }],
  [{ text: 'AAA : ', options: { bold: true } }, { text: '5 sur 31.' }],
  [{ text: '« Touché » ≠ « vérifié » : ', options: { bold: true } }, { text: 'souvent, une règle ne contrôle qu’un aspect du critère, comme la présence d’un titre mais pas sa pertinence.' }],
]), { x: 8.3, y: 2.15, w: 4.2, h: 3.4, fontSize: 14 });
T(s, 'Décompte établi à partir des étiquettes WCAG des 105 règles d’axe-core 4.14.1.', { x: 8.3, y: 5.6, w: 4.2, h: 0.6, fontSize: 12, italic: true, color: C.accent6 });
s.addNotes(`Ce graphique résume la couverture possible de l'outil, sur l'ensemble de la norme et pas seulement sur nos exemples.
On a pris les 105 règles d'axe-core, version 4.14, et regardé à quels critères WCAG elles sont rattachées.
Au niveau A, l'outil touche 16 critères sur 31. Au niveau AA, 7 sur 24. Au niveau AAA, 5 sur 31.
Et attention : « touché » ne veut pas dire « entièrement vérifié ». Une règle contrôle souvent un seul aspect.
C'est ce qui justifie la couche manuelle. Ce n'est pas une faiblesse d'axe : ces critères demandent un jugement humain.`);

// =====================================================================
// 10. Le pilote en un schéma
pres.addSection({ title: 'Le pilote v0.1' });
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Le pilote v0.1' });
s.addText('Le pilote v0.1 en un schéma', { placeholder: 'title' });
const zones = [
  ['A', 'Informations officielles', 'Pages conformes A, avec un écart AAA voulu (contraste 5,3:1)'],
  ['AA', 'Accueil, démarche, connexion', 'Pages conformes AA'],
  ['AAA', 'Mon espace', 'Pages conformes AAA'],
  ['!', 'Contact (page piégée)', '5 défauts provoqués, de niveau A et AA'],
];
zones.forEach(([l, h, d], i) => {
  const y = 1.45 + i * 1.12;
  card(s, 0.6, y, 6.0, 0.98, C.background2, h);
  badge(s, 0.8, y + 0.14, 0.7, l, l === '!' ? HEX.accent2 : LVL_COL[l], l.length > 2 ? 13 : 16);
  T(s, h, { x: 1.7, y: y + 0.1, w: 4.8, h: 0.4, fontSize: 16, bold: true, color: C.text2 });
  T(s, d, { x: 1.7, y: y + 0.5, w: 4.8, h: 0.4, fontSize: 13 });
});
const st5 = ['Installer', 'Chromium', 'Construire', 'Démarrer', 'Tester'];
st5.forEach((h, i) => {
  const y = 1.45 + i * 0.9;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 7.0, y, w: 2.3, h: 0.7, fill: { color: i === 4 ? HEX.accent1 : HEX.dk2 }, line: { color: i === 4 ? HEX.accent1 : HEX.dk2 }, rectRadius: 0.08 });
  T(s, `${i + 1}. ${h}`, { x: 7.0, y, w: 2.3, h: 0.7, fontSize: 15, bold: true, color: C.background1, align: 'center', valign: 'middle' });
});
T(s, 'Le même script tourne dans Codespaces, en local et dans GitHub Actions.', { x: 7.0, y: 6.0, w: 2.5, h: 0.8, fontSize: 12, italic: true, color: C.accent6 });
card(s, 9.7, 1.45, 3.0, 4.3, C.background2, 'à chaque étape');
T(s, 'À chaque étape d’un parcours', { x: 9.95, y: 1.6, w: 2.55, h: 0.7, fontSize: 15, bold: true, color: C.text2 });
T(s, bullets(['une action utilisateur (clic, saisie)', 'une vérification fonctionnelle', 'un scan axe au niveau de la zone', 'une capture dans le rapport Allure']), { x: 9.95, y: 2.35, w: 2.55, h: 3.2, fontSize: 13.5 });
s.addNotes(`Le pilote actuel, en un seul schéma.
À gauche, le site : trois zones conformes, une par niveau, et une page piégée, Contact, qui contient des défauts placés exprès.
Au centre, les cinq étapes de la chaîne, identiques partout.
À droite, ce qui se passe à chaque étape d'un parcours : on agit comme un utilisateur, on vérifie que la fonction marche, on lance axe avec le niveau de la zone, et on garde une preuve dans le rapport.
C'est déjà le principe « pages conformes / pages piégées » que vous décriviez, mais pas encore de façon systématique : une seule page piégée, et ses défauts ne couvrent pas les trois niveaux.`);

// 11. Couverture réelle
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Le pilote v0.1' });
s.addText('Couvre-t-on les 10 + 10 + 10 ? Pas encore', { placeholder: 'title' });
const sA = stats('A'); const sAA = stats('AA'); const sAAA = stats('AAA');
s.addChart(pres.charts.BAR, [
  { name: 'Implémentés (conçus)', labels: ['A', 'AA', 'AAA'], values: [sA.designed, sAA.designed, sAAA.designed] },
  { name: 'Vérifiés automatiquement', labels: ['A', 'AA', 'AAA'], values: [sA.verified, sAA.verified, sAAA.verified] },
  { name: 'Défauts provoqués', labels: ['A', 'AA', 'AAA'], values: [sA.ko, sAA.ko, sAAA.ko] },
], {
  x: 0.6, y: 1.4, w: 7.2, h: 5.1, barDir: 'col', barGrouping: 'clustered', chartColors: [HEX.dk2, HEX.accent1, HEX.accent2],
  showTitle: true, title: 'Pilote v0.1, sur les 10 critères retenus par niveau', titleFontSize: 14, titleColor: HEX.dk2, titleFontFace: '+mn-lt',
  showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 13, dataLabelColor: HEX.dk1, dataLabelFontFace: '+mn-lt',
  valAxisHidden: true, valAxisMaxVal: 11, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
  catAxisLabelColor: HEX.dk1, catAxisLabelFontSize: 14, catAxisLabelFontFace: '+mn-lt',
  showLegend: true, legendPos: 'b', legendFontSize: 12, legendFontFace: '+mn-lt', legendColor: HEX.dk1,
});
card(s, 8.15, 1.4, 4.55, 5.1, C.background2, 'réponse');
T(s, 'Réponse franche', { x: 8.45, y: 1.6, w: 4.0, h: 0.5, fontSize: 18, bold: true, color: C.text2 });
T(s, bullets([
  [{ text: 'Conçus : ', options: { bold: true } }, { text: `presque tout (${sA.designed}, ${sAA.designed} et ${sAAA.designed} sur 10).` }],
  [{ text: 'Vérifiés automatiquement : ', options: { bold: true } }, { text: `${sA.verified} en A, mais seulement ${sAA.verified} en AA et ${sAAA.verified} en AAA, dont certains en partie.` }],
  [{ text: 'Défauts provoqués : ', options: { bold: true } }, { text: `${sA.ko} en A, ${sAA.ko} en AA, ${sAAA.ko} en AAA, au lieu de 5 par niveau. ${sA.koDet + sAA.koDet + sAAA.koDet} sont détectés sur ${sA.ko + sAA.ko + sAAA.ko}.` }],
  [{ text: 'Donc : ', options: { bold: true } }, { text: 'le pilote démontre le principe, pas encore la couverture.' }],
]), { x: 8.45, y: 2.15, w: 4.0, h: 4.2, fontSize: 14 });
s.addNotes(`Votre question : est-ce que le pilote couvre bien 10 critères A, 10 AA et 10 AAA, conformes par conception et vérifiés par les outils ? La réponse franche est : pas encore.
Côté conception, oui presque : le site implémente la quasi-totalité des critères retenus.
Côté vérification automatique, non : c'est bon en A grâce à axe et aux tests clavier, mais en AA et en AAA seuls trois critères sur dix sont vérifiés automatiquement.
Côté défauts provoqués, on en a cinq au total, et pas cinq par niveau.
Conclusion : le pilote v0.1 démontre que la chaîne fonctionne. Il ne démontre pas encore la couverture. C'est l'objet de la proposition qui suit.`);

// 12. Résultats v0.1
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Le pilote v0.1' });
s.addText('Ce que le pilote v0.1 a montré', { placeholder: 'title' });
tbl(s, [
  HEAD(['Ce qu’on a testé', 'Résultat', 'Ce que ça nous apprend']),
  ['12 étapes de pages conformes', { text: '0 violation', options: OK }, 'Les règles que l’outil sait vérifier sont respectées, rien de plus.'],
  ['Page piégée : 5 défauts', { text: '4 détectés, 1 invisible', options: WARN }, 'Un champ sans étiquette passe à travers axe et le lint.'],
  ['Zone A scannée en AAA', { text: '1 écart détecté', options: OK }, 'Le niveau demandé à l’outil change bien ce qui est contrôlé.'],
  ['Défaut ajouté exprès (régression)', { text: 'Pipeline rouge', options: OK }, 'Un nouveau défaut détectable est bloqué avant livraison.'],
  ['Test clavier écrit à la main', { text: '1 vrai défaut trouvé', options: KO }, 'Le lien « Aller au contenu » n’était plus le premier arrêt. Corrigé.'],
  ['Lisibilité des erreurs (v0.1.1)', { text: 'Fiches en français', options: OK }, 'Un non-spécialiste comprend le problème, sa gravité et la correction.'],
], { x: 0.6, y: 1.45, w: 12.1, colW: [3.4, 2.6, 6.1], fontSize: 14, rowH: 0.54 });
img(s, 'contact-crop.png', 0.6, 5.5, 2.1, 1280, 720, 'Capture de la page piégée Contact, avec quatre éléments encadrés en rouge par le test');
T(s, 'Sur la page piégée, les éléments détectés sont encadrés en rouge dans le rapport. Le champ e-mail sans étiquette ne l’est pas.', { x: 2.95, y: 5.65, w: 9.7, h: 0.9, fontSize: 13.5, italic: true, color: C.accent6 });
s.addNotes(`Les résultats du pilote v0.1, simplifiés.
Les pages conformes ne remontent aucune violation, ce qui veut seulement dire que les règles que l'outil connaît sont respectées.
Sur la page piégée, quatre défauts sur cinq sont détectés. Le cinquième, un champ sans étiquette, passe inaperçu.
Le scan AAA de la zone A trouve bien l'écart attendu, et un défaut ajouté exprès fait échouer le pipeline.
Enfin, le résultat le plus intéressant n'est pas venu d'axe : c'est un test clavier écrit à la main qui a trouvé un vrai défaut de conception. Les tests dédiés ont donc toute leur place à côté de l'outil.`);

// 13. Lire le rapport (simplifié)
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Le pilote v0.1' });
s.addText('Lire le rapport : quatre cas', { placeholder: 'title' });
const four = [
  ['Rouge', 'Nouveau défaut', 'Absent de la liste des défauts connus. Le pipeline échoue : on corrige avant de livrer.', HEX.accent2],
  ['Orange', 'Défaut connu', 'Il existait déjà et figure dans la liste des défauts connus. Il ne bloque pas mais reste affiché, pour qu’on le corrige un jour.', HEX.accent4],
  ['Violet', 'Exception justifiée', 'Un élément précis qu’on ne maîtrise pas (widget d’un fournisseur), avec un responsable et une date limite.', HEX.accent5],
  ['Gris', 'À vérifier par un humain', 'L’outil n’a pas pu trancher. Exemple dans le pilote : un attribut ARIA sur le résumé d’erreurs.', HEX.accent6],
];
four.forEach(([c, h, d, col], i) => {
  const x = 0.6 + (i % 2) * 6.1;
  const y = 1.5 + Math.floor(i / 2) * 2.2;
  card(s, x, y, 5.85, 1.95, C.background2, h);
  s.addShape(pres.shapes.OVAL, { x: x + 0.3, y: y + 0.35, w: 0.55, h: 0.55, fill: { color: col }, line: { color: col }, objectName: `pastille ${c}` });
  T(s, h, { x: x + 1.1, y: y + 0.3, w: 4.5, h: 0.6, fontSize: 18, bold: true, color: C.text2, valign: 'middle' });
  T(s, d, { x: x + 1.1, y: y + 0.95, w: 4.5, h: 0.95, fontSize: 14 });
});
T(s, 'Chaque défaut rouge et chaque point gris est accompagné d’une fiche en français (slide suivante). La liste des défauts connus ne peut que raccourcir.', { x: 0.6, y: 6.05, w: 12.1, h: 0.6, fontSize: 14, italic: true, color: C.accent6 });
s.addNotes(`Pour lire le rapport, il suffit de connaître quatre cas.
Rouge : un défaut nouveau. C'est le seul qui bloque.
Orange : un défaut déjà connu. On ne bloque pas l'équipe, mais il reste visible à chaque exécution.
Violet : une exception justifiée, par exemple un composant d'un fournisseur qu'on ne peut pas modifier. Elle a toujours un responsable et une date limite ; passé cette date, elle bloque.
Gris : l'outil n'a pas su trancher, un humain doit regarder.
La liste des défauts connus fonctionne comme un cliquet : elle ne peut que diminuer.`);


// 13 bis. Fiche de défaut en français (v0.1.1)
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Le pilote v0.1' });
s.addText('Un défaut expliqué pour toute l’équipe', { placeholder: 'title' });
const L = (t) => ({ text: t, options: { bold: true, color: HEX.dk2 } });
tbl(s, [
  HEAD(['Rubrique', '1. BOUTON SANS NOM — Accueil (zone AA)']),
  [L('Problème'), 'Un bouton n’a aucun texte lisible par les technologies d’assistance (souvent : une icône seule).'],
  [L('Où'), 'Bouton sans texte lisible (affiche seulement « ⚙ »), juste après « Rechercher », section « Bienvenue sur le portail citoyen »'],
  [L('Qui est gêné'), 'Utilisateurs de lecteur d’écran : ils entendent « bouton » sans savoir à quoi il sert. Utilisateurs de commande vocale : ils ne peuvent pas le nommer.'],
  [L('Gravité'), { text: 'Bloquant — certaines personnes ne peuvent pas utiliser cet élément', options: KO }],
  [L('Correction'), 'Ajouter un texte visible dans le bouton, ou à défaut aria-label="…" décrivant l’action.'],
  [L('Référentiels'), 'WCAG 4.1.2 Nom, rôle et valeur (A) · RGAA 7.1, 11.9'],
  [L('Pour le développeur'), 'Règle axe button-name, HTML de l’élément, diagnostic d’axe, lien vers la documentation'],
], { x: 0.6, y: 1.4, w: 7.4, colW: [1.9, 5.5], fontSize: 14, rowH: 0.62 });
img(s, 'zoom-button-name.png', 8.4, 1.4, 4.3, 416, 167, 'Capture zoomée : le bouton icône ⚙ sans nom, encadré en rouge, juste à droite du bouton « Rechercher »');
T(s, 'Capture zoomée jointe au rapport, une par nouveau défaut.', { x: 8.4, y: 3.2, w: 4.3, h: 0.4, fontSize: 12, italic: true, color: C.accent6 });
card(s, 8.4, 3.75, 4.3, 2.9, C.background2, 'comment ça marche');
T(s, 'Comment c’est produit', { x: 8.65, y: 3.9, w: 3.8, h: 0.45, fontSize: 16, bold: true, color: C.text2 });
T(s, bullets([
  'Un catalogue en français de 47 règles axe, versionné dans le dépôt',
  'Le « Où » est calculé dans la page : nature, texte lu, voisin, section',
  'La même fiche dans le message d’échec, Allure et le résumé GitHub',
  [{ text: 'Correspondances RGAA à faire relire par un expert', options: { bold: true, color: HEX.accent2 } }],
]), { x: 8.65, y: 4.4, w: 3.85, h: 2.2, fontSize: 13 });
s.addNotes(`Avant, un défaut s'affichait sous la forme « button-name, critical, WCAG 4.1.2, point secondary » : compréhensible pour un développeur qui connaît l'outil, opaque pour tous les autres.
Depuis la version 0.1.1, chaque nouveau défaut produit une fiche en français. Elle dit quel est le problème, où il se trouve en des termes qu'on retrouve à l'écran, qui est gêné, la gravité, comment corriger et les critères WCAG et RGAA. Les détails techniques restent disponibles pour le développeur.
À droite, la capture zoomée jointe au rapport : on voit immédiatement le bouton en cause, à côté de « Rechercher ».
Ces explications viennent d'un catalogue de 47 règles, versionné dans le dépôt et protégé par des tests. Un point d'attention : les correspondances avec les critères RGAA sont indicatives et doivent être relues par un expert avant tout usage contractuel.`);

// =====================================================================
// 14. Proposition v0.2 : pages conformes / pages piégées
pres.addSection({ title: 'Proposition v0.2' });
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Proposition v0.2' });
s.addText('Proposition : pages conformes et pages piégées, par niveau', { placeholder: 'title' });
const twin = [
  ['A', '10 critères A respectés', '5 défauts A provoqués'],
  ['AA', '10 critères AA respectés', '5 défauts AA provoqués'],
  ['AAA', '10 critères AAA respectés', '5 défauts AAA provoqués'],
];
T(s, 'Pages conformes', { x: 1.9, y: 1.4, w: 4.6, h: 0.45, fontSize: 17, bold: true, color: C.accent3, align: 'center' });
T(s, 'Pages piégées (jumelles)', { x: 6.8, y: 1.4, w: 4.6, h: 0.45, fontSize: 17, bold: true, color: C.accent2, align: 'center' });
twin.forEach(([l, ok, ko], i) => {
  const y = 1.95 + i * 1.15;
  badge(s, 0.75, y + 0.05, 0.85, l, LVL_COL[l], l.length > 2 ? 15 : 18);
  card(s, 1.9, y, 4.6, 0.95, C.background2, `conforme ${l}`);
  T(s, ok, { x: 2.1, y, w: 4.2, h: 0.95, fontSize: 15, valign: 'middle', align: 'center' });
  card(s, 6.8, y, 4.6, 0.95, 'FBEAEA', `piégée ${l}`);
  T(s, ko, { x: 7.0, y, w: 4.2, h: 0.95, fontSize: 15, valign: 'middle', align: 'center' });
});
card(s, 0.6, 5.5, 12.1, 1.2, C.background1, 'principe');
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 5.5, w: 12.1, h: 1.2, fill: { color: C.background1 }, line: { color: HEX.accent1, width: 1.5 }, rectRadius: 0.08 });
T(s, [{ text: 'Principe : ', options: { bold: true, color: HEX.dk2 } }, { text: 'chaque page piégée est la copie d’une page conforme, avec 5 défauts ciblés. On décide à l’avance qui doit détecter chaque défaut : axe, un test Playwright dédié, ou seulement un humain. Le pilote mesure ensuite l’écart entre l’attendu et l’observé.' }], { x: 0.9, y: 5.62, w: 11.5, h: 1.0, fontSize: 14.5 });
s.addNotes(`Voici la proposition, qui reprend exactement votre idée.
Pour chaque niveau, deux jeux de pages. Des pages conformes, qui respectent les dix critères retenus. Et des pages jumelles, identiques mais dans lesquelles on provoque cinq défauts ciblés de ce niveau.
L'intérêt des jumelles : on ne multiplie pas les pages. On part de la page conforme et on la casse de façon contrôlée, ce qui permet de comparer directement.
Et surtout, pour chaque défaut, on décide à l'avance qui est censé le détecter : axe, un test Playwright écrit pour ça, ou seulement un humain. Le pilote devient alors une mesure : ce qu'on attendait de la chaîne de test, contre ce qu'elle a réellement trouvé.`);

// 15. Les 15 défauts ciblés
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Proposition v0.2' });
s.addText('Les 15 défauts ciblés et qui doit les détecter', { placeholder: 'title' });
const D = { axe: { text: 'axe', options: OK }, pw: { text: 'test Playwright', options: { color: HEX.accent1, bold: true } }, man: { text: 'humain', options: KO } };
const koRows = [
  ['A', '1.1.1', 'Image informative sans alternative', D.axe],
  ['A', '4.1.2', 'Bouton icône sans nom accessible', D.axe],
  ['A', '2.4.2', 'Page sans titre', D.axe],
  ['A', '2.1.2', 'Fenêtre modale qui piège le focus', D.pw],
  ['A', '3.3.2', 'Champ avec texte indicatif seul, sans étiquette', D.man],
  ['AA', '1.4.3', 'Texte gris à 3:1', D.axe],
  ['AA', '1.3.5', 'autocomplete invalide sur l’e-mail', D.axe],
  ['AA', '1.4.10', 'Défilement horizontal à 320 px', D.pw],
  ['AA', '2.4.7', 'Focus masqué (outline: none)', D.pw],
  ['AA', '4.1.3', 'Message de résultat non annoncé', D.man],
  ['AAA', '1.4.6', 'Texte à 5:1 (conforme AA, pas AAA)', D.axe],
  ['AAA', '2.4.9', 'Plusieurs liens « En savoir plus » vers des pages différentes', D.axe],
  ['AAA', '2.5.5', 'Cibles cliquables de 30 px', D.pw],
  ['AAA', '3.1.4', 'Abréviation non expliquée', D.man],
  ['AAA', '2.2.3', 'Session limitée à 5 minutes', D.man],
];
const half = (rows) => [HEAD(['Niv.', 'Critère', 'Défaut provoqué', 'Détecteur attendu']), ...rows.map(([l, c, d, det]) => [{ text: l, options: { bold: true, color: LVL_COL[l] } }, c, d, det])];
tbl(s, half(koRows.slice(0, 8)), { x: 0.6, y: 1.4, w: 6.0, colW: [0.6, 0.75, 3.15, 1.5], fontSize: 12, rowH: 0.5 });
tbl(s, half(koRows.slice(8)), { x: 6.75, y: 1.4, w: 5.95, colW: [0.6, 0.75, 3.1, 1.5], fontSize: 12, rowH: 0.5 });
T(s, 'Résultat attendu : axe 7 défauts sur 15, tests Playwright dédiés 4, humain seul 4. Le pilote v0.2 confirmera ou corrigera ces prévisions.', { x: 6.75, y: 5.95, w: 5.95, h: 0.8, fontSize: 13, italic: true, color: C.accent6 });
s.addNotes(`Voici les quinze défauts que je propose de provoquer, cinq par niveau.
Pour chacun, la colonne de droite dit qui devrait le détecter. Ce n'est pas un hasard : on mélange volontairement des défauts que l'outil voit, des défauts qu'un test Playwright spécifique peut voir, comme un défilement horizontal à 320 pixels ou un focus masqué, et des défauts que seul un humain peut juger, comme un message de résultat qui n'est pas annoncé au lecteur d'écran.
Prévision : axe en trouverait sept sur quinze, les tests dédiés quatre, et quatre resteraient pour la vérification manuelle.
C'est une prévision : le pilote v0.2 servira justement à la confirmer ou à la corriger.`);

// 16. Ce qu'on mesurera
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Proposition v0.2' });
s.addText('Ce que le pilote v0.2 mesurera', { placeholder: 'title' });
s.addChart(pres.charts.BAR, [
  { name: 'axe', labels: ['A', 'AA', 'AAA'], values: [3, 2, 2] },
  { name: 'Test Playwright dédié', labels: ['A', 'AA', 'AAA'], values: [1, 2, 1] },
  { name: 'Humain seul', labels: ['A', 'AA', 'AAA'], values: [1, 1, 2] },
], {
  x: 0.6, y: 1.4, w: 6.6, h: 5.0, barDir: 'col', barGrouping: 'stacked', chartColors: [HEX.accent3, HEX.accent1, HEX.accent2],
  showTitle: true, title: 'Détection attendue des 5 défauts provoqués par niveau', titleFontSize: 14, titleColor: HEX.dk2, titleFontFace: '+mn-lt',
  showValue: true, dataLabelPosition: 'ctr', dataLabelFontSize: 14, dataLabelColor: 'FFFFFF', dataLabelFontFace: '+mn-lt',
  valAxisHidden: true, valAxisMaxVal: 5, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
  catAxisLabelColor: HEX.dk1, catAxisLabelFontSize: 14, catAxisLabelFontFace: '+mn-lt',
  showLegend: true, legendPos: 'b', legendFontSize: 12, legendFontFace: '+mn-lt', legendColor: HEX.dk1,
});
card(s, 7.6, 1.4, 5.1, 5.0, C.background2, 'indicateurs');
T(s, 'Indicateurs produits à chaque exécution', { x: 7.9, y: 1.6, w: 4.6, h: 0.5, fontSize: 17, bold: true, color: C.text2 });
T(s, bullets([
  [{ text: 'Faux positifs : ', options: { bold: true } }, { text: 'alertes sur les pages conformes. Attendu : 0.' }],
  [{ text: 'Taux de détection : ', options: { bold: true } }, { text: 'défauts trouvés sur défauts provoqués, par niveau et par outil.' }],
  [{ text: 'Écart à la prévision : ', options: { bold: true } }, { text: 'un défaut « axe » non détecté est une surprise à analyser.' }],
  [{ text: 'Reste à charge manuel : ', options: { bold: true } }, { text: 'la liste des critères que seule la revue humaine couvre, qui sert de grille d’audit.' }],
]), { x: 7.9, y: 2.15, w: 4.6, h: 4.1, fontSize: 14 });
s.addNotes(`Ce que le pilote v0.2 produira, à chaque exécution.
Le graphique montre la prévision par niveau : on voit que la part de l'humain augmente quand le niveau monte.
Quatre indicateurs. Les faux positifs : l'outil ne doit rien signaler sur les pages conformes. Le taux de détection : combien de défauts provoqués sont trouvés, par niveau et par outil. L'écart à la prévision : si un défaut qu'on pensait détectable par axe passe inaperçu, c'est une information. Et le reste à charge manuel : la liste exacte de ce que la revue humaine doit couvrir.
Ce dernier point est le plus utile pour un projet réel : il dit précisément où mettre l'effort manuel.`);

// 17. Technologies d'assistance
pres.addSection({ title: 'Suite' });
s = pres.addSlide({ masterName: 'CONTENU', sectionTitle: 'Suite' });
s.addText('La part humaine : les technologies d’assistance', { placeholder: 'title' });
tbl(s, [
  HEAD(['Technologie d’assistance', 'Utilisée par', 'Ce qu’elle permet de vérifier']),
  ['Lecteur d’écran : NVDA, JAWS, VoiceOver, TalkBack', 'personnes aveugles ou très malvoyantes', 'ordre de lecture, noms des éléments, annonce des erreurs et des résultats'],
  ['Plage braille', 'personnes aveugles, sourdaveugles', 'les mêmes informations, en braille'],
  ['Loupe, zoom 200 à 400 %', 'personnes malvoyantes', 'contenus perdus ou qui se chevauchent'],
  ['Clavier seul', 'handicap moteur', 'pièges, ordre et visibilité du focus'],
  ['Commande vocale', 'handicap moteur', 'boutons impossibles à nommer à la voix'],
], { x: 0.6, y: 1.4, w: 12.1, colW: [3.9, 3.4, 4.8], fontSize: 14, rowH: 0.62 });
T(s, [{ text: 'Proposition : ', options: { bold: true, color: HEX.dk2 } }, { text: 'environ 30 minutes par parcours critique, avec la grille du dépôt (docs/verification-manuelle.md). Ces essais se font sur un poste Windows ou un Mac : Codespaces ne peut pas faire tourner un lecteur d’écran.' }], { x: 0.6, y: 5.6, w: 12.1, h: 0.9, fontSize: 14.5 });
s.addNotes(`La part humaine, avec les technologies d'assistance. Ce sont les outils qu'utilisent les personnes en situation de handicap pour naviguer.
Le lecteur d'écran lit la page à voix haute ; c'est le test le plus révélateur : on entend tout de suite si une erreur est annoncée ou non.
La loupe et le zoom montrent ce qui se casse quand on agrandit. Le clavier seul révèle les pièges. La commande vocale montre les boutons qu'on ne peut pas nommer.
Proposition : une demi-heure par parcours critique, avec la grille du dépôt. Et ces essais se font sur un vrai poste, pas dans Codespaces.`);

// 18. Suites
s = pres.addSlide({ masterName: 'TITRE', sectionTitle: 'Suite' });
s.addText('Suites proposées', { placeholder: 'title' });
s.addText('Décision attendue : lancer la v0.2 du pilote', { placeholder: 'body' });
const nexts = [
  ['1', 'Pages piégées', 'Créer les pages jumelles avec les 15 défauts ciblés'],
  ['2', 'Tests dédiés', 'Ajouter les 4 tests Playwright : piège, reflow, focus, taille de cible'],
  ['3', 'Mesurer', 'Comparer détection attendue et observée, par niveau et par outil'],
  ['4', 'Revue experte', 'Faire relire les correspondances RGAA du catalogue, puis passer la grille manuelle'],
];
nexts.forEach(([n, h, d], i) => {
  const x = 0.8 + i * 3.0;
  badge(s, x, 5.0, 0.6, n, HEX.accent1, 16);
  T(s, h, { x: x + 0.75, y: 5.0, w: 2.1, h: 0.6, fontSize: 17, bold: true, color: C.background1, valign: 'middle' });
  T(s, d, { x, y: 5.7, w: 2.75, h: 1.3, fontSize: 13, color: C.background2 });
});
s.addNotes(`Pour conclure, la décision attendue est de lancer la version 0.2 du pilote.
Quatre étapes. Un : créer les pages piégées, jumelles des pages conformes, avec les quinze défauts. Deux : écrire les quatre tests Playwright dédiés à ce qu'axe ne voit pas mais qu'un script peut mesurer. Trois : mesurer l'écart entre la détection prévue et la détection réelle. Quatre : faire relire par un expert les correspondances RGAA du catalogue d'explications, puis faire passer la revue humaine sur ce qui reste.
À la fin, on saura précisément, niveau par niveau, ce que l'automatisation couvre et où il faut mettre l'effort manuel. C'est exactement l'information qui manque aujourd'hui pour dimensionner l'accessibilité sur un projet réel.`);

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('OK', OUT);
})();
