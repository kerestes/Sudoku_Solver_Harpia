# T10 — Écran « Vérifier »

**Statut :** non démarrée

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

- [ ] Les 3 méthodes de saisie fonctionnent.
- [ ] Les 4 dimensions sont supportées.
- [ ] Les 4 résultats sont correctement affichés.
- [ ] Pour « solutions multiples », les 2 solutions et les différences sont
  affichées.
- [ ] Le temps est affiché.
- [ ] L'interrompre fonctionne et n'est pas interprété comme preuve.
- [ ] Les tests passent ; le code est linté.
- [ ] Commit : `T10: écran « Vérifier »`.

## Notes pour les sessions suivantes

- L'écran « Vérifier » est le dernier écran à implémenter. T11 (intégration)
  vérifie les 3 écrans ensemble.
