# Vérifications manuelles et technologies d'assistance

*English version: [manual-verification.md](manual-verification.md)*

Les tests automatisés (lint + axe) sont les **couches 1 et 2**. Ce document décrit la **couche 3** : ce qu'un humain doit vérifier, et avec quels outils.

## Qu'est-ce qu'une technologie d'assistance ?

C'est un logiciel ou un matériel qu'une personne en situation de handicap utilise pour accéder au numérique. Une page « techniquement valide » peut rester inutilisable avec ces outils.

| Technologie | Pour qui | Exemples | Ce qu'elle révèle |
|---|---|---|---|
| **Lecteur d'écran** (synthèse vocale) | personnes aveugles ou très malvoyantes | NVDA (Windows, gratuit), JAWS (Windows), VoiceOver (macOS, iOS), TalkBack (Android), Orca (Linux) | ordre de lecture, noms et rôles des éléments, annonces des changements (erreurs, chargements), cohérence des titres |
| **Plage braille** | personnes aveugles, sourdaveugles | afficheurs braille pilotés par le lecteur d'écran | mêmes informations, en texte tactile |
| **Loupe / agrandissement** | personnes malvoyantes | loupe Windows, zoom macOS, ZoomText | perte de contexte, contenus qui se chevauchent ou débordent à 200 % ou 400 % |
| **Navigation au clavier seul** | handicap moteur, utilisateurs avancés | Tab, Maj+Tab, Entrée, Espace, flèches | pièges au clavier, ordre de focus, focus invisible |
| **Commande vocale** | handicap moteur | Contrôle vocal (macOS, iOS), Accès vocal (Windows), Dragon | éléments impossibles à nommer à la voix (le nom visible doit correspondre au nom accessible) |
| **Contacteurs** | handicap moteur sévère | balayage par contacteur (Switch Control) | parcours trop longs, cibles trop petites |
| **Personnalisation de l'affichage** | troubles visuels ou cognitifs, dyslexie | contraste élevé Windows, polices et espacements forcés, mode lecture | contenus qui disparaissent ou deviennent illisibles |

## Avant de commencer : accès, version et environnement de test

Une évaluation manuelle n'est comparable à l'exécution automatisée que si les deux portent sur **le même build**, dans **des conditions connues**. Remplissez la fiche ci-dessous une fois par séance et joignez-la à vos constats.

### Accès au site (Codespaces, port public)

Le site n'est pas hébergé en permanence : il tourne dans un Codespace GitHub, ce qui le garde dynamique (vrai serveur, vrais appels d'API), exactement comme le voient les tests.

1. Le responsable du pilote démarre le Codespace et l'application (`npm run build && npm start`, ou `npm run pilot`).
2. Il rend le port 4173 public : panneau **Ports** → clic droit sur 4173 → **Port visibility → Public**, ou `gh codespace ports visibility 4173:public -c <nom-du-codespace>`.
3. L'évaluateur ouvre `https://<nom-du-codespace>-4173.app.github.dev/fr/` (ou `/en/`). Aucun compte GitHub n'est nécessaire pour consulter un port public.

Limites à connaître :
- Le Codespace **s'arrête après 30 minutes d'inactivité** (valeur par défaut ; le propriétaire peut la porter à 4 heures dans ses paramètres GitHub). L'adresse reste la même quand on redémarre le même Codespace ; après un redémarrage, le propriétaire relance l'application (`npm start`) et vérifie que le port 4173 est toujours public.
- Seul le propriétaire d'un Codespace peut le redémarrer. Si l'évaluateur doit le relancer seul, il faut lui donner accès au dépôt : il crée alors **son propre** Codespace, qui a **une autre adresse**.
- Un port public est visible par toute personne qui a l'adresse. C'est acceptable ici : toutes les données sont fictives. Une règle de l'organisation peut interdire les ports publics ; on partage alors le port en « Private to organisation ».

### Version du site

