<template>
  <div v-if="!dismissed" role="note" class="flex items-center justify-between gap-3 rounded-[12px] border border-sky-200 bg-sky-50 py-2 ps-4 pe-2 text-sm text-sky-950 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-100">
    <span class="min-w-0 wrap-anywhere"><slot /></span>
    <button type="button" :aria-label="label" class="grid size-8 shrink-0 place-items-center rounded-lg hover:bg-sky-200/40" @click="dismissed = true">
      <AppIcon name="close" :size="16" />
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{ label: string }>()
const dismissed = ref(false)
</script>
