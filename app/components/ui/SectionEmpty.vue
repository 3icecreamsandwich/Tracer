<template>
  <div class="col-span-full flex flex-1 flex-col items-center justify-center gap-2 px-4 py-8 text-center">
    <div class="block w-full max-w-48 leading-none">
      <EmptyIllustration :kind="kind" />
    </div>
    <p class="max-w-52 not-last:mb-1 text-balance text-sm font-normal text-muted">{{ description }}</p>
    <slot />
  </div>
</template>
<script setup lang="ts">
import EmptyIllustration from './EmptyIllustration.vue'
defineProps<{ kind: InstanceType<typeof EmptyIllustration>['$props']['kind']; description: string }>()
</script>
