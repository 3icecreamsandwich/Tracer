<template>
  <section
    aria-labelledby="flashcards-heading"
    class="inline-flashcards flex flex-col"
    :class="{
      'flashcards-fullscreen': fullscreen,
      'review-fullscreen': fullscreen && smartReviewEnabled,
      'study-panel': !fullscreen,
    }"
  >
    <div :class="fullscreen ? 'contents' : 'study-mode-header'">
      <h2
        id="flashcards-heading"
        :class="{ 'sr-only': fullscreen }"
        class="m-0 text-[21px] leading-7 font-semibold tracking-[-0.03em]"
      >
        {{ t("set.flashcards") }}
      </h2>

      <HorizontalSwitcher
        v-if="smartReviewEnabled"
        class="review-switcher"
        :label="t('settings.smartReview')"
        :options="
          reviewFilters.map((filter) => ({
            value: filter.value,
            label: `${filter.value === 'due' && filter.count > 0 ? t('set.reviewReadyNow') : filter.label} (${filter.count})`,
          }))
        "
        :selected="reviewFilter"
        @select="setReviewFilter"
      />

      <Teleport :to="headerTarget || 'body'" :disabled="!headerTarget">
        <div
          class="study-mode-tools flex items-center gap-2.5 text-base font-normal text-muted"
        >
          <span>{{ ratioText }}</span>
          <div ref="flashcardSettingsMenuRoot" class="relative">
            <AppButton
              native
              ref="flashcardSettingsButtonEl"
              type="button"
              class="flashcard-tool flex size-11 items-center justify-center bg-tracer-button-secondary hover:enabled:bg-tracer-button-secondary-hover text-default"
              :aria-label="t('set.flashcardSettings')"
              :title="t('set.flashcardSettings')"
              :aria-expanded="flashcardSettingsOpen"
              aria-haspopup="menu"
              @click="flashcardSettingsOpen = !flashcardSettingsOpen"
            >
              <AppIcon name="settings" :size="20" :stroke-width="1.8" />
            </AppButton>

            <div
              v-if="flashcardSettingsOpen"
              class="flashcard-settings-menu absolute inset-e-0 top-full z-50 mt-2 w-52 max-h-[65dvh] overflow-y-auto rounded-(--tracer-radius-surface) border border-slate-200 bg-white py-1 shadow-lg shadow-slate-900/10 dark:border-slate-800 dark:bg-slate-950 dark:shadow-black/30"
              role="menu"
              :aria-label="t('set.flashcardSettings')"
            >
              <FlashcardSettingsMenu
                :shuffle="shuffleEnabled"
                :starred="starredOnly"
                :smart-review="smartReviewEnabled"
                :selected="flashcardStudyFilter"
                :empty="totalCount === 0"
                :front-busy="flashcardFrontPreferenceBusy"
                :star-disabled="starredStudyCount === 0 && !starredOnly"
                :restart-disabled="allStudyTermIds.length === 0"
                :shuffle-label="t('set.shuffle')"
                :front-label="preferredFlashcardFrontOptionLabel"
                :starred-label="t('set.starredOnly')"
                :restart-label="t('common.restart')"
                :filters="
                  (['learning', 'mastered', 'all'] as const).map((value) => ({
                    value,
                    label:
                      value === 'all' ? t('set.filterAll') : t(`set.${value}`),
                  }))
                "
                @shuffle="shuffleFromFlashcardSettings"
                @front="togglePreferredFlashcardFront"
                @star="toggleStarredOnlyFromFlashcardSettings"
                @smart="toggleSmartReview"
                @filter="selectFlashcardStudyFilter"
                @restart="restartFromFlashcardSettings"
              />
            </div>
          </div>
          <AppButton
            v-if="!fullscreen && set"
            color="secondary"
            :to="fullscreenModePath('flashcards')"
            class="size-11 shrink-0"
            aria-label="Open Flashcards fullscreen"
            :title="t('set.fullscreen')"
          >
            <AppIcon name="fullscreen" :size="20" :stroke-width="1.7" />
          </AppButton>
        </div>
      </Teleport>
    </div>

    <div
      v-if="isFinished"
      class="tracer-result-surface flex flex-1 flex-col justify-center select-none p-5"
    >
      <StudyResultOverview
        mode="flashcards"
        :inline="!fullscreen"
        :published="isPublicSet"
        :set-id="set?.id"
        :correct="
          [...new Set(order)].filter((id) => answersByTermId[id] === 'correct')
            .length
        "
        :attempted="
          [...new Set(order)].filter((id) => answersByTermId[id] !== undefined)
            .length
        "
        :total="totalCount"
        :missed="
          (set?.terms ?? []).filter(
            (term) =>
              order.includes(term.id) &&
              answersByTermId[term.id] === 'incorrect',
          )
        "
        @restart="restartAllFlashcards"
        :resume="hasIncorrectCards"
        @resume="resumeIncorrect"
      />
    </div>

    <div
      v-else-if="!smartReviewEnabled && isStarredOnlyEmpty"
      class="mt-4 rounded-(--tracer-radius-surface) border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
    >
      {{ t("set.noStarred") }}
    </div>

    <div
      v-else-if="!smartReviewEnabled && totalCount === 0"
      class="mt-4 rounded-(--tracer-radius-surface) border border-orange-200 bg-orange-50 p-4 text-sm text-orange-900 dark:border-orange-900 dark:bg-orange-950/30 dark:text-orange-100"
    >
      <p>{{ t("set.noCards") }}</p>
      <AppButton
        ui
        type="button"
        color="primary"
        class="mt-3"
        @click="restartAllFlashcards"
      >
        {{ t("common.restart") }}
      </AppButton>
    </div>

    <div v-else class="flex min-h-0 flex-1 flex-col">
      <StudyProgressSegments
        v-if="fullscreen"
        :class="{ invisible: reviewEmpty }"
        :aria-hidden="reviewEmpty || undefined"
        :label="t('set.flashcards')"
        :current="cursorIndex"
        :segments="
          order.map((id, index) =>
            index === cursorIndex && !flashcardAnswerFeedback
              ? 'current'
              : (answersByTermId[id] ?? 'pending'),
          )
        "
      />
      <div
        class="card-viewport flex min-h-0 flex-1 flex-col overflow-hidden rounded-(--tracer-radius-control)"
        @wheel="!reviewEmpty && handleFlashcardWheel($event)"
      >
        <div
          v-if="reviewEmpty"
          class="flashcard-surface flex min-h-0 flex-col items-center justify-center gap-2 rounded-(--tracer-radius-control) bg-muted p-5 text-center"
        >
          <div class="review-empty-art">
            <EmptyIllustration kind="cards" />
          </div>
          <p class="max-w-80 not-last:mb-1 text-balance text-base text-muted" role="status">
            {{ t(isStarredOnlyEmpty ? 'set.noStarred' : reviewEmptyMessages[reviewFilter]) }}
          </p>
          <AppButton v-if="reviewFilter !== 'all'" @click="setReviewFilter('all')">{{ t('set.reviewAllTerms') }}</AppButton>
          <AppButton v-else-if="isStarredOnlyEmpty" @click="toggleStarredOnlyFromFlashcardSettings">{{ t('set.reviewAllTerms') }}</AppButton>
        </div>
        <div
          v-else
          :style="dragStyle"
          class="flashcard-surface relative flex select-none items-center justify-between rounded-(--tracer-radius-control) bg-muted"
          :class="{
            'is-dragging': !!dragStyle,
            'flashcard-feedback-correct': flashcardAnswerFeedback === 'correct',
            'flashcard-feedback-incorrect':
              flashcardAnswerFeedback === 'incorrect',
            'animate-flip': isFlipping,
            'animate-card-swipe-left': isNavigating === 'next',
            'animate-card-swipe-right': isNavigating === 'prev',
          }"
        >
          <AppButton
            native
            type="button"
            class="card-arrow flashcard-previous"
            :aria-label="t('set.previous')"
            :disabled="cursorIndex === 0 || flashcardAnswerBusy"
            @mousedown.prevent
            @click="goPrev"
          >
            <ChevronLeft class="size-[1em]" aria-hidden="true" />
          </AppButton>
          <AppButton
            native
            ref="viewerButtonEl"
            type="button"
            class="card-face"
            :aria-label="
              showingDefinition ? 'Show front of card' : 'Show back of card'
            "
            :disabled="flashcardAnswerBusy"
            @touchstart.passive="flashcardSwipe.onTouchStart"
            @touchmove.passive="dragCard"
            @touchend.passive="
              ((dragStyle = null), flashcardSwipe.onTouchEnd($event))
            "
            @touchcancel="((dragStyle = null), flashcardSwipe.onTouchCancel())"
            @click="flashcardSwipe.onClick"
          >
            <span class="text-sm leading-4.5 text-muted">
              {{
                showingDefinition ? t("create.definition") : t("create.term")
              }}
            </span>
            <div
              v-mobile-flashcard-fit="viewerText"
              class="flashcard-content-row flex w-full items-center justify-center overflow-y-auto text-center"
              :class="{
                'flashcard-content-row--paired': viewerImage && viewerHasText,
              }"
            >
              <img
                v-if="viewerImage"
                class="flashcard-side-image shrink-0"
                :src="viewerImage.dataUrl"
                :alt="viewerImage.altText || viewerImage.filename"
              />
              <div
                v-if="viewerHasText"
                class="flashcard-side-text"
                :class="{
                  'flashcard-side-text--paired': viewerImage,
                }"
              >
                <MarkdownRenderer :markdown="viewerText" variant="flashcard" />
              </div>
            </div>
          </AppButton>
          <AppButton
            native
            type="button"
            class="card-arrow flashcard-next"
            :aria-label="t('set.next')"
            :disabled="flashcardAnswerBusy"
            @mousedown.prevent
            @click="goNext"
          >
            <ChevronRight class="size-[1em]" aria-hidden="true" />
          </AppButton>
          <TermBookmark
            class="absolute right-2.5 bottom-2.5 size-9.25"
            :size="23"
            :saved="isCurrentStarred"
            :disabled="!currentTerm || starBusy"
            @toggle="toggleStar"
          />
        </div>
      </div>

      <SmartReviewRating
        v-if="smartReviewEnabled"
        :class="{ invisible: reviewEmpty }"
        :aria-hidden="reviewEmpty || undefined"
        :disabled="reviewEmpty || !currentTerm || flashcardAnswerBusy"
        @rate="markRating"
      />
      <div v-else class="flex justify-center gap-2 py-1.5">
        <AppButton
          native
          type="button"
          class="missed flex h-15 w-22 items-center justify-center"
          :disabled="!currentTerm || flashcardAnswerBusy"
          :aria-label="t('set.missed')"
          @click="markIncorrect"
        >
          <X :size="36" aria-hidden="true" />
        </AppButton>
        <AppButton
          native
          type="button"
          class="correct flex h-15 w-22 items-center justify-center"
          :disabled="!currentTerm || flashcardAnswerBusy"
          :aria-label="t('set.gotIt')"
          @click="markCorrect"
        >
          <Check :size="36" aria-hidden="true" />
        </AppButton>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import ChevronLeft from "@lucide/vue/dist/esm/icons/chevron-left.mjs"
