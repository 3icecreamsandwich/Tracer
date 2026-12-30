<template>
  <div ref="bar" class="study-progress" role="group" :aria-label="label">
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
const props = defineProps<{
  segments: Array<"correct" | "incorrect" | "current" | "pending">
  current: number
  label: string
}>()

const bar = ref<HTMLElement>()
let observer: ResizeObserver | undefined

function resetSpacing() {
  bar.value?.style.removeProperty("--end-space")
  revealCurrent()
}

function revealCurrent() {
  const track = bar.value
  const active = track?.children[props.current]
  if (!track || !active) return
  const bounds = track.getBoundingClientRect()
  const segment = active.getBoundingClientRect()
  if (segment.left < bounds.left - 0.5 || segment.right > bounds.right + 0.5) {
    const offset = track.scrollLeft + segment.left - bounds.left
    // Leave enough room to align even the final step at the start.
    track.style.removeProperty("--end-space")
    const extra = offset + track.clientWidth - track.scrollWidth
    if (extra > 0) track.style.setProperty("--end-space", Math.ceil(extra) + "px")
    track.scrollLeft = offset
  }
}

watch(() => props.segments.length, resetSpacing, { flush: "post" })
watch(() => props.current, revealCurrent, { flush: "post" })
onMounted(() => {
  observer = new ResizeObserver(resetSpacing)
  observer.observe(bar.value!)
})
onUnmounted(() => observer?.disconnect())
</script>

<style scoped>
.study-progress {
  --segment-width: 56px;
  display: flex;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
  gap: clamp(3px, 0.45vw, 7px);
  width: 100%;
  padding-block: 12px;
}
.study-progress::-webkit-scrollbar {
  display: none;
}
.study-progress__segment {
  flex: 1 0 var(--segment-width);
  height: 6px;
  border-radius: 999px;
  background: var(--ui-bg-elevated, #e2e6eb);
}
.study-progress__segment:last-child {
  margin-inline-end: var(--end-space, 0px);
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
