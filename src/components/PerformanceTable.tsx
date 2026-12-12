import type { SolverStats } from '../engine/dlx'
import type { SolverStatus } from '../workers/protocol'
import type { SolveAlgorithm } from './AlgorithmSelector'

/**
 * Tableau de comparaison des algorithmes pour l'écran « Résoudre » (T09).
 *
 * Affiche, pour chaque algorithme exécuté sur la même grille, le temps de
 * résolution, le nombre de possibilités explorées et le nombre de retours en
 * arrière. Les algorithmes non exécutés n'apparaissent pas.
 */

const ALGORITHM_LABELS: Record<SolveAlgorithm, string> = {
  recursive: 'Dancing Links récursif',
  iterative: 'Dancing Links non récursif',
  parallel: 'Dancing Links parallèle non récursif',
}

/** Ordre d'affichage des algorithmes dans le tableau. */
const ALGORITHM_ORDER: readonly SolveAlgorithm[] = ['recursive', 'iterative', 'parallel']

const STATUS_LABELS: Record<SolverStatus, string> = {
  solved: 'Solution',
  'no-solution': 'Aucune solution',
  cancelled: 'Interrompue',
  invalid: 'Invalide',
  unique: 'Unique',
  multiple: 'Multiples',
}

/** Un résultat de résolution enregistré pour la comparaison. */
export interface ComparisonEntry {
  /** Algorithme exécuté. */
  algorithm: SolveAlgorithm
  /** Statut de la recherche. */
  status: SolverStatus
  /** Statistiques de l'exécution (absentes si la recherche a été interrompue). */
  stats?: SolverStats
}

export interface PerformanceTableProps {
  /** Résultat d'une exécution par algorithme (`null` = non exécuté). */
  entries: Record<SolveAlgorithm, ComparisonEntry | null>
}

/** Formate un temps en millisecondes : « ms » sous 1 s, sinon « s ». */
export function formatDuration(ms: number): string {
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`
}

export default function PerformanceTable({ entries }: PerformanceTableProps) {
  const rows = ALGORITHM_ORDER.map((algorithm) => entries[algorithm]).filter(
    (entry): entry is ComparisonEntry => entry !== null,
  )

  return (
    <div className="performance-table">
      <h3 className="performance-table__title">Comparaison des algorithmes</h3>
      <div className="performance-table__scroll">
        <table className="performance-table__table">
          <thead>
            <tr>
              <th scope="col">Algorithme</th>
              <th scope="col">Statut</th>
              <th scope="col">Temps</th>
              <th scope="col">Possibilités explorées</th>
              <th scope="col">Retours en arrière</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((entry) => (
              <tr key={entry.algorithm} data-testid="performance-row">
                <td>{ALGORITHM_LABELS[entry.algorithm]}</td>
                <td>{STATUS_LABELS[entry.status]}</td>
                <td>{entry.stats ? formatDuration(entry.stats.timeMs) : '—'}</td>
                <td>{entry.stats ? entry.stats.candidatesExplored : '—'}</td>
                <td>{entry.stats ? entry.stats.backtracks : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
