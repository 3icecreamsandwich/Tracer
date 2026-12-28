<template>
  <SetViewer :key="String(route.params.id)" fullscreen-mode="match" />
</template>

<script setup lang="ts">
definePageMeta({ hideNavbar: true })
const route = useRoute()
</script>
