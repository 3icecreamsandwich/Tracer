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
  const normalize = (text: string) => text.normalize('NFKC').replace(/\p{Cf}/gu, '').toLowerCase()
  const isLabel = (text: string) => /^(?:ai(?:generated|created|made|art|videos?|voice(?:over)?|animation|shorts?|content|tools?|artwork|music|slop|assisted|powered|edited|enhanced)*|artificialintelligence|generativeai|chatgpt|genai|syntheticmedia)$/
    .test(normalize(text).replace(/[^\p{L}\p{N}]/gu, ''))
  if (tags.some(isLabel)) return true
  const text = normalize(title + '\n' + description)
  const labels = text.match(/#[\p{L}\p{N}_-]+|\[[^\]\n]+\]|\([^)\n]+\)/gu) ?? []
  return labels.some(isLabel) ||
    /\b(?:a\.?i\.?[\s_\p{Pd}]*(?:generated|created|made|voiced|assisted|enhanced)|(?:generated|made|created|voiced) (?:with|by|using) (?:an? )?a\.?i\.?|altered or synthetic (?:content|media)|synthetic media)\b/u.test(text)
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
