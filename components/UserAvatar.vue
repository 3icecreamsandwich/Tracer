<script setup lang="ts">
import { avatarImage } from '~/src/utils/avatar'
import { accountAvatar, accountName, lookupAvatar } from '~/src/composables/avatars'

const props = defineProps<{ name: string; own?: boolean; path?: string | null; student?: string; publisher?: string }>()
const remote = ref<string | null>(null)
watchEffect((cleanup) => {
  remote.value = null
  const id = props.student || props.publisher
  if (!id || !import.meta.client) return
  let active = true
  cleanup(() => { active = false })
  lookupAvatar(props.student ? 'student' : 'publisher', id, path => {
    if (active) remote.value = path
  })
})
const src = computed(() => props.own
  ? avatarImage(accountName.value || props.name, accountAvatar.value)
  : avatarImage(props.name, props.path ?? remote.value))
</script>

<template>
  <img :src="src" alt="" class="shrink-0 rounded-full" />
</template>