import ChevronRight from "@lucide/vue/dist/esm/icons/chevron-right.mjs"
import Check from "@lucide/vue/dist/esm/icons/check.mjs"
import X from "@lucide/vue/dist/esm/icons/x.mjs"
import { vMobileFlashcardFit } from "~/directives/mobile-flashcard-fit"
import MarkdownRenderer from "~/components/content/MarkdownRenderer.vue"
import { useAppLanguage } from "~/composables/language"
import type { useSetViewer } from "~/composables/use-set-viewer"

const dragStyle = ref<Record<string, string> | null>(null)

function dragCard(event: TouchEvent) {
  const drag = flashcardSwipe.onTouchMove(event)
  if (!drag || isNavigating.value || isFlipping.value) {
    dragStyle.value = null
    return
  }
  // Resistance keeps even a long swipe close to the deck.
  const pull = Math.tanh(drag.dx / 110)
  dragStyle.value = {
    "--pull-x": `${pull * 34}px`,
    "--pull-y": `${Math.tanh(drag.dy / 90) * 9 - Math.abs(pull) * 8}px`,
    "--tilt": `${pull * 3}deg`,
  }
}

const props = defineProps<{
  view: ReturnType<typeof useSetViewer>["flashcardsView"]
  fullscreen: boolean
  headerTarget?: HTMLElement | null
}>()
const { t } = useAppLanguage()
const {
  allStudyTermIds,
  answersByTermId,
  currentTerm,
  cursorIndex,
  flashcardAnswerBusy,
  flashcardAnswerFeedback,
  flashcardFrontPreferenceBusy,
  flashcardSettingsButtonEl,
  flashcardSettingsMenuRoot,
  flashcardSettingsOpen,
  flashcardStudyFilter,
  flashcardSwipe,
  fullscreenModePath,
  goNext,
  goPrev,
  handleFlashcardWheel,
  hasIncorrectCards,
  isCurrentStarred,
  isFinished,
  isFlipping,
  isNavigating,
  isPublicSet,
  isStarredOnlyEmpty,
  markCorrect,
  markIncorrect,
  markRating,
  order,
  preferredFlashcardFrontOptionLabel,
  ratioText,
  restartAllFlashcards,
  restartFromFlashcardSettings,
  resumeIncorrect,
  reviewFilter,
  reviewFilters,
  selectFlashcardStudyFilter,
  set,
  setReviewFilter,
  showingDefinition,
  shuffleEnabled,
  shuffleFromFlashcardSettings,
  smartReviewEnabled,
  starBusy,
  starredOnly,
  starredStudyCount,
  togglePreferredFlashcardFront,
  toggleSmartReview,
  toggleStar,
  toggleStarredOnlyFromFlashcardSettings,
  totalCount,
  viewerButtonEl,
  viewerHasText,
  viewerImage,
  viewerText,
} = props.view

