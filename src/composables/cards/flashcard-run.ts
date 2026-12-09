import type { Ref } from 'vue'
import type { ReviewRating } from './spaced-repetition'
import type { Uuid } from '../db/types'
import { createRandomSeed, createSeededRandom, shuffleWith } from '../random'
import { FLASHCARD_NAVIGATION_DURATION_MS } from './flashcard-motion'

export type FlashcardAnswer = 'correct' | 'incorrect'

export function flashcardPassProgress(
  order: Uuid[],
  answersByTermId: Record<Uuid, FlashcardAnswer>,
  completedTermIds: ReadonlySet<Uuid> = new Set()
) {
  return {
    completed: order.filter((id) => answersByTermId[id] !== undefined || completedTermIds.has(id)).length,
    total: order.length
  }
}

type FlashcardRunState = {
  runCounter: Ref<number>
  cursorIndex: Ref<number>
  order: Ref<Uuid[]>
  lastOrder: Ref<Uuid[]>
  answersByTermId: Ref<Record<Uuid, FlashcardAnswer>>
  completedTermIds: Ref<Set<Uuid>>
  answerAttemptsCount: Ref<number>
  correctAttemptsCount: Ref<number>
  retryTermIds: Ref<Set<Uuid>>
  starredOnly: Ref<boolean>
  isFlipped: Ref<boolean>
  isNavigating: Ref<'prev' | 'next' | null>
  answerFeedback: Ref<FlashcardAnswer | null>
  answerBusy: Ref<boolean>
  answerTransitionId: Ref<number>
}

type FlashcardRunOptions = {
  state: FlashcardRunState
  hasSet: () => boolean
  getStudyTermIds: () => Uuid[]
  getCurrentTermId: () => Uuid | null
  getBaseSeed: () => number | null
  getStarredStudyCount: () => number
  onAnswer: (answer: FlashcardAnswer, termId: Uuid, rating?: ReviewRating) => void
  onRestart?: () => void
  focusViewer: () => void
}

export type StartFlashcardRunOptions = {
  resetCounter?: boolean
  resumeTermId?: Uuid | null
  resumeCorrectTermIds?: Uuid[]
}

