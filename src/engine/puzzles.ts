import puzzles4 from '../data/puzzles-4.json'
import puzzles9 from '../data/puzzles-9.json'
import puzzles16 from '../data/puzzles-16.json'
import puzzles25 from '../data/puzzles-25.json'

/**
 * Chargement des grilles de Sudoku prédéfinies (T06).
 *
 * Les grilles sont conservées en mémoire sous la forme de fichiers JSON dans
 * `src/data/` (`puzzles-<size>.json`), générées hors ligne par
 * `scripts/generate-puzzles.ts` (`npm run generate:puzzles`). Elles sont
 * importées statiquement et donc chargées à l'initialisation du module, puis
 * servies à travers les fonctions ci-dessous.
 *
 * Toutes les grilles sont **valides** et à **solution unique** (vérifié par le
 * générateur et par les tests).
 */

/**
 * Un niveau de difficulté des grilles prédéfinies.
 * `'normal'` est utilisé pour les tailles 4×4 et 25×25.
 */
export type PuzzleDifficulty = 'facile' | 'moyen' | 'difficile' | 'expert' | 'normal'

/**
 * Grille de Sudoku prédéfinie.
 */
export interface Puzzle {
  /** Taille du Sudoku (4, 9, 16 ou 25). */
  size: number
  /** Niveau de difficulté. */
  difficulty: PuzzleDifficulty
  /** Grille d'indices : chaîne de N² chiffres, `0` = vide. */
  grid: string
  /** Solution complète : chaîne de N² chiffres. */
  solution: string
}

/**
 * Grilles chargées par taille (fichiers JSON de `src/data/`).
 *
 * Les fichiers sont générés par `scripts/generate-puzzles.ts` et ne contiennent
 * que des difficultés valides ; TypeScript infère `difficulty` comme `string`
 * à l'import JSON, d'où le casting en `Puzzle[]` (la cohérence du contenu est
 * garantie par les tests de `puzzles.test.ts`).
 */
const PUZZLES_BY_SIZE: Record<number, Puzzle[]> = {
  4: puzzles4 as Puzzle[],
  9: puzzles9 as Puzzle[],
  16: puzzles16 as Puzzle[],
  25: puzzles25 as Puzzle[],
}

/**
 * Charge les grilles prédéfinies d'une taille donnée.
 *
 * @param size Taille du Sudoku (4, 9, 16 ou 25).
 * @returns Les grilles de cette taille.
 * @throws {TypeError} si la taille n'est pas supportée.
 */
export function loadPuzzles(size: number): Puzzle[] {
  const puzzles = PUZZLES_BY_SIZE[size]
  if (!puzzles) {
    throw new TypeError(`Taille de Sudoku non supportée : ${size} (attendu 4, 9, 16 ou 25)`)
  }
  return puzzles
}

/**
 * Retourne les grilles d'une taille donnée et d'un niveau de difficulté
 * donné.
 *
 * @param size Taille du Sudoku (4, 9, 16 ou 25).
 * @param difficulty Niveau de difficulté.
 * @returns Les grilles correspondant à la taille et à la difficulté.
 * @throws {TypeError} si la taille n'est pas supportée.
 */
export function getPuzzlesByDifficulty(size: number, difficulty: PuzzleDifficulty): Puzzle[] {
  return loadPuzzles(size).filter((puzzle) => puzzle.difficulty === difficulty)
}
