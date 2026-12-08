<template>
  <SetViewer :key="String(route.params.id)" fullscreen-mode="learn" />
</template>

<script setup lang="ts">
definePageMeta({ hideNavbar: true })
const route = useRoute()
</script>
