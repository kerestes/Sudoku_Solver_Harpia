# T05 — Solveur d'unicité (4 résultats)

**Statut :** terminée

## Contexte du projet

« Sudoku Studio » (écran « Vérifier ») doit déterminer si un Sudoku possède une
solution unique. Cette tâche implémente une variante non récursive du Dancing
Links capable de poursuivre l'exploration après avoir trouvé une première
solution, afin de distinguer quatre résultats. Voir `tasks/README.md` pour
l'index et les décisions d'architecture.

Tâches précédentes : T01, T02, T03. Le solveur non récursif existe dans
`src/engine/solverIterative.ts` avec option `maxSolutions` (peut poursuivre la
recherche après la première solution), `hasConflicts` de T02.

## Objectif

Déterminer si un problème de Sudoku (grille complète ou partiellement remplie)
possède une solution unique, et distinguer quatre résultats :

1. **Grille invalide** — les valeurs initiales contiennent des contradictions.
2. **Aucune solution** — les valeurs initiales ne contiennent pas de contradiction
   immédiate, mais aucune solution complète n'existe.
3. **Solution unique** — une solution a été trouvée et l'absence d'une deuxième
   solution a été démontrée.
4. **Solutions multiples** — au moins deux solutions distinctes existent.

La recherche doit s'arrêter dès qu'une **deuxième** solution distincte est trouvée
(il n'est pas nécessaire de compter toutes les solutions).

## Exigences fonctionnelles

- Entrée : grille `number[]` (partielle ou complète), taille N ∈ {4, 9, 16, 25}.
- **Étape 1** — Valider les valeurs données avec `hasConflicts(grid, size)` :
  si conflit → résultat **invalide** (pas de recherche).
- **Étape 2** — Chercher la première solution avec le solveur DLX non récursif.
  - Aucune solution trouvée → résultat **aucune solution**.
- **Étape 3** — Poursuivre la recherche pour trouver une **seconde** solution
  distincte (`maxSolutions: 2`).
  - Deuxième solution trouvée → résultat **solutions multiples** (renvoyer les
    deux solutions et les cellules différentes entre elles).
  - Recherche épuisée sans deuxième solution → résultat **solution unique**
    (renvoyer la solution trouvée).
- **Annulation coopérative** : option `cancel`; si la recherche est interrompue,
  le résultat est `cancelled` (jamais interprété comme absence de solution ou
  d'unicité).

## Exigences techniques

- Fichier : `src/engine/uniqueness.ts`.
- Utiliser le solveur non récursif de T03 (`solveSudokuIterative`) avec
  `maxSolutions: 2`. **Ne pas** réimplémenter la boucle de recherche.
- Fichier `src/engine/uniqueness.ts` expose :

```ts
type UniquenessResult = 'invalid' | 'no-solution' | 'unique' | 'multiple' | 'cancelled';

interface UniquenessStats {
  timeMs: number;
  candidatesExplored: number;
  backtracks: number;
}

interface UniquenessOutcome {
  result: UniquenessResult;
  solutions: number[][] | null;   // [solution1] ou [solution1, solution2] ou null
  differences: number[] | null;   // indices (0..N²-1) des cellules différentes entre les 2 solutions (si multiple)
  stats: UniquenessStats;
}

function checkUniqueness(grid: number[], size: number, opts?: DLXOptions): UniquenessOutcome;
```

- `differences` : calculer les indices des cellules où les deux solutions
  diffèrent (utile pour l'écran « Vérifier » qui met en évidence les
  différences — T10).
- Le temps `timeMs` couvre toute la recherche (étapes 2 et 3).

## Tests exigés

`src/engine/uniqueness.test.ts`.

**Grilles de test :**

- **Invalide** (conflit immédiat) — 4×4 :
  ```
  1 1 3 4
  3 4 1 2
  2 3 4 1
  4 1 2 3
  ```
  (la ligne 0 contient deux 1 → conflit immédiat, détecté par `hasConflicts`.)
- **Aucune solution** (sans conflit immédiat) — 4×4 :
  ```
  1 2 3 0
  3 4 1 0
  4 1 2 0
  2 3 0 4
  ```
- **Solution unique** — 4×4 :
  ```
  1 2 3 4
  3 4 1 2
  2 3 0 1
  4 1 2 3
  ```
  ((2,2) forcé à 4 → unique.)
- **Solutions multiples** — 4×4 :
  ```
  1 2 3 4
  3 4 1 2
  0 0 0 0
  0 0 0 0
  ```
  (au moins 2 solutions ; vérifier que `differences` contient les cellules
  différentes et que les deux solutions sont valides et distinctes.)
- **Annulation** : grille 25×25, annuler → résultat `cancelled`.

**Tests à couvrir :**

- Chacun des 4 résultats + annulation.
- Pour « multiple » : les deux solutions sont valides (`isValidGrid`), distinctes,
  et `differences` correspond aux cellules où elles diffèrent.
- Pour « unique » : une seule solution renvoyée.
- Les statistiques sont renvoyées.

## Critères d'acceptation

- [ ] Les 4 résultats + annulation sont correctement détectés.
- [ ] Pour « multiple », les 2 solutions et les différences sont renvoyées.
- [ ] La recherche s'arrête dès la 2e solution (pas de comptage complet).
- [ ] Tous les tests passent ; le code est linté.
- [ ] Commit : `T05: solveur d'unicité (4 résultats)`.

## Notes pour les sessions suivantes

- Ce solveur est utilisé par l'écran « Vérifier » (T10) via un web worker (T07).
- Le générateur de grilles (T06) utilise ce solveur pour vérifier l'unicité lors
  de la suppression des indices.

## Résultat (T05)

**Implémentation** (`src/engine/uniqueness.ts`, testé dans
`src/engine/uniqueness.test.ts` — 9 tests) :

- `checkUniqueness(grid, size, opts?)` :
  1. `hasConflicts(grid, size)` → `'invalid'` (statistiques nulle, pas de
     recherche).
  2. `solveSudokuIterative(grid, size, { ...opts, maxSolutions: 2 })` — la
     recherche est toujours limitée à 2 solutions ; le temps mesuré couvre les
     étapes 2 et 3.
  3. Mapping du statut : `'cancelled'` → `cancelled` (solutions nulle, jamais
     interprété comme absence de solution ni d'unicité) ; `'no-solution'` →
     `no-solution` ; 1 solution → `unique` ; 2 solutions → `multiple` avec
     `differences` = indices (0..N²-1) des cellules où les deux solutions
     diffèrent.
- `maxSolutions` est forcé à 2 (ignorer la valeur passée via `opts`) : la
  sémantique de l'unicité exige toujours « s'arrêter à la 2e solution ».
- Note : une grille sans solution peut épuiser la recherche avec
  `candidatesExplored === 0` (cellule vide sans candidat possible) ; le
  résultat reste `'no-solution'`.
