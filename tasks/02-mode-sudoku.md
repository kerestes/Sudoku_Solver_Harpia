# T02 — Modèle Sudoku et validation

**Statut :** non démarrée

## Contexte du projet

« Sudoku Studio » est une application web de Sudoku (écrans : Jouer / Résoudre /
Vérifier) supportant les tailles 4×4, 9×9, 16×16 et 25×25. Cette tâche pose le
fondement du moteur algorithmique : le modèle générique d'une grille de Sudoku
et la validation de base. Voir `tasks/README.md` pour l'index et les décisions
d'architecture.

Tâches précédentes : T01 (squelette). Le répertoire `src/engine/` doit exister.

## Objectif

Implémenter le modèle de grille et la validation, génériques pour toutes les
tailles (4, 9, 16, 25) et leurs régions (2×2, 3×3, 4×4, 5×5).

## Exigences fonctionnelles

- Support des tailles N ∈ {4, 9, 16, 25}, régions de taille R = √N (2, 3, 4, 5).
- Représentation interne : tableau plat `number[]` de longueur N² ; `0` = vide,
  sinon `1..N`.
- Fonctions minimales à exposer :
  - `regionOf(r, c, size): number` — index de la région (0..N-1).
  - `cellsInRegion(region, size): number[]` — indices (0..N²-1) des cellules de
    la région.
  - `cellsInRow(r, size): number[]` et `cellsInCol(c, size): number[]`.
  - `hasConflicts(grid, size): boolean` — true si une ligne, colonne ou région
    contient un doublon de valeurs non nulles.
  - `isValidGrid(grid, size): boolean` — toutes les valeurs dans 0..N et aucun
    conflit.
  - `candidatesAt(r, c, grid, size): number[]` — valeurs encore possibles en
    (r, c) (pas de doublon dans la ligne/colonne/région), triées croissantes.
- Sérialisation :
  - `gridToString(grid: number[]): string` — chaîne de chiffres, `0` pour le
    vide, une ligne par R? Non : une ligne par rang (N caractères, N lignes).
  - `parseGridString(text: string, size: number): number[] | null` — tolérante
    aux espaces et sauts de ligne, accepte `0`, `.` et `-` comme vide ; renvoie
    `null` si le format est invalide (mauvaise longueur ou valeur hors domaine).

## Exigences techniques

- Fichiers :
  - `src/engine/sizes.ts` — constantes des tailles (4, 9, 16, 25) et R = √N ;
    type `SudokuSize`.
  - `src/engine/sudoku.ts` — modèle + validation + candidats.
  - `src/engine/parse.ts` — sérialisation / parsing (optionnel, peut être
    intégré à `sudoku.ts`).
- Aucun import React/DOM.
- Tests : `src/engine/sudoku.test.ts`, `src/engine/parse.test.ts`.

## Tests exigés

- Mapping des régions pour les 4 tailles (`regionOf`, `cellsInRegion`).
- Détection des conflits (ligne, colonne, région) et des valeurs hors domaine.
- `candidatesAt` sur une grille partiellement remplie.
- Parsing : chaîne correcte, avec espaces/sauts de ligne, avec `.`/`-`, chaîne
  de mauvaise longueur, caractères invalides, valeurs hors domaine.
- Round-trip `gridToString` → `parseGridString`.

## Exemples de grilles de test (4×4)

Solution valide unique :

```
1 2 3 4
3 4 1 2
2 3 4 1
4 1 2 3
```

## Critères d'acceptation

- [ ] Tous les tests passent ; le code est linté.
- [ ] Le module compile sans dépendance React/DOM.
- [ ] Commit : `T02: modèle Sudoku et validation`.

## Notes pour les sessions suivantes

- `parseGridString` sera réutilisé par les écrans « Résoudre » et « Vérifier »
  (T09, T10) pour la saisie / l'import de grilles.
- La fonction `hasConflicts` sera utilisée à la fois pour la détection d'erreurs
  dans l'écran « Jouer » (T08) et pour le résultat « Grille invalide » dans
  « Vérifier » (T10).