Le pied de chaque page affiche **« Version x.y.z · commit abcdef0 »** (aussi renvoyé par `/api/health`). Notez-le dans la fiche. Le rapport Allure affiche la même valeur dans **Environment → Version du site** : si les deux diffèrent, l'évaluation et l'exécution automatisée ne portent pas sur le même build.

### Fiche d'environnement de test (une par séance)

| Élément | Votre séance | Exécution automatisée (référence, voir Allure → Environment) | Pourquoi c'est important |
|---|---|---|---|
| Version du site et commit (pied de page) | | Même valeur | Même build des deux côtés |
| Navigateur, version exacte, canal | ex. Chrome 1xx.0.xxxx stable | Chromium fourni avec Playwright, version exacte dans Allure | Le moteur et sa version déterminent le rendu et l'exposition des rôles et des noms |
| Système d'exploitation et version | ex. Windows 11 24H2 | Linux (runner GitHub ou Codespace), valeur exacte dans Allure | API d'accessibilité, polices, couleurs forcées |
| Extensions du navigateur | Lister toutes celles qui sont actives | Aucune (profil vierge) | Bloqueurs de publicité, mode sombre, traducteurs ou outils d'audit injectent du code ou des styles |
| Zoom du navigateur | 100 % au départ | 100 % | Les critères 1.4.4 et 1.4.10 se mesurent à partir de 100 % |
| Taille de police par défaut et minimale | 16 px / pas de minimum | 16 px / pas de minimum | Une taille minimale masque les textes trop petits |
| Couleurs forcées, contraste élevé, mode sombre | Désactivé / activé (quel thème) | `forced-colors: none`, `prefers-color-scheme: light` | Change complètement le contraste perçu |
| Réduction des animations | Réglage du système | `prefers-reduced-motion: no-preference` | La page peut se comporter autrement |
| Langue du navigateur et du système | ex. fr-FR | en-GB pour `/en/`, fr-FR pour `/fr/` | Annonces, contrôles natifs (dates) |
| Écran, mise à l'échelle du système, taille de fenêtre | ex. 1920×1080, 125 %, fenêtre de 1280 px | 1280 × 900 px CSS, échelle 1 | Le reflow à 400 % suppose une fenêtre de 1280 px CSS |
| Technologie d'assistance, version, réglages | ex. NVDA 2026.x, mode navigation | Aucune | Le comportement change d'une version à l'autre |
| Date et heure, pages et états testés | | Parcours du rapport | Pour rejouer les mêmes états |

Utilisez un **profil de navigateur dédié et vierge** (aucune extension, ou seulement l'outil d'audit, désactivé pendant les vérifications de rendu). Sinon, une extension peut créer ou masquer un écart qu'on attribuerait à tort à l'outil.

### Quels navigateurs, dans quel ordre

L'exécution automatisée utilise Chromium, le moteur de Chrome et d'Edge. Les résultats des contrôles par règles (axe) diffèrent rarement d'un moteur à l'autre, sauf pour les règles de rendu comme le contraste des couleurs. Avec un lecteur d'écran, en revanche, le couple navigateur + lecteur d'écran change beaucoup le résultat.

1. **Passage 1, sans technologie d'assistance** : clavier, focus visible, zoom 200 % et 400 %, contrastes, couleurs forcées. Dans **Chrome ou Edge** (même moteur que l'exécution automatisée), profil vierge.
2. **Passage 2, lecteur d'écran, combinaison de référence du RGAA** : **NVDA + Firefox** sous Windows (gratuit).
3. **Passage 3, usage réel le plus courant** : NVDA + Chrome ou Edge, et JAWS + Chrome ou Edge si une licence est disponible.
4. Si du matériel Apple est disponible : VoiceOver + Safari (macOS), et VoiceOver + Safari sur iOS.

Pour chaque écart entre vos constats et le rapport automatisé, indiquez sa nature : **hors de ce qu'un outil peut vérifier**, **différence d'environnement**, ou **faux positif / faux négatif de l'outil**.

## Protocole minimal par parcours (environ 30 min par parcours)

