<template>
  <div class="flex items-center justify-between px-2 pb-1">
    <AppButton
      native
      type="button"
      role="menuitemcheckbox"
      :aria-checked="shuffle"
      :aria-label="shuffleLabel"
      :title="shuffleLabel"
      :disabled="empty"
      class="settings-icon"
      @click="$emit('shuffle')"
      ><Shuffle :size="16"
    /></AppButton>
    <AppButton
      native
      type="button"
      role="menuitem"
      :aria-label="frontLabel"
      :title="frontLabel"
      :disabled="frontBusy"
      class="settings-icon"
      @click="$emit('front')"
      ><ArrowLeftRight :size="16"
    /></AppButton>
    <AppButton
      native
      type="button"
      role="menuitemcheckbox"
      :aria-checked="starred"
      :aria-label="starredLabel"
      :title="starredLabel"
      :disabled="starDisabled"
      class="settings-icon"
      @click="$emit('star')"
      ><Star :size="16" :fill="starred ? 'currentColor' : 'none'"
    /></AppButton>
  </div>
  <div class="border-t border-slate-200 py-1 dark:border-slate-800">
    <AppButton
      native
      v-for="filter in filters"
      :key="filter.value"
      type="button"
      role="menuitemradio"
      :aria-checked="selected === filter.value"
      class="settings-row"
      @click="$emit('filter', filter.value)"
      ><span>{{ filter.label }}</span
      ><Check v-if="selected === filter.value" :size="16" aria-hidden="true"
    /></AppButton>
    <AppButton
      native
      type="button"
      role="menuitem"
      :disabled="restartDisabled"
      class="settings-row"
      @click="$emit('restart')"
      >{{ restartLabel }}</AppButton
    >
  </div>
  <div class="border-t border-slate-200 pt-1 dark:border-slate-800">
    <AppButton
      native
      type="button"
      role="menuitemcheckbox"
      :aria-checked="smartReview"
      class="settings-row"
      @click="$emit('smart')"
      ><span>{{ t('settings.smartReview') }}</span
      ><Check v-if="smartReview" :size="16" aria-hidden="true"
    /></AppButton>
  </div>
</template>
<script setup lang="ts">
import { useAppLanguage } from "~/composables/language"
const { t } = useAppLanguage()
import Check from "@lucide/vue/dist/esm/icons/check.mjs"
import Shuffle from "@lucide/vue/dist/esm/icons/shuffle.mjs"
import ArrowLeftRight from "@lucide/vue/dist/esm/icons/arrow-left-right.mjs"
import Star from "@lucide/vue/dist/esm/icons/star.mjs"
defineProps<{
  shuffle: boolean
  starred: boolean
  smartReview: boolean
  selected: string
  empty: boolean
  frontBusy: boolean
  starDisabled: boolean
  restartDisabled: boolean
  shuffleLabel: string
  frontLabel: string
  starredLabel: string
  restartLabel: string
  filters: { value: "learning" | "mastered" | "all"; label: string }[]
}>()
defineEmits<{
  shuffle: []
  front: []
  star: []
  smart: []
  filter: [value: "learning" | "mastered" | "all"]
  restart: []
}>()
</script>
<style scoped>
.settings-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  min-height: 40px;
  border-radius: 8px;
}
.settings-icon[aria-checked="true"] {
  background: var(--tracer-button-secondary);
}
.settings-icon:disabled,
.settings-row:disabled {
  opacity: 0.5;
}
</style>
