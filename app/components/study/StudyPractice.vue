<template>
  <section
    aria-label="Practice"
    class="study-panel study-panel--practice relative flex flex-col"
    :class="{ 'practice-fullscreen': fullscreen }"
  >
    <div :class="fullscreen ? 'contents' : 'study-mode-header'">
      <div v-if="!fullscreen">
        <p class="m-0 text-[21px] leading-7 font-semibold tracking-[-0.03em]">
          {{ t("set.learn") }}
        </p>
      </div>
      <Teleport :to="headerTarget || 'body'" :disabled="!headerTarget">
        <div
          class="study-mode-tools relative flex items-center gap-2.5 text-base font-normal text-muted"
        >
          <span
            v-if="practiceTimerHandle !== null"
            class="rounded-xl bg-amber-50 px-2 py-1 text-sm font-semibold tabular-nums text-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
          >
            {{ practiceTimerText }}
          </span>
          <span>{{ learnRatioText }}</span>
          <AppButton
            native
            type="button"
            class="flashcard-tool flex size-11 items-center justify-center bg-tracer-button-secondary hover:enabled:bg-tracer-button-secondary-hover text-default disabled:opacity-60"
            :disabled="practiceAnswerBusy"
            :aria-expanded="practiceSettingsOpen"
            aria-label="Practice settings"
            title="Practice settings"
            @click="openPracticeSettings"
            @keydown.esc="practiceSettingsOpen = false"
          >
            <AppIcon name="settings" :size="20" :stroke-width="1.8" />
          </AppButton>
          <AppButton
            v-if="!fullscreen && set"
            color="secondary"
            :to="fullscreenModePath('learn')"
            class="size-11 shrink-0"
            :aria-label="t('set.fullscreen')"
            :title="t('set.fullscreen')"
          >
            <AppIcon name="fullscreen" :size="20" :stroke-width="1.7" />
          </AppButton>

          <AppButton
            native
            v-if="practiceSettingsOpen"
            type="button"
            class="fixed inset-0 z-40 bg-transparent"
            aria-label="Dismiss practice settings"
            @click="practiceSettingsOpen = false"
          />
          <div
            v-if="practiceSettingsOpen"
            class="tracer-menu absolute right-0 top-full mt-2 z-50 w-72 max-w-[calc(100vw-2rem)] max-h-[min(78dvh,34rem)] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-950"
            role="dialog"
            aria-label="Practice and test settings"
            @keydown.esc="practiceSettingsOpen = false"
          >
            <PracticeSettingsMenu
              v-model:session-mode="practiceSessionMode"
              v-model:question-count="practiceQuestionCount"
              v-model:shuffle="practiceShuffle"
              v-model:timed="practiceTimed"
              v-model:minutes="practiceTimeLimitMinutes"
              :choices="practiceQuestionTypeChoices"
              :question-types="practiceQuestionTypes"
              :question-limit="practiceQuestionLimit"
              :busy="learnBusy || enabledPracticeQuestionTypes().length === 0"
              @toggle-type="togglePracticeQuestionType"
              @clamp-count="clampPracticeQuestionCount"
              :can-start-builtin-practice="canStartBuiltinPractice"
              @apply="applyPracticeSettings()"
              @apply-with-ai="applyPracticeSettings(true)"
            />
          </div>
        </div>
      </Teleport>
    </div>

    <p v-if="learnError" class="mt-3 text-sm text-red-700 dark:text-red-300">
      {{ learnError }}
    </p>

    <LoadingSpinner v-if="learnBusy" class="mt-4" centered />

    <div
      v-else-if="learnIsFinished"
      class="tracer-result-surface flex flex-1 flex-col justify-center select-none p-5"
    >
      <StudyResultOverview
        mode="learn"
        :inline="!fullscreen"
        :published="isPublicSet"
        :set-id="set?.id"
        :correct="learnCorrectCount"
        :attempted="learnAttemptedCount"
        :total="learnQuestions.length"
        :missed="
          (set?.terms ?? []).filter((term) =>
            learnQuestions.some(
              (question) =>
                question.termId === term.id &&
                learnAnswersByQuestionId[question.id] === false,
            ),
          )
        "
        @restart="initializePracticeRun({ forceNew: true })"
        :resume="
          learnQuestions.some(
            (question) => learnAnswersByQuestionId[question.id] === false,
          )
        "
        @resume="reviewMissedPractice"
      />
      <p
        v-if="practiceTimedOut"
        class="mt-2 text-sm text-amber-700 dark:text-amber-300"
      >
        Time is up. Unanswered questions were counted as missed.
      </p>
    </div>

    <div v-else class="flex flex-1 flex-col">
      <div
        v-if="!learnCurrentQuestion"
        class="rounded-(--tracer-radius-surface) border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
      >
        No questions available.
      </div>

      <template v-else>
        <StudyProgressSegments
          v-if="fullscreen"
          :label="t('set.learn')"
          :current="
            learnQuestions.findIndex(
              (question) => question.id === learnCurrentQuestion?.id,
            )
          "
          :segments="
            learnQuestions.map((question) =>
              learnAnswersByQuestionId[question.id] === true
                ? 'correct'
                : learnAnswersByQuestionId[question.id] === false
                  ? 'incorrect'
                  : question.id === learnCurrentQuestion?.id
                    ? 'current'
                    : 'pending',
            )
          "
        />
        <div
          class="tracer-practice-card relative flex flex-1 flex-col p-5"
          :class="[
            practiceQuestionSurfaceClass(),
            {
              'animate-slide-left': learnIsNavigating,
            },
          ]"
        >
          <AppButton
            native
            v-if="
              practiceAnswerFeedback &&
              practiceAnswerFeedback.selected !==
                practiceAnswerFeedback.correct &&
              !learnIsNavigating
            "
            type="button"
            class="absolute bottom-3 right-3 z-10 inline-flex h-10 w-11 items-center justify-center bg-slate-950 text-white shadow-lg hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
            aria-label="Next question"
            title="Next question"
            @click="continueAfterWrongChoice"
          >
            <ArrowRight :size="20" />
          </AppButton>
          <p class="text-xs font-medium text-slate-500 dark:text-slate-400">
            {{
              learnCurrentQuestion.kind === "multiple_choice"
                ? "Multiple Choice"
                : learnCurrentQuestion.kind === "true_false"
                  ? "True/False"
                  : "Written"
            }}
          </p>
          <div
            class="mt-3 text-2xl font-bold text-slate-900 dark:text-slate-50"
          >
            <MarkdownRenderer
              :markdown="practiceQuestionPrompt(learnCurrentQuestion)"
              variant="flashcard"
            />
          </div>

          <div
            class="mt-4 grid min-h-0 flex-1 gap-3"
            :class="
              learnCurrentQuestion.kind === 'written'
                ? 'items-end'
                : 'grid-cols-2'
            "
          >
            <template v-if="learnCurrentQuestion.kind === 'true_false'">
              <AppButton
                ui
                type="button"
                class="tracer-practice-choice tracer-practice-choice--true-false"
                :class="practiceTrueFalseChoiceClass(true)"
                :disabled="learnBusy || practiceAnswerBusy"
                @click="answerLearnTrueFalse(true)"
              >
                True
                <component
                  :is="practiceAnswerFeedback.correct === true ? Check : X"
                  v-if="
                    practiceAnswerFeedback?.questionId ===
                      learnCurrentQuestion.id &&
                    practiceAnswerFeedback.selected === true
                  "
                  :class="
                    practiceAnswerFeedback.correct === true
                      ? 'text-emerald-600'
                      : 'text-orange-600'
                  "
                  :size="28"
                  :stroke-width="2.8"
                  class="absolute left-3 top-3"
                  aria-hidden="true"
                />
              </AppButton>
              <AppButton
                ui
                type="button"
                class="tracer-practice-choice tracer-practice-choice--true-false"
                :class="practiceTrueFalseChoiceClass(false)"
                :disabled="learnBusy || practiceAnswerBusy"
                @click="answerLearnTrueFalse(false)"
              >
                False
                <component
                  :is="practiceAnswerFeedback.correct === false ? Check : X"
                  v-if="
                    practiceAnswerFeedback?.questionId ===
                      learnCurrentQuestion.id &&
                    practiceAnswerFeedback.selected === false
                  "
                  :class="
                    practiceAnswerFeedback.correct === false
                      ? 'text-emerald-600'
                      : 'text-orange-600'
                  "
                  :size="28"
                  :stroke-width="2.8"
                  class="absolute left-3 top-3"
                  aria-hidden="true"
                />
              </AppButton>
            </template>

            <template
              v-else-if="learnCurrentQuestion.kind === 'multiple_choice'"
            >
              <AppButton
                ui
                color="neutral"
                v-for="(opt, idx) in learnCurrentQuestion.options"
                :key="`${learnCurrentQuestion.id}:${idx}`"
                type="button"
                class="tracer-practice-choice tracer-practice-choice--multiple-choice min-h-0 w-full"
                :class="practiceMultipleChoiceClass(idx)"
                :disabled="learnBusy || practiceAnswerBusy"
                @click="answerLearnMultipleChoice(idx)"
              >
                <MarkdownRenderer :markdown="opt" variant="compact" /><component
                  :is="practiceAnswerFeedback.correct === idx ? Check : X"
                  v-if="
                    practiceAnswerFeedback?.questionId ===
                      learnCurrentQuestion.id &&
                    practiceAnswerFeedback.selected === idx
                  "
                  :class="
                    practiceAnswerFeedback.correct === idx
                      ? 'text-emerald-600'
                      : 'text-orange-600'
                  "
                  :size="28"
                  :stroke-width="2.8"
                  class="absolute left-3 top-3"
                  aria-hidden="true"
                />
              </AppButton>
            </template>
            <form
              v-else
              class="grid gap-2"
              @submit.prevent="
                answerLearnWritten(defaultModelId === 'builtin:auto')
              "
            >
              <label
                :for="
                  fullscreen
                    ? 'fullscreen-written-answer'
                    : 'practice-written-answer'
                "
                class="sr-only"
              >
                Your answer
              </label>
              <div class="flex flex-wrap items-end gap-4">
                <UTextarea
                  :id="
                    fullscreen
                      ? 'fullscreen-written-answer'
                      : 'practice-written-answer'
                  "
                  v-model="practiceWrittenAnswer"
                  :rows="1"
                  autofocus
                  class="min-w-0 flex-1 resize-none"
                  placeholder="Type your answer…"
                  :disabled="
                    practiceAnswerBusy || Boolean(practiceWrittenFeedback)
                  "
                />
                <AppButton
                  ui
                  type="submit"
                  color="primary"
                  :disabled="
                    !practiceWrittenAnswer.trim() ||
                    practiceAnswerBusy ||
                    Boolean(practiceWrittenFeedback)
                  "
                >
                  <LoadingSpinner
                    v-if="practiceAnswerBusy"
                    size="sm"
                    label="Checking…"
                  />
                  <template v-else
                    ><MobileActionLabel icon="check"
                      >Check</MobileActionLabel
                    ></template
                  >
                </AppButton>
              </div>
            </form>
          </div>
        </div>

        <div
          v-if="practiceWrittenFeedback"
          class="mt-3 rounded-(--tracer-radius-surface) border p-4 shadow-sm"
          :class="
            practiceWrittenFeedback.isCorrect
              ? 'border-emerald-300 bg-emerald-50/80 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-100'
              : 'border-red-300 bg-red-50/80 text-red-950 dark:border-red-800 dark:bg-red-950/30 dark:text-red-100'
          "
        >
          <p class="text-sm font-semibold">
            {{ practiceWrittenFeedback.isCorrect ? "Correct" : "Not quite" }}
          </p>
          <p class="mt-1 text-sm">
            {{ practiceWrittenFeedback.explanation }}
          </p>
          <div class="mt-3 flex justify-end">
            <AppButton
              ui
              type="button"
              color="primary"
              :disabled="practiceAnswerBusy"
              @click="continueAfterWrittenFeedback"
            >
              <MobileActionLabel icon="next">Continue</MobileActionLabel>
            </AppButton>
          </div>
        </div>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import ArrowRight from "@lucide/vue/dist/esm/icons/arrow-right.mjs"
