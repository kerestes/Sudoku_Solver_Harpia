# T07 — Couche web workers

**Statut :** non démarrée

## Contexte du projet

« Sudoku Studio » doit exécuter les recherches de résolution dans des web
workers pour ne pas bloquer l'interface, et permettre à l'utilisateur d'interrompre
une recherche en cours. Une recherche interrompue ne doit jamais être considérée
comme une preuve d'absence de solution ni d'unicité. Voir `tasks/README.md` pour
l'index et les décisions d'architecture.

Tâches précédentes : T01–T06. Disponibles : `solveSudokuRecursive`,
`solveSudokuIterative`, `solveSudokuParallel`, `checkUniqueness` (toutes dans
`src/engine/`, TypeScript pur).

## Objectif

Créer la couche de web workers qui isole les calculs du fil principal, expose une
API simple (lancer une recherche, l'interrompre, récupérer les résultats), et
permet de lancer plusieurs résolutions successives sans redémarrer l'application.

## Exigences fonctionnelles

- **Lancer une recherche** : à partir du fil principal, envoyer à un worker la
  grille, la taille et l'algo demandé. Le worker exécute le moteur et renvoie le
  résultat (solution(s), statistiques, statut).
- **Interrompre** : l'utilisateur peut interrompre une recherche en cours. Le
  worker s'arrête coopérativement (via un flag d'annulation) et renvoie un statut
  `cancelled`. Le fil principal peut aussi faire `terminate()` du worker.
- **Plusieurs exécutions successives** : il doit être possible de lancer
  plusieurs résolutions (algorithms différents, grilles différentes) l'une après
  l'autre sans recharger l'application.
- **Non-bloquant** : pendant l'exécution, l'interface reste réactive.

## Exigences techniques

- Fichiers :
  - `src/workers/protocol.ts` — types partagés des messages main↔worker.
  - `src/workers/solveWorker.ts` — entrée du worker (le code exécuté dans le
    worker thread).
  - `src/workers/runSolver.ts` — façade côté main thread : crée le worker,
    lance une recherche, expose `cancel()` et retourne un résultat.
- **Message protocol** :
  - `run` : `{ algorithm: 'recursive' | 'iterative' | 'parallel' | 'uniqueness', grid: number[], size: number, order?: DLXOrder, maxSolutions?: number }`
  - `cancel` : `{}` (interrompre la recherche en cours).
  - Réponse `result` : `{ status, solutions, stats, differences? }` (selon l'algo).
  - Réponse `cancelled` : `{ status: 'cancelled' }`.
- **Cycle de vie du worker** :
  - Option 1 (recommandée) : créer un **nouveau worker par exécution**
    (`new Worker(...)`) et le terminer à la fin. Simple, garantit un état propre
    pour les exécutions successives.
  - Option 2 : réutiliser un worker unique avec un verrou « une recherche à la
    fois ». Acceptable si géré correctement.
  - Documenter le choix retenu.
- **Annulation** : le worker garde un flag `cancelled`. Le solveur reçoit un
  `cancel: () => boolean` qui retourne ce flag. À la réception d'un `cancel`,
  le flag est mis à `true` ; le solveur s'arrête au prochain point de décision et
  renvoie `cancelled`.
- **Type safety** : les types de messages sont partagés entre main et worker
  (`protocol.ts`).
- Le worker doit pouvoir exécuter les 4 algo : `recursive`, `iterative`,
  `parallel`, `uniqueness`.

## API attendue (côté main)

```ts
// runSolver.ts
interface SolverRequest {
  algorithm: 'recursive' | 'iterative' | 'parallel' | 'uniqueness';
  grid: number[];
  size: number;
}

class SolverRunner {
  run(req: SolverRequest): Promise<SolverResponse>;
  cancel(): void;   // interrompt la recherche en cours
}

interface SolverResponse {
  status: 'solved' | 'no-solution' | 'cancelled';
  solutions?: number[][] | null;
  stats?: SolverStats;
  differences?: number[] | null;
}
```

## Tests exigés

- Les workers sont difficiles à tester en unité sans un navigateur.
  - Test d'intégration simple (optionnel) : vérifier que le fichier du worker
    compile (`npm run build` le inclut).
  - Un test unitaire de `protocol.ts` (types) est possible.
  - La vérification fonctionnelle du worker est faite dans l'intégration (T11)
    dans un navigateur.
- Vérifier que l'API `runSolver.ts` expose correctement `run` et `cancel`.

## Critères d'acceptation

- [ ] `src/workers/` contient `protocol.ts`, `solveWorker.ts`, `runSolver.ts`.
- [ ] Les 4 algo sont exécutables dans un worker.
- [ ] L'annulation fonctionne (le worker renvoie `cancelled`).
- [ ] Plusieurs exécutions successives fonctionnent sans rechargement.
- [ ] `npm run build` inclut correctement le worker (l'URL du worker est
    résolue).
- [ ] Commit : `T07: couche web workers`.

## Notes pour les sessions suivantes

- L'écran « Résoudre » (T09) et « Vérifier » (T10) utilisent `SolverRunner`.
- Le bouton « Interrompre » appelle `runner.cancel()`.
- Un résultat `cancelled` doit être affiché comme « Recherche interrompue — aucun
  résultat concluant » (jamais comme preuve d'absence de solution/unicité).
