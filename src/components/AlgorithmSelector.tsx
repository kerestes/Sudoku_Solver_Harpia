import type { SolverAlgorithm } from '../workers/protocol'

/**
 * Sélecteur d'algorithme de résolution pour l'écran « Résoudre » (T09).
 *
 * Trois algorithmes Dancing Links proposés :
 * - récursif (synchron),
 * - non récursif (itératif),
 * - parallèle non récursif.
 *
 * L'algorithme `uniqueness` du protocole worker est exclu : il sert à l'écran
 * « Vérifier » (T10) et n'est pas un choix de résolution.
 */

/** Algorithmes de résolution sélectionnables. */
export type SolveAlgorithm = Exclude<SolverAlgorithm, 'uniqueness'>

const ALGORITHMS: readonly { id: SolveAlgorithm; label: string }[] = [
  { id: 'recursive', label: 'Dancing Links récursif' },
  { id: 'iterative', label: 'Dancing Links non récursif' },
  { id: 'parallel', label: 'Dancing Links parallèle non récursif' },
]

export interface AlgorithmSelectorProps {
  value: SolveAlgorithm
  onChange: (algorithm: SolveAlgorithm) => void
}

export default function AlgorithmSelector({ value, onChange }: AlgorithmSelectorProps) {
  return (
    <fieldset className="algorithm-select">
      <legend className="algorithm-select__label">Algorithme</legend>
      {ALGORITHMS.map(({ id, label }) => (
        <label key={id} className="algorithm-select__option">
          <input
            type="radio"
            name="algorithm-select"
            value={id}
            checked={value === id}
            onChange={() => onChange(id)}
          />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  )
}
