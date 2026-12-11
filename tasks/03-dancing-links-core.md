# T03 — Dancing Links : cœur (version récursive et non récursive)

**Statut :** terminée

## Contexte du projet

« Sudoku Studio » (écrans : Jouer / Résoudre / Vérifier) nécessite un moteur
Dancing Links (algorithme X de Donald Knuth) générique pour les tailles 4×4,
9×9, 16×16 et 25×25. Cette tâche implémente le cœur du moteur en deux variantes :
récursive et non récursive. Voir `tasks/README.md` pour l'index et les
décisions d'architecture.

Tâches précédentes : T01, T02. Le modèle de grille existe dans
`src/engine/sudoku.ts` (tableau plat `number[]`, 0 = vide, `candidatesAt`,
`hasConflicts`, `regionOf`, etc.).

## Objectif

Implémenter l'algorithme X avec la structure de données Dancing Links (DLX),
générique pour toutes les tailles, en deux variantes :

1. **Récursif** — implémentation classique de l'algorithme X (recursivité
   naturelle). Objectif : trouver une première solution valide.
2. **Non récursif** — la même recherche avec une pile explicite. Cette variante
   doit conserver les propriétés fondamentales du DLX : les opérations de
   suppression (`cover`) et de restauration (`uncover`) restent réversibles
   pendant l'exploration. Elle doit résoudre exactement les mêmes problèmes que
   la version récursive.

Les deux variantes doivent donner les mêmes solutions pour un même ordre des
candidats.

## Exigences techniques

### Structure DLX (`src/engine/dlx.ts`)

- Structure de données DLX classique : colonnes avec en-têtes, lignes avec
  pointeurs `L`/`R`/`U`/`D`, liste des colonnes.
- Opérations `cover(col)` et `uncover(col)` (implémentation de Knuth),
  réversibles.
- Construction de la matrice Sudoku :
  - **4N² colonnes** : N contraintes « ligne », N contraintes « colonne »,
    N contraintes « région », N² contraintes « cellule ».
  - **Une ligne par candidat** (cellule, valeur) compatible avec les valeurs
    données : 4 cellules non nulles dans la matrice.
  - Les valeurs données sont pré-appliquées : les 4 colonnes associées à chaque
    valeur donnée sont couvertes, et les candidats incompatibles avec les
    valeurs données sont supprimés.

### Solvers

- `src/engine/solverRecursive.ts` — `solveSudokuRecursive(grid, size, opts)`.
- `src/engine/solverIterative.ts` — `solveSudokuIterative(grid, size, opts)`.
  - Recherche non récursive avec pile explicite de décisions.
  - **Doit pouvoir poursuivre la recherche après avoir trouvé une première
    solution** (backtrack et chercher une seconde solution). C'est indispensable
    pour le solveur d'unicité (T05) : option `maxSolutions`.
- Heuristique : colonne avec le plus petit nombre de candidats restants
  (minimum remaining values).
- **Ordre des candidats paramétrable** : `'forward'` (ordre naturel),
  `'reverse'` (ordre inverse — requis par T04), `'random'` (ordre aléatoire —
  requis par T06 pour générer des grilles).
- **Annulation coopérative** : option `cancel?: () => boolean` consultée à chaque
  point de décision ; si elle retourne `true`, la recherche s'arrête avec le
  statut `'cancelled'`.

### API attendue

```ts
type DLXOrder = 'forward' | 'reverse' | 'random';

interface SolverStats {
  timeMs: number;
  candidatesExplored: number; // nombre de candidats choisis/couverts (y compris ceux annulés par backtracking)
  backtracks: number;         // nombre de retours en arrière (uncovers de la dernière ligne couverte)
}

interface DLXOptions {
  order?: DLXOrder;           // défaut 'forward'
  maxSolutions?: number;      // défaut 1
  cancel?: () => boolean;
}

interface DLXResult {
  status: 'solved' | 'no-solution' | 'cancelled';
  solutions: number[][] | null; // 1 à maxSolutions solutions, null si aucune
  stats: SolverStats;
}

function solveSudokuRecursive(grid: number[], size: number, opts?: DLXOptions): DLXResult;
function solveSudokuIterative(grid: number[], size: number, opts?: DLXOptions): DLXResult;
```

`number[][]` = grille en tableau de tableaux (N lignes × N colonnes) ou tableau
plat : choisir UNE représentation et la documenter (les écrans convertiront).
Recommandation : renvoyer une grille en tableau plat `number[]` de longueur N²
pour rester cohérent avec le modèle (T02).

### Statistiques

- `timeMs` : temps réel de l'exécution.
- `candidatesExplored` : nombre de fois qu'un candidat a été choisi et couvert
  (lignes couvertes pendant la recherche, y compris celles annulées par
  backtracking).
- `backtracks` : nombre de fois où un candidat couvert a été annulé
  (`uncover` du retour en arrière).

## Tests exigés

`src/engine/dlx.test.ts`, `solverRecursive.test.ts`, `solverIterative.test.ts`.

**Grilles de test (solutions connues) :**

- 4×4 solution unique :
  ```
  1 2 3 4
  3 4 1 2
  2 3 4 1
  4 1 2 3
  ```
  (et une version avec quelques cases à 0, ex. supprimer (2,2) → solution
  unique, (2,2) forcé à 4).
- 9×9 (solution unique) :
  ```
  123456789
  000000000
  000000456
  000000000
  000000234
  000234567
  000000000
  000000345
  002345678
  ```
  Solution connue (unique) :
  ```
  123456789
  456789123
  789123456
  234567891
  567891234
  891234567
  345678912
  678912345
  912345678
  ```
  (Couple vérifié en T02 : la grille d'origine contenait des doublons et ne
  correspondait pas à sa solution.)
