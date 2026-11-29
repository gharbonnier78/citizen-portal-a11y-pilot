# Pilote — Tests d'accessibilité automatisés sur des parcours utilisateurs

*English version: [README.md](README.md) (langue de référence)*

Portail citoyen **fictif** et multilingue (back-end entièrement simulé), qui sert de banc de démonstration pour :

- des **parcours utilisateurs automatisés** (Playwright), étape par étape, pas seulement la page d'accueil ;
- une **vérification WCAG à chaque étape** (axe-core), avec un niveau visé **par zone** : A, AA, AAA ;
- une **référence initiale** : l'existant non conforme est toléré et tracé, **toute nouvelle violation bloque** ;
- des **exclusions justifiées** uniquement (règle + sélecteur + raison + responsable + ticket + date d'expiration) ;
- une **couche lint** (eslint-plugin-jsx-a11y + interdiction des textes en dur) dès l'écriture du code ;
- un **rapport Allure** (et Playwright HTML), plus **Lighthouse CI** en complément ;
- **tous les textes dans des tables de traduction** (anglais, français) : site, tests, rapports et présentation.

> ⚠️ Un test automatisé **ne certifie pas** la conformité WCAG / RGAA. Il détecte une partie des défauts observables dans le code ou le DOM. Voir [Ce que l'outil ne voit pas](#ce-que-loutil-ne-voit-pas) et [docs/manual-verification.fr.md](docs/manual-verification.fr.md).

---

## Exécuter le pilote

### Dans GitHub Codespaces (recommandé)

1. **Code → Codespaces → Create codespace on main.** Le conteneur (`.devcontainer/`) installe Node 22.23.5, les dépendances et Chromium.
2. Dans le terminal :
   ```bash
   npm run pilot                    # rejoue les 5 étapes de bout en bout (rapport en anglais)
   REPORT_LOCALE=fr npm run pilot   # idem, avec le rapport en français
   npm run report:open              # sert le rapport Allure sur le port 8080 (ouvert automatiquement)
   ```
3. Pour voir l'application : `npm start`, puis ouvrir le port **4173** dans l'onglet *Ports* (`/en/` ou `/fr/`).
4. Pour faire évaluer le site manuellement par une autre personne (par exemple l'équipe CX), rendre le port 4173 public et lui remettre la fiche de [docs/manual-verification.fr.md](docs/manual-verification.fr.md#avant-de-commencer--accès-version-et-environnement-de-test). Le pied de page affiche la version et le commit du build.

### En local (Node 22.18 ou plus, 22.23.5 recommandé)

```bash
npm run pilot
```

### Dans GitHub Actions

Le workflow `.github/workflows/a11y.yml` s'exécute à chaque push et chaque pull request. Il peut aussi être lancé à la main (*Actions → Accessibility → Run workflow*), avec deux options : **injecter une régression** (pour montrer un build rouge) et **langue des rapports** (en, fr). Les rapports sont publiés dans l'artefact `accessibility-reports-<langue>`, la synthèse de la référence apparaît dans le résumé du job, et les présentations EN et FR sont publiées dans l'artefact `presentation`.

### Les 5 étapes (identiques partout)

| # | Étape | Commande |
|---|---|---|
| 1 | Installer les dépendances (versions exactes, lockfile) | `npm ci` |
| 2 | Installer Chromium (version liée à `@playwright/test`) | `npx playwright install --with-deps chromium` |
| 3 | Construire l'application (pseudo-langue générée d'abord) | `npm run build` |
| 4 | Démarrer l'application et le mock en arrière-plan | `node server/index.js &` + `wait-on` |
| 5 | Lint, parcours + axe dans chaque langue, rapport Allure | `npm run lint && npx playwright test && npm run report:allure` |

### Reproductibilité

- **Versions figées** : dépendances en version exacte (`.npmrc save-exact`) + `package-lock.json`, Node 22.23.5 (`.nvmrc`, feature du devcontainer ; `engines` exige ≥ 22.18, le minimum d'Allure 3), Chromium lié à la version de Playwright, image de devcontainer et runner (`ubuntu-24.04`) explicites.
- **Données déterministes** : le back-end simulé (`server/fixtures/<langue>/`) répond toujours la même chose (références de dossier fixes, aucune date « maintenant »).
- **Exécution déterministe** : un seul worker, ordre fixe, aucun retry, locale et fuseau imposés par projet.
- **Vérifié** : régénérer la référence deux fois de suite produit des fichiers identiques.
- **Une seule exception, voulue** : l'expiration des exclusions dépend de la date du jour. Pour rejouer un run passé : `A11Y_TODAY=2027-01-15 npx playwright test`.

---

## Langues

**L'anglais est la langue de référence.** Toute autre langue doit avoir exactement les mêmes clés, les mêmes arguments ICU et des formes de pluriel complètes ; la CI le vérifie.

```
i18n/
  locales.json          langues prises en charge (nom, sens d'écriture, balise Intl, statut) + pseudo-langues
  site/<langue>.json    textes du portail (ICU MessageFormat)
  report/<langue>.json  titres de tests, étapes, synthèses, messages d'échec, résumé GitHub
  rules/<langue>.json   explications en clair de 47 règles axe (problème, qui est gêné, correction, WCAG, RGAA)
  deck/<langue>.json    slides et notes d'orateur de la présentation
  lib/                  chargeur strict (une clé manquante lève une erreur) et pseudo-localisation
```

| Couche | Comment la langue est choisie |
|---|---|
| Site | Préfixe d'URL : `/en/…`, `/fr/…`, `/ar/…` (arabe, de droite à gauche). Le serveur fixe `<html lang dir>`, le titre et la description avant tout script. Un sélecteur de langue accessible est dans l'en-tête (chaque langue écrite dans sa propre langue, avec son propre `lang`). |
| Back-end simulé | `?lang=` sur chaque appel ; données dans `server/fixtures/<langue>/`. |
| Tests | Un projet Playwright par langue du site (`site-en`, `site-fr`, `site-ar`) ; les parcours trouvent les éléments par leur libellé **traduit**. Les langues de droite à gauche ont aussi `rtl-<langue>` : sens servi avant tout script, mise en page inversée, absence de défilement horizontal, flèches dans les onglets, valeurs isolées. `SITE_LOCALES=fr` restreint l'exécution. |
| Rapports | `REPORT_LOCALE` (`en` par défaut), **indépendante de la langue du site** : on peut tester le site français avec un rapport en anglais. L'interface Allure suit `REPORT_LOCALE`. Le diagnostic brut d'axe reste en anglais et est signalé comme tel. |
| Références initiales | Une par langue du site : `a11y/baseline/<langue>/<étape>.json`. Elles ne contiennent que des faits indépendants de la langue. |
| Présentation | `npm run deck` produit `presentation/accessibility-pilot-wcag_<version>_en.pptx` et `presentation/pilote-accessibilite-wcag_<version>_fr.pptx` et `…_ar.pptx` avec le même générateur (le deck arabe est inversé : positions, colonnes des tableaux, graphiques) ; captures par langue avec `npm run deck:images`. |

Contrôles qualité :
- **Lint** : `formatjs/no-literal-string-in-jsx` interdit tout texte écrit directement dans le JSX.
- **Pseudo-langue `en-XA`** : chaque texte est accentué, allongé d'environ 30 % et encadré par ⟦ ⟧ ; le projet `pseudo-en-XA` échoue si un texte visible n'est pas traduit (en dur) ou si une page défile horizontalement.
- **Tests unitaires** (`tests/unit/catalogue.spec.js`) : parité des clés, mêmes arguments ICU, catégories de pluriel CLDR, mêmes longueurs de listes, explications de règles dans toutes les langues, chaque défaut connu expliqué.

Ajouter une langue : la déclarer dans `i18n/locales.json`, créer les tables `site`, `report`, `rules`, `deck` et le dossier `server/fixtures/<langue>/`, puis lancer `npm run a11y:baseline`. Les tests unitaires listent tout ce qui manque. **L'arabe** (phase 2) est en place en **version de travail** : conventions marocaines (`ar-MA`), six formes de pluriel, valeurs isolées par des marques Unicode, mise en page inversée grâce aux propriétés CSS logiques. Il attend une relecture native : voir [i18n/review/ar.md](i18n/review/ar.md) et la grille de relecture produite par `npm run i18n:review ar`.

Non-régression des autres langues : `npm run compare:fr-reference` (le français face à la version d'avant l'internationalisation) et `npm run compare:pre-arabic` (l'anglais et le français face à la version juste avant l'arabe). Les deux échouent à tout écart inattendu.

---

## Le portail et ses niveaux visés « par conception »

| Zone | Pages | Niveau visé | Choix de conception |
|---|---|---|---|
| Informations officielles | `/<langue>/news`, article | **A** | Dates en gris 5,3:1 : conforme AA, **non conforme AAA** (voulu) |
| Accueil, démarche, connexion | `/<langue>/`, `/<langue>/services/birth-certificate`, `/<langue>/sign-in` | **AA** | Étiquettes, résumé d'erreurs relié, `aria-invalid`, `aria-describedby`, focus géré, titres de page |
| Mon espace | `/<langue>/my-account` | **AAA** | Contraste ≥ 7:1, cibles ≥ 44 px, liens explicites hors contexte, abréviations développées, onglets clavier |
| Contact (hérité) | `/<langue>/contact` | AA (non atteint) | **Existant non conforme**, sous référence initiale |

Chaque page déclare son niveau (`data-a11y-level`). Le test vérifie que le niveau déclaré est bien celui testé (catégorie Allure « Incohérence niveau déclaré / niveau testé »).

Le test `06-level-gap` prouve que les niveaux sont réellement différenciés : la zone « A » passe en A et en AA, mais un scan AAA révèle `color-contrast-enhanced`.

> Référentiel français : pour un service public, la référence légale est le **RGAA 4.1**, aligné sur **WCAG 2.1 niveau AA**. Le niveau AAA n'est jamais exigé globalement ; il est ici visé sur une zone pour l'exercice.

## Les parcours

| Parcours | Étapes vérifiées (axe) |
|---|---|
| 1. Consulter les informations gouvernementales | accueil → résultats de recherche → liste → article |
| 2. Demander un acte de naissance | étape 1 vierge → **résumé d'erreurs** → étape 2 → vérification → confirmation |
| 3. Consulter mes informations | connexion → mon espace (démarches) → onglet documents **au clavier** |
| 4. Contacter un conseiller (hérité) | formulaire (référence initiale + exclusion justifiée) |
| 5. Clavier (automatisable) | lien d'évitement premier, ordre de tabulation, soumission au clavier, focus visible |
| 6. Diagnostic | écart de niveau A / AA / AAA |

Les états dynamiques (erreurs affichées, onglet changé, confirmation) sont scannés, pas seulement les pages au chargement. Chaque parcours tourne dans chaque langue du site.

## Référence initiale, effet cliquet et exclusions

- `a11y/baseline/<langue>/<étape>.json` : violations connues **par étape et par langue**, avec leur empreinte (règle + sélecteur).
  - Une violation **nouvelle** → échec (`[A11Y-NEW]`).
  - Une violation connue → tolérée, mais **listée** dans le rapport.
  - Une violation **corrigée** → signalée « à retirer » : on relance `npm run a11y:baseline` et on commite. La dette baisse, elle ne remonte jamais.
- `a11y/exclusions.json` : **aucune exclusion de règle entière**. Chaque exclusion cible un élément précis, vérifié dans le DOM, avec une raison (dans chaque langue), un responsable et une **date d'expiration**. Une exclusion expirée fait échouer la CI (`[A11Y-EXCLUSION]`).
- `npm run a11y:summary` : tableau de bord de la dette par langue (repris dans le résumé GitHub Actions).

**Limite connue** : l'empreinte repose sur le sélecteur CSS calculé par axe. Une refonte du DOM peut faire apparaître une violation connue comme « nouvelle » ; on la revoit alors, et on régénère la référence, en revue de code.

## Des défauts compréhensibles par toute l'équipe

Chaque nouveau défaut produit une **fiche en clair** dans la langue du rapport, identique dans le message d'échec du test et dans la synthèse Allure :

```
1. BOUTON SANS NOM
   Problème     : Un bouton n'a aucun texte lisible par les technologies d'assistance (souvent : une icône seule).
   Où           : bouton sans texte lisible (affiche seulement « ⚙ »), juste après « Rechercher », section « Bienvenue sur le portail citoyen »
   Élément      : <button type="button" class="secondary"><span aria-hidden="true">⚙</span></button>
   Qui est gêné : Utilisateurs de lecteur d'écran : ils entendent « bouton » sans savoir à quoi il sert. …
   Gravité      : Bloquant — certaines personnes ne peuvent pas utiliser cet élément
   Correction   : Ajouter un texte visible dans le bouton, ou à défaut aria-label="…" décrivant l'action.
   Référentiels : WCAG 4.1.2 Nom, rôle et valeur (A) · RGAA 7.1, 11.9
   Règle axe    : button-name — lien vers la documentation
```

- Les explications viennent de `i18n/rules/<langue>.json` (47 règles axe). Une règle absente du catalogue reste signalée, avec le texte anglais d'axe et la mention « explication à rédiger ».
- **Les correspondances RGAA sont indicatives et doivent être relues par un expert accessibilité** avant tout usage contractuel.
- Le « Où » est calculé dans la page : nature de l'élément, texte réellement exposé aux lecteurs d'écran, libellé voisin, titre de section.
- Chaque nouveau défaut a sa **capture zoomée**, avec l'élément encadré en rouge (`a11y-<étape>-defect-N-<règle>.png`).
- Les points « à vérifier par un humain » (résultats `incomplete` d'axe) sont expliqués avec le même catalogue.

## Le rapport Allure

Pour chaque étape de parcours, le rapport fournit :
- une **synthèse** (Markdown) : règles réussies, **fiche détaillée de chaque nouveau défaut**, défauts tolérés, corrigés, exceptions, et points **« à vérifier par un humain »** ;
- une **capture zoomée** par nouveau défaut ;
- une **capture annotée** de la page, avec les éléments en échec encadrés ;
- le **JSON brut** d'axe : règle, impact, critère WCAG, sélecteur, HTML, lien vers la documentation de la règle.

Les tests sont classés par epic, feature et story, avec un tag `WCAG-A`, `WCAG-AA` ou `WCAG-AAA` et un paramètre « Langue du site ». L'environnement est tracé : langues du site et du rapport, versions d'axe-core, de Playwright et de Node, OS et commit.

## Démonstrations prêtes à l'emploi

```bash
npm run demo:regression   # ajoute un bouton icône sans nom → le pipeline échoue (axe le voit, le lint non)
npm run demo:lint         # fichier JSX fautif → le lint le voit dès l'écriture, sans navigateur
npm run lhci              # Lighthouse CI : 1,0 sur les pages propres… ce qui ne prouve pas la conformité
npm run deck              # régénère les présentations EN et FR à partir des tables de traduction
npm run compare:fr-reference  # compare la version française à la référence d'avant l'i18n (0 écart inattendu)
```

## Ce que l'outil ne voit pas

Le pilote contient volontairement un défaut **non détecté** : sur `/<langue>/contact`, le champ e-mail n'a qu'un *placeholder* et aucune étiquette. axe accepte le placeholder comme nom accessible et le lint ne le voit pas. C'est pourtant un défaut WCAG 3.3.2 / RGAA 11.1, qui illustre ce que seule une vérification humaine trouve.

D'une manière générale, l'automatisation ne juge pas :
- la **pertinence** d'un texte alternatif, d'un intitulé de lien ou d'un message d'erreur ;
- la **logique** de navigation et la compréhension du contenu ;
- l'**expérience réelle** au clavier, avec un lecteur d'écran, en zoom 200 % ou en commande vocale ;
- les vidéos (sous-titres, audiodescription), les animations et les contenus complexes.

**Limite de l'outil découverte avec l'arabe.** axe-core 4.14 ignore le contraste de nombreux textes arabes : son heuristique de détection des polices d'icônes (« ligatures d'icônes ») compare une lettre dessinée seule avec le mot entier, et les lettres arabes liées lui paraissent être une icône. Les règles de contraste classent alors le texte *non applicable*, et un vrai défaut passe inaperçu. Le pilote ajoute un complément pour les écritures liées (`tests/support/cursive-contrast.js`) : il calcule le contraste des textes ignorés par axe, avec les fonctions de couleur et les seuils d'axe lui-même, et ses constats passent par la même référence et les mêmes rapports, marqués `pilotComplement`. Le test de diagnostic `rtl-ar › axe-core ignore le contraste du texte arabe` échouera le jour où axe-core évaluera lui-même ce texte.

→ Compléter par une revue manuelle et des essais avec des technologies d'assistance : [docs/manual-verification.fr.md](docs/manual-verification.fr.md).

## Structure

```
i18n/                    tables de traduction (site, report, rules, deck) + chargeur strict et pseudo-localisation
server/                  back-end simulé (Express) + données déterministes par langue
src/                     portail React (react-intl) ; src/legacy/ = page héritée non conforme
tests/journeys/          parcours Playwright (exécutés dans chaque langue du site)
tests/pseudo/            contrôle des textes en dur sur la pseudo-langue
tests/unit/              garde-fous des tables de traduction et des explications de règles
tests/support/           vérification par étape : niveau, axe, exclusions, référence, fiches, pièces jointes Allure
a11y/                    niveaux → tags axe, références initiales par langue, exclusions justifiées
presentation/            générateur de présentation (build-deck.mjs) et captures par langue
scripts/                 pilot.sh (les 5 étapes), snapshot-site.mjs, capture-deck-images.mjs, a11y-summary.js
.devcontainer/           environnement Codespaces
.github/workflows/       CI : lint → parcours + axe → Allure ; Lighthouse et présentations en parallèle
lighthouserc.cjs         seuils Lighthouse par page (plancher pour la page héritée), toutes les langues
```
