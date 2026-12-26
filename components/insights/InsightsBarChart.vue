<template>
  <div class="relative mt-1 text-xs" role="img" :aria-label="description">
    <div class="pointer-events-none absolute inset-x-0 top-5 flex h-(--plot-height) flex-col justify-between" aria-hidden="true">
      <div v-for="tick in [maximum, maximum / 2, 0]" :key="tick" class="relative flex h-0 items-center">
        <span class="w-9 shrink-0 text-muted">{{ tick }}{{ suffix }}</span>
        <span class="flex-1 border-t border-default" />
      </div>
    </div>
    <div class="relative grid grid-cols-7 gap-1 pl-9 sm:gap-2" aria-hidden="true">
      <div v-for="(point, index) in points" :key="point.key" class="min-w-0 text-center">
        <div class="relative h-[calc(var(--plot-height)+1.25rem)]">
          <div
            class="absolute inset-x-0 bottom-0 mx-auto w-full max-w-8 rounded-t-sm"
            :class="point.color ? [point.color, 'bg-current'] : point.value === null ? 'bg-accented' : index === points.length - 1 ? 'bg-[var(--chart-accent)]' : 'bg-[var(--chart-bar)]'"
            :style="{ height: `max(1px, calc(var(--plot-height) * ${(point.value ?? 0) / maximum}))` }"
          >
            <span class="absolute bottom-full left-1/2 mb-0.5 -translate-x-1/2 whitespace-nowrap text-[10px] font-medium tabular-nums sm:text-xs">{{ point.value === null ? '—' : `${point.value}${suffix}` }}</span>
          </div>
        </div>
        <p class="mt-2 text-muted">{{ point.label }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
  description: string
  points: { key: string; label: string; value: number | null; color?: string }[]
  maximum: number
  suffix?: string
}>(), { suffix: '' })
</script>