const reviewEmpty = computed(() => smartReviewEnabled.value && totalCount.value === 0)
const reviewEmptyMessages = {
  all: 'set.noCards',
  due: 'set.reviewEmptyDue',
  learning: 'set.reviewEmptyLearning',
  strong: 'set.reviewEmptyStrong',
} as const
</script>

<style scoped>
@keyframes flip {
  0% {
    transform: scaleY(1);
    opacity: 1;
  }
  50% {
    transform: scaleY(0);
    opacity: 0;
  }
  100% {
    transform: scaleY(1);
    opacity: 1;
  }
}

.animate-flip {
  animation: flip 0.32s ease-in-out;
}

@keyframes cardSwipeLeft {
  0% {
    transform: translateX(0);
    opacity: 1;
  }
  45% {
    transform: translateX(-12%);
    opacity: 0.04;
  }
  55% {
    transform: translateX(12%);
    opacity: 0.04;
  }
  100% {
    transform: translateX(0);
    opacity: 1;
  }
}

@keyframes cardSwipeRight {
  0% {
    transform: translateX(0);
    opacity: 1;
  }
  45% {
    transform: translateX(12%);
    opacity: 0.04;
  }
  55% {
    transform: translateX(-12%);
    opacity: 0.04;
  }
  100% {
    transform: translateX(0);
    opacity: 1;
  }
}

