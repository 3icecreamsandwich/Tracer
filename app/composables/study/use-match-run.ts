import { computed, ref, shallowRef, type Ref } from "vue"
import type { FlashcardSet, Uuid } from "../db/types"
import { generateMatchTiles, type MatchTile } from "../match/generator"
import { formatMatchTime, MATCH_DURATION_MS } from "../match/timer"
import { createRandomSeed } from "../random"

type MatchRunOptions = {
  set: Readonly<Ref<FlashcardSet | null>>
  baseSeed: Readonly<Ref<number | null>>
  onStart: () => void
  onAnswer: (correct: boolean) => void
  onFinish: (result: { completed?: boolean; durationMs: number }) => unknown
}

export function useMatchRun({ set, baseSeed, onStart, onAnswer, onFinish }: MatchRunOptions) {
  const matchPairsRequested = 8
  const matchBusy = ref(false)
  const matchError = ref<string | null>(null)
  const matchRunCounter = ref(0)
  const matchTiles = ref<MatchTile[]>([])
  const matchStartedAtMs = ref<number | null>(null)
  const matchEndedAtMs = ref<number | null>(null)
  const matchElapsedTimeMs = ref(0)
  const matchTimerHandle = shallowRef<number | null>(null)
  const matchSelectedTileIds = ref<string[]>([])
  const matchMatchedPairIds = ref<Set<Uuid>>(new Set())
  const matchAttemptsCount = ref(0)
  const matchMissedCounts = ref<Record<string, number>>({})
  const matchCorrectAttemptsCount = ref(0)
  const matchMemoryMode = ref(false)

  const matchPairsTarget = computed(() => {
    const s = set.value
    const available = s?.terms?.length ?? 0
    return Math.min(matchPairsRequested, available)
  })

  const matchIsRunning = computed(
    () => matchStartedAtMs.value !== null && matchEndedAtMs.value === null,
  )
  const matchIsFinished = computed(
    () => matchStartedAtMs.value !== null && matchEndedAtMs.value !== null,
  )
  const matchMatchedPairsCount = computed(() => matchMatchedPairIds.value.size)

  const matchTopline = computed(() => {
    const pairs = `${matchMatchedPairsCount.value}/${matchPairsTarget.value}`
    return `Time: ${formatMatchTime(matchElapsedTimeMs.value)} · Matched: ${pairs}`
  })

  const matchAccuracyText = computed(() => {
    const attempts = matchAttemptsCount.value
    if (attempts <= 0) return "0% (0/0)"
    const pct = Math.round((matchCorrectAttemptsCount.value / attempts) * 100)
    return `${pct}% (${matchCorrectAttemptsCount.value}/${attempts})`
  })

  const matchTimeText = computed(() => {
    return formatMatchTime(matchElapsedTimeMs.value)
  })

  function matchSeed() {
    const s = baseSeed.value
    if (s !== null) return s + matchRunCounter.value
    return createRandomSeed() ^ (matchRunCounter.value * 2654435761)
  }

  function clearMatchTimer() {
    const handle = matchTimerHandle.value
    if (handle !== null) {
      window.clearInterval(handle)
      matchTimerHandle.value = null
    }
  }

  function matchComputeElapsedMs(nowMs: number) {
    const start = matchStartedAtMs.value
    if (start === null) return 0
    return Math.max(0, nowMs - start)
  }

  function matchStop(reason: "completed" | "timeout") {
    if (matchEndedAtMs.value !== null) return
    const now = Date.now()
    matchEndedAtMs.value = now
    matchElapsedTimeMs.value = matchComputeElapsedMs(now)
    clearMatchTimer()

    matchSelectedTileIds.value = []
    matchBusy.value = false
    void onFinish({
      completed: reason === "completed",
      durationMs: matchElapsedTimeMs.value,
    })
  }

  function startMatchTimer() {
    clearMatchTimer()
    matchTimerHandle.value = window.setInterval(() => {
      const now = Date.now()
      matchElapsedTimeMs.value = matchComputeElapsedMs(now)
      // Stop if elapsed time reaches 10 minutes
      if (matchElapsedTimeMs.value >= MATCH_DURATION_MS) {
        matchElapsedTimeMs.value = MATCH_DURATION_MS
        matchStop("timeout")
      }
    }, 16)
  }

  function resetMatchStateForRun() {
    matchError.value = null
    matchBusy.value = false
    matchSelectedTileIds.value = []
    matchMatchedPairIds.value = new Set()
    matchMissedCounts.value = {}
    matchAttemptsCount.value = 0
    matchCorrectAttemptsCount.value = 0
    matchStartedAtMs.value = null
    matchEndedAtMs.value = null
    matchElapsedTimeMs.value = 0
    clearMatchTimer()
  }

  function matchPrepareTiles(s: FlashcardSet) {
    const seed = matchSeed()
    matchTiles.value = generateMatchTiles(s.terms, {
      seed,
      pairCount: matchPairsTarget.value,
    })
  }

  function startMatch() {
    const s = set.value
    if (!s) return
    resetMatchStateForRun()
    matchPrepareTiles(s)
    if (matchTiles.value.length === 0) {
      matchError.value = "No cards available."
      return
    }
    matchStartedAtMs.value = Date.now()
    matchElapsedTimeMs.value = 0
    onStart()
    startMatchTimer()
  }

  function restartMatchRun() {
    void onFinish({ durationMs: matchElapsedTimeMs.value })
    matchRunCounter.value += 1
    resetMatchStateForRun()
    if (set.value) matchPrepareTiles(set.value)
  }

  function matchIsTileRevealed(tile: MatchTile) {
    // If memory mode is off, always reveal (show content)
    if (!matchMemoryMode.value) {
      return true
    }
    // In memory mode, only reveal if matched or selected
    if (matchMatchedPairIds.value.has(tile.pairId)) return true
    if (matchSelectedTileIds.value.includes(tile.id)) return true
    return false
  }

  function matchTileDisabled(tile: MatchTile) {
    if (!matchIsRunning.value) return true
    if (matchEndedAtMs.value !== null) return true
    if (matchMatchedPairIds.value.has(tile.pairId)) return true
    if (
      matchSelectedTileIds.value.length >= 2 &&
      !matchSelectedTileIds.value.includes(tile.id)
    )
      return true
    return false
  }

  function matchTileClass(tile: MatchTile) {
    const matched = matchMatchedPairIds.value.has(tile.pairId)
    const selected = matchSelectedTileIds.value.includes(tile.id)
    const revealed = matchIsTileRevealed(tile)
    if (matched) {
      return "!border-emerald-600 !bg-emerald-50 !text-emerald-950 !opacity-100 ring-2 ring-emerald-200 dark:!border-emerald-500 dark:!bg-emerald-950/40 dark:!text-emerald-100"
    }
    if (selected && matchBusy.value) {
      return "!border-red-600 !bg-red-50 !text-red-950 !opacity-100 ring-2 ring-red-200 dark:border-red-500 dark:bg-red-950/60 dark:text-red-50 dark:ring-red-700/80"
    }
    if (selected) {
      return "border-slate-400 bg-slate-100 text-slate-900 ring-1 ring-slate-400 dark:border-slate-500 dark:bg-slate-700 dark:text-slate-50 dark:ring-slate-500"
    }
    if (revealed) {
      return "border-transparent bg-muted text-default"
    }
    return "border-transparent bg-elevated text-transparent hover:bg-muted"
  }

  function matchFindTile(id: string) {
    return matchTiles.value.find((t) => t.id === id) ?? null
  }

  async function onMatchTileClick(tile: MatchTile) {
    if (!matchIsRunning.value) return
    if (matchEndedAtMs.value !== null) return
    if (matchMatchedPairIds.value.has(tile.pairId)) return
    if (matchSelectedTileIds.value.includes(tile.id)) {
      matchSelectedTileIds.value = matchSelectedTileIds.value.filter(
        (id) => id !== tile.id,
      )
      return
    }
    if (matchSelectedTileIds.value.length >= 2) return

    matchSelectedTileIds.value = [...matchSelectedTileIds.value, tile.id]
    if (matchSelectedTileIds.value.length < 2) return

    const [aId, bId] = matchSelectedTileIds.value
    const a = aId ? matchFindTile(aId) : null
    const b = bId ? matchFindTile(bId) : null
    if (!a || !b) {
      matchSelectedTileIds.value = []
      return
    }

    matchAttemptsCount.value += 1
    const isMatch = a.pairId === b.pairId && a.kind !== b.kind
    onAnswer(isMatch)
    if (isMatch) {
      matchCorrectAttemptsCount.value += 1
      matchMatchedPairIds.value = new Set([
        ...matchMatchedPairIds.value,
        a.pairId,
      ])
      matchSelectedTileIds.value = []
      if (
        matchMatchedPairIds.value.size >=
        Math.min(matchPairsTarget.value, Math.floor(matchTiles.value.length / 2))
      ) {
        matchBusy.value = true
        await new Promise((resolve) => window.setTimeout(resolve, 450))
        matchBusy.value = false
        matchStop("completed")
      }
      return
    }

    matchMissedCounts.value = {
      ...matchMissedCounts.value,
      [a.pairId]: (matchMissedCounts.value[a.pairId] ?? 0) + 1,
      [b.pairId]: (matchMissedCounts.value[b.pairId] ?? 0) + 1,
    }
    matchBusy.value = true
    await new Promise((r) => window.setTimeout(r, 550))
    matchBusy.value = false
    matchSelectedTileIds.value = []
  }

  function onDocumentMatchPointerDown(event: PointerEvent) {
    if (matchSelectedTileIds.value.length === 0) return
    const target = event.target
    if (!(target instanceof Element)) return
    if (target.closest('[data-match-tile="true"]')) return
    if (target.closest('button,a,input,textarea,select,[role="button"]')) return
    matchSelectedTileIds.value = []
  }

  return {
    matchView: {
      matchAttemptsCount,
      matchBusy,
      matchCorrectAttemptsCount,
      matchError,
      matchIsFinished,
      matchIsRunning,
      matchIsTileRevealed,
      matchMatchedPairsCount,
      matchMissedCounts,
      matchPairsTarget,
      matchTileClass,
      matchTileDisabled,
      matchTiles,
      matchTimeText,
      matchTopline,
      startMatch,
      restartMatchRun,
      onMatchTileClick,
    },
    matchStartedAtMs,
    matchMemoryMode,
    clearMatchTimer,
    resetMatchStateForRun,
    matchPrepareTiles,
    onDocumentMatchPointerDown,
  }
}
