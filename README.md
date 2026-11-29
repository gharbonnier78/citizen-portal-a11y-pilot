# Pilote — Tests d'accessibilité automatisés sur des parcours utilisateurs

Portail citoyen **fictif** (back-end entièrement mocké) qui sert de banc de démonstration pour :

- des **parcours utilisateurs automatisés** (Playwright), étape par étape, pas seulement la page d'accueil ;
- une **vérification WCAG à chaque étape** (axe-core), avec un niveau visé **par zone** : A, AA, AAA ;
- une **référence initiale** (baseline) : l'existant non conforme est toléré et tracé, **toute nouvelle violation bloque** ;
- des **exclusions justifiées** uniquement (règle + sélecteur + raison + responsable + ticket + date d'expiration) ;
- une **couche lint** (eslint-plugin-jsx-a11y) dès l'écriture du code ;
- un **rapport Allure** (et Playwright HTML), plus **Lighthouse CI** en complément.

> ⚠️ Un test automatisé **ne certifie pas** la conformité WCAG / RGAA. Il détecte une partie des défauts observables dans le code ou le DOM. Voir [Ce que l'outil ne voit pas](#ce-que-loutil-ne-voit-pas) et [docs/verification-manuelle.md](docs/verification-manuelle.md).

---

## Exécuter le pilote

### Dans GitHub Codespaces (recommandé)

1. **Code → Codespaces → Create codespace on main.** Le conteneur (`.devcontainer/`) installe Node 22, les dépendances et Chromium.
2. Dans le terminal :
   ```bash
   npm run pilot          # rejoue les 5 étapes de bout en bout
   npm run report:open    # sert le rapport Allure sur le port 8080 (ouvert automatiquement)
   ```
3. Pour voir l'application : `npm start`, puis ouvrir le port **4173** dans l'onglet *Ports*.

### En local (Node 22)

```bash
npm run pilot
```

### Dans GitHub Actions

Le workflow `.github/workflows/a11y.yml` s'exécute à chaque push et chaque PR. Il peut aussi être lancé à la main (*Actions → Accessibilité → Run workflow*), avec l'option **« Injecter une régression »** pour montrer un build rouge. Les rapports sont publiés en artefact `rapports-accessibilite`, et la synthèse de la référence apparaît dans le résumé du job.

### Les 5 étapes (identiques partout)

| # | Étape | Commande |
|---|---|---|
| 1 | Installer les dépendances (versions exactes, lockfile) | `npm ci` |
| 2 | Installer Chromium (version liée à `@playwright/test`) | `npx playwright install --with-deps chromium` |
| 3 | Construire l'application | `npm run build` |
| 4 | Démarrer l'application et le mock en arrière-plan | `node server/index.js &` + `wait-on` |
| 5 | Lint, parcours + axe, rapport Allure | `npm run lint && npx playwright test && npm run report:allure` |

### Reproductibilité

- **Versions figées** : dépendances en version exacte (`.npmrc save-exact`) + `package-lock.json`, Node 22 (`.nvmrc`, `engines`), Chromium lié à la version de Playwright, image de devcontainer et runner (`ubuntu-24.04`) explicites.
- **Données déterministes** : le back-end mocké (`server/fixtures/`) répond toujours la même chose (références de dossier fixes, aucune date « maintenant »).
- **Exécution déterministe** : un seul worker, ordre fixe, aucun retry, locale `fr-FR` et fuseau `Europe/Paris` imposés.
- **Vérifié** : régénérer la référence deux fois de suite produit des fichiers identiques.
- **Une seule exception, voulue** : l'expiration des exclusions dépend de la date du jour. Pour rejouer un run passé : `A11Y_TODAY=2027-01-15 npx playwright test`.

---

## Le portail et les niveaux visés « par conception »

| Zone | Pages | Niveau visé | Choix de conception |
|---|---|---|---|
| Informations officielles | `/actualites`, article | **A** | Dates en gris 5,3:1 : conforme AA, **non conforme AAA** (voulu) |
| Accueil, démarche, connexion | `/`, `/demarches/acte-naissance`, `/connexion` | **AA** | Étiquettes, résumé d'erreurs relié, `aria-invalid`, `aria-describedby`, focus géré, titres de page |
| Mon espace | `/mon-espace` | **AAA** | Contraste ≥ 7:1, cibles ≥ 44 px, liens explicites hors contexte, abréviations développées, onglets clavier |
| Contact (hérité) | `/contact` | AA (non atteint) | **Existant non conforme**, sous référence initiale |

Chaque page déclare son niveau (`data-a11y-level`). Le test vérifie que le niveau déclaré est bien celui testé (catégorie Allure « Incohérence niveau »).

Le test `06-ecart-niveaux` prouve que les niveaux sont réellement différenciés : la zone « A » passe en A et en AA, mais un scan AAA révèle `color-contrast-enhanced`.

> Référentiel français : pour un service public, la référence légale est le **RGAA 4.1**, aligné sur **WCAG 2.1 niveau AA**. Le niveau AAA n'est jamais exigé globalement. Il est ici visé sur une zone pour l'exercice.

## Les parcours

| Parcours | Étapes vérifiées (axe) |
|---|---|
| 1. Consulter les informations gouvernementales | accueil → résultats de recherche → liste → article |
| 2. Demander un acte de naissance | étape 1 vierge → **résumé d'erreurs** → étape 2 → vérification → confirmation |
| 3. Consulter mes informations | connexion → mon espace (démarches) → onglet documents **au clavier** |
| 4. Contacter un conseiller (hérité) | formulaire (référence initiale + exclusion justifiée) |
| 5. Clavier (automatisable) | lien d'évitement premier, ordre de tabulation, soumission au clavier, focus visible |
| 6. Diagnostic | écart de niveau A / AA / AAA |

Les états dynamiques (erreurs affichées, onglet changé, confirmation) sont scannés, pas seulement les pages au chargement.

## Référence initiale, effet cliquet et exclusions

- `a11y/baseline/<étape>.json` : violations connues **par étape**, avec leur empreinte (règle + sélecteur).
  - Une violation **nouvelle** → échec (`[A11Y-NEW]`).
  - Une violation connue → tolérée, mais **listée** dans le rapport.
  - Une violation **corrigée** → signalée « à retirer ». On relance `npm run a11y:baseline` et on commite : la dette baisse, elle ne remonte jamais.
- `a11y/exclusions.json` : **aucune exclusion de règle entière**. Chaque exclusion cible un élément précis, vérifié dans le DOM, avec une justification et une **date d'expiration**. Une exclusion expirée fait échouer la CI (`[A11Y-EXCLUSION]`).
- `npm run a11y:summary` : tableau de bord de la dette (repris dans le résumé GitHub Actions).

**Limite connue** : l'empreinte repose sur le sélecteur CSS calculé par axe. Une refonte du DOM peut faire apparaître une violation connue comme « nouvelle ». Dans ce cas, on la revoit et on régénère la référence en revue de code.

## Des défauts compréhensibles par toute l'équipe

Chaque nouveau défaut produit une **fiche en français**, identique dans le message d'échec du test, dans la synthèse Allure et (pour la dette connue) dans le résumé GitHub Actions :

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

- Les explications viennent de `a11y/catalogue-fr.json` (47 règles axe : problème, qui est gêné, correction, critères WCAG et RGAA). Une règle absente du catalogue reste signalée, avec le texte anglais d'axe et la mention « explication à rédiger ».
- **Les correspondances RGAA sont indicatives et doivent être relues par un expert accessibilité** avant tout usage contractuel.
- Le « Où » est calculé dans la page : nature de l'élément, texte réellement exposé aux lecteurs d'écran, libellé voisin, titre de section.
- Chaque nouveau défaut a sa **capture zoomée**, avec l'élément encadré en rouge (`a11y-<étape>-defaut-N-<règle>.png`).
- Les points « à vérifier par un humain » (résultats `incomplete` d'axe) sont expliqués avec le même catalogue.
- Des tests de garde-fou (`tests/unit/catalogue.spec.js`) vérifient que le catalogue correspond aux règles d'axe-core installées, que chaque entrée est complète et que chaque défaut connu est expliqué.

## Le rapport Allure

Pour chaque étape de parcours, le rapport fournit :
- une **synthèse** (Markdown) : règles réussies, **fiche détaillée de chaque nouveau défaut**, défauts tolérés, corrigés, exceptions, et points **« à vérifier par un humain »** ;
- une **capture zoomée** par nouveau défaut ;
- une **capture** de la page avec les éléments en échec encadrés ;
- le **JSON brut** d'axe : règle, impact, critère WCAG, sélecteur, HTML, lien vers la documentation de la règle.

Les tests sont classés par epic, feature et story, avec un tag `WCAG-A`, `WCAG-AA` ou `WCAG-AAA`. L'environnement est tracé : versions d'axe-core, de Playwright et de Node, OS et commit.

## Démonstrations prêtes à l'emploi

```bash
npm run demo:regression   # ajoute un bouton icône sans nom → le pipeline échoue (axe le voit, le lint non)
npm run demo:lint         # fichier JSX fautif → le lint le voit dès l'écriture, sans navigateur
npm run lhci              # Lighthouse CI : 1,0 sur les pages propres… ce qui ne prouve pas la conformité
```

## Ce que l'outil ne voit pas

Le pilote contient volontairement un défaut **non détecté** : sur `/contact`, le champ e-mail n'a qu'un *placeholder* et aucune étiquette. axe l'accepte comme nom accessible et le lint ne le voit pas. C'est pourtant un défaut WCAG 3.3.2 / RGAA 11.1. Il illustre ce que seule une vérification humaine trouve.

D'une manière générale, l'automatisation ne juge pas :
- la **pertinence** d'un texte alternatif, d'un intitulé de lien ou d'un message d'erreur ;
- la **logique** de navigation et la compréhension du contenu ;
- l'**expérience réelle** au clavier, avec un lecteur d'écran, en zoom 200 % ou en commande vocale ;
- les vidéos (sous-titres, audiodescription), les animations et les contenus complexes.

→ Compléter par une revue manuelle et des essais avec des technologies d'assistance : [docs/verification-manuelle.md](docs/verification-manuelle.md).

## Structure

```
server/                  back-end mocké (Express) + fixtures déterministes
src/                     portail React ; src/legacy/ = page héritée non conforme
tests/journeys/          parcours Playwright
tests/support/a11y.js    vérification par étape : niveau, axe, exclusions, référence, pièces jointes Allure
a11y/                    niveaux → tags axe, référence initiale, exclusions justifiées
scripts/pilot.sh         les 5 étapes de bout en bout
.devcontainer/           environnement Codespaces
.github/workflows/       CI : lint → parcours + axe → Allure ; Lighthouse en parallèle
lighthouserc.cjs         seuils Lighthouse par page (plancher pour la page héritée)
```
