# T07 — Couche web workers

**Statut :** terminée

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

- [x] `src/workers/` contient `protocol.ts`, `solveWorker.ts`, `runSolver.ts`.
- [x] Les 4 algo sont exécutables dans un worker.
- [x] L'annulation fonctionne (le worker renvoie `cancelled`).
- [x] Plusieurs exécutions successives fonctionnent sans rechargement.
- [x] `npm run build` inclut correctement le worker (l'URL du worker est
    résolue).
- [x] Commit : `T07: couche web workers`.

## Notes pour les sessions suivantes

- L'écran « Résoudre » (T09) et « Vérifier » (T10) utilisent `SolverRunner`.
- Le bouton « Interrompre » appelle `runner.cancel()`.
- Un résultat `cancelled` doit être affiché comme « Recherche interrompue — aucun
  résultat concluant » (jamais comme preuve d'absence de solution/unicité).

## Décisions et détails d'implémentation (T07)

**Fichiers** (`src/workers/`) :
- `protocol.ts` — types partagés main ↔ worker : `RunRequest`,
  `CancelRequest`, `ResultMessage` (`SolveResultMessage` |
  `UniquenessResultMessage` | `CancelledMessage`), `SolverAlgorithm`,
  `SolveStatus`, `UniquenessStatus`.
- `solveWorker.ts` — entrée du worker. Exporte `executeRequest(req, cancel)`
  (pur, testable sous jsdom) ; l'enregistrement du listener `message` est
  guardé par `typeof self !== 'undefined' && typeof window === 'undefined'`
  (se déclenche seulement dans un vrai worker).
- `runSolver.ts` — façade main thread : classe `SolverRunner`
  (`run`, `cancel`, `terminate`) + types `SolverRequest` / `SolverResponse`.

**Choix de cycle de vie du worker : option 1 recommandée** — un **nouveau
worker par exécution** (`new Worker(new URL('./solveWorker.ts', import.meta.url),
{ type: 'module' })`) terminé à la fin via `terminate()`. Garantit un état
propre pour les exécutions successives. `run()` refuse une deuxième recherche
en cours (lance une erreur).

**Annulation** :
- Le worker garde un flag `cancelled` ; le moteur reçoit `cancel: () => boolean`
  qui renvoie ce flag.
- Les algorithmes pilotables pas à pas (`iterative`, `parallel`, `uniqueness`)
  sont exécutés de façon **pas à pas** (`IterativeSudokuSearch.step()`), avec un
  rendu de main à la boucle d'événements toutes les `YIELD_INTERVAL_MS` (10 ms)
  via `await nextTick()` (`setTimeout(0)`) : le message `cancel` du main thread
  est traité pendant la recherche et la recherche s'arrête au prochain point de
  décision → statut `cancelled`.
- L'algorithme `recursive` est entièrement **synchron** (le moteur ne fournit
  pas d'API pas à pas) : le flag coopératif ne peut pas l'interrompre en cours de
  recherche. Dans ce cas, `SolverRunner.cancel()` appelle `terminate()` pour
  forcer l'arrêt → le résultat est résolu en `cancelled`.
- `terminate()` arrête le worker et résout la recherche en cours en
  `{ status: 'cancelled' }`.

**Statuts** :
- `recursive` / `iterative` / `parallel` → `'solved' | 'no-solution' | 'cancelled'`
  avec `solutions` et `stats`.
- `uniqueness` → `'invalid' | 'no-solution' | 'unique' | 'multiple' | 'cancelled'`
  avec `solutions`, `stats` et `differences` (indices de cellules différentes,
  uniquement en `'multiple'`).
- `cancelled` est un résultat non concluant : `solutions` est `null`.

**Build** : le chunk worker n'est émis par Vite que si son module est dans le
graphe de build. Comme les écrans (T09/T10) n'importent pas encore
`SolverRunner`, `src/main.tsx` crée une instance `new SolverRunner()` et la
référence via `void` pour empêcher le tree-shaking (le constructeur est sans
effet de bord : aucun worker créé). Vérifier `npm run build` → un fichier
`dist/assets/solveWorker-*.js` est présent et la URL est résolue dans le
bundle principal.

**Tests** : `src/workers/solveWorker.test.ts` (exécutions + annulation
coopérative des 4 algo), `src/workers/protocol.test.ts` (types/messages),
`src/workers/runSolver.test.ts` (façade avec un `FakeWorker`). Vérification
fonctionnelle du worker dans un navigateur à faire en T11.
