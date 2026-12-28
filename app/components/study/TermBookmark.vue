<script setup lang="ts">
import Bookmark from "@lucide/vue/dist/esm/icons/bookmark.mjs"

withDefaults(
  defineProps<{ saved: boolean; disabled?: boolean; size?: number }>(),
  { size: 19 },
)
defineEmits<{ toggle: [] }>()
</script>

<template>
  <AppButton
    native
    type="button"
    class="flex cursor-pointer items-center justify-center text-muted disabled:cursor-default disabled:opacity-50"
    :aria-label="saved ? 'Remove bookmark' : 'Bookmark term'"
    :aria-pressed="saved"
    :disabled="disabled"
    @click="$emit('toggle')"
  >
    <Bookmark :size="size" :class="{ saved }" aria-hidden="true" />
  </AppButton>
</template>

<style scoped>
.saved {
  color: var(--tracer-card-yellow);
  fill: currentColor;
}
</style>
