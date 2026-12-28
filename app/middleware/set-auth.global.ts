import { getSupabaseClient, isSupabaseConfigured, loadSupabaseRuntimeConfig } from '~/composables/auth/client'

export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server || !/^\/(?:set|public-sets)\/[^/]+(?:\/.*)?\/?$/.test(to.path)) return



  if (!isSupabaseConfigured() && !(await loadSupabaseRuntimeConfig())) return
  try {
    const { data, error } = await getSupabaseClient().auth.getSession()
    if (!error && !data.session) return navigateTo('/first-run', { replace: true })
  } catch {
    // A transient session-storage or network failure is not proof of sign-out.
  }
})
