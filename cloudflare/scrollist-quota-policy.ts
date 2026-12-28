/** YouTube search.list has a daily project quota, reset at midnight Pacific. */
const pacific = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit',
})

export type QuotaDecision = 'allowed' | 'account' | 'shared'
export interface ScrollistQuotaConfig {
  SCROLLIST_DAILY_SEARCH_LIMIT?: string
  SCROLLIST_ACCOUNT_DAILY_SEARCH_LIMIT?: string
}

function positiveLimit(value: string | undefined, fallback: number) {
  if (value === undefined) return fallback
  const number = Number(value)
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(number) || number < 1) {
    throw new Error('Invalid Scrollist daily search limit')
  }
  return number
}

export function scrollistQuotaLimits(config: ScrollistQuotaConfig) {
  const shared = positiveLimit(config.SCROLLIST_DAILY_SEARCH_LIMIT, 100)
  const account = positiveLimit(config.SCROLLIST_ACCOUNT_DAILY_SEARCH_LIMIT, 20)
  return { shared, account: Math.min(account, shared) }
}

export interface QuotaCounter {
  beginDay(day: string): void
  get(key: string): number
  set(key: string, count: number): void
}

/** The caller must perform this entire operation atomically. */
export function reserveSearch(counter: QuotaCounter, userId: string,
  limits: ReturnType<typeof scrollistQuotaLimits>, now = new Date()): QuotaDecision {
  counter.beginDay(pacific.format(now))
  const userKey = 'account:' + userId
  const userCount = counter.get(userKey)
  const sharedCount = counter.get('shared')
  if (userCount >= limits.account) return 'account'
  if (sharedCount >= limits.shared) return 'shared'
  counter.set(userKey, userCount + 1)
  counter.set('shared', sharedCount + 1)
  return 'allowed'
}

/** Single-process fallback for local Node hosting; never used by Workers. */
export function createMemoryQuotaCounter(): QuotaCounter {
  let currentDay = ''
  const counts = new Map<string, number>()
  return {
    beginDay(day) {
      if (day !== currentDay) {
        counts.clear()
        currentDay = day
      }
    },
    get: key => counts.get(key) ?? 0,
    set: (key, count) => { counts.set(key, count) },
  }
}
