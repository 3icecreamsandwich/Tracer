import { createError, defineEventHandler, readBody } from 'h3'
import { authenticatedWebContext } from '../utils/web-auth'
import { webBindings } from '../utils/web-config'

type Video = {
  id: string
  snippet: { title: string; channelTitle: string; liveBroadcastContent: string }
  status: { embeddable: boolean; privacyStatus: string }
  contentDetails: { duration: string; contentRating?: { ytRating?: string } }
}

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
const search = defineCachedFunction(async (topic: string, language: string, key: string) => {
  const results = await youtube<{ items: { id: { videoId: string } }[] }>(key, 'search', {
    part: 'snippet', type: 'video', q: topic + ' explained', videoDuration: 'short',
    videoEmbeddable: 'true', videoSyndicated: 'true', safeSearch: 'strict',
    maxResults: '25', relevanceLanguage: language, fields: 'items(id/videoId)',
  })
  const ids = results.items.map(item => item.id.videoId)
  if (!ids.length) return []
  const details = await youtube<{ items: Video[] }>(key, 'videos', {
    part: 'snippet,contentDetails,status', id: ids.join(','),
  })
  const videos = new Map(details.items.map(video => [video.id, video]))
  return ids.flatMap(id => {
    const video = videos.get(id)
    if (!video || !video.status.embeddable || video.status.privacyStatus !== 'public' ||
        video.snippet.liveBroadcastContent !== 'none' || video.contentDetails.contentRating?.ytRating === 'ytAgeRestricted') return []
    const duration = /^PT(?:(\d+)M)?(?:(\d+)S)?$/.exec(video.contentDetails.duration)
    if (!duration || Number(duration[1] || 0) * 60 + Number(duration[2] || 0) > 180) return []
    return [{ id, title: video.snippet.title, channel: video.snippet.channelTitle }]
  })
}, {
  name: 'scrollist', maxAge: 86400, swr: false,
  getKey: (topic, language) => language + '-' + encodeURIComponent(topic),
})

export default defineEventHandler(async event => {
  await authenticatedWebContext(event)
  const env = webBindings(event) as { YOUTUBE_API_KEY?: string } | undefined
  const key = env?.YOUTUBE_API_KEY || process.env.YOUTUBE_API_KEY
  if (!key) throw createError({ statusCode: 503, statusMessage: 'YouTube search is not configured on this server.' })
  const body = await readBody(event)
  const topic = typeof body?.topic === 'string' ? body.topic.trim().replace(/\s+/g, ' ').toLowerCase() : ''
  if (!topic || topic.length > 100) throw createError({ statusCode: 400, statusMessage: 'Enter a topic of up to 100 characters.' })
  const language = typeof body.language === 'string' && /^[a-z]{2}$/.test(body.language) ? body.language : 'en'
  return search(topic, language, key)
})
