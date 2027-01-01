<template>
  <HorizontalSwitcher
    navigation
    label="Creation mode"
    class="creation-mode-switcher mx-auto mt-3 max-md:mb-4"
    :options="modes"
    :selected="route.path"
  />
  <CreationNote v-if="target" :key="target.id" label="Dismiss assignment note" class="mx-auto my-3 max-w-4xl">This set will be assigned to {{ target.name }} when you create it.</CreationNote>
</template>

<script setup lang="ts">
import { useAssignmentCreation } from '~/composables/classroom/create-assignment'
const { target } = useAssignmentCreation()
const route = useRoute()
const modes = computed(() => [
  { value: '/create/basic', label: 'Basic', to: '/create/basic' },
  { value: '/create/synthesize', label: 'Synthesize', to: '/create/synthesize' },
  { value: '/create/generate', label: 'Generate', to: '/create/generate' },
].map(mode => target.value ? { ...mode, to: mode.to + '?assign=' + encodeURIComponent(target.value.id) } : mode))
</script>
