import { useRef, useState } from 'react'
import AlgorithmSelector, { type SolveAlgorithm } from '../components/AlgorithmSelector'
import GridInput from '../components/GridInput'
import PerformanceTable, { type ComparisonEntry } from '../components/PerformanceTable'
import SolutionDisplay from '../components/SolutionDisplay'
import { type SudokuSize } from '../engine/sizes'
import { SolverRunner } from '../workers/runSolver'

/**
 * Écran « Résoudre » (T09).
 *
 * L'utilisateur saisit, charge ou importe une grille (4×4, 9×9, 16×16, 25×25),
 * choisit l'algorithme Dancing Links à utiliser (récursif, non récursif,
 * parallèle non récursif) et lance la résolution dans un web worker via
 * `SolverRunner`. La solution et les statistiques (temps, possibilités
 * explorées, retours en arrière) sont affichées ; la recherche peut être
 * interrompue. Les résultats de chaque algorithme sont conservés pour une
 * comparaison côte à côte sur la même grille.
 *
 * États de l'exécution : « prêt » (`idle`), « en cours » (`running`),
 * « terminé » (`solved` / `no-solution`), « interrompu » (`cancelled`) ou
 * « erreur ». Une recherche interrompue n'est jamais présentée comme preuve
 * d'absence de solution.
 */

type RunStatus = 'idle' | 'running' | 'solved' | 'no-solution' | 'cancelled' | 'error'

const EMPTY_ENTRIES: Record<SolveAlgorithm, ComparisonEntry | null> = {
  recursive: null,
  iterative: null,
  parallel: null,
}

export default function SolveScreen() {
  const [size, setSize] = useState<SudokuSize | null>(null)
  const [grid, setGrid] = useState<number[] | null>(null)
  const [algorithm, setAlgorithm] = useState<SolveAlgorithm>('recursive')
  const [status, setStatus] = useState<RunStatus>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [lastSolution, setLastSolution] = useState<number[] | null>(null)
  const [lastSize, setLastSize] = useState<SudokuSize | null>(null)
  const [lastGiven, setLastGiven] = useState<boolean[] | null>(null)
  const [entries, setEntries] =
    useState<Record<SolveAlgorithm, ComparisonEntry | null>>(EMPTY_ENTRIES)
  const [runner] = useState(() => new SolverRunner())
  /** Identifiant de la recherche en cours : les résultats d'une recherche
   *   invalidée (nouvelle grille) sont ignorés. */
  const runIdRef = useRef(0)

  /** Nettoie l'état de l'exécution et invalide toute recherche en cours. */
  const resetExecution = () => {
    runIdRef.current += 1
    runner.cancel()
    setStatus('idle')
    setErrorMessage(null)
    setLastSolution(null)
    setLastSize(null)
    setLastGiven(null)
    setEntries(EMPTY_ENTRIES)
  }

  /** Applique une grille valide : une nouvelle grille invalide l'exécution en cours. */
  const applyGrid = (nextGrid: number[], nextSize: SudokuSize) => {
    resetExecution()
    setGrid(nextGrid)
    setSize(nextSize)
  }

  /** Change la dimension : la grille en cours ne correspond plus. */
  const handleChangeSize = (nextSize: SudokuSize | null) => {
    if (nextSize === size) {
      return
    }
    resetExecution()
    setGrid(null)
    setSize(nextSize)
  }

  const runSolve = () => {
    if (!grid || !size || status === 'running') {
      return
    }
    const id = ++runIdRef.current
    setStatus('running')
    setErrorMessage(null)
    runner
      .run({ algorithm, grid, size })
      .then((response) => {
        if (id !== runIdRef.current) {
          return
        }
        const record: ComparisonEntry = {
          algorithm,
          status: response.status,
          stats: response.stats,
        }
        if (response.status === 'solved' && response.solutions && response.solutions.length > 0) {
          setLastSolution(response.solutions[0])
          setLastSize(size)
          setLastGiven(grid.map((value) => value !== 0))
          setStatus('solved')
        } else if (response.status === 'no-solution') {
          setStatus('no-solution')
        } else if (response.status === 'cancelled') {
          setStatus('cancelled')
        } else {
          setStatus('error')
          setErrorMessage('Résultat inattendu du worker de résolution.')
        }
        setEntries((prev) => ({ ...prev, [algorithm]: record }))
      })
      .catch((error: unknown) => {
        if (id !== runIdRef.current) {
          return
        }
        setStatus('error')
        setErrorMessage(
          error instanceof Error ? error.message : 'Erreur inattendue lors de la résolution.',
        )
      })
  }

  return (
    <section className="screen">
      <h2>Résoudre</h2>

      <GridInput size={size} onSizeChange={handleChangeSize} onApply={applyGrid} />

      <div className="screen-controls">
        <AlgorithmSelector value={algorithm} onChange={setAlgorithm} />
        <div className="screen-actions">
          <button
            type="button"
            className="screen-action screen-action--primary"
            onClick={runSolve}
            disabled={!grid || !size || status === 'running'}
          >
            Résoudre
          </button>
          <button
            type="button"
            className="screen-action"
            onClick={() => runner.cancel()}
            disabled={status !== 'running'}
          >
            Interrompre
          </button>
        </div>
      </div>

      {status === 'running' && (
        <div className="screen-status screen-status--running" role="status">
          <span className="spinner" aria-hidden="true" />
          Résolution en cours…
        </div>
      )}

      {status === 'solved' && (
        <div className="screen-status screen-status--success" role="status">
          Solution trouvée
        </div>
      )}

      {status === 'no-solution' && (
        <div className="screen-status screen-status--error" role="status">
          Aucune solution trouvée
        </div>
      )}

      {status === 'cancelled' && (
        <div className="screen-status screen-status--warning" role="status">
          Recherche interrompue — aucun résultat concluant
        </div>
      )}

      {status === 'error' && (
        <div className="screen-status screen-status--error" role="status">
          {errorMessage}
        </div>
      )}

      {grid && size && (
        <SolutionDisplay
          grid={lastSolution ?? grid}
          size={lastSize ?? size}
          given={lastGiven ?? grid.map((value) => value !== 0)}
        />
      )}

      {Object.values(entries).some((entry) => entry !== null) && (
        <PerformanceTable entries={entries} />
      )}
    </section>
  )
}