export function createFlashcardRun(options: FlashcardRunOptions) {
  const state = options.state

  function cancelAnswerFeedback() {
    state.answerTransitionId.value += 1
    state.answerFeedback.value = null
    state.answerBusy.value = false
    state.isNavigating.value = null
  }

  function resetAnswers(ids: Uuid[]) {
    state.order.value = ids
    state.cursorIndex.value = 0
    state.answersByTermId.value = {}
    state.completedTermIds.value = new Set()
    state.answerAttemptsCount.value = 0
    state.correctAttemptsCount.value = 0
    state.retryTermIds.value = new Set()
    state.isFlipped.value = false
  }

  function shuffleRun() {
    cancelAnswerFeedback()
    if (!options.hasSet()) return
    const ids = options.getStudyTermIds()
    if (ids.length <= 1) {
      resetAnswers(ids)
      return
    }

    const baseSeed = options.getBaseSeed()
    const seed = baseSeed !== null
      ? baseSeed + state.runCounter.value + 1
      : createRandomSeed()
    let nextOrder = shuffleWith(ids, createSeededRandom(seed))
    if (baseSeed === null) {
      const previous = state.lastOrder.value
      const unchanged = previous.length === nextOrder.length &&
        previous.every((value, index) => value === nextOrder[index])
      if (unchanged) nextOrder = [...nextOrder.slice(1), nextOrder[0]!]
    }

    state.lastOrder.value = nextOrder
    resetAnswers(nextOrder)
    options.focusViewer()
  }

  function startRun(runOptions?: StartFlashcardRunOptions) {
    cancelAnswerFeedback()
    if (!options.hasSet()) return
    if (runOptions?.resetCounter) state.runCounter.value = 0

    const ids = options.getStudyTermIds()
    state.lastOrder.value = ids
    state.order.value = ids
    const savedCorrectTermIds = (runOptions?.resumeCorrectTermIds ?? [])
      .filter((id) => ids.includes(id))
    const savedRunWasComplete = ids.length > 0 && savedCorrectTermIds.length === ids.length
    const resumeIndex = !savedRunWasComplete && runOptions?.resumeTermId
      ? ids.indexOf(runOptions.resumeTermId)
      : -1
    state.cursorIndex.value = resumeIndex >= 0 ? resumeIndex : 0
    const correctTermIds = savedRunWasComplete ? [] : savedCorrectTermIds
    state.answersByTermId.value = Object.fromEntries(
      correctTermIds.map((id) => [id, 'correct' as const])
    )
    state.completedTermIds.value = new Set(correctTermIds)
    state.answerAttemptsCount.value = correctTermIds.length
    state.correctAttemptsCount.value = correctTermIds.length
    state.retryTermIds.value = new Set()
    state.isFlipped.value = false
  }

  function restartRun() {
    state.runCounter.value += 1
    if (state.starredOnly.value && options.getStarredStudyCount() === 0) {
      state.starredOnly.value = false
    }
    startRun()
    options.onRestart?.()
    options.focusViewer()
  }

  function toggleStarredOnly() {
    if (!state.starredOnly.value && options.getStarredStudyCount() === 0) return
    state.starredOnly.value = !state.starredOnly.value
    restartRun()
  }

  function commitAnswer(answer: FlashcardAnswer, rating?: ReviewRating) {
    const id = options.getCurrentTermId()
    if (!id) return
    state.answerAttemptsCount.value += 1
    if (answer === 'correct') state.correctAttemptsCount.value += 1
    options.onAnswer(answer, id, rating)
    state.answersByTermId.value = {
      ...state.answersByTermId.value,
      [id]: answer
    }
    state.completedTermIds.value = new Set(state.completedTermIds.value).add(id)
    const retries = new Set(state.retryTermIds.value)
    if (answer === 'incorrect') {
      retries.add(id)
    } else {
      retries.delete(id)
    }
    state.retryTermIds.value = retries
    state.isFlipped.value = false
    // End the current pass at its final card. Missed cards are only revisited
    // after the learner chooses Review missed on the results screen.
    state.cursorIndex.value = Math.min(state.cursorIndex.value + 1, state.order.value.length)
  }

  function resumeIncorrect() {
    cancelAnswerFeedback()
    const ids = state.order.value.filter((id) => state.retryTermIds.value.has(id))
    state.order.value = ids
    state.lastOrder.value = ids
    state.cursorIndex.value = 0
    // A card remains missed until the learner explicitly marks it correct.
    state.answersByTermId.value = Object.fromEntries(ids.map(id => [id, 'incorrect' as const]))
    state.completedTermIds.value = new Set()
    state.retryTermIds.value = new Set(ids)
    state.isFlipped.value = false
    options.focusViewer()
  }

  let pendingAnswer: Promise<void> | undefined

  function markAnswer(answer: FlashcardAnswer, rating?: ReviewRating) {
    if (!options.getCurrentTermId() || state.answerBusy.value) return
    pendingAnswer = animateAnswer(answer, rating)
  }

  async function animateAnswer(answer: FlashcardAnswer, rating?: ReviewRating) {
    const transitionId = ++state.answerTransitionId.value
    state.answerFeedback.value = answer
    state.answerBusy.value = true

    await new Promise<void>((resolve) => setTimeout(resolve, 450))
    if (transitionId !== state.answerTransitionId.value) return

    state.isNavigating.value = 'next'
    await new Promise<void>((resolve) => setTimeout(resolve, FLASHCARD_NAVIGATION_DURATION_MS / 2))
    if (transitionId !== state.answerTransitionId.value) return

    commitAnswer(answer, rating)
    await new Promise<void>((resolve) => setTimeout(resolve, FLASHCARD_NAVIGATION_DURATION_MS / 2))
    if (transitionId !== state.answerTransitionId.value) return
    state.isNavigating.value = null
    state.answerFeedback.value = null
    state.answerBusy.value = false
  }

  return {
    shuffleRun,
    startRun,
    restartRun,
    resumeIncorrect,
    toggleStarredOnly,
    cancelFlashcardAnswerFeedback: cancelAnswerFeedback,
    waitForAnswer: () => pendingAnswer,
    markRating: (rating: ReviewRating) => markAnswer(rating >= 3 ? 'correct' : 'incorrect', rating),
    markCorrect: () => markAnswer('correct'),
    markIncorrect: () => markAnswer('incorrect')
  }
}
