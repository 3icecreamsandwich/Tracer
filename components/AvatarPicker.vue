<script setup lang="ts">
import Pencil from '@lucide/vue/dist/esm/icons/pencil.mjs'
import Check from '@lucide/vue/dist/esm/icons/check.mjs'
import { avatarStyle, colors, parseAvatar } from '~/src/utils/avatar'
import { accountAvatar, accountName, refreshAvatar, saveAvatar } from '~/src/composables/avatars'

defineProps<{ name: string }>()
const open = ref(false)
const saving = ref(false)
const failed = ref(false)
const draft = ref(parseAvatar())
const path = computed(() => `dicebear:${draft.value.design}:${draft.value.color}`)
onMounted(() => { void refreshAvatar().catch(() => {}) })
watch(open, value => {
  if (value) {
    draft.value = parseAvatar(accountAvatar.value)
    failed.value = false
  }
})
async function save() {
  saving.value = true
  failed.value = false
  try {
    await saveAvatar(path.value)
    open.value = false
  } catch {
    failed.value = true
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <UModal v-model:open="open" title="Choose your avatar" :dismissible="!saving" :ui="{ content: 'max-w-sm' }">
    <button type="button" aria-label="Change avatar" class="relative shrink-0 rounded-full hover:ring-2 ring-primary ring-offset-2">
      <UserAvatar own :name="accountName || name" class="size-12" />
      <span class="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full border border-default bg-default">
        <Pencil class="size-3" />
      </span>
    </button>
    <template #body>
      <fieldset :disabled="saving" class="space-y-5">
        <UserAvatar :name="accountName || name" :path="path" class="mx-auto size-20" />
        <button type="button" class="flex items-center gap-3 rounded-full text-sm font-medium" :aria-pressed="!draft.design" @click="draft.design = 0">
          <UserAvatar :name="accountName || name" :path="'dicebear:0:' + draft.color" class="size-10" :class="{ 'ring-2 ring-primary ring-offset-2': !draft.design }" />
          Use initials
        </button>
        <div class="grid grid-cols-6 gap-3">
          <button v-for="n in 12" :key="n" type="button" :aria-label="avatarStyle(n) + ' ' + ((n - 1) % 3 + 1)" :aria-pressed="draft.design === n"
            class="rounded-full aria-pressed:ring-2 ring-primary ring-offset-2" @click="draft.design = n">
            <UserAvatar :name="accountName || name" :path="'dicebear:' + n + ':' + draft.color" class="w-full" />
          </button>
        </div>
        <div class="grid grid-cols-6 gap-3 border-t border-default pt-5">
          <button v-for="([label, hex], i) in colors" :key="hex" type="button" :aria-label="label" :aria-pressed="draft.color === i"
            class="grid aspect-square place-items-center rounded-full text-slate-800 ring-1 ring-black/5" :style="{ backgroundColor: '#' + hex }" @click="draft.color = i">
            <Check v-if="draft.color === i" class="size-5" />
          </button>
        </div>
        <p v-if="failed" role="alert" class="text-sm text-error">Couldn’t save your avatar. Check your connection and sign in again.</p>
        <UButton block :loading="saving" @click="save">Save avatar</UButton>
      </fieldset>
    </template>
  </UModal>
</template>
