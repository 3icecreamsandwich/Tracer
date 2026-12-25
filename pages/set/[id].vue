<template>
  <div>
    <NuxtPage v-if="isNestedSetRoute" />
    <SetViewer v-else :key="String(route.params.id)" />
  </div>
</template>

<script setup lang="ts">
const route = useRoute()
const router = useRouter()

// Open the child outlet immediately for Edit and Results. Keep the outgoing
// branch mounted when the outer page transition moves away from this set.
const isNestedSetRoute = computed<boolean>((previous) => {
  const matched = router.currentRoute.value.matched
  if (!matched.some(record => record.name === 'set-id')) return previous ?? false
  return matched.some(({ path }) =>
    /\/(edit|results)(?:\/|$)/.test(path),
  )
})
</script>
