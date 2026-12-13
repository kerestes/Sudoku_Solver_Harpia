import { useRef, useState } from 'react'
import GridInput from '../components/GridInput'
import SolutionDiffView from '../components/SolutionDiffView'
import SolutionDisplay from '../components/SolutionDisplay'
import UniquenessResult from '../components/UniquenessResult'
import { type SudokuSize } from '../engine/sizes'
import { cellsInConflict } from '../engine/sudoku'
import { type UniquenessStats } from '../engine/uniqueness'
import { SolverRunner } from '../workers/runSolver'

/**
 * Écran « Vérifier » (T10).
 *
 * L'utilisateur saisit, charge ou importe une grille (4×4, 9×9, 16×16, 25×25)
 * et lance la vérification d'unicité dans un web worker via `SolverRunner`
 * (algorithme `uniqueness`, moteur `checkUniqueness`). Quatre résultats sont
 * distingués : grille invalide, aucune solution, solution unique, solutions
 * multiples. Pour « solutions multiples », les deux solutions sont affichées
 * côte à côte avec les différences en évidence. Le temps de la recherche est
 * affiché ; la recherche peut être interrompue, et un résultat interrompu
 * n'est jamais présenté comme preuve d'absence de solution ni d'unicité.
 *
 * États de l'exécution : « prêt » (`idle`), « en cours » (`running`),
 * « terminé » (`invalid` / `no-solution` / `unique` / `multiple`),
 * « interrompu » (`cancelled`) ou « erreur ».
 */

type VerifyStatus =
  'idle' | 'running' | 'invalid' | 'no-solution' | 'unique' | 'multiple' | 'cancelled' | 'error'

export default function VerifyScreen() {
  const [size, setSize] = useState<SudokuSize | null>(null)
  const [grid, setGrid] = useState<number[] | null>(null)
  const [status, setStatus] = useState<VerifyStatus>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [solutions, setSolutions] = useState<number[][] | null>(null)
  const [differences, setDifferences] = useState<number[] | null>(null)
  const [stats, setStats] = useState<UniquenessStats | null>(null)
  const [runner] = useState(() => new SolverRunner())
  /** Identifiant de la vérification en cours : les résultats d'une vérification
   *   invalidée (nouvelle grille) sont ignorés. */
  const runIdRef = useRef(0)

  /** Nettoie l'état de l'exécution et invalide toute recherche en cours. */
  const resetExecution = () => {
    runIdRef.current += 1
    runner.cancel()
    setStatus('idle')
    setErrorMessage(null)
    setSolutions(null)
    setDifferences(null)
    setStats(null)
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

  const runVerify = () => {
    if (!grid || !size || status === 'running') {
      return
    }
    const id = ++runIdRef.current
    setStatus('running')
    setErrorMessage(null)
    runner
      .run({ algorithm: 'uniqueness', grid, size })
      .then((response) => {
        if (id !== runIdRef.current) {
          return
        }
        if (response.status === 'solved') {
          setStatus('error')
          setErrorMessage('Résultat inattendu du worker de vérification.')
          return
        }
        setStatus(response.status)
        setSolutions(response.solutions ?? null)
        setDifferences(response.differences ?? null)
        setStats(response.stats ?? null)
      })
      .catch((error: unknown) => {
        if (id !== runIdRef.current) {
          return
        }
        setStatus('error')
        setErrorMessage(
          error instanceof Error ? error.message : 'Erreur inattendue lors de la vérification.',
        )
      })
  }

  const given = grid ? grid.map((value) => value !== 0) : undefined

  return (
    <section className="screen">
      <h2>Vérifier</h2>

      <GridInput size={size} onSizeChange={handleChangeSize} onApply={applyGrid} />

      <div className="screen-controls">
        <div className="screen-actions">
          <button
            type="button"
            className="screen-action screen-action--primary"
            onClick={runVerify}
            disabled={!grid || !size || status === 'running'}
          >
            Vérifier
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
          Vérification en cours…
        </div>
      )}

      {status !== 'idle' && status !== 'running' && status !== 'error' && (
        <UniquenessResult result={status} stats={stats ?? undefined} />
      )}

      {status === 'error' && (
        <div className="screen-status screen-status--error" role="status">
          {errorMessage}
        </div>
      )}

      {grid &&
        size &&
        (status === 'unique' && solutions && solutions.length > 0 ? (
          <SolutionDisplay grid={solutions[0]} size={size} given={given} />
        ) : status === 'multiple' && solutions && solutions.length > 1 && differences ? (
          <SolutionDiffView
            first={solutions[0]}
            second={solutions[1]}
            size={size}
            differences={differences}
          />
        ) : (
          <SolutionDisplay
            grid={grid}
            size={size}
            given={given}
            conflicts={status === 'invalid' ? cellsInConflict(grid, size) : undefined}
          />
        ))}
    </section>
  )
}
