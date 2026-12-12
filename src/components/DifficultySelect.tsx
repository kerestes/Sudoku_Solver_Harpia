import { type PuzzleDifficulty } from '../engine/puzzles'

/**
 * Sélecteur de difficulté pour les écrans « Jouer » / « Résoudre ».
 * Affiche les quatre niveaux pour les tailles 9×9 et 16×16.
 */

const LABELS: Record<PuzzleDifficulty, string> = {
  facile: 'Facile',
  moyen: 'Moyen',
  difficile: 'Difficile',
  expert: 'Expert',
  normal: 'Normal',
}

interface DifficultySelectProps {
  value: PuzzleDifficulty
  onChange: (difficulty: PuzzleDifficulty) => void
  /** Niveaux affichés (défaut : facile/moyen/difficile/expert). */
  difficulties?: readonly PuzzleDifficulty[]
}

export default function DifficultySelect({
  value,
  onChange,
  difficulties = ['facile', 'moyen', 'difficile', 'expert'],
}: DifficultySelectProps) {
  return (
    <div className="difficulty-select">
      <label className="difficulty-select__label" htmlFor="difficulty-select">
        Difficulté
      </label>
      <select
        id="difficulty-select"
        className="difficulty-select__select"
        value={value}
        onChange={(event) => onChange(event.target.value as PuzzleDifficulty)}
      >
        {difficulties.map((difficulty) => (
          <option key={difficulty} value={difficulty}>
            {LABELS[difficulty]}
          </option>
        ))}
      </select>
    </div>
  )
}