import Check from "@lucide/vue/dist/esm/icons/check.mjs"
import X from "@lucide/vue/dist/esm/icons/x.mjs"
import MarkdownRenderer from "~/components/content/MarkdownRenderer.vue"
import { useAppLanguage } from "~/composables/language"
import type { useSetViewer } from "~/composables/use-set-viewer"

const props = defineProps<{
  view: ReturnType<typeof useSetViewer>["learnView"]
  fullscreen: boolean
  headerTarget?: HTMLElement | null
}>()
const { t } = useAppLanguage()
const {
  answerLearnMultipleChoice,
  answerLearnTrueFalse,
  answerLearnWritten,
  applyPracticeSettings,
  canStartBuiltinPractice,
  clampPracticeQuestionCount,
  continueAfterWrittenFeedback,
  continueAfterWrongChoice,
  defaultModelId,
  enabledPracticeQuestionTypes,
  fullscreenModePath,
  initializePracticeRun,
  isPublicSet,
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
  practiceTimerHandle,
  practiceTimerText,
  practiceTrueFalseChoiceClass,
  practiceWrittenAnswer,
  practiceWrittenFeedback,
  reviewMissedPractice,
  set,
  togglePracticeQuestionType,
} = props.view
</script>

<style scoped>
@keyframes slideLeft {
  0% {
    transform: translateX(0);
    opacity: 1;
  }
  100% {
    transform: translateX(-10%);
    opacity: 0;
  }
}

.animate-slide-left {
  animation: slideLeft 0.25s ease-in-out;
}

@media (max-width: 639px) {
  .tracer-practice-choice {
    padding-inline: 0.75rem;
  }
}
.practice-fullscreen {
  flex: 1;
  height: auto;
  min-height: var(--study-fullscreen-panel-height);
  max-height: none;
  overflow: visible;
}
</style>
