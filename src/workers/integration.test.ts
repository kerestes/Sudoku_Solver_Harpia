import { describe, expect, it } from 'vitest'
import { executeRequest } from './solveWorker'
import type { RunRequest } from './protocol'
import { parseGridString } from '../engine/parse'
import { loadPuzzles } from '../engine/puzzles'
import { isValidGrid } from '../engine/sudoku'

/**
 * Tests d'intégration (T11) : exécution du **vrai moteur** à travers l'entrée
 * du worker (`executeRequest`, la même fonction que le web worker
 * `solveWorker.ts` met en œuvre). Contrairement aux tests d'écrans qui
 * utilisent un faux Worker, ces tests font tourner les algorithmes réels sur
 * les grilles prédéfinies difficiles (T06) et vérifient :
 *
 * - la cohérence des 3 algorithmes de résolution (même solution) ;
 * les performances sur les tailles difficiles (16×16, 25×25) ;
 * - que la recherche rend la main à la boucle d'événements (l'interface
 *   reste réactive pendant une recherche longue) ;
 * - l'interruption coopérative en pleine recherche (aucun résultat
 *   non concluant ne est rapporté comme absence de solution ni d'unicité) ;
 * - plusieurs exécutions successives sans rechargement.
 */

const ALGORITHMS = ['recursive', 'iterative', 'parallel'] as const

/**
 * Grilles difficiles de référence : la grille 25×25 prédéfinie (T06), une
 * grille 16×16 difficile et une grille 9×9 expert.
 */
const HARD_PUZZLES = [
  { size: 25, difficulty: 'normal', label: '25×25 prédéfini' },
  { size: 16, difficulty: 'difficile', label: '16×16 difficile' },
  { size: 9, difficulty: 'expert', label: '9×9 expert' },
] as const

/** Charge une grille prédéfinie (grille + solution connue). */
function loadHardPuzzle(size: number, difficulty: string): { grid: number[]; solution: number[] } {
  const puzzle = loadPuzzles(size).find((p) => p.difficulty === difficulty)
  if (!puzzle) {
    throw new Error(`Grille ${size}×${size} « ${difficulty} » introuvable`)
  }
  const grid = parseGridString(puzzle.grid, size)
  const solution = parseGridString(puzzle.solution, size)
  if (!grid || !solution) {
    throw new Error(`Échec du parsing de la grille ${size}×${size} « ${difficulty} »`)
  }
  return { grid, solution }
}

describe("Intégration : moteur réel via l'entrée du worker", () => {
  it.each(HARD_PUZZLES)(
    'résout la grille %s avec les 3 algorithmes (cohérents et rapides)',
    async ({ size, difficulty, label }) => {
      const { grid, solution } = loadHardPuzzle(size, difficulty)
      const solutions: number[][] = []

      for (const algorithm of ALGORITHMS) {
        const request: RunRequest = { algorithm, grid, size }
        const startTime = performance.now()
        const result = await executeRequest(request, () => false)
        const elapsedMs = performance.now() - startTime

        // La résolution s'effectue dans un temps raisonnable.
        expect(elapsedMs, `${label} (${algorithm})`).toBeLessThan(10_000)
        expect(result.status, `${label} (${algorithm})`).toBe('solved')
        expect(result.solutions, `${label} (${algorithm})`).not.toBeNull()

        // La solution est valide et identique à la solution connue.
        const found = result.solutions![0]
        expect(isValidGrid(found, size)).toBe(true)
        expect(found).toEqual(solution)
        solutions.push(found)
      }

      // Les 3 algorithmes produisent des résultats cohérents.
      expect(solutions[1]).toEqual(solutions[0])
      expect(solutions[2]).toEqual(solutions[0])
    },
  )

  it("vérifie l'unicité des grilles difficiles (écran « Vérifier »)", async () => {
    for (const { size, difficulty, label } of HARD_PUZZLES) {
      const { grid } = loadHardPuzzle(size, difficulty)
      const result = await executeRequest({ algorithm: 'uniqueness', grid, size }, () => false)
      expect(result.status, label).toBe('unique')
      expect(result.solutions?.length).toBe(1)
      expect(result.differences).toBe(null)
    }
  })

  it("l'interface reste réactive pendant une recherche longue (boucle d'événements libre)", async () => {
    const { grid } = loadHardPuzzle(16, 'difficile')
    const request: RunRequest = { algorithm: 'iterative', grid, size: 16 }

    // On ne passe pas la recherche en attente : la boucle d'événements doit
    // rester libre pendant qu'elle s'exécute.
    const promise = executeRequest(request, () => false)
    const start = performance.now()
    await new Promise((resolve) => setTimeout(resolve, 30))
    const elapsedMs = performance.now() - start
    // Si la recherche bloquait la boucle d'événements, ce timer serait
    // retardé de toute la durée de la recherche (~170 ms ici).
    expect(elapsedMs).toBeLessThan(100)

    const result = await promise
    expect(result.status).toBe('solved')
  })

  it('interrompt une recherche longue sur tous les algorithmes (aucun résultat non concluant)', async () => {
    const { grid } = loadHardPuzzle(16, 'difficile')
    // 2 000 points de décision : la recherche 16×16 difficile explore
    // ~120 000 candidats, l\'interruption est donc bien en plein search.
    for (const algorithm of ['recursive', 'iterative', 'parallel', 'uniqueness'] as const) {
      let calls = 0
      const cancel = () => {
        calls++
        return calls >= 2000
      }
      const result = await executeRequest({ algorithm, grid, size: 16 }, cancel)
      expect(result.status, algorithm).toBe('cancelled')
      // Une recherche interrompue ne rapporte jamais de solution.
      expect(result.solutions, algorithm).toBe(null)
    }
  })

  it('plusieurs exécutions successives sur la même grille (sans rechargement)', async () => {
    const { grid, solution } = loadHardPuzzle(9, 'expert')
    const request: RunRequest = { algorithm: 'iterative', grid, size: 9 }

    const first = await executeRequest(request, () => false)
    const second = await executeRequest(request, () => false)
    const third = await executeRequest(request, () => false)

    expect(first.status).toBe('solved')
    expect(second.status).toBe('solved')
    expect(third.status).toBe('solved')
    expect(second.solutions?.[0]).toEqual(first.solutions?.[0])
    expect(third.solutions?.[0]).toEqual(solution)
  })
})
