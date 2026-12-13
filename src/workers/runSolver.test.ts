import { describe, expect, it, beforeEach, afterEach } from 'vitest'
import { SolverRunner } from './runSolver'
import type { SolverRequest } from './runSolver'

/** Faux Worker pour tester la façade côté main thread sans navigateur. */
class FakeWorker {
  static instances: FakeWorker[] = []
  url: URL
  opts: { type: string }
  lastMessage: unknown = null
  terminated = false
  private onMessageHandler?: (e: { data?: unknown }) => void
  private onErrorHandler?: (e: { error?: Error }) => void

  constructor(url: URL, opts: { type: string }) {
    this.url = url
    this.opts = opts
    FakeWorker.instances.push(this)
  }

  postMessage(msg: unknown): void {
    this.lastMessage = msg
  }

  addEventListener(type: string, handler: (e: { data?: unknown; error?: Error }) => void): void {
    if (type === 'message') {
      this.onMessageHandler = handler
    }
    if (type === 'error') {
      this.onErrorHandler = handler
    }
  }

  removeEventListener(): void {}

  terminate(): void {
    this.terminated = true
  }

  /** Simule le worker qui renvoie un message. */
  simulateMessage(data: unknown): void {
    this.onMessageHandler?.({ data })
  }

  /** Simule le worker qui renvoie une erreur. */
  simulateError(error: Error): void {
    this.onErrorHandler?.({ error })
  }
}

const GRID_4x4 = [1, 2, 3, 4, 3, 4, 1, 2, 2, 3, 4, 1, 4, 1, 2, 3]
const SOLUTION_4x4 = [1, 2, 3, 4, 3, 4, 1, 2, 2, 3, 4, 1, 4, 1, 2, 3]
const baseReq: SolverRequest = { algorithm: 'iterative', grid: GRID_4x4, size: 4 }

describe('SolverRunner', () => {
  beforeEach(() => {
    globalThis.Worker = FakeWorker as unknown as typeof Worker
    FakeWorker.instances = []
  })
  afterEach(() => {
    delete (globalThis as Record<string, unknown>).Worker
  })

  it('expose run, cancel et terminate', () => {
    const runner = new SolverRunner()
    expect(typeof runner.run).toBe('function')
    expect(typeof runner.cancel).toBe('function')
    expect(typeof runner.terminate).toBe('function')
  })

  it('run : crée un worker module et envoie la demande', async () => {
    const runner = new SolverRunner()
    const promise = runner.run(baseReq)
    const worker = FakeWorker.instances[0]
    expect(worker).toBeTruthy()
    expect(worker.opts.type).toBe('module')
    expect(worker.lastMessage).toEqual({
      algorithm: 'iterative',
      grid: GRID_4x4,
      size: 4,
    })
    worker.simulateMessage({
      status: 'solved',
      solutions: [SOLUTION_4x4],
      stats: { timeMs: 1, candidatesExplored: 2, backtracks: 0 },
    })
    const result = await promise
    expect(result.status).toBe('solved')
    expect(result.solutions).toEqual([SOLUTION_4x4])
    expect(result.stats).toEqual({ timeMs: 1, candidatesExplored: 2, backtracks: 0 })
    expect(worker.terminated).toBe(true)
  })

  it('run : renvoie le statut d’unicité avec differences', async () => {
    const runner = new SolverRunner()
    const promise = runner.run({ algorithm: 'uniqueness', grid: GRID_4x4, size: 4 })
    const worker = FakeWorker.instances[0]
    worker.simulateMessage({
      status: 'unique',
      solutions: [SOLUTION_4x4],
      stats: { timeMs: 1, candidatesExplored: 2, backtracks: 0 },
      differences: null,
    })
    const result = await promise
    expect(result.status).toBe('unique')
    expect(result.differences).toBe(null)
  })

  it('cancel : envoie un message cancel (algorithme non synchrone)', async () => {
    const runner = new SolverRunner()
    const promise = runner.run(baseReq)
    const worker = FakeWorker.instances[0]
    runner.cancel()
    expect(worker.lastMessage).toEqual({})
    worker.simulateMessage({ status: 'cancelled' })
    const result = await promise
    expect(result.status).toBe('cancelled')
  })

  it('cancel : termine le worker pour l’algorithme récursif (synchrones)', async () => {
    const runner = new SolverRunner()
    const promise = runner.run({ algorithm: 'recursive', grid: GRID_4x4, size: 4 })
    const worker = FakeWorker.instances[0]
    runner.cancel()
    // Le worker est terminé pour garantir l’arrêt.
    expect(worker.terminated).toBe(true)
    const result = await promise
    expect(result.status).toBe('cancelled')
  })

  it('terminate : résout la recherche en cours en cancelled', async () => {
    const runner = new SolverRunner()
    const promise = runner.run(baseReq)
    const worker = FakeWorker.instances[0]
    runner.terminate()
    const result = await promise
    expect(result.status).toBe('cancelled')
    expect(worker.terminated).toBe(true)
  })

  it('run : refuse une deuxième recherche en cours', () => {
    const runner = new SolverRunner()
    runner.run(baseReq)
    expect(() => runner.run(baseReq)).toThrow()
  })

  it('run : rejette si le worker renvoie une erreur', async () => {
    const runner = new SolverRunner()
    const promise = runner.run(baseReq)
    const worker = FakeWorker.instances[0]
    worker.simulateError(new Error('boom'))
    await expect(promise).rejects.toThrow('boom')
  })
})
