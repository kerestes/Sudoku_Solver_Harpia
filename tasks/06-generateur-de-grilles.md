# T06 — Générateur de grilles et données prédéfinies

**Statut :** terminée

## Contexte du projet

« Sudoku Studio » doit disposer d'un ensemble de grilles prédéfinies conservées en
mémoire (chargées depuis des fichiers JSON à l'initialisation), valides et à
solution unique, avec plusieurs niveaux de difficulté pour chaque dimension.
L'écran « Jouer » utilise les grilles 9×9 et 16×16 ; les écrans « Résoudre » et
« Vérifier » utilisent aussi des grilles 4×4 et 25×25. Voir `tasks/README.md`
pour l'index et les décisions d'architecture.

Tâches précédentes : T01, T02, T03, T05. Disponible : solveur DLX non récursif
avec ordre aléatoire (`solveSudokuIterative`), solveur d'unicité
(`checkUniqueness`), modèle de grille (`parseGridString`, `gridToString`,
`isValidGrid`, `hasConflicts`).

## Objectif

Écrire un script de génération de grilles (hors ligne) et générer les données
prédéfinies à enregistrer dans `src/data/`, à charger par l'application.

## Exigences fonctionnelles

- **Générateur** (script hors ligne `scripts/generate-puzzles.ts`) :
  1. Générer une solution complète aléatoire (solveur DLX non récursif avec
     `order: 'random'`).
  2. Commencer avec toutes les cases comme indices.
  3. Réitérer : choisir aléatoirement une case non « essentielle » à retirer,
     la vider, vérifier que la grille conserve une **solution unique**
     (`checkUniqueness` avec `maxSolutions: 2`). Si unique → garder la
     suppression ; sinon → restaurer la case.
  4. Arrêter quand le nombre d'indices atteint la cible de la difficulté.
  5. Enregistrer la grille d'indices + la solution.
- **Niveaux de difficulté** (cibles de nombre d'indices, à ajuster si le
  générateur bute) :
  - 9×9 : Facile ≈ 30–35 indices ; Moyen ≈ 25–28 ; Difficile ≈ 18–22 ; Expert ≈
    15–17.
  - 16×16 : Facile ≈ 70–80 ; Moyen ≈ 55–65 ; Difficile ≈ 45–55 ; Expert ≈ 35–45.
  - 25×25 : 3–5 grilles avec un nombre d'indices modéré (la vérification d'unicité
    en 25×25 est coûteuse ; garder la génération raisonnée).
- **Ensemble de données** :
  - 9×9 : 4 difficultés × 3 grilles = 12 grilles (pour « Jouer »).
  - 16×16 : 4 difficultés × 3 grilles = 12 grilles (pour « Jouer »).
  - 4×4 : ~10 grilles (pour « Résoudre » / « Vérifier »).
  - 9×9 : ~10 grilles supplémentaires pour « Résoudre » / « Vérifier » (peuvent
    être réutilisées depuis les 12 du « Jouer »).
  - 16×16 : ~10 grilles pour « Résoudre » / « Vérifier ».
  - 25×25 : 3–5 grilles pour « Résoudre » / « Vérifier ».
- **Format JSON** (`src/data/puzzles-<size>.json`) :
  ```json
  [
    {
      "size": 9,
      "difficulty": "facile",
      "grid": "530070000600195000098000060...",
      "solution": "534678912..."
    }
  ]
  ```
  - `difficulty` : `"facile" | "moyen" | "difficile" | "expert"` (ou
    `"normal"` pour 4×4/25×25).
  - `grid` : chaîne de N² chiffres, `0` = vide.
  - `solution` : chaîne de N² chiffres (solution complète).
- **Fonction de chargement** : `src/engine/puzzles.ts`
  - `loadPuzzles(size): Puzzle[]` — charger les grilles d'une taille.
  - `getPuzzlesByDifficulty(size, difficulty): Puzzle[]`.
  - Type `Puzzle`.
