import { createError, type H3Event } from 'h3'
import { webBindings } from './web-config'
import { createMemoryQuotaCounter, reserveSearch, scrollistQuotaLimits, type QuotaDecision } from '../../cloudflare/scrollist-quota-policy'

const localQuota = createMemoryQuotaCounter()

export async function reserveScrollistSearch(event: H3Event, userId: string) {
  let decision: QuotaDecision
  try {
    const bindings = webBindings(event)
    if (bindings) {
      // All regions must reserve against the same persistent object. Never fall
      // back to a per-isolate counter if the production binding is unavailable.
      decision = await bindings.SCROLLIST_QUOTA.getByName('youtube-search').reserve(userId)
    } else {
      decision = reserveSearch(localQuota, userId, scrollistQuotaLimits(process.env))
    }
  } catch {
    throw createError({ statusCode: 503, statusMessage: 'YouTube search is temporarily unavailable.' })
  }
  if (decision === 'allowed') return
  if (decision === 'account') {
    throw createError({ statusCode: 429, statusMessage: 'Your daily limit for new study topics has been reached. Try again tomorrow.' })
  }
  if (decision === 'shared') {
    throw createError({ statusCode: 429, statusMessage: 'The daily YouTube search limit has been reached. Try again tomorrow.' })
  }
  throw createError({ statusCode: 503, statusMessage: 'YouTube search is temporarily unavailable.' })
}
