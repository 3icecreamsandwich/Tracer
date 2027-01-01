import { computed, reactive, ref, shallowRef, watch, type Ref } from "vue"
import type { FlashcardSet } from "../db/types"
import { parseLearnAugmentJson } from "../learn/augment-response"
import { BUILTIN_MODEL_ID } from "../ai/builtin/types"
import { createRandomSeed } from "../random"
import type { createStudyModelResolver } from "./study-model-resolver"
import {
  generatePracticeQuestionsText,
  mixPracticeQuestions,
} from "../ai/practice"
import {
  loadPracticeProgress,
  savePracticeProgress,
  type PracticeProgress,
} from "../practice-progress"
import {
  generateLearnQuestionsWithFallback,
  type LearnQuestion,
  type LearnQuestionKind,
} from "../learn/generator"
import {
  createPracticePresentation,
  practiceQuestionPrompt,
  type PracticeChoiceFeedback,
  type PracticeChoiceValue,
} from "../learn/presentation"
import {
  gradeWebPreviewWrittenAnswer,
  gradeWrittenAnswer,
  type WrittenAnswerGrade,
  type WrittenAnswerGradeInput,
} from "../ai/written-answer-grader"

type PracticeRunOptions = {
  set: Readonly<Ref<FlashcardSet | null>>
  baseSeed: Readonly<Ref<number | null>>
  defaultModelId: Readonly<Ref<string | null>>
  fallbackModelIds: Readonly<Ref<string[]>>
  learnHybridEnabled: Readonly<Ref<boolean>>
  isPublicSet: Readonly<Ref<boolean>>
  isWebPreview: Readonly<Ref<boolean>>
  assignedQuery: (extra?: Record<string, string>) => string
  resolveModel: ReturnType<typeof createStudyModelResolver>
  onAnswer: (correct: boolean) => void
  onRestart: () => void
  showError: (error: unknown) => void
  showMissingModelError: () => void
}

