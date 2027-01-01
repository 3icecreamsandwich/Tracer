import { afterEach, describe, expect, it, vi } from 'vitest'
const mocks = vi.hoisted(() => ({ createWorker: vi.fn() }))
vi.mock('tesseract.js', () => ({ default: { createWorker: mocks.createWorker } }))
vi.mock('tesseract.js/dist/worker.min.js?url', () => ({ default: 'test-worker.js' }))
vi.mock('tesseract.js-core/tesseract-core-lstm.wasm.js?url', () => ({ default: 'test-core.js' }))
import { createDefaultOcrAdapter } from '../../app/composables/generate/source-extraction/ocr-adapter'

describe('generation OCR pool', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('overlaps two workers, serializes each worker, recovers after errors and terminates both', async () => {
    // Exercise the two-worker configuration independently of the CI host.
    vi.stubGlobal('navigator', { hardwareConcurrency: 8, deviceMemory: 8 })
    const releases: Array<() => void> = []
    const workers: Array<{ recognize: ReturnType<typeof vi.fn>; terminate: ReturnType<typeof vi.fn> }> = []
    mocks.createWorker.mockImplementation(async () => {
      let active = false
      const worker = {
        recognize: vi.fn(async (input: string) => {
          expect(active).toBe(false)
          active = true
          await new Promise<void>((resolve) => releases.push(resolve))
          active = false
          if (input === 'bad') throw new Error('Unreadable')
          return { data: { text: input } }
        }),
        terminate: vi.fn(async () => undefined)
      }
      workers.push(worker)
      return worker
    })
    const adapter = await createDefaultOcrAdapter()
    expect(workers).toHaveLength(0)
    const jobs = Promise.allSettled(['bad', 'second', 'third'].map((input) => adapter.recognize(input)))
    await vi.waitFor(() => expect(releases).toHaveLength(2))
    expect(workers).toHaveLength(2)
    expect(mocks.createWorker).toHaveBeenCalledWith('eng', undefined, expect.objectContaining({
      langPath: '/ocr/eng-v4',
      workerPath: 'test-worker.js',
      corePath: 'test-core.js'
    }))
    expect(workers[0]!.recognize).toHaveBeenCalledWith('bad', { rotateAuto: true })
    releases[0]!()
    await vi.waitFor(() => expect(releases).toHaveLength(3))
    releases[1]!()
    releases[2]!()
    expect(await jobs).toEqual([
      { status: 'rejected', reason: expect.any(Error) },
      { status: 'fulfilled', value: 'second' },
      { status: 'fulfilled', value: 'third' }
    ])
    await adapter.terminate!()
    expect(workers.every((worker) => worker.terminate.mock.calls.length === 1)).toBe(true)
  })
})
