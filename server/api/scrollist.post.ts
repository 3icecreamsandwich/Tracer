import { createError, defineEventHandler, readBody, type H3Event } from 'h3'
import { authenticatedWebContext } from '../utils/web-auth'
import { webBindings } from '../utils/web-config'
import { reserveScrollistSearch } from '../utils/scrollist-quota'

import { selectShorts, type Video } from '../utils/scrollist'

async function youtube<T>(key: string, endpoint: string, params: Record<string, string>): Promise<T> {
  const response = await fetch('https://www.googleapis.com/youtube/v3/' + endpoint + '?' + new URLSearchParams(params), {
    headers: { 'X-Goog-Api-Key': key },
    signal: AbortSignal.timeout(10000),
  }).catch(() => null)
  if (!response?.ok) {
    const reason = await response?.json().catch(() => null)
    const quota = response?.status === 429 || reason?.error?.errors?.some((error: { reason: string }) => /quota|rateLimit/i.test(error.reason))
    throw createError({
      statusCode: quota ? 429 : 502,
      statusMessage: quota ? 'YouTube search limit reached. Try again later.' : 'YouTube search is unavailable. Please try again later.',
    })
  }
  return response.json()
}

// Cache only public metadata. Never include the request, credentials or user ID in the cache.
const search = defineCachedFunction(async (event: H3Event, topic: string, language: string, key: string, userId: string) => {
  // This callback only runs on a cache miss. Count attempts even if YouTube fails.
  await reserveScrollistSearch(event, userId)
  const results = await youtube<{ items: { id: { videoId: string } }[] }>(key, 'search', {
    part: 'snippet', type: 'video', q: topic + ' #shorts', videoDuration: 'short',
    videoEmbeddable: 'true', videoSyndicated: 'true', safeSearch: 'strict',
    maxResults: '50', relevanceLanguage: language, fields: 'items(id/videoId)',
  })
  const ids = results.items.map(item => item.id.videoId)
  if (!ids.length) return []
  const details = await youtube<{ items: Video[] }>(key, 'videos', {
    part: 'snippet,contentDetails,status,player,statistics',
    fields: 'items(id,snippet(title,channelTitle,publishedAt,liveBroadcastContent,tags,description),status(embeddable,privacyStatus,containsSyntheticMedia),contentDetails(duration,contentRating/ytRating),player(embedWidth,embedHeight),statistics(viewCount,likeCount))', maxHeight: '720', id: ids.join(','),
  })
  return selectShorts(ids, details.items)
}, {
  name: 'scrollist-ranked-shorts-v2', maxAge: 86400, swr: false,
  getKey: (_event, topic, language) => language + '-' + encodeURIComponent(topic),
})

export default defineEventHandler(async event => {
  const { userId } = await authenticatedWebContext(event)
  const env = webBindings(event) as { YOUTUBE_API_KEY?: string } | undefined
  const key = env?.YOUTUBE_API_KEY || process.env.YOUTUBE_API_KEY
  if (!key) throw createError({ statusCode: 503, statusMessage: 'YouTube search is not configured on this server.' })
  const body = await readBody(event)
  const topic = typeof body?.topic === 'string' ? body.topic.trim().replace(/\s+/g, ' ').toLowerCase() : ''
  if (!topic || topic.length > 100) throw createError({ statusCode: 400, statusMessage: 'Enter a topic of up to 100 characters.' })
  const language = typeof body.language === 'string' && /^[a-z]{2}$/.test(body.language) ? body.language : 'en'
  return search(event, topic, language, key, userId)
})