export function usePracticeRun({
  set, baseSeed, defaultModelId, fallbackModelIds, learnHybridEnabled,
  isPublicSet, isWebPreview, assignedQuery, resolveModel,
  onAnswer, onRestart, showError, showMissingModelError,
}: PracticeRunOptions) {
  const router = useRouter()

  const canStartBuiltinPractice = computed(() =>
    learnHybridEnabled.value && defaultModelId.value === BUILTIN_MODEL_ID && !isWebPreview.value && !!set.value?.terms.length,
  )
  const learnBusy = ref(false)
  const learnError = ref<string | null>(null)

  const learnRunCounter = ref(0)
  const learnCursorIndex = ref(0)
  const learnQuestions = ref<LearnQuestion[]>([])
  const learnAnswersByQuestionId = ref<Record<string, boolean>>({})
  const practiceProgressReady = ref(false)
  const savedPracticeProgressSignature = ref<string | null>(null)
  const practiceSettingsOpen = ref(false)
  const practiceSessionChoices = ["practice", "test"] as const
  const practiceQuestionTypeChoices: {
    kind: LearnQuestionKind
    label: string
  }[] = [
    { kind: "multiple_choice", label: "Multiple choice" },
    { kind: "true_false", label: "True / false" },
    { kind: "written", label: "Written" },
  ]
  const practiceSessionMode = ref<"practice" | "test">("practice")
  const practiceQuestionTypes = reactive<Record<LearnQuestionKind, boolean>>({
    multiple_choice: true,
    true_false: true,
    written: true,
  })
  const practiceQuestionCount = ref(10)
  const practiceShuffle = ref(true)
  const practiceTimed = ref(false)
  const practiceTimeLimitMinutes = ref(10)
  const practiceSecondsRemaining = ref(10 * 60)
  const practiceTimedOut = ref(false)
  const practiceWrittenAnswer = ref("")
  const practiceTimerHandle = shallowRef<number | null>(null)
  const practiceAnswerFeedback = ref<PracticeChoiceFeedback | null>(null)
  type PracticeWrittenFeedback = WrittenAnswerGrade & {
    questionId: string
  }
  const practiceWrittenFeedback = ref<PracticeWrittenFeedback | null>(null)
  const lastPracticeWrittenInput = ref<
    (WrittenAnswerGradeInput & { questionId: string }) | null
  >(null)
  const practiceWrittenAbort = shallowRef<AbortController | null>(null)
  const practiceAnswerBusy = ref(false)
  const learnIsNavigating = ref(false)
  const practiceAnswerTransitionId = ref(0)

  function learnSeed() {
    const s = baseSeed.value
    if (s !== null) return s + learnRunCounter.value
    return createRandomSeed() ^ (learnRunCounter.value * 2654435761)
  }

  const learnAttemptedCount = computed(
    () => Object.keys(learnAnswersByQuestionId.value).length,
  )
  const learnCorrectCount = computed(
    () => Object.values(learnAnswersByQuestionId.value).filter((v) => v).length,
  )
  const learnIsFinished = computed(() => {
    const total = learnQuestions.value.length
    return total > 0 && learnAttemptedCount.value >= total
  })

  const learnRatioText = computed(() => {
    const total = learnQuestions.value.length
    if (total === 0) return "0/0"
    return `${Math.min(learnAttemptedCount.value + (learnIsFinished.value ? 0 : 1), total)}/${total}`
  })

  const learnCurrentQuestion = computed(() => {
    if (learnIsFinished.value) return null
    return learnQuestions.value[learnCursorIndex.value] ?? null
  })

  const practiceQuestionLimit = computed(() => {
    const terms = set.value?.terms.length ?? 1
    return Math.max(1, terms)
  })

  const practiceTimerText = computed(() => {
    const seconds = Math.max(0, practiceSecondsRemaining.value)
    const minutes = Math.floor(seconds / 60)
    return `${minutes}:${String(seconds % 60).padStart(2, "0")}`
  })

  function enabledPracticeQuestionTypes(): LearnQuestionKind[] {
    return (Object.keys(practiceQuestionTypes) as LearnQuestionKind[]).filter(
      (kind) => practiceQuestionTypes[kind],
    )
  }

  function clampPracticeQuestionCount() {
    const next = Math.round(Number(practiceQuestionCount.value) || 1)
    practiceQuestionCount.value = Math.min(
      practiceQuestionLimit.value,
      Math.max(1, next),
    )
  }

  function togglePracticeQuestionType(kind: LearnQuestionKind) {
    if (
      practiceQuestionTypes[kind] &&
      enabledPracticeQuestionTypes().length === 1
    ) {
      learnError.value = "Choose at least one question type."
      return
    }
    practiceQuestionTypes[kind] = !practiceQuestionTypes[kind]
    learnError.value = null
    practiceQuestionCount.value = Math.min(
      practiceQuestionCount.value,
      practiceQuestionLimit.value,
    )
  }

  function openPracticeSettings() {
    practiceSettingsOpen.value = !practiceSettingsOpen.value
    if (practiceSettingsOpen.value) {
      clampPracticeQuestionCount()
    }
  }

  function clearPracticeTimer() {
    if (practiceTimerHandle.value !== null) {
      window.clearInterval(practiceTimerHandle.value)
      practiceTimerHandle.value = null
    }
  }

  function expirePracticeSession() {
    cancelPracticeAnswerFeedback()
    clearPracticeTimer()
    practiceTimedOut.value = true
    const answers = { ...learnAnswersByQuestionId.value }
    for (const question of learnQuestions.value) {
      if (answers[question.id] === undefined) answers[question.id] = false
    }
    learnAnswersByQuestionId.value = answers
  }

  function startPracticeTimer() {
    clearPracticeTimer()
    practiceTimedOut.value = false
    practiceSecondsRemaining.value = practiceTimeLimitMinutes.value * 60
    if (!practiceTimed.value) return
    practiceTimerHandle.value = window.setInterval(() => {
      practiceSecondsRemaining.value -= 1
      if (practiceSecondsRemaining.value <= 0) expirePracticeSession()
    }, 1000)
  }

  function learnFindNextUnattempted(fromIndex: number) {
    const list = learnQuestions.value
    if (list.length === 0) return null
    const answered = learnAnswersByQuestionId.value
    for (let step = 0; step < list.length; step += 1) {
      const idx = (fromIndex + step) % list.length
      const q = list[idx]
      if (!q) continue
      if (answered[q.id] === undefined) return idx
    }
    return null
  }

  function learnMarkAnswered(questionId: string, isCorrect: boolean) {
    if (learnAnswersByQuestionId.value[questionId] === undefined) {
      onAnswer(isCorrect)
    }
    learnAnswersByQuestionId.value = {
      ...learnAnswersByQuestionId.value,
      [questionId]: isCorrect,
    }
    const next = learnFindNextUnattempted(learnCursorIndex.value + 1)
    if (next === null) {
      clearPracticeTimer()
      return
    }
    learnCursorIndex.value = next
  }

  const {
    practiceTrueFalseChoiceClass,
    practiceMultipleChoiceClass,
    practiceQuestionSurfaceClass,
  } = createPracticePresentation({
    neutralSurfaceClass:
      "border-slate-200 bg-[#fbfcfd] dark:border-slate-800 dark:bg-slate-900",
    getQuestion: () => learnCurrentQuestion.value,
    getChoiceFeedback: () => practiceAnswerFeedback.value,
    getWrittenFeedback: () => practiceWrittenFeedback.value,
  })

  function waitForFeedback(ms: number) {
    return new Promise<void>((resolve) => window.setTimeout(resolve, ms))
  }

  function cancelPracticeAnswerFeedback() {
    practiceAnswerTransitionId.value += 1
    practiceWrittenAbort.value?.abort()
    practiceWrittenAbort.value = null
    practiceAnswerFeedback.value = null
    practiceWrittenFeedback.value = null
    lastPracticeWrittenInput.value = null
    practiceAnswerBusy.value = false
    learnIsNavigating.value = false
  }

  async function submitPracticeChoice(
    questionId: string,
    selected: PracticeChoiceValue,
    correct: PracticeChoiceValue,
  ) {
    if (practiceAnswerBusy.value) return
    const transitionId = ++practiceAnswerTransitionId.value
    const isCorrect = selected === correct
    practiceAnswerFeedback.value = { questionId, selected, correct }
    practiceAnswerBusy.value = true

    if (!isCorrect) return
    await waitForFeedback(750)
    if (transitionId !== practiceAnswerTransitionId.value) return

    learnIsNavigating.value = true
    await waitForFeedback(250)
    if (transitionId !== practiceAnswerTransitionId.value) return

    learnMarkAnswered(questionId, isCorrect)
    practiceAnswerFeedback.value = null
    practiceAnswerBusy.value = false
    learnIsNavigating.value = false
  }

  async function continueAfterWrongChoice() {
    const feedback = practiceAnswerFeedback.value
    if (
      !feedback ||
      feedback.selected === feedback.correct ||
      learnIsNavigating.value
    )
      return
    const transitionId = practiceAnswerTransitionId.value
    learnIsNavigating.value = true
    await waitForFeedback(250)
    if (transitionId !== practiceAnswerTransitionId.value) return
    learnMarkAnswered(feedback.questionId, false)
    practiceAnswerFeedback.value = null
    practiceAnswerBusy.value = false
    learnIsNavigating.value = false
  }

  function answerLearnTrueFalse(value: boolean) {
    const q = learnCurrentQuestion.value
    if (!q || q.kind !== "true_false") return
    void submitPracticeChoice(q.id, value, q.answer)
  }

  function answerLearnMultipleChoice(selectedIndex: number) {
    const q = learnCurrentQuestion.value
    if (!q || q.kind !== "multiple_choice") return
    void submitPracticeChoice(q.id, selectedIndex, q.answerIndex)
  }

  async function answerLearnWritten(useAi = false) {
    const q = learnCurrentQuestion.value
    if (
      !q ||
      q.kind !== "written" ||
      !practiceWrittenAnswer.value.trim() ||
      practiceAnswerBusy.value
    )
      return
    const input = {
      questionId: q.id,
      question: q.prompt,
      referenceAnswer: q.answer,
      studentAnswer: practiceWrittenAnswer.value.trim(),
    }
    if (defaultModelId.value === "builtin:auto" && !useAi) {
      practiceWrittenFeedback.value = {
        questionId: input.questionId,
        ...gradeWebPreviewWrittenAnswer(input),
      }
      return
    }
    lastPracticeWrittenInput.value = input
    await runPracticeWrittenGrade(input)
  }

  async function runPracticeWrittenGrade(
    input: WrittenAnswerGradeInput & { questionId: string },
  ) {
    if (practiceAnswerBusy.value) return
    const question = learnCurrentQuestion.value
    if (
      !question ||
      question.kind !== "written" ||
      question.id !== input.questionId
    )
      return

    const transitionId = ++practiceAnswerTransitionId.value
    const controller = new AbortController()
    practiceWrittenAbort.value?.abort()
    practiceWrittenAbort.value = controller
    practiceAnswerBusy.value = true
    practiceWrittenFeedback.value = null
    learnError.value = null

    try {
      let grade: WrittenAnswerGrade
      if (isWebPreview.value) {
        await waitForFeedback(250)
        grade = gradeWebPreviewWrittenAnswer(input)
      } else {
        if (!defaultModelId.value) {
          showMissingModelError()
          return
        }
        grade = await gradeWrittenAnswer({
          model: await resolveModel(defaultModelId.value),
          input,
          abortSignal: controller.signal,
        })
      }

      if (
        controller.signal.aborted ||
        transitionId !== practiceAnswerTransitionId.value
      )
        return
      practiceWrittenFeedback.value = {
        questionId: input.questionId,
        ...grade,
      }
    } catch (error) {
      if (controller.signal.aborted) return
      showError(error)
    } finally {
      if (practiceWrittenAbort.value === controller) {
        practiceWrittenAbort.value = null
      }
      if (
        !controller.signal.aborted &&
        transitionId === practiceAnswerTransitionId.value
      ) {
        practiceAnswerBusy.value = false
      }
    }
  }

  async function retryPracticeWrittenAnswer() {
    const input = lastPracticeWrittenInput.value
    if (!input) return
    await runPracticeWrittenGrade(input)
  }

  function handlePracticeEnter(event: KeyboardEvent) {
    if (
      event.key !== "Enter" ||
      event.shiftKey ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.isComposing
    )
      return
    if (practiceWrittenFeedback.value && !practiceAnswerBusy.value) {
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("button,a,input,select")
      )
        return
      event.preventDefault()
      void continueAfterWrittenFeedback()
    } else if (
      event.target instanceof HTMLTextAreaElement &&
      !practiceAnswerBusy.value
    ) {
      event.preventDefault()
      void answerLearnWritten(defaultModelId.value === "builtin:auto")
    }
  }

  async function continueAfterWrittenFeedback() {
    const feedback = practiceWrittenFeedback.value
    if (!feedback || practiceAnswerBusy.value) return
    const transitionId = ++practiceAnswerTransitionId.value
    practiceAnswerBusy.value = true
    learnIsNavigating.value = true
    await waitForFeedback(250)
    if (transitionId !== practiceAnswerTransitionId.value) return
    learnMarkAnswered(feedback.questionId, feedback.isCorrect)
    practiceWrittenAnswer.value = ""
    practiceWrittenFeedback.value = null
    lastPracticeWrittenInput.value = null
    practiceAnswerBusy.value = false
    learnIsNavigating.value = false
  }

  async function buildLearnQuestionsForSet(s: FlashcardSet, useBuiltinAi: boolean) {
    const seed = learnSeed()
    const selectedTypes = enabledPracticeQuestionTypes()
    const baseline = generateLearnQuestionsWithFallback(s.terms, {
      seed,
      maxQuestions: Math.min(
        practiceQuestionCount.value,
        practiceQuestionLimit.value,
      ),
      questionTypes: selectedTypes,
      shuffle: practiceShuffle.value,
    })
    if (!learnHybridEnabled.value) return baseline
    if (!defaultModelId.value) return baseline
    if (isWebPreview.value) return baseline
    if (defaultModelId.value === BUILTIN_MODEL_ID && !useBuiltinAi) return baseline

    learnBusy.value = true
    try {
      const { resolveAiModel } = await import("~/composables/ai/registry")
      const model = await resolveAiModel([
        defaultModelId.value,
        ...fallbackModelIds.value,
      ])
      const generated = await generatePracticeQuestionsText(model, {
        title: s.title,
        description: s.description,
        terms: s.terms.map((t) => ({ front: t.front, back: t.back })),
        count: 10,
      })
      const extra = parseLearnAugmentJson(generated).filter((question) =>
        selectedTypes.includes(question.kind),
      )
      return mixPracticeQuestions(baseline, extra).slice(
        0,
        Math.min(practiceQuestionCount.value, practiceQuestionLimit.value),
      )
    } catch (error) {
      if (useBuiltinAi) learnError.value = error instanceof Error ? error.message : "Could not generate AI practice questions."
      return baseline
    } finally {
      learnBusy.value = false
    }
  }

  async function startLearnRun(options?: {
    resetCounter?: boolean
    startTimer?: boolean
    useBuiltinAi?: boolean
  }) {
    cancelPracticeAnswerFeedback()
    const s = set.value
    if (!s) return
    if (options?.resetCounter) learnRunCounter.value = 0
    learnError.value = null
    learnBusy.value = true
    try {
      const list = await buildLearnQuestionsForSet(s, options?.useBuiltinAi === true)
      learnQuestions.value = list
      learnCursorIndex.value = 0
      learnAnswersByQuestionId.value = {}
      practiceWrittenAnswer.value = ""
      if (options?.startTimer && list.length > 0) startPracticeTimer()
    } catch {
      learnError.value = "Failed to generate questions."
      learnQuestions.value = []
      learnCursorIndex.value = 0
      learnAnswersByQuestionId.value = {}
    } finally {
      learnBusy.value = false
    }
  }

  function currentPracticeProgress(): PracticeProgress | null {
    const currentSet = set.value
    if (!currentSet || learnQuestions.value.length === 0) return null
    return {
      setUpdatedAt: currentSet.updatedAt,
      currentQuestionId: learnCurrentQuestion.value?.id ?? null,
      questions: learnQuestions.value,
      answersByQuestionId: learnAnswersByQuestionId.value,
    }
  }

  function persistPracticeRun() {
    if (!practiceProgressReady.value) return
    const currentSet = set.value
    const progress = currentPracticeProgress()
    if (!currentSet || !progress) return
    const signature = JSON.stringify(progress)
    if (signature === savedPracticeProgressSignature.value) return
    savedPracticeProgressSignature.value = signature
    void savePracticeProgress(currentSet.id, progress, isWebPreview.value).catch(
      () => {},
    )
  }

  function reviewMissedPractice() {
    const missed = learnQuestions.value.filter(
      (question) => learnAnswersByQuestionId.value[question.id] === false,
    )
    if (!missed.length) return
    cancelPracticeAnswerFeedback()
    clearPracticeTimer()
    practiceTimedOut.value = false
    learnQuestions.value = missed
    learnAnswersByQuestionId.value = {}
    learnCursorIndex.value = 0
    practiceWrittenAnswer.value = ""
    persistPracticeRun()
  }

  async function initializePracticeRun(options?: { forceNew?: boolean }) {
    const currentSet = set.value
    if (!currentSet) return
    practiceProgressReady.value = false
    const saved = await loadPracticeProgress(currentSet.id, isWebPreview.value)
    // The demo creates a fresh timestamp on load; published sets have a real revision.
    const allowUnversionedResume = isWebPreview.value && !isPublicSet.value
    if (
      !options?.forceNew &&
      saved &&
      (allowUnversionedResume || saved.setUpdatedAt === currentSet.updatedAt) &&
      saved.questions.length > 0 &&
      saved.questions.some(
        (question) => saved.answersByQuestionId[question.id] === undefined,
      )
    ) {
      const questionIds = new Set(saved.questions.map((question) => question.id))
      learnQuestions.value = saved.questions
      learnAnswersByQuestionId.value = Object.fromEntries(
        Object.entries(saved.answersByQuestionId).filter(([questionId]) =>
          questionIds.has(questionId),
        ),
      )
      const savedIndex = saved.currentQuestionId
        ? saved.questions.findIndex(
            (question) => question.id === saved.currentQuestionId,
          )
        : -1
      const firstUnansweredIndex = saved.questions.findIndex(
        (question) => learnAnswersByQuestionId.value[question.id] === undefined,
      )
      learnCursorIndex.value =
        savedIndex >= 0
          ? savedIndex
          : firstUnansweredIndex >= 0
            ? firstUnansweredIndex
            : 0
      savedPracticeProgressSignature.value = JSON.stringify(
        currentPracticeProgress(),
      )
      practiceProgressReady.value = true
      return
    }

    await startLearnRun({ resetCounter: true })
    savedPracticeProgressSignature.value = null
    practiceProgressReady.value = true
    persistPracticeRun()
  }

  function applyPracticeSettings(useBuiltinAi = false) {
    if (learnBusy.value || practiceAnswerBusy.value) return
    practiceSettingsOpen.value = false
    if (practiceSessionMode.value === "test") {
      const currentSet = set.value
      if (!currentSet) return
      clampPracticeQuestionCount()
      const query = new URLSearchParams({
        types: enabledPracticeQuestionTypes().join(","),
        count: String(practiceQuestionCount.value),
        shuffle: practiceShuffle.value ? "1" : "0",
        timed: practiceTimed.value ? "1" : "0",
        minutes: String(practiceTimeLimitMinutes.value),
        seed: String(learnSeed()),
      })
      if (isPublicSet.value) query.set("published", "1")
      void router.push(`/set/${currentSet.id}-test${assignedQuery(Object.fromEntries(query))}`)
      return
    }
    learnRunCounter.value += 1
    onRestart()
    void startLearnRun({ startTimer: true, useBuiltinAi: useBuiltinAi && canStartBuiltinPractice.value })
  }

  watch(
    () => {
      const progress = currentPracticeProgress()
      return progress ? JSON.stringify(progress) : null
    },
    () => persistPracticeRun(),
    { flush: "post" },
  )

  watch(learnCurrentQuestion, () => {
    practiceWrittenAnswer.value = ""
  })

  watch(practiceTimed, (enabled) => {
    if (!enabled) clearPracticeTimer()
  })

  return {
    learnView: {
      answerLearnMultipleChoice,
      answerLearnTrueFalse,
      answerLearnWritten,
      applyPracticeSettings,
      canStartBuiltinPractice,
      clampPracticeQuestionCount,
      continueAfterWrittenFeedback,
      continueAfterWrongChoice,
      enabledPracticeQuestionTypes,
      initializePracticeRun,
      learnAnswersByQuestionId,
      learnAttemptedCount,
      learnBusy,
      learnCorrectCount,
      learnCurrentQuestion,
      learnError,
      learnIsFinished,
      learnIsNavigating,
      learnQuestions,
      learnRatioText,
      openPracticeSettings,
      practiceAnswerBusy,
      practiceAnswerFeedback,
      practiceMultipleChoiceClass,
      practiceQuestionCount,
      practiceQuestionLimit,
      practiceQuestionPrompt,
      practiceQuestionSurfaceClass,
      practiceQuestionTypeChoices,
      practiceQuestionTypes,
      practiceSessionMode,
      practiceSettingsOpen,
      practiceShuffle,
      practiceTimeLimitMinutes,
      practiceTimed,
      practiceTimedOut,
      practiceTimerText,
      practiceTimerHandle,
      practiceTrueFalseChoiceClass,
      practiceWrittenAnswer,
      practiceWrittenFeedback,
      reviewMissedPractice,
      togglePracticeQuestionType,
    },
    practiceProgressReady,
    handlePracticeEnter,
    retryPracticeWrittenAnswer,
    cancelPracticeAnswerFeedback,
    clearPracticeTimer,
  }
}
