export type Video = {
  id: string
  snippet: { description?: string; tags?: string[]; publishedAt: string; title: string; channelTitle: string; liveBroadcastContent: string }
  player: { embedWidth?: string; embedHeight?: string }
  statistics?: { viewCount?: string; likeCount?: string }
  status: { containsSyntheticMedia?: boolean; embeddable: boolean; privacyStatus: string }
  contentDetails: { duration: string; contentRating?: { ytRating?: string } }
}

function taggedAI(video: Video) {
  if (video.status.containsSyntheticMedia) return true
  const { title, description = '', tags = [] } = video.snippet
  const label = /(?:#|\b)(?:a\.?i\.?(?:[\s_-]?(?:generated|art|video|voice|animation|shorts?|content|tools?|artwork|music|videos))?|artificial[\s_-]?intelligence|generativeai|chatgpt|genai)\b/i
  if (tags.some(tag => label.test(tag))) return true
  const text = title + '\n' + description
  return (text.match(/#[\p{L}\p{N}_-]+/gu) || []).some(tag => label.test(tag)) ||
    /\b(?:ai[\s_-]?(?:generated|created|made|voiced)|(?:generated|made|created) (?:with|by|using) (?:an? )?ai)\b/i.test(text)
}

export function selectShorts(ids: string[], items: Video[]) {
  const videos = new Map(items.map(video => [video.id, video]))
  const candidates = ids.flatMap(id => {
    const video = videos.get(id)
    if (!video || taggedAI(video) || !video.status.embeddable || video.status.privacyStatus !== 'public' ||
        video.snippet.liveBroadcastContent !== 'none' || video.contentDetails.contentRating?.ytRating === 'ytAgeRestricted') return []
    // Data API has no Shorts flag. Require a known vertical or square player.
    const width = Number(video.player?.embedWidth)
    const height = Number(video.player?.embedHeight)
    if (!(width > 0 && height >= width)) return []
    const limit = video.snippet.publishedAt >= '2024-10-15' ? 180 : 60
    const duration = /^PT(?:(\d+)M)?(?:(\d+)S)?$/.exec(video.contentDetails.duration)
    if (!duration || Number(duration[1] || 0) * 60 + Number(duration[2] || 0) > limit) return []
    return [video]
  })

  // Take turns between the two rankings. Stable ties preserve search relevance.
  const byViews = [...candidates].sort((a, b) => Number(b.statistics?.viewCount ?? 0) - Number(a.statistics?.viewCount ?? 0))
  const byLikes = [...candidates].sort((a, b) => Number(b.statistics?.likeCount ?? 0) - Number(a.statistics?.likeCount ?? 0))
  const ranked = new Set<Video>()
  for (const [index, video] of byViews.entries()) {
    ranked.add(video)
    ranked.add(byLikes[index]!)
  }
  return Array.from(ranked, ({ id, snippet }) => ({ id, title: snippet.title, channel: snippet.channelTitle }))
}
