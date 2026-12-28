<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage :transition="{ name: 'page', mode: 'out-in' }" :keepalive="{ include: ['basic', 'generate', 'synthesize'], max: 3 }" />
    </NuxtLayout>
  </UApp>
</template>

<script setup lang="ts">
import { themeInitFromCache, themeInitFromDb } from '~/composables/theme'
import { languageInit } from '~/composables/language'
import { textScaleInit } from '~/composables/text-scale'
import { floatingChatInitFromDb } from '~/composables/floating-chat'
import { installPageMetadata } from '~/composables/page-metadata'
installPageMetadata()
themeInitFromCache()
onMounted(() => {
  themeInitFromDb().catch(() => {})
  languageInit().catch(() => {})
  textScaleInit().catch(() => {})
  floatingChatInitFromDb().catch(() => {})
})
</script>
