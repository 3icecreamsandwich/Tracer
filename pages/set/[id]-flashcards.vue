<template>
  <SetViewer :key="String(route.params.id)" fullscreen-mode="flashcards" />
</template>

<script setup lang="ts">
definePageMeta({ hideNavbar: true })
const route = useRoute()
</script>
