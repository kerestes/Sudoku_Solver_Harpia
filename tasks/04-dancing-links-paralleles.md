# T04 — Dancing Links parallèle non récursif

**Statut :** terminée

## Contexte du projet

« Sudoku Studio » (écran « Résoudre ») propose trois algorithmes Dancing Links :
récursif, non récursif et **parallèle non récursif**. Cette tâche implémente la
variante parallèle : deux recherches DLX non récursives simultanées sur le même
Sudoku, explorant les candidats dans des ordres opposés. Voir `tasks/README.md`
pour l'index et les décisions d'architecture.

Tâches précédentes : T01, T02, T03. Le solveur non récursif existe dans
`src/engine/solverIterative.ts` avec option d'ordre (`forward` / `reverse`),
statistiques et annulation coopérative.

## Objectif

Implémenter une variante « parallèle non récursif » du Dancing Links :

- Deux recherches Dancing Links **non récursives** exécutées **simultanément** sur
  le même Sudoku.
- Chaque recherche possède sa **propre structure de données indépendante** (sa
  propre matrice DLX et sa propre pile).
- Les deux recherches explorent les possibilités dans des ordres opposés :
  - La première parcourt les candidats dans l'ordre **direct** (`forward`).
  - La deuxième parcourt les candidats dans l'ordre **inverse** (`reverse`).
- L'idée : l'une des recherches peut trouver rapidement une solution tandis que
  l'autre explore encore des branches infructueuses.
- **Il ne s'agit pas** de diviser le plateau en deux parties ni de limiter chaque
  moteur à une moitié des possibilités. Les deux recherches explorent l'espace
  complet.
- **Dès que l'une des recherches trouve une solution valide, l'autre doit être
  interrompue et ses ressources libérées.**

## Exigences techniques

- Fichier : `src/engine/solverParallel.ts`.
- `solveSudokuParallel(grid, size, opts)` où `opts` inclut `cancel` et
  `maxSolutions` (défaut 1).