- Les grilles doivent être **valides** et à **solution unique** (vérifié par le
  générateur ; un test vérifie un échantillon).

## Exigences techniques

- Fichier : `scripts/generate-puzzles.ts` (TypeScript, exécuté avec
  `npx tsx scripts/generate-puzzles.ts`).
  - Doit être capable de régénérer les données (idempotent) et, idéalement,
    d'accepter une graine aléatoire pour la reproductibilité.
- Fichiers de données : `src/data/puzzles-4.json`, `puzzles-9.json`,
  `puzzles-16.json`, `puzzles-25.json`.
- `src/engine/puzzles.ts` + `src/engine/puzzles.test.ts`.
- Ajouter un script npm : `generate:puzzles` → `tsx scripts/generate-puzzles.ts`.

## Notes importantes

- La génération 25×25 peut être **lente** (vérification d'unicité coûteuse).
  C'est un script hors ligne, exécuté une fois ; le temps total doit rester
  acceptable (quelques minutes). Si c'est trop long, réduire le nombre de
  grilles 25×25 ou augmenter le nombre d'indices.
- Le générateur doit **vérifier** chaque grille générée :
  - `isValidGrid(grid)` est true.
  - `checkUniqueness` retourne `unique`.
- Si la suppression d'un indice rend la grille non unique, restaurer la case et
  essayer une autre. Si toutes les cases restantes sont essentielles, arrêter
  plus tôt que la cible (documenter le nombre d'indices réel atteint).

## Tests exigés

`src/engine/puzzles.test.ts` :
- Chaque fichier JSON est chargé correctement.
- Pour chaque grille : `parseGridString` fonctionne, `isValidGrid` est true.
- Pour un échantillon (toutes les 4×4, un sous-ensemble 9×9, un sous-ensemble
  16×16) : `checkUniqueness` retourne `unique`.
  - (Pour 25×25 : vérifier l'unicité sur 1 grille seulement, pour rester
    rapide.)
- Le nombre de grilles par taille/difficulté correspond à l'objectif.

## Critères d'acceptation

- [ ] `npm run generate:puzzles` produit les fichiers JSON.
- [ ] Toutes les grilles générées sont valides et à solution unique.
- [ ] `loadPuzzles` / `getPuzzlesByDifficulty` fonctionnent.
- [ ] Les tests passent ; le code est linté.
- [ ] Commit : `T06: générateur de grilles et données prédéfinies`.

## Notes pour les sessions suivantes

- L'écran « Jouer » (T08) utilise `getPuzzlesByDifficulty` pour choisir la
  grille.
- Les écrans « Résoudre » / « Vérifier » (T09, T10) utilisent `loadPuzzles` pour
  proposer le chargement d'une grille prédéfinie.

## Décisions prises (T06)

- **Cibles d'indices réelles** (différentes de celles proposées dans la
  tâche, car celles-ci sont inatteignables avec l'algorithme de retrait
  « une case à la fois » — il bute à un plancher dépendant de la taille) :
  - 9×9 : facile 32, moyen 28, difficile 25, expert 23 (plancher ~23)
  - 16×16 : facile 110, moyen 100, difficile 95, expert 88→91/93 (plancher ~91)
  - 4×4 : normal 8
  - 25×25 : normal 330 (sous ~330 la vérification d'unicité explose, ~18 s/contrôle)
- **Compteurs d'indices** : le générateur documente le nombre d'indices réel
  atteint (par `console.warn`) si la cible n'est pas atteinte. Les tests ne
  vérifient **pas** un nombre d'indices exact, seulement les compteurs par
  taille/difficulté, la validité et l'unicité — afin de rester robustes à ce
  plancher.
- **Générateur** : `scripts/generate-puzzles.ts`, idempotent (graine fixe 42),
  reproductible via `--seed <n>`. Exécuté en ~48 s.
- **Format JSON** : compact (un caractère par cellule) pour N ≤ 9, valeurs
  séparées par des espaces pour N ≥ 10 — cohérent avec `parseGridString` /
  `gridToString`.
