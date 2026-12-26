import { reactive, ref, type Ref } from "vue"
import { beginAssignedAttempt, completeAssignedAttempt } from "../assignment-progress"
import type { AssignedMatchLeaderboardEntry } from "../classrooms"
import type { FlashcardSet } from "../db/types"
import { recordStudySession } from "../study-insights"

type TrackedSetMode = "flashcards" | "learn" | "match"

export function useStudySession(
  set: Readonly<Ref<FlashcardSet | null>>,
  assignedAssignmentId: Readonly<Ref<string | null>>,
) {
  const assignedScores = reactive<
    Record<TrackedSetMode, { correct: number; attempted: number }>
  >({
    flashcards: { correct: 0, attempted: 0 },
    learn: { correct: 0, attempted: 0 },
    match: { correct: 0, attempted: 0 },
  })
  let activeAssignedMode: TrackedSetMode | null = null
  let inlineInsightStartedAt = ""
  let inlineInsightWrite: Promise<unknown> = Promise.resolve()
  const matchLeaderboard = ref<AssignedMatchLeaderboardEntry[]>([])
  const matchLeaderboardLoading = ref(false)
  const matchLeaderboardError = ref(false)

  async function loadMatchLeaderboard() {
    const assignmentId = assignedAssignmentId.value
    if (!assignmentId) return
    matchLeaderboardLoading.value = true
    matchLeaderboardError.value = false
    try {
      const { listAssignedMatchLeaderboard } =
        await import("~/src/composables/classrooms")
      matchLeaderboard.value = await listAssignedMatchLeaderboard(assignmentId)
    } catch {
      matchLeaderboardError.value = true
    } finally {
      matchLeaderboardLoading.value = false
    }
  }

  async function finishInlineAssignedMode(
    options: {
      completed?: boolean
      durationMs?: number
    } = {},
  ) {
    const setId = set.value?.id
    if (!activeAssignedMode || !setId) return inlineInsightWrite
    const assignmentId = assignedAssignmentId.value
    const active = activeAssignedMode
    activeAssignedMode = null
    const score = assignedScores[active]
    const startedAt = inlineInsightStartedAt
    inlineInsightStartedAt = ""
    const insightWrite = startedAt
      ? recordStudySession({
          setId,
          mode: active === "learn" ? "practice" : active,
          startedAt,
          correct: score.correct,
          attempted: score.attempted,
        }).catch((error) => console.warn("Could not save study session", error))
      : undefined
    if (insightWrite) {
      const pending = Promise.all([inlineInsightWrite, insightWrite])
      inlineInsightWrite = pending
      void pending.then(() => {
        if (inlineInsightWrite === pending) inlineInsightWrite = Promise.resolve()
      })
    }
    void completeAssignedAttempt({
      assignmentId,
      setId,
      mode: active === "learn" ? "practice" : active,
      scoreEarned: score.correct,
      scorePossible: score.attempted,
      durationMs: active === "match" ? options.durationMs : undefined,
      completed: active === "match" ? options.completed === true : true,
    })
      .then(() => {
        if (active === "match" && options.completed) void loadMatchLeaderboard()
      })
      .catch((error) => console.warn("Could not submit assigned attempt", error))
    await inlineInsightWrite
  }

  function beginInlineAssignedMode(trackedMode: TrackedSetMode) {
    if (!set.value) return
    assignedScores[trackedMode] = { correct: 0, attempted: 0 }
    activeAssignedMode = trackedMode
    inlineInsightStartedAt = new Date().toISOString()
    beginAssignedAttempt({
      assignmentId: assignedAssignmentId.value,
      setId: set.value.id,
      mode: trackedMode === "learn" ? "practice" : trackedMode,
    })
  }

  function recordInlineAssignedAnswer(
    trackedMode: TrackedSetMode,
    correct: boolean,
  ) {
    if (activeAssignedMode !== trackedMode) return
    assignedScores[trackedMode].attempted += 1
    if (correct) assignedScores[trackedMode].correct += 1
  }

  function onAssignedPageHide() {
    finishInlineAssignedMode()
  }

  return {
    matchLeaderboard,
    matchLeaderboardLoading,
    matchLeaderboardError,
    loadMatchLeaderboard,
    finishInlineAssignedMode,
    beginInlineAssignedMode,
    recordInlineAssignedAnswer,
    onAssignedPageHide,
  }
}