Rejouer **les mêmes parcours** que les tests automatisés, dans **chaque langue du site** (`/en/…`, `/fr/…`, `/ar/…`).

### 1. Clavier seul (sans souris)
- [ ] Le premier Tab atteint « Aller au contenu principal ».
- [ ] Tous les éléments interactifs sont atteignables, dans un ordre logique.
- [ ] Le focus est **toujours visible**.
- [ ] Aucun piège au clavier (on peut toujours sortir d'un composant).
- [ ] Les onglets de « Mon espace » se pilotent aux flèches.

### 2. Lecteur d'écran (NVDA + Firefox ou Chrome, ou VoiceOver + Safari)
- [ ] Le titre de page est annoncé à chaque changement d'étape.
- [ ] La liste des titres (touche H, ou rotor VoiceOver) donne une structure compréhensible.
- [ ] Chaque champ annonce son étiquette, son caractère obligatoire et son aide de format.
- [ ] Après une soumission en erreur, le résumé est annoncé et chaque lien mène au bon champ.
- [ ] La confirmation et le numéro de suivi sont annoncés.
- [ ] **Pertinence** des alternatives textuelles et des intitulés de liens (l'automate ne la juge pas).

### 3. Zoom et affichage
- [ ] Zoom 200 % : aucun contenu perdu ni chevauchement.
- [ ] Largeur 320 px (zoom 400 %) : pas de défilement horizontal.
- [ ] Espacement du texte augmenté (WCAG 1.4.12) : rien ne se coupe.
- [ ] Mode contraste élevé : boutons et focus restent visibles.

### 4. Compréhension
- [ ] Messages d'erreur clairs, qui indiquent comment corriger.
- [ ] Vocabulaire simple, abréviations expliquées (zone AAA).
- [ ] Aucune limite de temps imposée.

### 5. Langues
- [ ] Le lecteur d'écran prend la bonne voix sur chaque page (`lang` de la page, WCAG 3.1.1).
- [ ] Dans le sélecteur de langue, chaque nom de langue est prononcé dans sa langue (`lang` du lien, WCAG 3.1.2).
- [ ] Changer de langue garde la même page, et le focus repart du haut de la page.
- [ ] Dates, nombres et pluriels se lisent naturellement dans chaque langue (« 1 résultat », « 4 erreurs à corriger »).
- [ ] Aucun texte ne reste dans l'autre langue (étiquettes, messages d'erreur, titres de page, alternatives).
- [ ] **Arabe (`/ar/…`)** : toute la page se lit de droite à gauche (en-tête, menus, libellés, tableaux) ; numéros de suivi, adresses e-mail et dates gardent leur ordre ; le lecteur d'écran prend une voix arabe (NVDA avec une voix arabe, ou VoiceOver).
- [ ] **Arabe, contraste** : vérifier le contraste des textes arabes avec un outil de mesure. axe-core 4.14 en ignore beaucoup (voir le README) ; le pilote compense, mais la vérification humaine reste la référence.

## Défaut piège présent dans le pilote

Sur `/fr/contact` (comme sur `/en/contact`), le champ e-mail n'a **qu'un placeholder**. axe et le lint ne signalent rien. Avec un lecteur d'écran, le champ est annoncé de façon variable selon le couple navigateur / lecteur, et l'indication disparaît dès la saisie. C'est un bon exercice pour montrer l'apport de la couche 3.

## Pour aller plus loin

- **Guidepup** (bibliothèque open source) pilote VoiceOver et NVDA depuis du code. À évaluer en étape 2 du pilote, sur des runners GitHub macOS ou Windows. Codespaces (conteneur Linux sans interface graphique) ne peut pas faire tourner ces lecteurs d'écran.
- Audit RGAA complet : grille officielle (106 critères), réalisé par un auditeur qualifié, avec un échantillon de pages représentatif et une déclaration d'accessibilité.
- Tests utilisateurs avec des personnes en situation de handicap : irremplaçables pour juger l'usage réel.
