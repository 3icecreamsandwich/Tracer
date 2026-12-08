import { afterEach, expect, it, vi } from 'vitest'
import { ref, computed } from 'vue'
vi.mock('../../src/composables/platform/web', () => ({ browserStorageKey: (key: string) => key }))
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.resetModules() })
it('survives denied storage and releases tracking resources after the final consumer leaves', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('ref', ref); vi.stubGlobal('computed', computed)
  const target = new EventTarget()
  const remove = vi.spyOn(target, 'removeEventListener')
  Object.assign(target, { localStorage: { getItem: () => { throw Error('denied') }, setItem: () => { throw Error('quota') } } })
  vi.stubGlobal('window', target); vi.stubGlobal('document', Object.assign(new EventTarget(), { visibilityState: 'visible' }))
  const { startStudyStreakTracking, useStudyStreak } = await import('../../src/composables/study-streak')
  const stop = startStudyStreakTracking(() => true)
  const stopOther = startStudyStreakTracking(() => false)
  await vi.advanceTimersByTimeAsync(15000)
  expect(useStudyStreak().today.value).toBe(15)
  stop(); expect(vi.getTimerCount()).toBe(1)
  stopOther(); expect(vi.getTimerCount()).toBe(0)
  expect(remove).toHaveBeenCalledTimes(3)
  stopOther(); expect(remove).toHaveBeenCalledTimes(3)
})

it('keeps counting today after the daily streak goal is met', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('ref', ref); vi.stubGlobal('computed', computed)
  const key = new Date().toLocaleDateString('en-CA')
  const target = new EventTarget()
  Object.assign(target, { localStorage: { getItem: () => JSON.stringify({ days: { [key]: 1200 } }), setItem: () => {} } })
  vi.stubGlobal('window', target); vi.stubGlobal('document', Object.assign(new EventTarget(), { visibilityState: 'visible' }))
  const { startStudyStreakTracking, useStudyStreak } = await import('../../src/composables/study-streak')
  const stop = startStudyStreakTracking(() => true)
  await vi.advanceTimersByTimeAsync(15000)
  expect(useStudyStreak().today.value).toBe(1215)
  expect(useStudyStreak().completedToday.value).toBe(true)
  stop()
})

it('uses the same active seconds for a session and the daily total', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('ref', ref); vi.stubGlobal('computed', computed)
  const target = new EventTarget()
  Object.assign(target, { localStorage: { getItem: () => null, setItem: () => {} } })
  vi.stubGlobal('window', target); vi.stubGlobal('document', Object.assign(new EventTarget(), { visibilityState: 'visible' }))
  const { startStudyStreakTracking, useStudyStreak, activeStudySecondsSince } = await import('../../src/composables/study-streak')
  const startedAt = new Date().toISOString()
  const stop = startStudyStreakTracking(() => true)
  await vi.advanceTimersByTimeAsync(15_000)
  expect(activeStudySecondsSince(startedAt)).toBe(15)
  expect(useStudyStreak().today.value).toBe(15)
  stop()
})


it.each(['idle tick', 'tab becomes visible'])('rolls the streak over at local midnight via %s', async (trigger) => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 6, 23, 59, 55))
  vi.stubGlobal('ref', ref)
  vi.stubGlobal('computed', computed)
  const target = new EventTarget()
  const doc = Object.assign(new EventTarget(), {
    visibilityState: trigger === 'idle tick' ? 'visible' : 'hidden'
  })
  const remove = vi.spyOn(doc, 'removeEventListener')
  Object.assign(target, { localStorage: {
    getItem: () => JSON.stringify({ days: { '2026-12-05': 900, '2026-12-06': 900 } }),
    setItem: () => {}
  } })
  vi.stubGlobal('window', target)
  vi.stubGlobal('document', doc)

  const { startStudyStreakTracking, useStudyStreak } = await import('../../src/composables/study-streak')
  const stop = startStudyStreakTracking(() => false)
  try {
    const streak = useStudyStreak()
    expect(streak.today.value).toBe(900)
    expect(streak.completedToday.value).toBe(true)
    expect(streak.currentStreak.value).toBe(2)
    expect(streak.week.value.at(-1)).toMatchObject({ key: '2026-12-06', seconds: 900, today: true })

    if (trigger === 'idle tick') {
      await vi.advanceTimersByTimeAsync(15_000)
    } else {
      vi.setSystemTime(new Date(2026, 11, 7, 0, 0, 5))
      doc.visibilityState = 'visible'
      doc.dispatchEvent(new Event('visibilitychange'))
    }

    expect(streak.today.value).toBe(0)
    expect(streak.completedToday.value).toBe(false)
    expect(streak.currentStreak.value).toBe(2)
    expect(streak.week.value.at(-2)).toMatchObject({ key: '2026-12-06', seconds: 900, today: false })
    expect(streak.week.value.at(-1)).toMatchObject({ key: '2026-12-07', seconds: 0, today: true })
  } finally {
    stop()
  }
  expect(remove).toHaveBeenCalledWith('visibilitychange', expect.any(Function))
})
