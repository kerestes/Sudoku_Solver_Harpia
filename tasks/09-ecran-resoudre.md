# T09 — Écran « Résoudre »

**Statut :** terminée

## Contexte du projet

« Sudoku Studio » — écran n°2 : résoudre un Sudoku. L'utilisateur saisit une
grille (ou charge/importe), choisit l'algorithme Dancing Links à utiliser
(récursif, non récursif, parallèle non récursif), lance la résolution et compare
les performances. Les dimensions prises en charge : 4×4, 9×9, 16×16, 25×25.
Voir `tasks/README.md` pour l'index et les décisions d'architecture.

Tâches précédentes : T01, T02, T03, T04, T06, T07. Disponibles :
`solveSudokuRecursive`, `solveSudokuIterative`, `solveSudokuParallel` (T03, T04),
`parseGridString` (T02), `loadPuzzles` (T06), `SolverRunner` (T07),
`SudokuGrid` (T08).

## Objectif

Implémenter l'écran « Résoudre » : saisie/chargement/import d'une grille, choix
de l'algorithme, lancement de la résolution dans un web worker, affichage de la
solution et des performances, possibilité d'interrompre, et comparaison des trois
algorithmes.

## Exigences fonctionnelles

- **Saisie de la grille** (trois méthodes) :
  1. **Saisie manuelle** : champ de texte où l'utilisateur colle/saisit la grille
     (chaîne de chiffres, `0`/`.`/`-` = vide). Parsing via `parseGridString`.
  2. **Chargement d'une grille prédéfinie** : choisir la taille puis la grille
     (`loadPuzzles`).
  3. **Import depuis un fichier** : bouton « Importer » qui ouvre un fichier
     `.txt` contenant la grille.
- **Dimension** : 4×4, 9×9, 16×16, 25×25. La dimension peut être détectée
  automatiquement depuis le texte (longueur N²) ou choisie explicitement.
- **Choix de l'algorithme** : Dancing Links récursif, Dancing Links non
  récursif, Dancing Links parallèle non récursif.
- **Lancer la résolution** : bouton « Résoudre ». Exécute le moteur dans un web
  worker via `SolverRunner`.
- **Affichage du résultat** :
  - La solution (grille complète rendue via `SudokuGrid` en mode lecture seule).
  - Les statistiques : temps de résolution, nombre de possibilités explorées
    (`candidatesExplored`), nombre de retours en arrière (`backtracks`).
- **Interrompre** : bouton « Interrompre » qui appelle `runner.cancel()`.
  - Résultat affiché : « Recherche interrompue — aucun résultat concluant ».
  - **Ne jamais** afficher comme preuve d'absence de solution.
- **Comparaison** : possibilité de lancer les trois algorithmes sur la même
  grille et de comparer leurs performances dans un tableau (temps,
  possibilités explorées, retours en arrière) côte à côte.

## Exigences techniques

- Fichiers :
  - `src/screens/SolveScreen.tsx`
  - `src/components/GridInput.tsx` — champ de texte / import fichier / prédéfinie.
  - `src/components/AlgorithmSelector.tsx` — choix de l'algorithme.
  - `src/components/PerformanceTable.tsx` — tableau de comparaison.
  - `src/components/SolutionDisplay.tsx` (ou réutilisation de `SudokuGrid`).
- **Gestion du worker** : utiliser `SolverRunner` (T07). Créer un `SolverRunner`
  par exécution (ou réutiliser). Appeler `runner.cancel()` au clic sur
  « Interrompre ».
- **Comparaison** : stocker les résultats de chaque algorithme dans un état
  local et afficher un tableau avec une colonne par algorithme.
- **Gestion des états** : avant l'exécution (« prêt »), pendant (« en cours »),
  après (« terminé » / « interrompu » / « erreur »).
- **Affichage de la grille 25×25** : la grille 25×25 est large ; s'assurer qu'elle
  s'affiche correctement (scroll horizontale, font-size adapté).

## Exigences d'UX

- Feedback clair pendant l'exécution (indicateur de chargement / spinner).
- Les statistiques sont bien présentées (format du temps en ms ou s).
- La comparaison est lisible.

## Tests exigés

- `src/screens/SolveScreen.test.tsx` :
  - Saisie manuelle : une grille valide est parsée et affichée.
  - Chargement d'une grille prédéfinie fonctionne.
  - Import d'un fichier fonctionne.
  - Lancer la résolution avec chaque algorithme produit une solution (test avec
    un moteur mocké si nécessaire, car le worker est dans un navigateur).
  - Le bouton « Interrompre » appelle `cancel`.
  - Le tableau de comparaison est rempli après 3 exécutions.
- Note : les tests de la résolution réelle passent dans l'intégration (T11) car
  les workers nécessitent un navigateur.

## Critères d'acceptation

- [x] Les 3 méthodes de saisie fonctionnent.
- [x] Les 4 dimensions sont supportées.
- [x] Les 3 algorithmes sont sélectionnables et exécutables.
- [x] La solution et les statistiques (temps, possibilités, retours) sont
  affichées.
- [x] L'interrompre fonctionne et n'est pas interprété comme preuve d'absence.
- [x] La comparaison des 3 algorithmes fonctionne.
- [x] Les tests passent ; le code est linté.
- [x] Commit : `T09: écran « Résoudre »`.

## Notes pour les sessions suivantes

- Ce tableau de comparaison est un point clé de l'exigence « comparer les
  performances des trois algorithmes sur une même grille ».
- L'écran « Vérifier » (T10) réutilise `GridInput` et la gestion du worker.
- **Réutilisation pour T10** :
  - `GridInput` (`src/components/GridInput.tsx`) : contrôle `size: SudokuSize | null`,
    `onSizeChange`, `onApply(grid, size)` — les 3 méthodes de saisie sont
    déjà disponibles.
  - `SolverRunner` (`src/workers/runSolver.ts`) : `run(req)` (un worker par
    exécution), `cancel()`, `terminate()`. Le worker supporte l'algorithme
    `uniqueness` (`maxSolutions` ignoré, résultat `UniquenessStatus` :
    `invalid` / `no-solution` / `unique` / `multiple` / `cancelled`), retourné
    dans `SolverResponse { status, solutions, stats, differences }`.
  - `PerformanceTable` (`src/components/PerformanceTable.tsx`) et
    `SolutionDisplay` (`src/components/SolutionDisplay.tsx`) : réutilisables pour
    afficher la grille en lecture seule et les statistiques.
  - `detectSize(text)` a été ajouté à `src/engine/parse.ts` (retourne
    `SudokuSize | null`) pour la détection automatique de la dimension.
  - L'écran « Vérifier » doit distinguer les 4 résultats (invalide, aucune
    solution, solution unique, solutions multiples) et **ne jamais** interpréter
    un résultat `cancelled` comme preuve d'absence de solution ou d'unicité.