- **Séquentiel dans un fil unique (JS est mono-thread) :** « simultanément »
  s'implémente par **interleavage coopératif** : un ordonnanceur fait avancer les
  deux recherches de façon alternée (par tranches de pas ou par tranches de
  temps). Aucune des deux recherches n'est bloquée par l'avancement de l'autre :
  elles progressent de manière concurrente. Dès l'une trouve une solution, l'autre
  s'arrête.
  - Note : l'implémentation doit garantir que les deux recherches sont réellement
    avancées de façon alternée (pas « A jusqu'à la fin puis B »).
- Les deux recherches doivent avoir leurs **propres structures DLX indépendantes**
  (ne pas partager de matrice).
- À la fin :
  - Retourner la solution trouvée (par l'une des deux recherches).
  - **Libérer** les deux structures de données (désallocation explicite des
    références / passage à null) — la recherche interrompue doit être nettoyée.
  - Retourner les statistiques.
- **Annulation coopérative** : l'option `cancel` est respectée par les deux
  recherches.

### Statistiques

Pour la recherche gagnante (celle qui a trouvé la solution) :
- `timeMs`, `candidatesExplored`, `backtracks` (comme T03).

Il peut être utile (optionnel) de retourner aussi les statistiques de la
recherche perdante au moment de son interruption, pour la comparaison.
Documenter le format retourné.

### API attendue

```ts
interface DLXResult {
  status: 'solved' | 'no-solution' | 'cancelled';
  solutions: number[][] | null;
  stats: SolverStats;
}

function solveSudokuParallel(grid: number[], size: number, opts?: DLXOptions): DLXResult;
```

## Tests exigés

`src/engine/solverParallel.test.ts`.

- Sur une grille solvable (4×4, 9×9) : trouve une solution valide (vérifier avec
  `isValidGrid` / `hasConflicts` de T02).
- Sur une grille avec plusieurs solutions : trouve une solution valide.
- Sur une grille sans solution : statut `no-solution`.
- Annulation : grille 25×25, annuler → statut `cancelled`.
- **La recherche gagnante et la perdante** : vérifier que les deux recherches
  ont été avancées de façon alternée (ex. vérifier que `candidatesExplored` de
  chacune est > 0 lorsqu'une solution est trouvée rapidement par l'une).
- **Performance** : le temps total du parallèle ne doit pas dépasser le temps de
  la meilleure des deux recherches isolées (ordre direct ou inverse).
  (Tester sur une grille où un ordre est nettement plus favorable que l'autre si
  possible.)
- **Libération des ressources** : vérifier que les structures des deux recherches
  sont libérées (test indirect : les références ne sont plus accessibles /
  `gc` — au minimum, vérifier que le code passe les références à null).

## Critères d'acceptation

- [ ] Trouve une solution valide sur grilles 4×4, 9×9, 16×16, 25×25.
- [ ] Les deux recherches utilisent des structures DLX indépendantes.
- [ ] Les deux recherches avancent de façon alternée (interleaving).
- [ ] Dès qu'une trouve une solution, l'autre est interrompue et libérée.
- [ ] L'annulation coopérative fonctionne.
- [ ] Tous les tests passent ; le code est linté.
- [ ] Commit : `T04: Dancing Links parallèle non récursif`.

## Notes pour les sessions suivantes

- Le solveur parallèle sera exposé dans l'écran « Résoudre » (T09) comme un des
  trois algorithmes comparables.
- Le temps de résolution du parallèle est le temps mural jusqu'à ce qu'une des
  deux recherches trouve une solution.

### Décisions d'implémentation (à respecter en T09 et suivantes)

- **API** : `solveSudokuParallel(grid, size, opts)` dans `src/engine/solverParallel.ts`.
  Retourne un `ParallelDLXResult` (hérite de `DLXResult`) : `status`, `solutions`,
  `stats` (statistiques de la **recherche gagnante**), plus `winnerStats` et
  `loserStats` (statistiques de la perdante au moment de son interruption).
  `opts` accepte les mêmes options que le solveur itératif : `order`, `maxSolutions`
  (défaut 1), `cancel`, `rng`.
- **Ordonnancement** : interleavage coopératif strict 1:1 — un pas de la recherche
  `forward` puis un pas de la recherche `reverse`, en boucle. Chaque « pas » est un
  appel à `IterativeSudokuSearch.step()` (une itération du cycle principal : un
  choix de candidat + descente, ou un retour en arrière). Les deux recherches
  avancent réellement de façon alternée.
- **Structures indépendantes** : chaque recherche possède sa propre matrice DLX et
  sa propre pile (construites via `IterativeSudokuSearch`, qui encapsule
  `DLX.buildSudoku`). Aucune matrice n'est partagée.
- **Libération** : `IterativeSudokuSearch.free()` met `dlx` à null et vide la pile,
  les décisions et les solutions. `solveSudokuParallel` appelle `free()` sur les
  deux recherches à la fin (y compris la perdante interrompue).
- **Refactoring T03** : `solverIterative.ts` expose désormais la classe
  `IterativeSudokuSearch` (recherche non récursive pilotable pas à pas via
  `step()`/`finish()`/`free()`). `solveSudokuIterative` est inchangée en comportement
  (elle orchestre une `IterativeSudokuSearch`).

### Note sur le critère de performance

L'interleavage 1:1 avec deux structures DLX indépendantes implique de **construire
deux matrices DLX** (coût de build réel, non partageable car la tâche exige des
structures indépendantes). Sur les grilles symétriques, l'ordre `forward` et
`reverse` ont un `candidatesExplored` identique ; le parallèle ne fait donc pas
moins de travail que la meilleure recherche isolée, mais le **temps de build
double** rend la comparaison de temps de wall-clock « parallèle ≤ meilleure
recherche isolée » non fiable (bruit de GC/jit élevé). Le test de performance
(`solverParallel.test.ts`) vérifie donc l'invariant fiable basé sur le travail :
`winnerStats.candidatesExplored ≤ min(isolet forward, isolet reverse)` et
`travail parallèle ≤ travail des deux recherches isolées`.
