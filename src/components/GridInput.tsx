import { useState } from 'react'
import { detectSize, parseGridString } from '../engine/parse'
import { loadPuzzles, type Puzzle } from '../engine/puzzles'
import { SIZES, type SudokuSize } from '../engine/sizes'

/**
 * Saisie de grille pour l'écran « Résoudre » (T09).
 *
 * Trois méthodes de saisie :
 * - **manuelle** : le texte est parsé via `parseGridString` avec la dimension
 *   choisie (ou détectée automatiquement depuis la longueur du texte) ;
 * - **prédéfinie** : une grille préchargée (`loadPuzzles`) est sélectionnée ;
 * - **fichier** : un fichier `.txt` contenant la grille est importé via
 *   FileReader.
 *
 * Le composant est contrôlé : il ne fait que demander à l'écran d'appliquer
 * une grille valide (`onApply`).
 */

export type GridInputMethod = 'manual' | 'preset' | 'file'

const METHOD_LABELS: Record<GridInputMethod, string> = {
  manual: 'Saisie manuelle',
  preset: 'Prédéfinie',
  file: 'Importer un fichier',
}

const DIFFICULTY_LABELS: Record<string, string> = {
  facile: 'Facile',
  moyen: 'Moyen',
  difficile: 'Difficile',
  expert: 'Expert',
  normal: 'Normal',
}

export interface GridInputProps {
  /** Dimension choisie, ou `null` si la détection automatique est active. */
  size: SudokuSize | null
  /** Change la dimension (`null` = auto). */
  onSizeChange: (size: SudokuSize | null) => void
  /** Applique une grille valide (parseée) à l'écran. */
  onApply: (grid: number[], size: SudokuSize) => void
}

export default function GridInput({ size, onSizeChange, onApply }: GridInputProps) {
  const [method, setMethod] = useState<GridInputMethod>('manual')
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)

  const puzzles = size !== null ? loadPuzzles(size) : []

  /** Parse le texte avec la dimension choisie (ou auto-détectée). */
  const applyText = (rawText: string) => {
    const targetSize = size ?? detectSize(rawText)
    if (targetSize === null) {
      setError('Dimension non reconnue : 4×4, 9×9, 16×16 ou 25×25.')
      return
    }
    const grid = parseGridString(rawText, targetSize)
    if (!grid) {
      setError(
        `Grille invalide pour la dimension ${targetSize}×${targetSize} (format inconnu ou valeur hors domaine).`,
      )
      return
    }
    setError(null)
    onApply(grid, targetSize)
  }

  /** Charge une grille prédéfinie de la dimension choisie. */
  const applyPreset = (puzzle: Puzzle) => {
    if (size === null) {
      return
    }
    const grid = parseGridString(puzzle.grid, size)
    if (!grid) {
      return
    }
    setError(null)
    onApply(grid, size)
  }

  /** Lit un fichier texte et parse son contenu comme une grille. */
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }
    const reader = new FileReader()
    reader.onload = () => applyText(String(reader.result))
    reader.onerror = () => setError('Impossible de lire le fichier sélectionné.')
    reader.readAsText(file)
  }

  return (
    <div className="grid-input">
      <div className="grid-input__controls">
        <div className="grid-input__control">
          <label className="grid-input__label" htmlFor="grid-input-size">
            Dimension
          </label>
          <select
            id="grid-input-size"
            className="grid-input__select"
            value={size ?? 'auto'}
            onChange={(event) =>
              onSizeChange(
                event.target.value === 'auto' ? null : (Number(event.target.value) as SudokuSize),
              )
            }
          >
            <option value="auto">Auto (détecter)</option>
            {SIZES.map((s) => (
              <option key={s} value={s}>
                {`${s}×${s}`}
              </option>
            ))}
          </select>
        </div>

        <div className="grid-input__tabs" role="tablist" aria-label="Méthode de saisie">
          {Object.entries(METHOD_LABELS).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`grid-input-tab-${id}`}
              aria-selected={method === id}
              className={`grid-input__tab${method === id ? ' grid-input__tab--active' : ''}`}
              onClick={() => setMethod(id as GridInputMethod)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {method === 'manual' && (
        <div className="grid-input__panel">
          <label className="grid-input__label" htmlFor="grid-input-text">
            Grille
          </label>
          <textarea
            id="grid-input-text"
            className="grid-input__textarea"
            rows={4}
            placeholder="Collez ou saisissez la grille (0, . ou - = vide)"
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              setError(null)
            }}
          />
          <button type="button" className="screen-action" onClick={() => applyText(text)}>
            Appliquer
          </button>
        </div>
      )}

      {method === 'preset' && (
        <div className="grid-input__panel">
          {size === null ? (
            <p className="grid-input__hint">
              Choisissez d&apos;abord une dimension pour charger une grille prédéfinie.
            </p>
          ) : (
            <div className="grid-input__presets">
              {puzzles.map((puzzle, index) => (
                <button
                  key={index}
                  type="button"
                  className="grid-input__preset"
                  onClick={() => applyPreset(puzzle)}
                >
                  G{index + 1} · {DIFFICULTY_LABELS[puzzle.difficulty]}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {method === 'file' && (
        <div className="grid-input__panel">
          <label className="grid-input__label" htmlFor="grid-input-file">
            Fichier (.txt)
          </label>
          <input
            id="grid-input-file"
            type="file"
            accept=".txt"
            className="grid-input__file"
            data-testid="grid-input-file"
            onChange={handleFileChange}
          />
        </div>
      )}

      {error && (
        <p className="grid-input__error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
