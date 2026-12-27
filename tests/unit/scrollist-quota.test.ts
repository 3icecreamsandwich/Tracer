import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryQuotaCounter, reserveSearch, scrollistQuotaLimits } from '../../cloudflare/scrollist-quota-policy'

const state = vi.hoisted(() => ({ authenticate: vi.fn(), reserve: vi.fn(), fetch: vi.fn() }))
vi.mock('../../server/utils/web-auth', () => ({ authenticatedWebContext: state.authenticate }))
// Nitro invokes its resolver only on misses and deduplicates pending requests.
vi.stubGlobal('defineCachedFunction', (resolver: (...args: any[]) => Promise<unknown>, opts: { getKey: (...args: any[]) => string }) => {
  const entries = new Map<string, Promise<unknown>>()
  return (...args: any[]) => {
    const key = opts.getKey(...args)
    if (!entries.has(key)) entries.set(key, resolver(...args).catch(error => {
      entries.delete(key)
      throw error
    }))
    return entries.get(key)
  }
})
vi.mock('h3', () => ({
  createError: (input: any) => Object.assign(new Error(input.statusMessage), input),
  defineEventHandler: (handler: unknown) => handler,
  readBody: async (event: any) => event.body,
}))

const handler = (await import('../../server/api/scrollist.post')).default
function event(topic: string, userId = 'alice', binding = true, language = 'en') {
  return {
    userId, body: { topic, language },
    context: { cloudflare: { env: {
      YOUTUBE_API_KEY: 'test-only-key',
      ...(binding ? { SCROLLIST_QUOTA: { getByName: (name: string) => {
        expect(name).toBe('youtube-search')
        return { reserve: state.reserve }
      } } } : {}),
    } } },
  } as any
}

describe('daily search allowance', () => {
  it('enforces both limits and does not consume allowance on rejection', () => {
    const counter = createMemoryQuotaCounter()
    const limits = { account: 2, shared: 3 }
    const now = new Date('2026-12-25T20:00:00Z')
    const reserve = (id: string) => reserveSearch(counter, id, limits, now)
    expect(reserve('alice')).toBe('allowed')
    expect(reserve('alice')).toBe('allowed')
    expect(reserve('alice')).toBe('account')
    expect(reserve('bob')).toBe('allowed')
    expect(reserve('carol')).toBe('shared')
    expect(counter.get('shared')).toBe(3)
  })

  it.each([
    ['2026-12-25T07:59:59Z', '2026-12-25T08:00:00Z'],
    ['2026-07-25T06:59:59Z', '2026-07-25T07:00:00Z'],
  ])('resets at midnight Pacific, including daylight saving (%s)', (before, after) => {
    const counter = createMemoryQuotaCounter()
    const limits = { account: 1, shared: 1 }
    expect(reserveSearch(counter, 'alice', limits, new Date(before))).toBe('allowed')
    expect(reserveSearch(counter, 'bob', limits, new Date(before))).toBe('shared')
    expect(reserveSearch(counter, 'alice', limits, new Date(after))).toBe('allowed')
    expect(reserveSearch(counter, 'bob', limits, new Date(after))).toBe('shared')
  })

  it('validates limits and caps the per-account limit to the shared budget', () => {
    expect(scrollistQuotaLimits({})).toEqual({ shared: 100, account: 20 })
    expect(scrollistQuotaLimits({ SCROLLIST_DAILY_SEARCH_LIMIT: '10' })).toEqual({ shared: 10, account: 10 })
    expect(() => scrollistQuotaLimits({ SCROLLIST_DAILY_SEARCH_LIMIT: '0' })).toThrow()
    expect(() => scrollistQuotaLimits({ SCROLLIST_ACCOUNT_DAILY_SEARCH_LIMIT: '1.5' })).toThrow()
  })
})

describe('Scrollist request admission', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    state.authenticate.mockImplementation(async (request) => ({ userId: request.userId }))
    state.reserve.mockResolvedValue('allowed')
    state.fetch.mockResolvedValue({ ok: true, json: async () => ({ items: [] }) })
    vi.stubGlobal('fetch', state.fetch)
  })

  it('reserves a new search once, shares cache across accounts, and keeps cached results available even when exhausted', async () => {
    await expect(handler(event(' Algebra '))).resolves.toEqual([])
    expect(state.reserve).toHaveBeenCalledExactlyOnceWith('alice')
    expect(state.fetch).toHaveBeenCalledTimes(1)
    state.reserve.mockResolvedValue('shared')
    await expect(handler(event('algebra', 'bob'))).resolves.toEqual([])
    expect(state.reserve).toHaveBeenCalledTimes(1)
    expect(state.fetch).toHaveBeenCalledTimes(1)
  })

  it('deduplicates concurrent misses and does not combine distinct languages', async () => {
    await Promise.all([handler(event('Chemistry', 'alice')), handler(event('Chemistry', 'bob'))])
    expect(state.reserve).toHaveBeenCalledTimes(1)
    await handler(event('Chemistry', 'bob', true, 'es'))
    expect(state.reserve).toHaveBeenCalledTimes(2)
    expect(state.fetch).toHaveBeenCalledTimes(2)
  })

  it('returns 429 before contacting YouTube when either allowance is exhausted', async () => {
    state.reserve.mockResolvedValueOnce('account').mockResolvedValueOnce('shared')
    await expect(handler(event('physics'))).rejects.toMatchObject({ statusCode: 429, statusMessage: expect.stringContaining('Your daily limit') })
    await expect(handler(event('history'))).rejects.toMatchObject({ statusCode: 429, statusMessage: expect.stringContaining('daily YouTube search limit') })
    expect(state.fetch).not.toHaveBeenCalled()
  })

  it('fails closed for missing or unavailable Workers quota binding', async () => {
    await expect(handler(event('biology', 'alice', false))).rejects.toMatchObject({ statusCode: 503 })
    state.reserve.mockRejectedValueOnce(new Error('unavailable'))
    await expect(handler(event('astronomy'))).rejects.toMatchObject({ statusCode: 503 })
    expect(state.fetch).not.toHaveBeenCalled()
  })

  it('does not allocate quota for invalid topics or unauthenticated users', async () => {
    await expect(handler(event(''))).rejects.toMatchObject({ statusCode: 400 })
    state.authenticate.mockRejectedValueOnce({ statusCode: 401 })
    await expect(handler(event('statistics'))).rejects.toMatchObject({ statusCode: 401 })
    expect(state.reserve).not.toHaveBeenCalled()
    expect(state.fetch).not.toHaveBeenCalled()
  })

  it('counts failed upstream attempts and does not cache the failure', async () => {
    state.fetch.mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({}) })
    await expect(handler(event('calculus'))).rejects.toMatchObject({ statusCode: 502 })
    await expect(handler(event('calculus'))).resolves.toEqual([])
    expect(state.reserve).toHaveBeenCalledTimes(2)
  })
})
