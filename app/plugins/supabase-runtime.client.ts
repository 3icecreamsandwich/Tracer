import { loadSupabaseRuntimeConfig } from '~/composables/auth/client'

export default defineNuxtPlugin(async () => {
  await loadSupabaseRuntimeConfig()
})
