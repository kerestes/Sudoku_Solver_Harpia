/**
 * Core Sudoku types shared by every screen and by the worker.
 *
 * All sizes are square (N x N) with N x N / B x B regions where B = N / sqrt(N).
 * The engine is fully generic: nothing below is specific to one size.
 */

export type Size = 4 | 9 | 16 | 25;

export const SIZES: Size[] = [4, 9, 16, 25];

export const SIZE_TO_BOX: Record<Size, number> = {
  4: 2,
  9: 3,
  16: 4,
  25: 5,
};

export const SIZES_PLAY: Size[] = [9, 16];

/** A grid is a flat array of length N*N. Value 0 = empty cell, 1..N = filled. */
export type Grid = Uint8Array;

/** Difficulty levels used by the predefined puzzle library. */
export type Difficulty = 'facile' | 'modere' | 'difficile';

export const DIFFICULTIES: Difficulty[] = ['facile', 'modere', 'difficile'];

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  facile: 'Facile',
  modere: 'Modéré',
  difficile: 'Difficile',
};

/** A predefined puzzle: givens grid + complete solution. */
export interface Puzzle {
  id: string;
  size: Size;
  difficulty: Difficulty;
  /** Givens grid, 0 = empty. */
  givens: string;
  /** Complete solution grid (same layout as givens). */
  solution: string;
}

/** Statistics reported for every solving run. */
export interface SolveStats {
  /** Wall-clock time in milliseconds. */
  timeMs: number;
  /** Number of candidate rows examined (nodes expanded in the search). */
  explored: number;
  /** Number of backtracking steps (rows abandoned after a dead end). */
  backtracks: number;
}

/** Result of solving a grid with a DLX-based engine. */
export interface SolveResult {
  status: 'solution' | 'no-solution';
  /** The complete solution grid, or null when there is no solution. */
  solution: Grid | null;
  stats: SolveStats;
}

/** Result of the uniqueness check (screen 3). */
export interface UniquenessResult {
  status:
    | 'invalid'
    | 'no-solution'
    | 'unique'
    | 'multiple';
  /** First solution found, if any. */
  solution1: Grid | null;
  /** Second solution found, if any. */
  solution2: Grid | null;
  stats: SolveStats;
}

/** Candidate-order used by the iterative DLX search. */
export type CandidateOrder = 'forward' | 'reverse';

/** A single DLX search task executed in a worker. */
export interface SearchTask {
  size: Size;
  givens: Grid;
  algorithm: 'recursive' | 'iterative';
  order: CandidateOrder;
}
