<template>
  <div class="w-full">
    <div ref="container" class="flex justify-center" />
    <p v-if="status === 'pending'" role="status" class="text-center text-sm text-muted">
      {{ t('auth.captchaPending') }}
    </p>
    <div v-else-if="status === 'failed' || status === 'unauthorized-host'" class="text-center text-sm">
      <p role="alert">
        {{ status === 'unauthorized-host' ? t('auth.captchaUnauthorizedHost') : t('auth.captchaUnavailable') }}
      </p>
      <UButton v-if="status === 'failed'" color="primary" variant="soft" type="button" class="mt-2" :disabled="disabled" @click="renderWidget">
        {{ t('common.retry') }}
      </UButton>
    </div>
  </div>
</template>

<script lang="ts">
type TurnstileApi = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string
  reset: (widgetId?: string) => void
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const SCRIPT_ID = 'tracer-turnstile-script'
let loader: Promise<TurnstileApi> | null = null

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (loader) return loader
  loader = new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script')
    const timeout = window.setTimeout(fail, 15_000)

    function fail() {
      window.clearTimeout(timeout)
      script.remove()
      reject(new Error('Turnstile failed to load'))
    }

    script.onload = () => {
      const api = window.turnstile
      if (!api) return fail()
      window.clearTimeout(timeout)
      resolve(api)
    }
    script.onerror = fail
    script.id = SCRIPT_ID
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    document.head.append(script)
  }).finally(() => { loader = null })
  return loader
}
</script>

<script setup lang="ts">
import { useAppLanguage } from '../src/composables/language'

const props = defineProps<{ siteKey: string; action: string; disabled?: boolean }>()
const emit = defineEmits<{ verified: [token: string]; expired: [] }>()
const { t } = useAppLanguage()
const container = ref<HTMLElement | null>(null)
const status = ref<'pending' | 'verified' | 'failed' | 'unauthorized-host'>('pending')
let widgetId: string | null = null
let disposed = false

function invalidate() {
  if (disposed) return
  status.value = 'pending'
  emit('expired')
}

function fail(code?: string) {
  if (disposed) return
  status.value = code === '110200' ? 'unauthorized-host' : 'failed'
  emit('expired')
}

function reset() {
  if (disposed || status.value === 'failed' || status.value === 'unauthorized-host') return
  invalidate()
  try {
    if (widgetId !== null) window.turnstile?.reset(widgetId)
  } catch {
    fail()
  }
}

defineExpose({ reset })

async function renderWidget() {
  invalidate()
  try {
    const api = await loadTurnstile()
    if (disposed || !container.value) return
    if (widgetId !== null) api.remove(widgetId)
    widgetId = api.render(container.value, {
      sitekey: props.siteKey,
      action: props.action,
      appearance: 'always',
      size: container.value.clientWidth < 300 ? 'compact' : 'normal',
      theme: 'auto',
      retry: 'never',
      'refresh-timeout': 'manual',
      callback: (token: string) => {
        if (disposed) return
        status.value = 'verified'
        emit('verified', token)
      },
      'expired-callback': invalidate,
      'timeout-callback': fail,
      'unsupported-callback': fail,
      'error-callback': fail,
    })
  } catch {
    if (!disposed) fail()
  }
}

onMounted(renderWidget)
onBeforeUnmount(() => {
  disposed = true
  if (widgetId !== null) window.turnstile?.remove(widgetId)
})
</script>
