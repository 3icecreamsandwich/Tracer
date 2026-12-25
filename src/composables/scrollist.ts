import { getSupabaseClient } from './auth/client'
import { appUrl } from './platform/web'
import { hasTauriRuntime } from './tauri'

export type Clip = { id: string; title: string; channel: string }
export type Card = { topic: string; clip?: Clip; question?: string; solution?: string }

const quizzes: Record<string, [string, string]> = {
  derivatives: ['What is the derivative of x³ at x = 2?', '12. The derivative is 3x², so substitute 2 to get 3 × 4.'],
  'cell division': ['How many daughter cells does mitosis followed by cytokinesis produce?', 'Two, each with the same chromosome count as the parent cell.'],
  photosynthesis: ['Which molecule supplies the oxygen released during photosynthesis?', 'Water. Light energy drives the splitting of water in photosystem II.'],
  'newton’s laws': ['A net force of 12 N acts on a 3 kg object. What is its acceleration?', '4 m/s². Divide the net force by the mass.'],
  'world war i': ['Which assassination triggered the July Crisis of 1914?', 'The assassination of Archduke Franz Ferdinand in Sarajevo.'],
  probability: ['You flip a fair coin twice. What is the probability of exactly one head?', '½. Two of the four equally likely outcomes have exactly one head.'],
  'geometric series': ['What is the sum of 1 + ½ + ¼ + …?', '2. Divide the first term by one minus the common ratio.'],
}

export function makeFeed(groups: { topic: string; clips: Clip[] }[]) {
  const seen = new Set<string>()
  const cards: Card[] = []
  const queues = groups.map(({ topic, clips }) => {
    const items: Card[] = []
    for (const clip of clips) {
      if (seen.has(clip.id)) continue
      seen.add(clip.id)
      items.push({ topic, clip })
    }
    return items
  })
  const prompts = [
    (topic: string) => `How would you explain ${topic} to a classmate in one sentence?`,
    (topic: string) => `Give one example of ${topic} and explain what makes it a good example.`,
    (topic: string) => `What is one common misunderstanding about ${topic}? How would you correct it?`,
  ]
  for (let index = 0; queues.some(queue => index < queue.length); index++) {
    for (const queue of queues) {
      const item = queue[index]
      if (!item) continue
      cards.push(item)
      if ((index + 1) % 3 !== 0 && !(queue.length < 3 && index === queue.length - 1)) continue
      const round = Math.floor(index / 3)
      const quiz = quizzes[item.topic.toLowerCase().replaceAll("'", "’")]
      const prompt = prompts[round - (quiz ? 1 : 0)]
      if (quiz && !round) cards.push({ topic: item.topic, question: quiz[0], solution: quiz[1] })
      else if (prompt) cards.push({ topic: item.topic, question: prompt(item.topic) })
    }
  }
  return cards
}

export async function loadClips(topic: string, signal: AbortSignal) {
  const { data } = await getSupabaseClient().auth.getSession()
  if (!data.session) throw new Error('Sign in to Tracer to start your feed.')
  const native = hasTauriRuntime()
  const gateway = new URL(import.meta.env.VITE_TRACER_AI_GATEWAY_URL || 'https://app.tracerquiz.com')
  if (native && gateway.protocol !== 'https:' && !import.meta.env.DEV) throw new Error('A secure gateway is required.')
  const request = native ? (await import('@tauri-apps/plugin-http')).fetch : fetch
  const response = await request(native ? new URL('/api/scrollist', gateway).href : appUrl('api/scrollist'), {
    method: 'POST', signal,
    headers: { Authorization: 'Bearer ' + data.session.access_token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, language: document.documentElement.lang.split('-')[0] }),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || !Array.isArray(result)) throw new Error(result?.statusMessage || 'Could not load YouTube videos.')
  return { topic, clips: result as Clip[], owner: data.session.user.id }
}