- 16×16 et 25×25 : grille complète générée par le motif
  `v(r,c) = (c + R*(r mod R) + (r div R)) mod N + 1` (R = √N), avec quelques
  cases mises à 0. (Ce motif est valide pour R = 3, 4, 5.)
- **Aucune solution** (4×4, sans conflit immédiat) :
  ```
  1 2 3 0
  3 4 1 0
  4 1 2 0
  2 3 0 4
  ```
  (La ligne 0 force (0,3)=4, qui entre en conflit avec (3,3)=4 dans la colonne 3.
  Aucun conflit immédiat dans les valeurs données.)
- **Solutions multiples** (4×4) :
  ```
  1 2 3 4
  3 4 1 2
  0 0 0 0
  0 0 0 0
  ```
  (au moins deux solutions distinctes).

**Tests à couvrir :**

- Récursif vs non récursif : mêmes solutions sur les mêmes grilles, même ordre.
- `maxSolutions: 2` sur une grille à solutions multiples → 2 solutions
  distinctes.
- `no-solution` sur la grille 4×4 ci-dessus.
- Annulation : grille grande (25×25 partiellement remplie), annuler après quelques
  étapes → statut `'cancelled'`.
- Cohérence des statistiques : `candidatesExplored` > 0 si solution trouvée ;
  `backtracks` ≥ 0.
- Les deux variantes résident dans les temps raisonnables sur 25×25.

## Critères d'acceptation

- [ ] Tous les tests passent ; le code est linté.
- [ ] Récursif et non récursif donnent les mêmes solutions.
- [ ] L'option `maxSolutions` permet de trouver 2 solutions.
- [ ] L'annulation coopérative fonctionne.
- [ ] Commit : `T03: Dancing Links cœur (récursif + non récursif)`.

## Notes pour les sessions suivantes

- L'option `order: 'random'` est utilisée par le générateur de grilles (T06).
  Une option `rng?: () => number` est disponible dans `DLXOptions` pour un ordre
  random **deterministe** (utile pour tests / génération reproductible).
- L'option `order: 'reverse'` est utilisée par le solveur parallèle (T04).
- La capacité à poursuivre la recherche après la première solution (T05) et les
  statistiques sont des prérequis indispensables pour T04 et T05. `maxSolutions`
  permet de retrouver 2 (ou plus) solutions ; la recherche est correctement
  rétablie (`uncover`) après chaque solution trouvée.

### Implémentation réalisée (références)

- **`src/engine/dlx.ts`** — structure DLX + `buildSudoku`. Formulation exact-cover
  avec **4N² colonnes** :
  - `DLX.cellCol(r, c, N)` → colonne « cellule (r,c) » (indices `0..N²-1`)
  - `DLX.rowValCol(r, v, N)` → colonne « ligne r contient v » (`N²..2N²-1`)
  - `DLX.colValCol(c, v, N)` → colonne « colonne c contient v » (`2N²..3N²-1`)
  - `DLX.regionValCol(k, v, N)` → colonne « région k contient v » (`3N²..4N²-1`)
  - Une ligne = un candidat (cellule vide, valeur), 4 entrées.
  - Les valeurs données sont pré-appliquées (les 4 colonnes de chaque donnée sont
    couvertes à la construction, supprimant les candidats incompatibles).
  - `cover`/`uncover` réversibles (Knuth). `cover` échoue rapidement sur double
    cover via un drapeau `covered` sur l'en-tête (évite un boucle infinie).
  - `selectColumn` : heuristique MRV (colonne de plus petit nombre de candidats).
  - `rowsInOrder(col, order, rng)` : `'forward'` / `'reverse'` / `'random'`.
- **`src/engine/solverRecursive.ts`** — `solveSudokuRecursive(grid, size, opts)`.
  Recherche récursive (algorithme X) avec MRV.
- **`src/engine/solverIterative.ts`** — `solveSudokuIterative(grid, size, opts)`.
  Recherche non récursive avec pile explicite de frames. Chaque frame = une
  colonne couverte dont on itère les lignes ; choisir un candidat fait descendre
  (nouvelle colonne la plus contrainte → nouveau frame). cover/uncover restent
  réversibles pendant toute l'exploration.

### API et conventions (à respecter pour T04/T05/T06)

- **Représentation des solutions** : `DLXResult.solutions` est `number[][] | null`
  (1 à `maxSolutions` solutions), **chaque solution en tableau plat `number[]` de
  longueur N²** (0 = vide, sinon 1..N). Cohérent avec le modèle T02 ; les écrans
  convertiront.
- **Grille invalide** (mauvaise longueur, valeur hors domaine, ou conflit) →
  `status: 'no-solution'`, `solutions: null`, statistiques nulles.
- **Statistiques** (`SolverStats`) : `timeMs`, `candidatesExplored` (candidats
  choisis/couverts, y compris annulés par backtracking), `backtracks` (uncovers de
  lignes). Les deux variantes donnent **les mêmes solutions** et **les mêmes
  statistiques** pour un même ordre de candidats (vérifié à 9×9 :
  `candidatesExplored` et `backtracks` identiques).
- **Annulation coopérative** (`cancel?: () => boolean`) consultée à chaque point de
  décision → `status: 'cancelled'`, `solutions: null`. Une annulation n'est jamais
  une preuve d'absence de solution ni d'unicité.
- **Performance** : 25×25 avec 209 cases vides se résout en ~10 ms (récursif) et
  ~7 ms (non récursif), solutions identiques.
