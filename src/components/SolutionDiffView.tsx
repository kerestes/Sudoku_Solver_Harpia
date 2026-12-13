import SudokuGrid from './SudokuGrid'

/**
 * Affichage côte à côte de deux solutions pour l'écran « Vérifier » (T10).
 *
 * Utilisé lorsque le résultat de la vérification est « solutions multiples » :
 * les deux solutions trouvées sont affichées l'une à côté de l'autre et les
 * cellules où elles diffèrent (indices fournis) sont mises en évidence (classe
 * `sudoku-cell--diff`). La grille est placée dans un conteneur à défilement
 * horizontal pour les dimensions larges (16×16, 25×25).
 */

export interface SolutionDiffViewProps {
  /** Première solution trouvée (tableau plat N²). */
  first: number[]
  /** Deuxième solution trouvée (tableau plat N²). */
  second: number[]
  /** Taille du Sudoku (4, 9, 16 ou 25). */
  size: number
  /** Indices (0..N²-1) des cellules différentes entre les deux solutions. */
  differences: number[]
}

export default function SolutionDiffView({
  first,
  second,
  size,
  differences,
}: SolutionDiffViewProps) {
  const diffSet = new Set(differences)
  return (
    <div className="diff-view">
      <h3 className="diff-view__title">Deux solutions distinctes</h3>
      <div className="diff-view__scroll">
        <div className="diff-view__solutions">
          <div className="diff-view__solution">
            <h4 className="diff-view__label">Solution 1</h4>
            <SudokuGrid grid={first} size={size} readonly highlights={diffSet} />
          </div>
          <div className="diff-view__solution">
            <h4 className="diff-view__label">Solution 2</h4>
            <SudokuGrid grid={second} size={size} readonly highlights={diffSet} />
          </div>
        </div>
      </div>
    </div>
  )
}
