# T10 — Écran « Vérifier »

**Statut :** terminée

## Contexte du projet

« Sudoku Studio » — écran n°3 : vérifier la validité et l'unicité d'un Sudoku.
L'objectif n'est pas simplement de trouver une solution, mais de déterminer si le
problème possède une solution unique. Quatre résultats doivent être distingués :
grille invalide, aucune solution, solution unique, solutions multiples.
Les dimensions prises en charge : 4×4, 9×9, 16×16, 25×25.
Voir `tasks/README.md` pour l'index et les décisions d'architecture.

Tâches précédentes : T01, T02, T05, T06, T07. Disponibles :
`checkUniqueness` (T05), `parseGridString` (T02), `loadPuzzles` (T06),
`SolverRunner` (T07), `SudokuGrid` (T08), `GridInput` (T09).

## Objectif

Implémenter l'écran « Vérifier » : saisir/charger/importer une grille, lancer la
vérification d'unicité dans un web worker, afficher l'un des quatre résultats,
et — lorsque plusieurs solutions existent — afficher les deux solutions avec les
différences mises en évidence.

## Exigences fonctionnelles

- **Saisie de la grille** (trois méthodes, réutilisation de T09) :
  1. Saisie manuelle (texte).
  2. Chargement d'une grille prédéfinie.
  3. Import depuis un fichier.
- **Dimension** : 4×4, 9×9, 16×16, 25×25.
- **Lancer la vérification** : bouton « Vérifier ». Exécute `checkUniqueness`
  dans un web worker.
- **Affichage des quatre résultats** :
  - **Grille invalide** : les valeurs initiales contiennent des contradictions.
  - **Aucune solution** : aucune solution complète n'existe.
  - **Solution unique** : une solution a été trouvée et l'absence d'une deuxième
    a été démontrée.
  - **Solutions multiples** : au moins deux solutions distinctes existent.
- **Solutions multiples** : afficher les **deux solutions** côte à côte et
  **mettre en évidence les différences** entre elles (cases différentes).
- **Solution unique** : afficher la solution trouvée.
- **Temps** : afficher le temps nécessaire pour déterminer le résultat.
- **Interrompre** : bouton « Interrompre ». Résultat affiché : « Recherche
  interrompue — aucun résultat concluant ». **Ne jamais** interpréter comme preuve
  d'absence de solution ni d'unicité.

## Exigences techniques

- Fichiers :
  - `src/screens/VerifyScreen.tsx`
  - `src/components/UniquenessResult.tsx` — affichage des 4 résultats.
  - `src/components/SolutionDiffView.tsx` — affichage des 2 solutions avec les
    différences en évidence.
  - Réutiliser `GridInput` (T09) et `SudokuGrid` (T08).
- **Gestion du worker** : `SolverRunner` avec `algorithm: 'uniqueness'`.
- **Résultat** : utiliser `checkUniqueness` (T05) qui renvoie `result`,
  `solutions`, `differences`, `stats`.
  - `result === 'multiple'` → afficher `solutions[0]` et `solutions[1]`, surligner
    les indices dans `differences`.
  - `result === 'unique'` → afficher `solutions[0]`.
  - `result === 'invalid'` → message d'invalidité (optionnellement surligner les
    cellules en conflit).
  - `result === 'no-solution'` → message « aucune solution ».
  - `result === 'cancelled'` → message d'interruption.
- **Affichage de la grille 25×25** : scroll / font-size adaptés.

## Exigences d'UX

- Message clair et bien visuel pour chaque résultat (couleurs distinctes).
- Le temps est affiché de façon lisible.
- Les différences entre les deux solutions sont immédiatement visibles.

## Tests exigés

- `src/screens/VerifyScreen.test.tsx` :
  - Saisie d'une grille invalide → résultat « invalide ».
  - Saisie d'une grille sans solution → résultat « aucune solution ».
  - Saisie d'une grille à solution unique → résultat « unique » + solution affichée.
  - Saisie d'une grille à solutions multiples → résultat « multiples » + 2
    solutions affichées + différences en évidence.
  - Le bouton « Interrompre » appelle `cancel`.
- (Les cas réels de vérification passent dans l'intégration T11 car le worker
  nécessite un navigateur.)

## Critères d'acceptation

- [x] Les 3 méthodes de saisie fonctionnent.
- [x] Les 4 dimensions sont supportées.
- [x] Les 4 résultats sont correctement affichés.
- [x] Pour « solutions multiples », les 2 solutions et les différences sont
  affichées.
- [x] Le temps est affiché.
- [x] L'interrompre fonctionne et n'est pas interprété comme preuve.
- [x] Les tests passent ; le code est linté.
- [x] Commit : `T10: écran « Vérifier »`.

## Notes pour les sessions suivantes

- L'écran « Vérifier » est le dernier écran à implémenter. T11 (intégration)
  vérifie les 3 écrans ensemble.

- **Implémentation** : `VerifyScreen` réutilise `GridInput` (T09) et
  `SudokuGrid` (T08) et lance `SolverRunner.run({ algorithm: 'uniqueness',
  grid, size })` (moteur `checkUniqueness`, T05). Les résultats sont affichés
  via `UniquenessResult` (message + couleur + temps via `formatDuration`) et
  `SolutionDiffView` (2 grilles côte à côte, cases différentes surlignées en
  orange via la classe `sudoku-cell--diff`). Pour « invalide », les cellules
  en conflit sont surlignées en rouge sur la grille saisie.

- **Extensions rétrocompatibles** : `SudokuGrid` a reçu la prop optionnelle
  `highlights?: Set<number>` (classe `sudoku-cell--diff`) ; `SolutionDisplay`
  la prop optionnelle `conflicts?: Set<number>` (passée à `SudokuGrid`).

- **Test d'intégration T11** : les tests de l'écran utilisent un `FakeWorker`
  (mesure du pattern de `SolveScreen.test.tsx`). Vérifier dans un vrai
  navigateur :
  - grilles à solution unique : les grilles prédéfinies (`loadPuzzles`) ;
  - grille à solutions multiples : `1234341200000000` (4×4, 4 solutions ;
    les deux renvoyées : `1234341221434321` et `1234341223414123`,
    différences aux indices 9, 11, 13, 15) ;
  - grille sans solution : `1230341041202304` (4×4) ;
  - grille invalide : `1134341223414123` (4×4, conflit en ligne 0).
