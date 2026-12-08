<template>
  <section
    aria-label="Match"
    class="study-panel study-panel--match flex flex-col"
    :class="{ 'match-fullscreen': fullscreen }"
  >
    <div
      v-if="!fullscreen"
      class="flex min-h-13.75 items-center justify-between gap-2.5"
    >
      <div>
        <p
          class="m-0 text-[21px] leading-7 font-semibold tracking-[-0.03em]"
        >
          {{ t("set.match") }}
        </p>
      </div>
      <AppButton
        v-if="!fullscreen && set"
        color="secondary"
        :to="fullscreenModePath('match')"
        class="size-11 shrink-0"
        :aria-label="t('set.fullscreen')"
        :title="t('set.fullscreen')"
      >
        <AppIcon name="fullscreen" :size="20" :stroke-width="1.7" />
      </AppButton>
    </div>

    <p
      v-if="matchError"
      class="mt-3 text-sm text-red-700 dark:text-red-300"
    >
      {{ matchError }}
    </p>

    <div
      v-if="matchIsFinished"
      class="tracer-result-surface mt-4 flex flex-1 flex-col justify-center select-none p-5"
    >
      <StudyResultOverview
        mode="match"
        :inline="!fullscreen"
        :published="isPublicSet"
        :set-id="set?.id"
        :correct="matchCorrectAttemptsCount"
        :attempted="matchAttemptsCount"
        :total="
          matchAttemptsCount +
          Math.max(0, matchPairsTarget - matchMatchedPairsCount)
        "
        :missed="
          (set?.terms ?? [])
            .filter((term) => matchMissedCounts[term.id])
            .sort(
              (a, b) =>
                (matchMissedCounts[b.id] ?? 0) -
                (matchMissedCounts[a.id] ?? 0),
            )
        "
        @restart="restartMatchRun"
        :time="matchTimeText"
      />

      <MatchLeaderboard
        :assignment-id="assignedAssignmentId"
        :entries="matchLeaderboard"
        :loading="matchLeaderboardLoading"
        :error="matchLeaderboardError"
        @retry="loadMatchLeaderboard"
      />
    </div>

    <div v-else class="flex min-h-0 flex-1 flex-col" :class="{ 'mt-2': matchIsRunning }">
      <Teleport :to="headerTarget || 'body'" :disabled="!headerTarget">
        <div
          v-if="matchIsRunning"
          class="study-mode-tools flex items-center justify-between gap-2 text-sm font-medium tabular-nums text-slate-600 dark:text-slate-300"
          :class="{ 'mb-2': !fullscreen }"
        >
          <span v-if="!fullscreen">{{ matchTopline }}</span>
          <span v-else class="flex flex-wrap justify-end gap-x-2 whitespace-nowrap" :aria-label="matchTopline">
            <span>{{ matchTimeText }}</span>
            <span>{{ matchMatchedPairsCount }}/{{ matchPairsTarget }}</span>
          </span>
          <AppButton
            color="secondary"
            :aria-label="t('common.restart')"
            :title="t('common.restart')"
            :class="{ 'study-header-button size-11 justify-center px-0': fullscreen }"
            @click="restartMatchRun"
          >
            <RotateCcw v-if="fullscreen" :size="20" aria-hidden="true" />
            <template v-else>{{ t("common.restart") }}</template>
          </AppButton>
        </div>
      </Teleport>
      <MatchStartScreen
        v-if="!matchIsRunning"
        class="flex-1"
        :fullscreen="fullscreen"
        :disabled="!set || set.terms.length === 0"
        @start="startMatch"
      />

      <div
        v-else
        class="grid min-h-0 flex-1 grid-cols-4 auto-rows-fr gap-2"
        :class="{ 'max-sm:grid-cols-2': fullscreen }"
      >
        <AppButton
          ui
          v-for="tile in matchTiles"
          :key="tile.id"
          type="button"
          data-match-tile="true"
          class="relative min-h-0 w-full overflow-hidden border p-1 text-left shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed dark:focus-visible:ring-slate-500 dark:focus-visible:ring-offset-slate-950"
          :class="matchTileClass(tile)"
          :disabled="matchTileDisabled(tile) || matchBusy"
          @click.stop="onMatchTileClick(tile)"
        >
          <span class="sr-only">{{ t("set.tile") }}</span>
          <span
            v-if="matchIsTileRevealed(tile)"
            class="block h-full overflow-hidden text-xs font-medium leading-snug"
          >
            <MarkdownRenderer :markdown="tile.text" variant="tile" />
          </span>
        </AppButton>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import RotateCcw from "@lucide/vue/dist/esm/icons/rotate-ccw.mjs"
import MarkdownRenderer from "~/components/content/MarkdownRenderer.vue"
import { useAppLanguage } from "~/src/composables/language"
import type { useSetViewer } from "~/src/composables/use-set-viewer"

const props = defineProps<{
  view: ReturnType<typeof useSetViewer>["matchView"]
  fullscreen: boolean
  headerTarget?: HTMLElement | null
}>()
const { t } = useAppLanguage()
const {
  assignedAssignmentId,
  fullscreenModePath,
  isPublicSet,
  loadMatchLeaderboard,
  matchAttemptsCount,
  matchBusy,
  matchCorrectAttemptsCount,
  matchError,
  matchIsFinished,
  matchIsRunning,
  matchIsTileRevealed,
  matchLeaderboard,
  matchLeaderboardError,
  matchLeaderboardLoading,
  matchMatchedPairsCount,
  matchMissedCounts,
  matchPairsTarget,
  matchTileClass,
  matchTileDisabled,
  matchTiles,
  matchTimeText,
  matchTopline,
  onMatchTileClick,
  restartMatchRun,
  set,
  startMatch,
} = props.view
</script>

<style scoped>
.study-panel--match {
  overflow: hidden;
}
@media (max-width: 639px) {
  .study-panel--match {
    height: min(70dvh, 32rem);
    min-height: 20rem;
  }
}
.match-fullscreen {
  flex: 1;
  height: auto;
  min-height: var(--study-fullscreen-panel-height);
  max-height: none;
}
</style>
