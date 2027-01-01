<template>
  <section aria-label="AI">
    <div class="flex items-center justify-between gap-4">
      <div class="min-w-0">
        <h2 class="text-sm font-semibold">AI</h2>
        <p class="mt-2 text-sm font-medium">{{ mode === 'builtin' ? t('ai.builtin') : t('ai.myKeys') }}</p>
        <p role="status" class="mt-1 text-sm text-slate-600 dark:text-slate-300">{{ summary }}</p>
        <p v-if="mode === 'builtin' && allowance?.remaining && !allowance.available" class="mt-1 text-xs text-slate-500">{{ t('ai.temporarilyUnavailable') }}</p>
      </div>
      <AppButton ui type="button" class="shrink-0" :disabled="loading" ref="configureButton" @click="openConfigure">{{ t('ai.configure') }}</AppButton>
    </div>
    <AiAllowanceBar v-if="mode === 'builtin'" :allowance="allowance" :remaining="monthlyRemaining" :reset-date="resetDate" />
    <p v-if="saveError" role="alert" class="mt-2 text-sm text-red-700">{{ saveError }}</p>
  </section>
  <BaseModal :open="configureOpen" :title="t('ai.configure')" panel-class="max-w-2xl" close-label="Close AI configuration" :busy="saving" @close="configureOpen=false">
    <h3 class="text-base font-semibold text-highlighted">{{ t('ai.service') }}</h3>
      <TracerSelect :aria-label="t('ai.service')" :value="mode" :disabled="saving || loading" class="mt-2 block w-full rounded-[var(--tracer-radius-control)] border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" @change="changeMode(($event.target as HTMLSelectElement).value)">
        <option value="builtin">{{ t('ai.builtin') }}</option><option value="byok">{{ t('ai.myKeys') }}</option>
      </TracerSelect>

    <div v-if="mode === 'builtin'" class="mt-5 space-y-3 text-sm text-slate-600 dark:text-slate-300">
      <AiAllowanceBar :allowance="allowance" :remaining="monthlyRemaining" :reset-date="resetDate" />
      <p>{{ message || summary }}</p>
      <AppButton ui type="button" class="border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 disabled:opacity-50" :disabled="refreshing" @click="refresh">{{ refreshing ? t('ai.checking') : t('ai.refresh') }}</AppButton>
    </div>
    <section v-else aria-label="AI models" class="mt-5"><slot /></section>
    <details class="mt-5 rounded-(--tracer-radius-surface) bg-muted text-default">
      <summary class="flex cursor-pointer list-none [[open]>&>svg]:rotate-90 items-center gap-2 [&::-webkit-details-marker]:hidden px-3 py-3.5 text-sm font-normal"><ChevronRight class="transition-transform" :size="16" />{{ t('ai.otherSettings') }}</summary>
      <slot name="options" />
    </details>
    <p v-if="saveError" role="alert" class="mt-3 text-sm text-red-700">{{ saveError }}</p>
  </BaseModal>
</template>

<script setup lang="ts">
import ChevronRight from "@lucide/vue/dist/esm/icons/chevron-right.mjs"
import { computed,onMounted,onBeforeUnmount,ref } from 'vue'
import { createSettingsRepo,useTracerDb,type AppSettings } from '~/composables/db'
import { useAppLanguage } from '~/composables/language'
import { inferredAiMode, type AiMode, type BuiltinUsage } from '~/composables/ai/builtin/types'
const { t, language } = useAppLanguage()
const emit=defineEmits<{changed:[settings:AppSettings]}>()
const configureOpen=ref(false)
const configureButton=ref<{ $el: HTMLButtonElement }|null>(null)
function openConfigure() {
  // Safari does not focus buttons on pointer activation. Give the modal a
  // stable return target for keyboard and assistive-technology users.
  configureButton.value?.$el?.focus()
  configureOpen.value=true
}
const mode=ref<AiMode>('builtin'),loading=ref(true),saving=ref(false),refreshing=ref(false)
const allowance=ref<BuiltinUsage|null>(null),message=ref(''),saveError=ref('')
const setupIncomplete=ref(false)
let mounted=true
const resetDate=computed(()=>allowance.value ? new Intl.DateTimeFormat(language.value,{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(allowance.value.resetsAt)) : '')
// Reservations limit admission while requests run. Only charges reduce the displayed allowance.
const monthlyRemaining = computed(() => allowance.value ? Math.max(0, allowance.value.limit - allowance.value.used) : 0)
const summary=computed(()=>{
  if(loading.value) return t('ai.loading')
  if(mode.value==='byok') return t('ai.usingOwn')
  if(allowance.value && monthlyRemaining.value === 0) return t('ai.used', { date: resetDate.value })
  if(allowance.value) return t('ai.remaining', { remaining: monthlyRemaining.value, limit: allowance.value.limit, date: resetDate.value })
  return message.value ? (setupIncomplete.value ? t('ai.setupIncomplete') : t('ai.allowanceUnavailable')) : (refreshing.value ? t('ai.checkingAllowance') : t('ai.noKeys'))
})
async function refresh() {
  if(refreshing.value || mode.value!=='builtin') return
  refreshing.value=true; message.value='';setupIncomplete.value=false
  try {const value=await (await import('~/composables/ai/builtin/client')).builtinUsage(); if(mounted) allowance.value=value}
  catch(error) {if(mounted){setupIncomplete.value=['configuration','not_enabled','capacity_unconfigured'].includes((error as any)?.code);allowance.value=null; message.value=error instanceof Error?error.message:'Allowance unavailable. Try again shortly.'}}
  finally {refreshing.value=false}
}
async function changeMode(value:string) {
  if(value!=='builtin' && value!=='byok') return
  saving.value=true;saveError.value=''
  try {
    const settings=await createSettingsRepo(await useTracerDb()).set({aiMode:value})
    mode.value=value;emit('changed',settings)
    if(value==='builtin') void refresh()
  } catch {saveError.value=t('ai.saveFailed')}
  finally {saving.value=false}
}
onMounted(async()=>{
  window.addEventListener('tracer:ai-usage',refresh)
  try {mode.value=inferredAiMode(await createSettingsRepo(await useTracerDb()).get())}
  catch {saveError.value=t('ai.loadFailed')}
  finally {loading.value=false}
  void refresh()
})
onBeforeUnmount(()=>{mounted=false;window.removeEventListener('tracer:ai-usage',refresh)})
</script>
