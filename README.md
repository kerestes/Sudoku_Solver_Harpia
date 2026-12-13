# Sudoku Studio

Application web de Sudoku avec trois écrans :

- **Jouer** — Sudoku 9×9 et 16×16 avec grilles prédéfinies valides (solution
  unique) et niveaux de difficulté.
- **Résoudre** — Sudoku 4×4, 9×9, 16×16, 25×25 avec trois algorithmes Dancing
  Links et comparaison de performances.
- **Vérifier** — validité et unicité, quatre résultats possibles (invalide,
  aucune solution, solution unique, solutions multiples).

Les moteurs algorithmiques sont génériques pour toutes les tailles, s'exécutent
dans des web workers pour ne pas bloquer l'interface, et sont interrompables.
Une recherche interrompue n'est jamais interprétée comme absence de solution ni
comme preuve d'unicité.

## Commandes

| Commande                   | Description                                                                                                                 |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `npm install`              | Installe les dépendances                                                                                                    |
| `npm run dev`              | Serveur de développement (Vite)                                                                                             |
| `npm run build`            | Build de production (type-check + Vite)                                                                                     |
| `npm run preview`          | Prévisualise le build de production                                                                                         |
| `npm test`                 | Exécute les tests (Vitest)                                                                                                  |
| `npm run test:watch`       | Exécute les tests en mode watch                                                                                             |
| `npm run lint`             | Analyse statique (ESLint)                                                                                                   |
| `npm run format`           | Formate le code (Prettier)                                                                                                  |
| `npm run format:check`     | Vérifie le formatage (Prettier)                                                                                             |
| `npm run generate:puzzles` | Régénère les grilles prédéfinies (`scripts/generate-puzzles.ts`, graine par défaut 42 ; `--seed <n>` pour un jeu différent) |

## Les algorithmes

Toutes les résolutions s'appuient sur l'algorithme X de Donald Knuth appliqué à
la formulation « exact cover » du Sudoku (matrice DLX de 4N² colonnes :
cellule, ligne×valeur, colonne×valeur, région×valeur). Trois variants
d'implémentation coexistent et produisent les mêmes solutions :

- **Dancing Links récursif** (`solverRecursive.ts`) — recherche récursive
  synchrone avec heuristique minimum remaining values (MRV).
- **Dancing Links non récursif** (`solverIterative.ts`) — recherche itérative
  avec pile explicite de décisions, pilotable pas à pas ; elle permet de
  poursuivre la recherche après la première solution (`maxSolutions`), ce qui
  est indispensable pour le solveur d'unicité.
- **Dancing Links parallèle non récursif** (`solverParallel.ts`) — deux
  recherches indépendantes (ordre des candidats direct et inverse)
  interleave'ées de façon coopérative, pas à pas ; la première à trouver une
  solution gagne et l'autre est interrompue et libérée.

Le **solveur d'unicité** (`uniqueness.ts`) distingue quatre résultats :
`invalid` (conflit dans les valeurs données), `no-solution`, `unique` (une
seule solution démontrée) et `multiple` (deux solutions trouvées et
différencées). Il limite la recherche à 2 solutions.

L'ordre des candidats est paramétrable (`'forward'` / `'reverse'` /
`'random'`). Les statistiques par exécution sont : `timeMs`,
`candidatesExplored` (nombre de candidats choisis/couverts) et `backtracks`
(nombre de retours en arrière).

## Exécution dans un web worker

Chaque recherche s'exécute dans un web worker dédié (`src/workers/solveWorker.ts`)
via la façade `SolverRunner` (`src/workers/runSolver.ts`) : un nouveau worker
par exécution, terminé à la fin (`terminate()`), ce qui garantit un état propre
pour les exécutions successives. Les algorithmes pilotables par étapes
(itératif, parallèle, unicité) sont exécutés pas à pas en rendant la main à la
boucle d'événements (~10 ms), ce qui permet de traiter le message d'annulation
pendant la recherche et de garder l'interface réactive. L'algorithme récursif
est synchrone : son annulation force la terminaison du worker.

## Structure

```
src/
  main.tsx          # point d'entrée de l'application React
  App.tsx           # navigation entre les trois écrans
  styles/           # feuilles de style (CSS pur, variables CSS)
  screens/          # écrans : PlayScreen, SolveScreen, VerifyScreen
  components/       # composants UI réutilisables
  engine/           # moteurs algorithmiques (TypeScript pur, sans DOM)
  workers/          # web workers
  data/             # grilles prédéfinies (JSON)
scripts/            # scripts hors ligne (générateur de grilles)
tasks/              # plan de développement
```

### Fichiers principaux

- `src/engine/dlx.ts` — structure de données Dancing Links (cover/uncover,
  heuristique MRV, ordre des candidats).
- `src/engine/sudoku.ts` — modèle de grille, validation, conflits,
  candidats possibles.
- `src/engine/solverRecursive.ts`, `solverIterative.ts`, `solverParallel.ts`
  — les trois variantes Dancing Links.
- `src/engine/uniqueness.ts` — solveur d'unicité (4 résultats).
- `src/engine/puzzles.ts` — chargement des grilles prédéfinies.
- `src/engine/parse.ts` — parsing / sérialisation des grilles en texte.
- `src/workers/solveWorker.ts` — entrée du web worker (exécution des
  algorithmes, annulation coopérative).
- `src/workers/runSolver.ts` — façade main thread (`SolverRunner`).
- `src/workers/protocol.ts` — types partagés main ↔ worker.
- `src/screens/*` — les trois écrans.
- `src/components/*` — `GridInput`, `SudokuGrid`, `SolutionDisplay`,
  `SolutionDiffView`, `PerformanceTable`, `UniquenessResult`,
  `AlgorithmSelector`, `DifficultySelect`.

## Conventions de développement

- **Langages** : TypeScript (strict) + React 19, Vite pour le build et le
  développement. Les identifiants de code sont en anglais ; les fichiers de
  tâche et la documentation sont en français.
- **Moteurs** : `src/engine/` est du TypeScript pur — pas de dépendance
  React ni DOM, pour rester testable sous Node et utilisable dans des web
  workers. Les composants React ne contiennent aucune logique métier.
- **Tests** : tests unitaires dans `src/**/*.test.ts(x)`, exécutés via
  `npm test` (Vitest, environnement jsdom pour les composants).
- **Lint / format** : ESLint (`npm run lint`) + Prettier
  (`npm run format` / `npm run format:check`) ; le code doit passer les deux
  avant un commit.
- **Commits** : un commit par tâche, avec le nom de la tâche comme préfixe
  (`T0X: <titre>`), conformément au plan dans `tasks/`.
- **Style** : CSS pur avec variables CSS dans `src/styles/main.css`, pas de
  framework CSS.

## Plan de développement

Voir [tasks/README.md](tasks/README.md) pour l'index complet des tâches,
l'ordre de réalisation et les décisions d'architecture.
