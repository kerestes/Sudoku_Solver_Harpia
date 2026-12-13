import type { SudokuSize } from '../engine/sizes'
import SudokuGrid from './SudokuGrid'

/**
 * Affichage de grille en mode lecture seule pour l'écran « Résoudre » (T09).
 *
 * Rend une grille complète via `SudokuGrid` en mode lecture seule. Elle sert
 * à afficher la grille saisie par l'utilisateur et la solution trouvée. Les
 * cases initiales de l'indice (lorsqu'elles sont fournies) sont distinguées
 * des cases remplies par le solveur. La grille est placée dans un conteneur
 * à défilement horizontal pour les dimensions larges (16×16, 25×25).
 */

export interface SolutionDisplayProps {
  /** Grille à afficher (N², 0 = vide). */
  grid: number[]
  /** Taille du Sudoku (4, 9, 16 ou 25). */
  size: SudokuSize
  /** Cases initiales de l'indice, tableau booléen de longueur N². */
  given?: boolean[]
  /** Indices des cases en conflit (affichées en rouge, écran « Vérifier »). */
  conflicts?: Set<number>
}

export default function SolutionDisplay({ grid, size, given, conflicts }: SolutionDisplayProps) {
  return (
    <div className="solution-display">
      <div className="solution-display__scroll">
        <SudokuGrid grid={grid} size={size} given={given} conflicts={conflicts} readonly />
      </div>
    </div>
  )
}