.animate-card-swipe-left {
  animation: cardSwipeLeft 0.25s ease-in-out;
}
.animate-card-swipe-right {
  animation: cardSwipeRight 0.25s ease-in-out;
}

@media (prefers-reduced-motion: reduce) {
  .animate-flip,
  .animate-card-swipe-left,
  .animate-card-swipe-right {
    animation: none;
  }
}

.flashcard-side-image {
  display: block;
  width: auto;
  height: auto;
  max-width: min(12rem, 27.5%);
  max-height: 9rem;
  object-fit: contain;
  border-radius: 22%;
  clip-path: inset(0 round 22%);
}

.flashcard-content-row {
  gap: 0;
}

.flashcard-content-row--paired {
  gap: clamp(1.5rem, 12.5%, 6rem);
}

.flashcard-side-text {
  min-width: 0;
  max-width: 100%;
}

.flashcard-side-text--paired {
  max-width: min(34rem, 60%);
}
.card-arrow {
  display: flex;
  flex: 0 0 55px;
  background: var(--ui-bg-elevated);
  color: var(--ui-text-muted);
  cursor: pointer;
}
.card-arrow:hover:not(:disabled) {
  background: var(--tracer-button-secondary-active);
}
.card-arrow.flashcard-previous {
  border-radius: 0 55px 55px 0 !important;
  padding-right: 6px;
}
.card-arrow.flashcard-next {
  border-radius: 55px 0 0 55px !important;
  padding-left: 6px;
}
.card-arrow:disabled {
  opacity: 0.45;
  cursor: default;
}
.missed {
  background: var(--tracer-missed-bg);
  color: var(--tracer-missed-text);
}
.correct {
  background: var(--tracer-correct-bg);
  color: var(--tracer-correct-text);
}
button:where(.card-arrow, .card-face, .missed, .correct, .flashcard-tool),
.mode {
  cursor: pointer;
}
button:where(.card-face, .missed, .correct):disabled {
  cursor: default;
  opacity: 0.45;
}
.card-arrow {
  height: 110px;
  align-items: center;
  justify-content: center;
  font-size: 45px;
}
.card-face {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex: 1;
  align-self: stretch;
  flex-direction: column;
  align-items: center;
  justify-content: safe center;
  gap: 17px;
  padding: 36px 12px;
  touch-action: pan-y;
}
.card-face > span {
  flex-shrink: 0;
}
.card-face:focus-visible {
  outline: 2px solid var(--ui-text-muted);
  outline-offset: -4px;
}
.card-face .flashcard-content-row {
  min-height: 0;
  max-height: 100%;
  align-items: safe center;
  font-size: clamp(20px, 2.5vw, 30px);
  font-weight: 400;
  line-height: 1.22;
}
.flashcard-surface {
  flex: 1;
}
@media (min-width: 768px) {
  .inline-flashcards.study-panel {
    --inline-study-height: clamp(536px, 76dvh, 820px);
  }
}
.review-fullscreen {
  padding-bottom: calc(1.75rem + env(safe-area-inset-bottom, 0px));
}
.review-fullscreen .card-viewport .flashcard-surface {
  --review-panel-height: min(var(--study-fullscreen-panel-height), calc(100dvh - 20rem - env(safe-area-inset-bottom, 0px)));
  height: var(--review-panel-height);
  min-height: 9rem;
}
.review-switcher {
  min-width: 0;
}
.review-fullscreen .review-switcher {
  margin-block: 1rem 0;
}
.study-mode-header:has(.review-switcher) {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
}
.study-mode-header .review-switcher {
  justify-self: center;
}
@media (max-width: 600px) {
  .study-mode-header:has(.review-switcher) {
    grid-template-columns: minmax(0, 1fr) auto;
  }
  .study-mode-header .review-switcher {
    grid-area: 2 / 1 / 3 / -1;
    justify-self: start;
  }
}
.review-empty-art {
  width: min(100%, 27rem);
  min-height: 0;
  height: min(65%, 17rem);
  flex-shrink: 1;
}
.flashcards-fullscreen {
  flex: 1;
}
.flashcards-fullscreen .flashcard-surface {
  height: var(--study-fullscreen-panel-height);
  flex: none;
}
.flashcards-fullscreen .flashcard-content-row {
  font-size: clamp(20px, 3vw, 36px);
}
.flashcard-feedback-correct::after,
.flashcard-feedback-incorrect::after {
  position: absolute;
  inset: 0;
  z-index: 1;
  border: 3px solid var(--flashcard-feedback-color);
  border-radius: inherit;
  pointer-events: none;
  content: "";
}
.flashcard-feedback-correct {
  --flashcard-feedback-color: #22c55e;
}
.flashcard-feedback-incorrect {
  --flashcard-feedback-color: #f65b4c;
}

@media (max-width: 600px) {
  .card-arrow {
    height: 80px;
    flex-basis: 40px;
    font-size: 32px;
  }
  .card-face {
    padding-inline: 6px;
  }
}
@media (max-width: 767px) and (prefers-reduced-motion: no-preference) {
  .card-viewport {
    overflow: clip;
    overflow-clip-margin: 14px;
  }
  .flashcard-surface {
    transition:
      translate 180ms ease-out,
      rotate 180ms ease-out,
      scale 180ms ease-out,
      box-shadow 180ms ease-out;
  }
  .flashcard-surface.is-dragging {
    translate: var(--pull-x) var(--pull-y);
    rotate: var(--tilt);
    scale: 1.015;
    box-shadow: 0 8px 16px rgb(15 23 42 / 14%);
    transition-property: scale, box-shadow;
  }
}
</style>
