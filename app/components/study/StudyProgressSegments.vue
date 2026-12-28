<template>
  <div class="study-progress" role="group" :aria-label="label">
    <span
      v-for="(segment, index) in segments"
      :key="index"
      class="study-progress__segment"
      :class="`study-progress__segment--${segment}`"
      :aria-label="`${index + 1}: ${segment}`"
      :aria-current="index === current ? 'step' : undefined"
    />
  </div>
</template>

<script setup lang="ts">
defineProps<{
  segments: Array<"correct" | "incorrect" | "current" | "pending">
  current: number
  label: string
}>()
</script>

<style scoped>
.study-progress {
  display: flex;
  gap: clamp(3px, 0.45vw, 7px);
  width: 100%;
  padding-block: 12px;
}
.study-progress__segment {
  flex: 1 1 0;
  min-width: 0;
  height: 6px;
  border-radius: 999px;
  background: var(--ui-bg-elevated, #e2e6eb);
}
.study-progress__segment--current {
  background: #8b9bb0;
}
.study-progress__segment--correct {
  background: #2eae76;
}
.study-progress__segment--incorrect {
  background: #ef843d;
}
</style>
