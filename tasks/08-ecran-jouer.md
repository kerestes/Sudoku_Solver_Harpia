# T08 — Écran « Jouer »

**Statut :** non démarrée

## Contexte du projet

« Sudoku Studio » — écran n°1 : jouer au Sudoku. L'utilisateur sélectionne une
dimension (9×9 ou 16×16), choisit une difficulté, commence une nouvelle partie et
remplit les cases libres. Les valeurs initiales ne doivent pas être modifiables.
L'application détecte les erreurs et reconnaît une grille correctement complétée.
Voir `tasks/README.md` pour l'index et les décisions d'architecture.

Tâches précédentes : T01, T02, T06. Disponibles : `SudokuGrid` (composant à
créer ici), `parseGridString`, `isValidGrid`, `hasConflicts`, `candidatesAt`
(T02), `getPuzzlesByDifficulty` (T06).

## Objectif

Implémenter l'écran « Jouer » avec la sélection de dimension et de difficulté,
la saisie des cases libres, la détection d'erreurs et la détection de la
complétion.

## Exigences fonctionnelles

- **Sélection de dimension** : 9×9 (régions 3×3) ou 16×16 (régions 4×4).
- **Sélection de difficulté** : Facile / Moyen / Difficile / Expert (pour chaque
  dimension).
- **Nouvelle partie** : au clic sur « Nouvelle partie », charger une grille
  prédéfinie aléatoire de la dimension + difficulté choisies
  (`getPuzzlesByDifficulty`).
- **Saisie des cases libres** : l'utilisateur clique sur une case libre et saise
  une valeur (1–9 pour 9×9, 1–16 pour 16×16).
- **Valeurs initiales immutables** : les cases préremplies (indices) ne peuvent
  pas être modifiées.
- **Détection d'erreurs** : si une valeur saisie crée un conflit (ligne, colonne
  ou région), la case est surlignée en rouge. La détection est en temps réel.
- **Détection de complétion** : si toutes les cases sont remplies **sans conflit**,
  afficher un message de succès (« Résolu ! »).
- **Réinitialisation** : possibilité de réinitialiser la partie (recharger la
  grille d'origine).

## Exigences techniques

- Fichiers :
  - `src/screens/PlayScreen.tsx`
  - `src/components/SudokuGrid.tsx` — composant de grille réutilisable (rendu de
    la grille, gestion du clic, valeurs). Ce composant sera réutilisé par T09
    et T10.
  - `src/components/DifficultySelect.tsx` (optionnel, peut être inline).
- **Représentation de l'état** : la grille est un tableau plat `number[]`. Les
  indices sont stockés séparément (ou dérivés de la grille d'origine) pour
  savoir quelles cases sont immuables.
- **Saisie** :
  - Clic sur une case libre → sélection.
  - Clavier : taper la valeur (1–9), pour 16×16 utiliser 1–16 (ex. les touches
    1–9 pour 1–9 et A–G pour 10–16, ou un pad numérique). Retour/Backspace pour
    effacer.
  - Documenter le schéma de saisie retenu.
- **Détection d'erreurs** : utiliser `hasConflicts` ou `candidatesAt` pour
  déterminer si la valeur saisie en (r,c) est en conflit avec la ligne/colonne/
  région. Surligner en rouge les cases en conflit.
- **Complétion** : toutes les cases non nulles et `hasConflicts` false → succès.
- **Style** : grille propre, bordures de région, cases surlignées (sélection,
  erreur, indice).

## Exigences d'accessibilité / UX

- Les cases doivent être clicables et navigables (clavier).
- Feedback visuel clair : selection, erreur, indice.
- Les valeurs 10–16 (pour 16×16) doivent s'afficher correctement dans les
  cases (font size adaptée).

## Tests exigés

- `src/screens/PlayScreen.test.tsx` (tests React avec Vitest + jsdom) :
  - Au clic sur « Nouvelle partie », la grille est chargée.
  - Les indices ne sont pas modifiables.
  - Saisir une valeur en conflit → la case est marquée en erreur.
  - Remplir correctement la grille → le message de succès est affiché.
  - Reinitialiser redonne la grille d'origine.
- Tests unitaires du composant `SudokuGrid` si pertinent.

## Critères d'acceptation

- [ ] L'utilisateur peut choisir la dimension et la difficulté.
- [ ] « Nouvelle partie » charge une grille prédéfinie.
- [ ] Les cases libres sont remplissables ; les indices sont immuables.
- [ ] Les erreurs sont détectées et surlignées en temps réel.
- [ ] La complétion est détectée et annoncée.
- [ ] Les tests passent ; le code est linté.
- [ ] Commit : `T08: écran « Jouer »`.

## Notes pour les sessions suivantes

- Le composant `SudokuGrid` est réutilisé par « Résoudre » (T09) et « Vérifier »
  (T10) pour afficher les solutions (mode lecture seule).
- L'écran « Jouer » n'utilise pas les web workers (pas de calcul lourd).
