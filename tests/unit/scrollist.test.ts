import { expect, test } from 'vitest'
import { selectShorts, type Video } from '../../server/utils/scrollist'

function video(id: string, views: number, likes: number): Video {
  return {
    id,
    snippet: { title: id, channelTitle: 'Math', publishedAt: '2026-01-01', liveBroadcastContent: 'none' },
    player: { embedWidth: '405', embedHeight: '720' },
    statistics: { viewCount: String(views), likeCount: String(likes) },
    status: { embeddable: true, privacyStatus: 'public' },
    contentDetails: { duration: 'PT45S' },
  }
}

test('filters synthetic disclosures and AI tags before ranking by public views and likes', () => {
  const disclosed = video('disclosed', 500, 50)
  disclosed.status.containsSyntheticMedia = true
  const tagged = video('tagged', 400, 40)
  tagged.snippet.tags = ['AI animation']
  const hashtag = video('hashtag', 300, 30)
  hashtag.snippet.description = '#shorts #AIGenerated'
  const badge = video('Gravity [ＡＩ]', 200, 25)
  const combinedTag = video('combined', 190, 21)
  combinedTag.snippet.tags = ['AI_Generated_Video']
  const items = [disclosed, tagged, hashtag, badge, combinedTag, video('Air resistance', 99, 5), video('liked', 50, 20), video('popular', 100, 1)]
  expect(selectShorts(items.map(item => item.id), items).map(clip => clip.id))
    .toEqual(['popular', 'liked', 'Air resistance'])
})
