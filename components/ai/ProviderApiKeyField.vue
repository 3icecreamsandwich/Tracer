<script setup lang="ts">
import { useAppLanguage } from '~/src/composables/language'

const apiKey = defineModel<string>({ required: true })
defineProps<{
  placeholder: string
  action: 'save' | 'clear'
  disabled: boolean
}>()
defineEmits<{ activate: [] }>()

const { t } = useAppLanguage()
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <UInput
      v-model="apiKey"
      type="password"
      autocomplete="off"
      :placeholder="placeholder"
      class="w-full min-w-[240px] flex-1"
    />
    <AppButton
      ui
      type="button"
      class="inline-flex items-center rounded-md border bg-white px-3 py-2 text-sm font-medium shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-950 dark:focus-visible:ring-offset-slate-950"
      :class="action === 'clear'
        ? 'border-red-200 text-red-700 hover:bg-red-50 focus-visible:ring-red-400 dark:border-red-900/40 dark:text-red-200 dark:hover:bg-red-950/40 dark:focus-visible:ring-red-500'
        : 'border-slate-200 text-slate-900 hover:bg-slate-50 focus-visible:ring-slate-400 dark:border-slate-800 dark:text-slate-50 dark:hover:bg-slate-900 dark:focus-visible:ring-slate-500'"
      :disabled="disabled"
      @click="$emit('activate')"
    >
      {{ action === 'clear' ? t('common.clear') : t('common.save') }}
    </AppButton>
  </div>
</template>
