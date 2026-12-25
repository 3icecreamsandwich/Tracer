<template>
  <SetViewer :key="String(route.params.id)" fullscreen-mode="chat" />
</template>

<script setup lang="ts">
definePageMeta({ hideNavbar: true, hideFloatingChat: true })
const route = useRoute()
</script>
