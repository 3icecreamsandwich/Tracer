<template>
  <article
      class="rounded-(--tracer-radius-surface) border p-5 shadow-sm transition sm:p-7"
      :class="questionCardClass"
  >
      <div class="flex items-start justify-between gap-4">
          <div>
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {{ questionKindLabel }} · Question {{ index + 1 }}
              </p>
              <div class="mt-4 text-2xl font-semibold text-slate-950 dark:text-white">
                  <MarkdownRenderer
                      :markdown="question.prompt"
                      variant="flashcard"
                  />
              </div>
          </div>
          <span
              v-if="submitted"
              class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-lg font-bold"
              :class="
                  correct
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : 'border-red-600 bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'
              "
              aria-hidden="true"
          >
              {{ correct ? "✓" : "×" }}
          </span>
      </div>

      <div
          v-if="question.kind === 'true_false'"
          class="mt-8 grid grid-cols-2 gap-3"
      >
          <AppButton ui
              v-for="choice in [true, false]"
              :key="String(choice)"
              type="button"
              class="min-h-14 border px-4 py-3 text-base font-semibold shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 disabled:cursor-default dark:focus-visible:ring-offset-slate-950"
              :class="choiceClass(choice)"
              :disabled="submitted"
              :aria-pressed="response === choice"
              @click="emit('answer', choice)"
          >
              {{ choice ? t("common.true") : t("common.false") }}
          </AppButton>
      </div>

      <div
          v-else-if="question.kind === 'multiple_choice'"
          class="mt-8 grid gap-3"
      >
          <AppButton ui
              v-for="(option, optionIndex) in question.options"
              :key="`${question.id}:${optionIndex}`"
              type="button"
              class="min-h-14 border px-4 py-3 text-left text-sm font-semibold shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 disabled:cursor-default dark:focus-visible:ring-offset-slate-950"
              :class="choiceClass(optionIndex)"
              :disabled="submitted"
              :aria-pressed="response === optionIndex"
              @click="emit('answer', optionIndex)"
          >
              <MarkdownRenderer :markdown="option" variant="compact" />
          </AppButton>
      </div>

      <div v-else class="mt-8">
          <label
              :for="`test-written-${index}`"
              class="sr-only"
          >
              Your answer
          </label>
          <div class="flex items-end gap-2">
              <UTextarea
                  :id="`test-written-${index}`"
                  :value="writtenDraft"
                  :rows="1"
                  class="w-full resize-none"
                  :class="writtenAnswerClass"
                  :disabled="submitted || grading"
                  placeholder="Type your answer…"
                  @input="emit('draft-input', $event)"
              />
              <AppButton ui
                  type="button"
                  class="inline-flex h-12 shrink-0 items-center border border-amber-500 bg-amber-400 px-5 text-sm font-semibold text-slate-950 shadow-sm transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
                  :disabled="
                      submitted ||
                      grading ||
                      !writtenDraft.trim() ||
                      writtenResponseIsSaved
                  "
                  @click="emit('save-written')"
              >
                  {{
                      writtenResponseIsSaved
                          ? "Saved"
                          : "Save"
                  }}
              </AppButton>
          </div>
          <div
              v-if="submitted && writtenGrade"
              class="mt-3 rounded-(--tracer-radius-surface) border px-4 py-3 text-sm"
              :class="
                  writtenGrade?.isCorrect
                      ? 'border-emerald-300 bg-emerald-50/80 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-100'
                      : 'border-red-300 bg-red-50/80 text-red-950 dark:border-red-800 dark:bg-red-950/30 dark:text-red-100'
              "
          >
              <span class="font-semibold">
                  {{
                      writtenGrade?.isCorrect
                          ? "Correct:"
                          : "Not quite:"
                  }}
              </span>
              {{ writtenGrade?.explanation }}
          </div>
      </div>
  </article>
</template>

<script setup lang="ts">
import type { WrittenAnswerGrade } from "~/src/composables/ai/written-answer-grader"
import type { LearnQuestion } from "~/src/composables/learn/generator"
import { useAppLanguage } from "~/src/composables/language"

const props = defineProps<{
  question: LearnQuestion
  index: number
  submitted: boolean
  grading: boolean
  response?: boolean | number | string
  correct: boolean
  writtenDraft: string
  writtenResponseIsSaved: boolean
  writtenGrade: WrittenAnswerGrade | null
}>()
const emit = defineEmits<{
  answer: [choice: boolean | number]
  "draft-input": [event: Event]
  "save-written": []
}>()
const { t } = useAppLanguage()

const correctChoice = computed(() => {
    const { question } = props
    if (question.kind === "true_false") return question.answer
    if (question.kind === "multiple_choice") return question.answerIndex
    return null
})

function choiceClass(choice: boolean | number) {
    const selected = props.response === choice
    if (!props.submitted) {
        return selected
            ? "border-amber-500 bg-amber-50 text-slate-950 ring-2 ring-amber-200 dark:border-amber-500 dark:bg-amber-950/30 dark:text-white dark:ring-amber-900/70"
            : "border-slate-300 bg-white text-slate-900 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-50 dark:hover:bg-slate-900"
    }
    if (choice === correctChoice.value) {
        return "border-2 border-emerald-600 bg-emerald-50/80 text-emerald-950 ring-2 ring-emerald-200 dark:border-emerald-500 dark:bg-emerald-950/35 dark:text-emerald-50 dark:ring-emerald-900/70"
    }
    if (selected) {
        return "border-2 border-red-700 bg-red-50/80 text-red-950 ring-2 ring-red-200 dark:border-red-500 dark:bg-red-950/40 dark:text-red-50 dark:ring-red-900/70"
    }
    return "border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
}

const questionCardClass = computed(() => {
    if (!props.submitted) {
        return "border-amber-200 bg-amber-50/20 dark:border-amber-900/60 dark:bg-amber-950/10"
    }
    return props.correct
        ? "border-emerald-300 bg-emerald-50/20 dark:border-emerald-900/70 dark:bg-emerald-950/10"
        : "border-red-300 bg-red-50/20 dark:border-red-900/70 dark:bg-red-950/10"
})

const writtenAnswerClass = computed(() => {
    if (!props.submitted) {
        return "border-slate-300 dark:border-slate-700"
    }
    return props.correct
        ? "border-2 border-emerald-600 bg-emerald-50/70 dark:border-emerald-500 dark:bg-emerald-950/30"
        : "border-2 border-red-700 bg-red-50/70 dark:border-red-500 dark:bg-red-950/30"
})

const questionKindLabel = computed(() => {
    if (props.question.kind === "true_false") return "True / false"
    if (props.question.kind === "multiple_choice") return "Multiple choice"
    return "Written"
})
</script>
