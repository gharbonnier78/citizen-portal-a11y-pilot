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

## Protocole minimal par parcours (environ 30 min par parcours)

Rejouer **les mêmes parcours** que les tests automatisés, dans **chaque langue du site** (`/en/…`, `/fr/…`).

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

## Défaut piège présent dans le pilote

Sur `/fr/contact` (comme sur `/en/contact`), le champ e-mail n'a **qu'un placeholder**. axe et le lint ne signalent rien. Avec un lecteur d'écran, le champ est annoncé de façon variable selon le couple navigateur / lecteur, et l'indication disparaît dès la saisie. C'est un bon exercice pour montrer l'apport de la couche 3.

## Pour aller plus loin

- **Guidepup** (bibliothèque open source) pilote VoiceOver et NVDA depuis du code. À évaluer en étape 2 du pilote, sur des runners GitHub macOS ou Windows. Codespaces (conteneur Linux sans interface graphique) ne peut pas faire tourner ces lecteurs d'écran.
- Audit RGAA complet : grille officielle (106 critères), réalisé par un auditeur qualifié, avec un échantillon de pages représentatif et une déclaration d'accessibilité.
- Tests utilisateurs avec des personnes en situation de handicap : irremplaçables pour juger l'usage réel.
