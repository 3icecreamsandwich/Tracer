<template>
  <div
    class="smart-review-rating"
    role="group"
    :aria-label="t('set.recallRating')"
  >
    <div class="grid grid-cols-5 gap-2">
      <AppButton
        color="secondary"
        v-for="grade in grades"
        :key="grade"
        :data-rating="grade"
        type="button"
        class="smart-review-rating__button"
        :disabled="disabled"
        :aria-label="`${grade} · ${t(`set.recallGrade${grade}`)}`"
        :title="`${grade} · ${t(`set.recallGrade${grade}`)} (key ${grade})`"
        @click="$emit('rate', grade)"
        size="md"
      >
        <span class="text-lg font-semibold">{{ grade }}</span>
        <span class="text-[10px] sm:text-xs">{{
          t(`set.recallGrade${grade}`)
        }}</span>
      </AppButton>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAppLanguage } from "~/composables/language"
import type { ReviewRating } from "~/composables/cards/spaced-repetition"
defineProps<{ disabled: boolean }>()
defineEmits<{ rate: [rating: ReviewRating] }>()
const { t } = useAppLanguage()
const grades: ReviewRating[] = [1, 2, 3, 4, 5]
</script>

<style scoped>
:global(.dark .smart-review-rating) {
  --rating-ink: 85%;
  --rating-hover-ink: 92%;
}

.smart-review-rating__button[data-rating][data-slot="base"] {
  border: 1px solid currentColor;
  color: color-mix(in srgb, var(--rating-color) var(--rating-ink, 93%), var(--ui-bg));
  background: color-mix(in srgb, var(--rating-color) 7%, var(--ui-bg));
}

.smart-review-rating__button[data-rating][data-slot="base"]:hover:not(:disabled) {
  background: color-mix(in srgb, var(--rating-color) 14%, var(--ui-bg));
  color: color-mix(in srgb, var(--rating-color) var(--rating-hover-ink, 100%), var(--ui-bg));
}

[data-rating="1"] { --rating-color: var(--tracer-missed-text); }
[data-rating="2"] { --rating-color: var(--tracer-nav-orange-text); }
[data-rating="3"] { --rating-color: var(--tracer-nav-yellow-text); }
[data-rating="4"] { --rating-color: var(--tracer-nav-green-text); }
[data-rating="5"] { --rating-color: var(--tracer-nav-purple-text); }
</style>
