<template>
  <HorizontalSwitcher
    navigation
    label="Creation mode"
    class="creation-mode-switcher mx-auto mt-3 max-md:mb-4"
    :options="modes"
    :selected="route.path"
  />
</template>

<script setup lang="ts">
const route = useRoute()
const modes = [
  { value: '/create/basic', label: 'Basic', to: '/create/basic' },
  { value: '/create/synthesize', label: 'Synthesize', to: '/create/synthesize' },
  { value: '/create/generate', label: 'Generate', to: '/create/generate' },
]
</script>
